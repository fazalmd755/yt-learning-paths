import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { extractJsonPayload } from "@/lib/ai-utils";
import { aiPlannerSchema, HH_MM_REGEX, ISO_DATE_REGEX, sanitizeString } from "@/lib/validations/api";

export const maxDuration = 60;

export interface ExistingPlannerTask {
  id: string;
  title: string;
  details: string;
  subject: string;
  task_date: string;
  start_time: string | null;
  is_completed: boolean;
}

export type PlannedOperation =
  | {
      id: string;
      action: "create";
      title: string;
      subject: string;
      details: string;
      task_date: string;
      start_time: string | null;
    }
  | {
      id: string;
      action: "update";
      taskId: string;
      existing: ExistingPlannerTask;
      title?: string;
      subject?: string;
      details?: string;
      task_date?: string;
      start_time?: string | null;
      is_completed?: boolean;
    }
  | {
      id: string;
      action: "delete";
      taskId: string;
      existing: ExistingPlannerTask;
    };

export interface AiPlannerResponse {
  reply: string;
  operations: PlannedOperation[];
}

const rawOperationSchema = z.object({
  action: z.enum(["create", "update", "delete"]),
  taskId: z.string().optional(),
  title: z.string().optional(),
  subject: z.string().optional(),
  details: z.string().optional(),
  task_date: z.string().optional(),
  start_time: z.string().nullable().optional(),
  is_completed: z.boolean().optional(),
});

const rawAiPlannerOutputSchema = z.object({
  reply: z.string().trim().min(1).max(600),
  operations: z.array(rawOperationSchema).max(40),
});

const PLANNER_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    reply: {
      type: "string",
      description:
        "Brief, helpful explanation summarizing the planned schedule, edits, or removals (match the student's language: Hinglish or English).",
    },
    operations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          action: {
            type: "string",
            enum: ["create", "update", "delete"],
          },
          taskId: {
            type: "string",
            description: "Required exact UUID from Existing Tasks when action is update or delete.",
          },
          title: {
            type: "string",
            description: "Concise study task title (1-160 chars). Required for create.",
          },
          subject: {
            type: "string",
            description: "Subject or topic tag (max 80 chars), e.g. OS, DBMS, Chemistry.",
          },
          details: {
            type: "string",
            description: "Actionable study focus or chapters/subtopics (max 500 chars).",
          },
          task_date: {
            type: "string",
            description: "YYYY-MM-DD date string.",
          },
          start_time: {
            type: ["string", "null"],
            description: "24-hour HH:MM time (e.g. '09:00', '18:30') or null.",
          },
          is_completed: {
            type: "boolean",
            description: "Optional completion status toggle for update operations.",
          },
        },
        required: ["action"],
      },
    },
  },
  required: ["reply", "operations"],
};

function addDaysIso(baseIso: string, delta: number): string {
  const d = new Date(`${baseIso}T12:00:00`);
  d.setDate(d.getDate() + delta);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function buildCalendarLookup(today: string): string {
  const fmt = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" });
  const lines: string[] = [];
  for (let offset = -7; offset <= 45; offset++) {
    const iso = addDaysIso(today, offset);
    const label = fmt.format(new Date(`${iso}T12:00:00`));
    const tag = offset === 0 ? " [TODAY]" : offset === 1 ? " [TOMORROW]" : offset === -1 ? " [YESTERDAY]" : "";
    lines.push(`${iso} = ${label}${tag}`);
  }
  return lines.join("\n");
}

function normalizeStartTime(val: string | null | undefined): string | null | undefined {
  if (val === undefined) return undefined;
  if (val === null) return null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  const hhmm = trimmed.slice(0, 5);
  return HH_MM_REGEX.test(hhmm) ? hhmm : null;
}

function isValidIsoDate(val: string | undefined): val is string {
  if (!val || !ISO_DATE_REGEX.test(val)) return false;
  const parsed = new Date(`${val}T12:00:00`);
  return !Number.isNaN(parsed.getTime());
}

async function generatePlannerJson(ai: GoogleGenAI, prompt: string, systemInstruction: string): Promise<string> {
  const candidates: Array<{ model: string; thinking: "minimal" | "low"; timeoutMs: number }> = [
    { model: "gemini-helium", thinking: "low", timeoutMs: 20_000 },
    { model: "gemini-3.5-flash-lite", thinking: "minimal", timeoutMs: 14_000 },
  ];

  let lastErr: unknown = null;
  for (const candidate of candidates) {
    try {
      const interaction = await ai.interactions.create(
        {
          model: candidate.model,
          generation_config: { thinking_level: candidate.thinking },
          system_instruction: systemInstruction,
          input: prompt,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: PLANNER_RESPONSE_SCHEMA,
          },
        },
        {
          timeout_ms: candidate.timeoutMs,
          retries: { strategy: "none" },
        }
      );

      if (interaction.output_text?.trim()) {
        return interaction.output_text;
      }
    } catch (err) {
      lastErr = err;
      console.warn(`Planner AI model ${candidate.model} failed:`, err);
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
        { error: "UNAUTHORIZED", message: "Please log in to use the AI Study Planner." },
        { status: 401 }
      );
    }

    const clientIp = getClientIp(req);
    const [userLimit, ipLimit] = await Promise.all([
      checkRateLimit(`ai-planner:user:${user.id}`, 12, 60),
      checkRateLimit(`ai-planner:ip:${clientIp}`, 20, 60),
    ]);

    if (!userLimit.success || !ipLimit.success) {
      const retryAfter = Math.max(userLimit.reset, ipLimit.reset) - Math.floor(Date.now() / 1000);
      return NextResponse.json(
        {
          error: "TOO_MANY_REQUESTS",
          message: "Too many AI planner requests. Please wait a moment before trying again.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(Math.max(1, retryAfter)),
          },
        }
      );
    }

    const rawBody = await req.json().catch(() => null);
    const parsedInput = aiPlannerSchema.safeParse(rawBody);
    if (!parsedInput.success) {
      return NextResponse.json(
        {
          error: "VALIDATION_ERROR",
          message: parsedInput.error.issues[0]?.message || "Invalid planner request.",
        },
        { status: 400 }
      );
    }

    const geminiKey = (
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_AI_API_KEY ||
      process.env.GOOGLE_API_KEY ||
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

    const { instruction, today, selectedDate, courses } = parsedInput.data;
    const rangeStart = addDaysIso(today, -14);
    const rangeEnd = addDaysIso(today, 90);

    const { data: dbTasks, error: dbErr } = await supabase
      .from("study_tasks")
      .select("id, title, details, subject, task_date, start_time, is_completed")
      .eq("user_id", user.id)
      .gte("task_date", rangeStart)
      .lte("task_date", rangeEnd)
      .order("task_date", { ascending: true })
      .order("start_time", { ascending: true })
      .limit(150);

    if (dbErr) {
      return NextResponse.json(
        { error: "DB_ERROR", message: `Failed to load study tasks: ${dbErr.message}` },
        { status: 500 }
      );
    }

    const existingTasks: ExistingPlannerTask[] = (dbTasks ?? []).map((t) => ({
      id: t.id,
      title: t.title,
      details: t.details ?? "",
      subject: t.subject ?? "",
      task_date: t.task_date,
      start_time: t.start_time ? String(t.start_time).slice(0, 5) : null,
      is_completed: Boolean(t.is_completed),
    }));

    const taskById = new Map(existingTasks.map((t) => [t.id, t]));
    const calendarLookup = buildCalendarLookup(today);

    const existingSummary =
      existingTasks.length === 0
        ? "None yet."
        : existingTasks
            .map(
              (t) =>
                `- id="${t.id}" | date=${t.task_date} | time=${t.start_time ?? "unscheduled"} | done=${t.is_completed} | subject="${t.subject}" | title="${t.title}"${t.details ? ` | notes="${t.details}"` : ""}`
            )
            .join("\n");

    const coursesSummary =
      courses.length === 0
        ? "None enrolled."
        : courses
            .map((c) => `- "${c.title}" (${c.completedVideos}/${c.totalVideos} lessons done)`)
            .join("\n");

    const systemInstruction = [
      "You are Watchlify's AI Study Planner Assistant.",
      "Convert natural-language student instructions (English or Hinglish) into structured planner operations: create, update, or delete.",
      "Strict Rules:",
      "1. Use ONLY exact YYYY-MM-DD dates from the Calendar Reference (or valid sequential dates relative to it). When a student mentions a day of month like '7 se' or 'on the 7th', pick the next upcoming occurrence after TODAY.",
      "2. When updating or deleting existing tasks, ALWAYS use the exact `taskId` UUID from Existing Tasks. Never invent a taskId.",
      "3. For multi-day exam prep (e.g. 'exam starts on 7th, study 3 subjects'), create balanced, realistic daily study blocks between TODAY/TOMORROW and the day before the exam (or through exam prep dates), rotating subjects evenly with concise practical topics/revision sessions, 1 to 3 focused sessions per day, reasonable 24-hour times like 09:00, 15:00, 19:30 unless the user specifies exact times.",
      "4. Keep total operations realistic (<= 30 tasks in one plan). Do not overwrite or delete existing tasks unless the user asks to edit, reschedule, clear, or remove them.",
      "5. For update operations, only include fields that actually need to change alongside action='update' and taskId.",
      "6. Match the student's tone and language cleanly in `reply` (Hinglish if they used Hinglish/Hindi, English otherwise).",
    ].join("\n");

    const userPrompt = `Today's Date: ${today}
Currently Selected Calendar Day in UI: ${selectedDate}

Calendar Reference (use this exact date mapping):
${calendarLookup}

Student's Enrolled Courses:
${coursesSummary}

Existing Planner Tasks (${existingTasks.length}):
${existingSummary}

Student Request:
"${instruction}"`;

    const ai = new GoogleGenAI({ apiKey: geminiKey });
    const rawJsonText = await generatePlannerJson(ai, userPrompt, systemInstruction);
    const parsedJson = extractJsonPayload(rawJsonText);
    const validated = rawAiPlannerOutputSchema.safeParse(parsedJson);

    if (!validated.success) {
      throw new Error(
        `AI returned invalid planner plan: ${validated.error.issues[0]?.message || "schema mismatch"}`
      );
    }

    const operations: PlannedOperation[] = [];
    const seenIds = new Set<string>();

    for (let i = 0; i < validated.data.operations.length; i++) {
      const op = validated.data.operations[i];

      if (op.action === "create") {
        const cleanTitle = sanitizeString(op.title ?? "").slice(0, 160);
        if (!cleanTitle) continue;
        const cleanSubject = sanitizeString(op.subject ?? "").slice(0, 80);
        const cleanDetails = sanitizeString(op.details ?? "").slice(0, 500);
        const taskDate = isValidIsoDate(op.task_date) ? op.task_date : selectedDate;
        const startTime = normalizeStartTime(op.start_time) ?? null;

        operations.push({
          id: `op-create-${i}`,
          action: "create",
          title: cleanTitle,
          subject: cleanSubject,
          details: cleanDetails,
          task_date: taskDate,
          start_time: startTime,
        });
      } else if (op.action === "update" && op.taskId) {
        const existing = taskById.get(op.taskId);
        if (!existing) continue;

        const dedupeKey = `update:${existing.id}`;
        if (seenIds.has(dedupeKey)) continue;

        const updateOp: PlannedOperation = {
          id: `op-update-${i}`,
          action: "update",
          taskId: existing.id,
          existing,
        };

        const cleanTitle = op.title !== undefined ? sanitizeString(op.title).slice(0, 160) : undefined;
        if (cleanTitle) updateOp.title = cleanTitle;

        if (op.subject !== undefined) {
          updateOp.subject = sanitizeString(op.subject).slice(0, 80);
        }
        if (op.details !== undefined) {
          updateOp.details = sanitizeString(op.details).slice(0, 500);
        }
        if (isValidIsoDate(op.task_date)) {
          updateOp.task_date = op.task_date;
        }
        const normalizedTime = normalizeStartTime(op.start_time);
        if (normalizedTime !== undefined) {
          updateOp.start_time = normalizedTime;
        }
        if (typeof op.is_completed === "boolean") {
          updateOp.is_completed = op.is_completed;
        }

        const hasChanges =
          updateOp.title !== undefined ||
          updateOp.subject !== undefined ||
          updateOp.details !== undefined ||
          updateOp.task_date !== undefined ||
          updateOp.start_time !== undefined ||
          updateOp.is_completed !== undefined;

        if (hasChanges) {
          seenIds.add(dedupeKey);
          operations.push(updateOp);
        }
      } else if (op.action === "delete" && op.taskId) {
        const existing = taskById.get(op.taskId);
        if (!existing) continue;
        const dedupeKey = `delete:${existing.id}`;
        if (seenIds.has(dedupeKey)) continue;
        seenIds.add(dedupeKey);

        operations.push({
          id: `op-delete-${i}`,
          action: "delete",
          taskId: existing.id,
          existing,
        });
      }
    }

    return NextResponse.json({
      reply: sanitizeString(validated.data.reply),
      operations,
    } satisfies AiPlannerResponse);
  } catch (err: unknown) {
    console.error("AI Study Planner Route Error:", err);
    const message =
      err instanceof Error && err.message
        ? err.message
        : "Gemini AI could not build the planner update right now.";
    return NextResponse.json({ error: "AI_UNAVAILABLE", message }, { status: 502 });
  }
}
