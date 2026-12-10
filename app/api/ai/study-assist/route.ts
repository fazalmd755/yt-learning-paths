import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { fetchVideoDescription } from "@/lib/youtube";
import { aiStudyAssistSchema, YOUTUBE_VIDEO_ID_REGEX } from "@/lib/validations/api";

export const maxDuration = 60;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface StudyAssistMcq {
  id: number;
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

export interface StudyAssistResponse {
  title: string;
  summaryBullets: string[];
  mcqs: StudyAssistMcq[];
  markdown: string;
  answer?: string;
  source?: "video" | "lesson_context";
  timeStr?: string;
}

const studyAssistOutputSchema = z.object({
  summaryBullets: z.array(z.string().trim().min(8)).min(2).max(5),
  mcqs: z
    .array(
      z.object({
        id: z.number().int().optional(),
        question: z.string().trim().min(8),
        options: z.array(z.string().trim().min(1)).length(4),
        correct: z.number().int().min(0).max(3),
        explanation: z.string().trim().min(8),
      })
    )
    .min(3)
    .max(5),
});

const STUDY_ASSIST_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    summaryBullets: {
      type: "array",
      items: { type: "string" },
      description: "3 concise conceptual summary points grounded in the lesson.",
    },
    mcqs: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "integer" },
          question: { type: "string" },
          options: {
            type: "array",
            items: { type: "string" },
            description: "Exactly 4 distinct plausible answer choices.",
          },
          correct: {
            type: "integer",
            description: "0-indexed index (0, 1, 2, or 3) of the single right option.",
          },
          explanation: {
            type: "string",
            description: "Concise educational explanation of why the correct option is right.",
          },
        },
        required: ["id", "question", "options", "correct", "explanation"],
      },
      description: "3 conceptual multiple-choice questions testing lesson understanding.",
    },
  },
  required: ["summaryBullets", "mcqs"],
};

function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function cleanBullet(raw: string): string {
  return raw
    .replace(/^[•\-*–—\s]+/, "")
    .replace(/\*\*/g, "")
    .replace(/^#{1,6}\s*/, "")
    .trim();
}

/**
 * Strips noisy markdown headings/dividers from prose while keeping fenced code blocks intact.
 */
function cleanAiProsePreservingCode(raw: string): string {
  if (!raw) return "";
  const segments = raw.split(/(```[\s\S]*?```)/g);
  return segments
    .map((segment) => {
      if (segment.startsWith("```") && segment.endsWith("```")) {
        return segment;
      }
      return segment
        .replace(/^#{1,6}\s+/gm, "")
        .replace(/^[-*_]{3,}\s*$/gm, "")
        .replace(/\*\*([^*\n]+)\*\*/g, "$1")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
    })
    .filter(Boolean)
    .join("\n\n")
    .trim();
}

function extractJsonPayload(rawText: string): unknown {
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) {
      throw new Error("AI response did not contain valid JSON.");
    }
    return JSON.parse(match[0]);
  }
}

interface ClipWindow {
  startOffset: string;
  endOffset: string;
  startSec: number;
  endSec: number;
}

function computeClipWindow(
  currentTimestamp: number,
  durationSeconds: number,
  mode: "study_assist" | "ask"
): ClipWindow | null {
  const windowSize = mode === "ask" ? 60 : 75;
  const maxSafe = durationSeconds > 10 ? durationSeconds : 0;
  const safeT =
    maxSafe > 0
      ? Math.min(Math.max(0, Math.floor(currentTimestamp)), Math.max(0, maxSafe - 5))
      : Math.max(0, Math.floor(currentTimestamp));

  let startSec: number;
  let endSec: number;

  if (safeT < 25) {
    startSec = 0;
    endSec = maxSafe > 0 ? Math.min(maxSafe, windowSize) : windowSize;
  } else {
    const leadIn = mode === "ask" ? 45 : 60;
    const lookAhead = 15;
    startSec = Math.max(0, safeT - leadIn);
    endSec = maxSafe > 0 ? Math.min(maxSafe, safeT + lookAhead) : safeT + lookAhead;
  }

  if (endSec - startSec < 10) {
    return null;
  }

  return {
    startOffset: `${startSec}s`,
    endOffset: `${endSec}s`,
    startSec,
    endSec,
  };
}

function buildLessonContextBlock(params: {
  title: string;
  courseTitle?: string;
  description: string;
  timeStr: string;
}): string {
  const parts = [`Lesson Title: "${params.title}"`];
  if (params.courseTitle) {
    parts.push(`Course / Playlist: "${params.courseTitle}"`);
  }
  parts.push(`Current Student Timestamp: ${params.timeStr}`);
  if (params.description) {
    parts.push(`Lesson Description / Notes:\n${params.description.slice(0, 2200)}`);
  }
  return parts.join("\n");
}

async function createGeminiTextOrJson(params: {
  ai: GoogleGenAI;
  youtubeVideoId?: string;
  clip: ClipWindow | null;
  prompt: string;
  systemInstruction: string;
  responseFormat?: {
    type: "text";
    mime_type: "application/json";
    schema: Record<string, unknown>;
  };
}): Promise<{ text: string; source: "video" | "lesson_context" }> {
  const { ai, youtubeVideoId, clip, prompt, systemInstruction, responseFormat } = params;

  // 1. Prefer grounded clipped YouTube video segment via fast Gemini 3.5 Flash-Lite
  if (youtubeVideoId && YOUTUBE_VIDEO_ID_REGEX.test(youtubeVideoId) && clip) {
    try {
      const interaction = await ai.interactions.create(
        {
          model: "gemini-3.5-flash-lite",
          generation_config: { thinking_level: "minimal" },
          system_instruction: systemInstruction,
          input: [
            {
              type: "text",
              text: `${prompt}\n\nAnalyze the attached video clip (${clip.startOffset} to ${clip.endOffset}) carefully and base your answer/questions directly on what is taught or shown in this lesson.`,
            },
            {
              type: "video",
              uri: `https://www.youtube.com/watch?v=${youtubeVideoId}`,
              processing: {
                type: "static",
                start_offset: clip.startOffset,
                end_offset: clip.endOffset,
              },
            },
          ],
          ...(responseFormat ? { response_format: responseFormat } : {}),
        },
        {
          timeout_ms: 14_000,
          retries: { strategy: "none" },
        }
      );

      if (interaction.output_text?.trim()) {
        return { text: interaction.output_text, source: "video" };
      }
    } catch (err) {
      console.warn("Clipped YouTube video interaction failed, falling back to lesson context:", err);
    }
  }

  // 2. Fallback to text/metadata-grounded Gemini Interactions (Flash-Lite -> 4 Hydrogen)
  const textCandidates: Array<{ model: string; thinking: "minimal" | "low"; timeoutMs: number }> = [
    { model: "gemini-3.5-flash-lite", thinking: "minimal", timeoutMs: 12_000 },
    { model: "gemini-4-hydrogen", thinking: "low", timeoutMs: 25_000 },
  ];

  let lastErr: unknown = null;
  for (const candidate of textCandidates) {
    try {
      const interaction = await ai.interactions.create(
        {
          model: candidate.model,
          generation_config: { thinking_level: candidate.thinking },
          system_instruction: systemInstruction,
          input: prompt,
          ...(responseFormat ? { response_format: responseFormat } : {}),
        },
        {
          timeout_ms: candidate.timeoutMs,
          retries: { strategy: "none" },
        }
      );

      if (interaction.output_text?.trim()) {
        return { text: interaction.output_text, source: "lesson_context" };
      }
    } catch (err) {
      lastErr = err;
      console.warn(`Gemini model ${candidate.model} failed:`, err);
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error("All Gemini models failed.");
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "UNAUTHORIZED", message: "Please log in to use AI Study Assist." },
        { status: 401 }
      );
    }

    // 1. Production Rate Limiting (10 requests per minute per user, 15 per IP)
    const clientIp = getClientIp(req);
    const [userLimit, ipLimit] = await Promise.all([
      checkRateLimit(`ai:user:${user.id}`, 10, 60),
      checkRateLimit(`ai:ip:${clientIp}`, 15, 60),
    ]);

    if (!userLimit.success || !ipLimit.success) {
      const retryAfter = Math.max(userLimit.reset, ipLimit.reset) - Math.floor(Date.now() / 1000);
      return NextResponse.json(
        {
          error: "TOO_MANY_REQUESTS",
          message: "You have exceeded the AI request limit. Please wait a moment before asking again.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(Math.max(1, retryAfter)),
            "X-RateLimit-Limit": String(userLimit.limit),
            "X-RateLimit-Remaining": String(userLimit.remaining),
            "X-RateLimit-Reset": String(userLimit.reset),
          },
        }
      );
    }

    // 2. Strict Payload Validation with Zod
    const rawBody = await req.json().catch(() => null);
    const parsedResult = aiStudyAssistSchema.safeParse(rawBody);

    if (!parsedResult.success) {
      return NextResponse.json(
        {
          error: "VALIDATION_ERROR",
          message: parsedResult.error.issues[0]?.message || "Invalid request payload.",
        },
        { status: 400 }
      );
    }

    const {
      action,
      videoId,
      youtubeVideoId: passedYoutubeId,
      courseTitle,
      videoTitle: passedTitle,
      description: passedDescription,
      currentTimestamp,
      question: userQuestion = "",
      avoidQuestions = [],
      apiKey: clientKey,
    } = parsedResult.data;

    const geminiKey = (
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_AI_API_KEY ||
      process.env.GOOGLE_API_KEY ||
      clientKey ||
      ""
    ).trim();

    if (!geminiKey) {
      return NextResponse.json(
        {
          error: "AI_NOT_CONFIGURED",
          message: "Gemini AI key is not configured on the server.",
        },
        { status: 503 }
      );
    }

    // 3. Resolve authoritative video metadata from database when videoId is available
    let resolvedYoutubeId = passedYoutubeId;
    let resolvedTitle = passedTitle;
    let durationSeconds = 0;

    if (videoId && UUID_REGEX.test(videoId)) {
      const { data: videoRow } = await supabase
        .from("videos")
        .select("youtube_video_id, title, duration_seconds")
        .eq("id", videoId)
        .maybeSingle();

      if (videoRow) {
        if (!resolvedYoutubeId && videoRow.youtube_video_id) {
          resolvedYoutubeId = videoRow.youtube_video_id;
        }
        if (videoRow.title && (!resolvedTitle || resolvedTitle === "Lesson Topic")) {
          resolvedTitle = videoRow.title;
        }
        durationSeconds = videoRow.duration_seconds ?? 0;
      }
    }

    let resolvedDescription = passedDescription;
    if (!resolvedDescription && resolvedYoutubeId && YOUTUBE_VIDEO_ID_REGEX.test(resolvedYoutubeId)) {
      resolvedDescription = await fetchVideoDescription(resolvedYoutubeId);
    }

    const timeStr = formatTime(currentTimestamp);
    const clip = computeClipWindow(currentTimestamp, durationSeconds, action);
    const lessonContext = buildLessonContextBlock({
      title: resolvedTitle,
      courseTitle,
      description: resolvedDescription,
      timeStr,
    });

    const ai = new GoogleGenAI({ apiKey: geminiKey });

    // Action 1: Ask AI Tutor a doubt
    if (action === "ask") {
      if (!userQuestion) {
        return NextResponse.json(
          { error: "VALIDATION_ERROR", message: "Please enter a question to ask the AI Tutor." },
          { status: 400 }
        );
      }

      const askPrompt = `${lessonContext}

Student's Question:
"${userQuestion}"

Instructions:
- Answer specifically about the actual subject taught in this lesson (never give generic software advice unless the lesson itself is about programming).
- Provide a clear direct answer, one concrete example grounded in the subject, and one actionable study tip.
- If the video clip is attached, reference what is explained around ${timeStr}.
- Keep prose clean and easy to read (numbered points 1., 2., 3. when helpful; fenced code blocks only when demonstrating real code).`;

      const { text, source } = await createGeminiTextOrJson({
        ai,
        youtubeVideoId: resolvedYoutubeId,
        clip,
        prompt: askPrompt,
        systemInstruction:
          "You are a sharp, encouraging AI Study Tutor inside Watchlify. Adapt accurately to any subject (economics, science, engineering, coding, humanities, or competitive exams) based on the student's actual lesson.",
      });

      return NextResponse.json({
        answer: cleanAiProsePreservingCode(text),
        timeStr,
        source,
      });
    }

    // Action 2: Generate Structured Summary & Real Concept Quiz
    const avoidClause =
      avoidQuestions.length > 0
        ? `\nDo NOT repeat or closely rephrase these previously generated questions:\n${avoidQuestions
            .map((q) => `- ${q}`)
            .join("\n")}\n`
        : "";

    const studyPrompt = `${lessonContext}
${avoidClause}
Task:
1. Write 3 crisp summary bullets explaining the core concepts actually taught in this lesson (adapt completely to the lesson's real domain — e.g. business/economics, physics, coding, exam prep, math, or design).
2. Create 3 conceptual Multiple Choice Practice Questions (MCQs) that directly test understanding of this specific lesson.

Quality rules:
- Each MCQ must test real comprehension or problem-solving from this lesson's topic, NEVER generic meta-questions about "watching tutorials" or unrelated programming jargon.
- Every MCQ must have exactly 4 plausible, distinct options with only 1 clearly correct answer (0-indexed integer: 0, 1, 2, or 3).
- Spread the correct answer positions naturally across 0, 1, 2, and 3 (do not always make index 0 or 1 correct).
- Include a clear 1-2 sentence explanation for why the correct option is right.`;

    const { text: rawJson, source } = await createGeminiTextOrJson({
      ai,
      youtubeVideoId: resolvedYoutubeId,
      clip,
      prompt: studyPrompt,
      systemInstruction:
        "You are an expert curriculum assessment designer and AI tutor. Always produce accurate, subject-specific questions grounded directly in the actual lesson.",
      responseFormat: {
        type: "text",
        mime_type: "application/json",
        schema: STUDY_ASSIST_RESPONSE_SCHEMA,
      },
    });

    const parsedJson = extractJsonPayload(rawJson);
    const validatedOutput = studyAssistOutputSchema.safeParse(parsedJson);

    if (!validatedOutput.success) {
      throw new Error(
        `AI returned malformed study quiz structure: ${validatedOutput.error.issues[0]?.message || "invalid schema"}`
      );
    }

    const summaryBullets = validatedOutput.data.summaryBullets.slice(0, 4).map(cleanBullet);
    const mcqs: StudyAssistMcq[] = validatedOutput.data.mcqs.slice(0, 4).map((q, idx) => ({
      id: idx + 1,
      question: q.question,
      options: q.options,
      correct: q.correct,
      explanation: q.explanation,
    }));

    const markdown = [
      `### Key Takeaways (${resolvedTitle})`,
      ...summaryBullets.map((b) => `- ${b}`),
      "",
      `*Generated at ${timeStr} via Watchlify AI.*`,
    ].join("\n");

    return NextResponse.json({
      title: resolvedTitle,
      summaryBullets,
      mcqs,
      markdown,
      source,
      timeStr,
    } satisfies StudyAssistResponse);
  } catch (err: unknown) {
    console.error("AI Study Assist Route Error:", err);
    const message =
      err instanceof Error && err.message
        ? err.message
        : "Gemini AI could not generate study material right now.";
    return NextResponse.json(
      {
        error: "AI_UNAVAILABLE",
        message,
      },
      { status: 502 }
    );
  }
}
