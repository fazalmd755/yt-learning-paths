"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { SparklesIcon, CheckCircleIcon, CheckIcon, ArrowRightIcon } from "./Icons";
import { createClient } from "@/lib/supabase/client";

interface Props {
  videoId: string;
  youtubeVideoId?: string;
  courseTitle?: string;
  videoTitle: string;
  description: string;
  userId?: string;
  onNoteAdded?: () => void;
  initialTab?: "summary" | "quiz" | "ask";
  isPanelActive?: boolean;
  subTabRequest?: {
    tab: "ask" | "summary" | "quiz";
    seq: number;
  };
}

interface MCQ {
  id: number;
  question: string;
  options: string[];
  correct: number;
  explanation: string;
}

interface AiChatMessage {
  id: string;
  question: string;
  answer: string;
  timeStr: string;
  source?: string;
}

function formatCleanText(raw: string): string {
  if (!raw) return "";
  return raw
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/^[-*_]{3,}\s*$/gm, "")
    .replace(/\*\*([^*\n]+)\*\*/g, "$1")
    .replace(/^[-–—]\s*/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function renderFormattedParagraph(text: string, pKey: number) {
  const clean = formatCleanText(text);
  if (!clean) return null;

  const lines = clean.split("\n");

  return (
    <div key={pKey} className="space-y-1.5">
      {lines.map((line, lIdx) => {
        let trimmed = line.trim();
        if (!trimmed) return null;

        const isBullet =
          trimmed.startsWith("•") || trimmed.startsWith("-") || trimmed.startsWith("*");
        trimmed = trimmed.replace(/^[•\-*–—\s]+/, "").trim();

        if (!trimmed) return null;

        const parts = trimmed.split(/(`.*?`)/g);

        const renderedLine = parts.map((part, partIdx) => {
          if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
            return (
              <code
                key={partIdx}
                className="rounded bg-neutral-100 dark:bg-zinc-800/90 px-1.5 py-0.5 font-mono text-[11px] text-emerald-800 dark:text-emerald-300 border border-neutral-200 dark:border-white/5"
              >
                {part.slice(1, -1)}
              </code>
            );
          }
          return part;
        });

        if (isBullet) {
          return (
            <div key={lIdx} className="flex items-start gap-2 pt-0.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600 dark:bg-emerald-400" />
              <p className="flex-1 text-xs text-neutral-700 dark:text-zinc-300 leading-relaxed">
                {renderedLine}
              </p>
            </div>
          );
        }

        return (
          <p key={lIdx} className="text-xs text-neutral-700 dark:text-zinc-300 leading-relaxed">
            {renderedLine}
          </p>
        );
      })}
    </div>
  );
}

function CleanAiMessageView({ text }: { text: string }) {
  const codeBlockRegex = /```([a-zA-Z]*)\n?([\s\S]*?)```/g;
  const blocks: Array<{ type: "code" | "text"; content: string; lang?: string }> = [];
  let lastIndex = 0;
  let match;

  while ((match = codeBlockRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      blocks.push({ type: "text", content: text.substring(lastIndex, match.index) });
    }
    blocks.push({ type: "code", content: match[2], lang: match[1] });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    blocks.push({ type: "text", content: text.substring(lastIndex) });
  }

  return (
    <div className="space-y-2.5">
      {blocks.map((block, idx) => {
        if (block.type === "code") {
          return (
            <div key={idx} className="overflow-hidden rounded-lg border border-white/10 bg-zinc-950">
              {block.lang && (
                <div className="border-b border-white/5 bg-zinc-900/60 px-3 py-1 text-[10px] font-mono text-zinc-400">
                  {block.lang}
                </div>
              )}
              <pre className="p-3 font-mono text-[11px] text-emerald-300 overflow-x-auto leading-relaxed">
                <code>{block.content.trim()}</code>
              </pre>
            </div>
          );
        }

        const paragraphs = block.content.split(/\n\s*\n/);
        return paragraphs.map((para, pIdx) => renderFormattedParagraph(para, idx * 100 + pIdx));
      })}
    </div>
  );
}

function QuizLoadingSkeleton({ label }: { label: string }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-300">
        <SparklesIcon size={14} className="animate-spin text-emerald-500 shrink-0" />
        <span className="font-medium">{label}</span>
      </div>

      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="rounded-xl border border-neutral-200/70 dark:border-white/[0.07] p-3.5 space-y-2.5 animate-pulse"
        >
          <div className="h-3.5 w-4/5 rounded bg-neutral-200 dark:bg-white/10" />
          <div className="space-y-2 pt-1">
            <div className="h-8 rounded-lg bg-neutral-100 dark:bg-white/[0.04]" />
            <div className="h-8 rounded-lg bg-neutral-100 dark:bg-white/[0.04]" />
            <div className="h-8 rounded-lg bg-neutral-100 dark:bg-white/[0.04]" />
            <div className="h-8 rounded-lg bg-neutral-100 dark:bg-white/[0.04]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AiStudyAssist({
  videoId,
  youtubeVideoId,
  courseTitle,
  videoTitle,
  description,
  userId,
  onNoteAdded,
  initialTab = "ask",
  isPanelActive = true,
  subTabRequest,
}: Props) {
  const [activeTab, setActiveTab] = useState<"summary" | "quiz" | "ask">(initialTab);
  const [loading, setLoading] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sourceMeta, setSourceMeta] = useState<{ source?: string; timeStr?: string } | null>(null);

  const [summaryBullets, setSummaryBullets] = useState<string[]>([]);
  const [mcqs, setMcqs] = useState<MCQ[]>([]);

  // Quiz state
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [showResults, setShowResults] = useState(false);

  // Ask AI Tutor state
  const [userQuestion, setUserQuestion] = useState("");
  const [askingAi, setAskingAi] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<AiChatMessage[]>([]);

  // Note save state
  const [savingNote, setSavingNote] = useState(false);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);

  const inFlightGenRef = useRef(false);
  const inFlightAskRef = useRef(false);
  const lastGeneratedSecondsRef = useRef<number>(0);
  const lastAppliedSeqRef = useRef<number>(0);
  const mcqsRef = useRef<MCQ[]>([]);
  mcqsRef.current = mcqs;

  const getPlayerCurrentSeconds = (): number => {
    try {
      const getTime =
        (window as any).__watchlifyGetCurrentTime ||
        (window as any).__watchifyGetCurrentTime;
      return getTime ? Math.max(0, Math.floor(getTime())) : 0;
    } catch {
      return 0;
    }
  };

  // Sync top-level tab clicks cleanly without clobbering event-driven transitions
  useEffect(() => {
    if (!subTabRequest || subTabRequest.seq === lastAppliedSeqRef.current) return;
    lastAppliedSeqRef.current = subTabRequest.seq;
    setActiveTab(subTabRequest.tab);
  }, [subTabRequest]);

  // Generate dynamic AI Summary & Quiz (never returns fake hardcoded questions)
  const handleGenerate = useCallback(
    async (forceRegenerate = false) => {
      if (inFlightGenRef.current) return;
      inFlightGenRef.current = true;
      setLoading(true);
      setErrorMessage(null);
      setSaveSuccessMessage(null);

      const currentSeconds = getPlayerCurrentSeconds();
      const avoidQuestions = forceRegenerate
        ? mcqsRef.current.map((q) => q.question).slice(-9)
        : [];

      try {
        const res = await fetch("/api/ai/study-assist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "study_assist",
            videoId,
            youtubeVideoId,
            courseTitle,
            videoTitle,
            description,
            currentTimestamp: currentSeconds,
            ...(avoidQuestions.length > 0 ? { avoidQuestions } : {}),
          }),
        });

        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          setErrorMessage(
            data?.message || data?.error || "Could not generate AI quiz right now. Please try again."
          );
          return;
        }

        if (!Array.isArray(data.mcqs) || data.mcqs.length === 0) {
          setErrorMessage("Gemini AI did not return quiz questions for this request. Please retry.");
          return;
        }

        if (Array.isArray(data.summaryBullets) && data.summaryBullets.length > 0) {
          const sanitizedBullets = data.summaryBullets.map((b: string) =>
            b.replace(/^[•\-*–—\s]+/, "").replace(/\*\*/g, "").replace(/^#{1,6}\s*/, "").trim()
          );
          setSummaryBullets(sanitizedBullets);
        }

        setMcqs(data.mcqs);
        setSelectedAnswers({});
        setShowResults(false);
        setSourceMeta({ source: data.source, timeStr: data.timeStr });
        lastGeneratedSecondsRef.current = currentSeconds;
        setHasGenerated(true);
      } catch (err: unknown) {
        console.error("AI Assist generation error:", err);
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Network error while contacting Gemini AI. Please retry."
        );
      } finally {
        inFlightGenRef.current = false;
        setLoading(false);
      }
    },
    [videoId, youtubeVideoId, courseTitle, videoTitle, description]
  );

  // Auto-generate when Quiz or Summary opens for the first time on this video
  useEffect(() => {
    if (!isPanelActive) return;
    if ((activeTab === "quiz" || activeTab === "summary") && !hasGenerated && !loading && !errorMessage) {
      void handleGenerate(false);
    }
  }, [isPanelActive, activeTab, hasGenerated, loading, errorMessage, handleGenerate]);

  // Ask AI Tutor a doubt
  const handleAskDoubt = useCallback(
    async (questionToAsk?: string) => {
      const q = (questionToAsk ?? userQuestion).trim();
      if (!q || inFlightAskRef.current) return;

      inFlightAskRef.current = true;
      setAskingAi(true);
      setAskError(null);
      const currentSeconds = getPlayerCurrentSeconds();

      try {
        const res = await fetch("/api/ai/study-assist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "ask",
            question: q,
            videoId,
            youtubeVideoId,
            courseTitle,
            videoTitle,
            description,
            currentTimestamp: currentSeconds,
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setAskError(
            data?.message || data?.error || "Could not get an answer from Gemini AI. Please retry."
          );
          return;
        }

        const mins = Math.floor(currentSeconds / 60);
        const secs = currentSeconds % 60;
        const timeStr =
          data.timeStr || `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

        const newMsg: AiChatMessage = {
          id: `${Date.now()}`,
          question: q,
          answer: data.answer || "No response received. Please try again.",
          timeStr,
          source: data.source,
        };

        setChatMessages((prev) => [newMsg, ...prev]);
        setUserQuestion("");
      } catch (err: unknown) {
        console.error("Ask AI Error:", err);
        setAskError(
          err instanceof Error ? err.message : "Network error contacting Gemini AI. Please retry."
        );
      } finally {
        inFlightAskRef.current = false;
        setAskingAi(false);
      }
    },
    [userQuestion, videoId, youtubeVideoId, courseTitle, videoTitle, description]
  );

  // Listen for global watchlify-open-ai-tutor triggers (Player quick bar / Completion / VideoNotes)
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = ((e as CustomEvent).detail || {}) as {
        subTab?: "summary" | "quiz" | "ask";
        action?: "quiz" | "ask" | "summary";
        question?: string;
      };

      if (detail.subTab && ["summary", "quiz", "ask"].includes(detail.subTab)) {
        setActiveTab(detail.subTab);
      }

      if (detail.action === "quiz") {
        setActiveTab("quiz");
        const nowSec = getPlayerCurrentSeconds();
        const movedFarAhead =
          hasGenerated && Math.abs(nowSec - lastGeneratedSecondsRef.current) >= 45;
        if (!hasGenerated || movedFarAhead || errorMessage) {
          void handleGenerate(movedFarAhead);
        }
      } else if (detail.action === "ask" || detail.question) {
        setActiveTab("ask");
        if (detail.question) {
          setUserQuestion(detail.question);
          void handleAskDoubt(detail.question);
        }
      } else if (detail.action === "summary") {
        setActiveTab("summary");
        if (!hasGenerated || errorMessage) {
          void handleGenerate(false);
        }
      }
    };

    window.addEventListener("watchlify-open-ai-tutor", handler);
    return () => window.removeEventListener("watchlify-open-ai-tutor", handler);
  }, [hasGenerated, errorMessage, handleGenerate, handleAskDoubt]);

  // 1-Click Save to Timestamped Notes
  const handleSaveToNotes = async (
    type: "summary" | "quiz" | "chat",
    chatItem?: AiChatMessage
  ) => {
    if (!userId) {
      setSaveSuccessMessage("Sign in with Google to save notes!");
      setTimeout(() => setSaveSuccessMessage(null), 3000);
      return;
    }

    setSavingNote(true);
    setSaveSuccessMessage(null);

    try {
      const currentSeconds = getPlayerCurrentSeconds();
      const mins = Math.floor(currentSeconds / 60);
      const secs = currentSeconds % 60;
      const timeStr = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

      let content = "";
      if (type === "summary") {
        content = [
          `💡 **AI Core Takeaways (${timeStr})**`,
          ...summaryBullets.map((b) => `• ${b}`),
        ].join("\n");
      } else if (type === "quiz") {
        content = [
          `📝 **AI Practice Quiz (${timeStr})**`,
          ...mcqs.map(
            (m, idx) =>
              `${idx + 1}. ${m.question}\n   *Answer:* ${m.options[m.correct]}\n   *Why:* ${m.explanation}`
          ),
        ].join("\n\n");
      } else if (type === "chat" && chatItem) {
        content = [
          `💬 **Q&A with AI Tutor (${chatItem.timeStr})**`,
          `**Q:** ${chatItem.question}`,
          "",
          `**A:** ${formatCleanText(chatItem.answer)}`,
        ].join("\n");
      }

      const supabase = createClient();
      const { error } = await supabase.from("video_notes").insert({
        user_id: userId,
        video_id: videoId,
        timestamp_seconds: currentSeconds,
        content: content.slice(0, 4900),
      });

      if (error) throw error;

      setSaveSuccessMessage(`Saved to notes at ${timeStr}`);
      onNoteAdded?.();
      setTimeout(() => setSaveSuccessMessage(null), 3500);
    } catch (err: any) {
      console.error("Failed to save note:", err);
      setSaveSuccessMessage(err.message || "Failed to save note.");
      setTimeout(() => setSaveSuccessMessage(null), 3500);
    } finally {
      setSavingNote(false);
    }
  };

  const handleSelectOption = (questionId: number, optionIdx: number) => {
    if (showResults) return;
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
  };

  const correctCount = mcqs.filter((q) => selectedAnswers[q.id] === q.correct).length;
  const sourceBadgeText =
    sourceMeta?.source === "video"
      ? `Gemini AI · From video segment @${sourceMeta.timeStr || "00:00"}`
      : `Gemini AI · Lesson topic @${sourceMeta?.timeStr || "00:00"}`;

  return (
    <div className="flex flex-col flex-1 min-h-0 h-full bg-white dark:bg-[#141b18]">
      {/* SyncStudy-Style Panel Sub-Header */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-neutral-200/70 dark:border-white/10 bg-white/80 dark:bg-[#141b18]/80 backdrop-blur-xl">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-6 h-6 rounded-md bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center shrink-0">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-emerald-600 dark:text-emerald-400"
            >
              <path d="M12 8V4H8" />
              <rect width="16" height="12" x="4" y="8" rx="2" />
              <path d="M2 14h2" />
              <path d="M20 14h2" />
              <path d="M15 13v2" />
              <path d="M9 13v2" />
            </svg>
          </div>
          <span className="text-sm font-semibold text-neutral-900 dark:text-zinc-100 tracking-tight truncate">
            Study Assistant
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {saveSuccessMessage && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
              <CheckIcon size={12} />
              {saveSuccessMessage}
            </span>
          )}
          <div className="flex items-center rounded-lg bg-neutral-100 dark:bg-white/[0.06] p-0.5 text-[11px] font-semibold border border-neutral-200/60 dark:border-white/10">
            <button
              type="button"
              onClick={() => setActiveTab("ask")}
              className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                activeTab === "ask"
                  ? "bg-white dark:bg-[#1e2823] text-neutral-900 dark:text-white shadow-2xs"
                  : "text-neutral-500 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-zinc-200"
              }`}
            >
              Chat
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("summary")}
              className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                activeTab === "summary"
                  ? "bg-white dark:bg-[#1e2823] text-neutral-900 dark:text-white shadow-2xs"
                  : "text-neutral-500 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-zinc-200"
              }`}
            >
              Summary
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("quiz")}
              className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                activeTab === "quiz"
                  ? "bg-white dark:bg-[#1e2823] text-neutral-900 dark:text-white shadow-2xs"
                  : "text-neutral-500 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-zinc-200"
              }`}
            >
              Quiz
            </button>
          </div>

          {activeTab !== "ask" && (
            <button
              type="button"
              onClick={() => void handleGenerate(hasGenerated)}
              disabled={loading}
              className="flex items-center gap-1 rounded-lg border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/[0.06] hover:bg-neutral-200 dark:hover:bg-white/[0.12] px-2.5 py-1 text-[11px] font-semibold text-neutral-800 dark:text-zinc-200 transition disabled:opacity-50 cursor-pointer"
              title={hasGenerated ? "Generate fresh AI questions for current timestamp" : "Generate with AI"}
            >
              <SparklesIcon
                size={11}
                className={loading ? "animate-spin text-emerald-500" : "text-emerald-500"}
              />
              <span>{loading ? "..." : hasGenerated ? "New Quiz" : "Generate"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Tab 1: Key Takeaways */}
      {activeTab === "summary" && (
        <div className="flex-1 overflow-y-auto p-4 pb-20 space-y-4">
          {loading && summaryBullets.length === 0 ? (
            <QuizLoadingSkeleton label="Summarizing this lesson with Gemini AI..." />
          ) : errorMessage && summaryBullets.length === 0 ? (
            <div className="rounded-xl border border-red-200/80 dark:border-red-500/25 bg-red-50/70 dark:bg-red-500/10 p-4 space-y-3 text-xs">
              <p className="font-semibold text-red-800 dark:text-red-300">
                Could not generate AI summary
              </p>
              <p className="text-red-700/90 dark:text-red-200/80 leading-relaxed">
                {errorMessage}
              </p>
              <button
                type="button"
                onClick={() => void handleGenerate(false)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-zinc-900 px-3 py-1.5 text-xs font-semibold hover:opacity-90 transition cursor-pointer"
              >
                <SparklesIcon size={12} />
                <span>Retry with AI</span>
              </button>
            </div>
          ) : (
            <>
              {errorMessage && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-300/70 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-300">
                  <span className="truncate">{errorMessage}</span>
                  <button
                    type="button"
                    onClick={() => void handleGenerate(true)}
                    className="font-semibold underline shrink-0 cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              )}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                  <SparklesIcon size={13} className="animate-spin" />
                  <span>Refreshing takeaways from current video timestamp...</span>
                </div>
              )}

              <div className="space-y-3">
                {summaryBullets.map((bullet, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 text-xs leading-relaxed text-neutral-700 dark:text-zinc-300"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500/70" />
                    <p className="flex-1 font-normal">{bullet}</p>
                  </div>
                ))}
              </div>

              <div className="pt-3 flex items-center justify-between gap-2 border-t border-neutral-100 dark:border-white/10">
                <span className="text-[11px] text-neutral-500 dark:text-zinc-400">
                  {sourceBadgeText}
                </span>
                <button
                  type="button"
                  onClick={() => handleSaveToNotes("summary")}
                  disabled={savingNote || summaryBullets.length === 0}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-neutral-600 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-white/5 rounded-lg transition cursor-pointer disabled:opacity-40"
                >
                  <CheckCircleIcon size={13} className="text-emerald-500" />
                  <span>{savingNote ? "Saving..." : "Save to Notes"}</span>
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Tab 2: Practice Quiz */}
      {activeTab === "quiz" && (
        <div className="flex-1 overflow-y-auto p-4 pb-20 space-y-4">
          {loading ? (
            <QuizLoadingSkeleton
              label={
                mcqs.length > 0
                  ? "Generating fresh AI questions around this timestamp..."
                  : "Analyzing this lesson with Gemini AI to craft your quiz..."
              }
            />
          ) : errorMessage && mcqs.length === 0 ? (
            <div className="rounded-xl border border-red-200/80 dark:border-red-500/25 bg-red-50/70 dark:bg-red-500/10 p-4 space-y-3 text-xs">
              <p className="font-semibold text-red-800 dark:text-red-300">
                Could not generate AI quiz
              </p>
              <p className="text-red-700/90 dark:text-red-200/80 leading-relaxed">
                {errorMessage}
              </p>
              <button
                type="button"
                onClick={() => void handleGenerate(false)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-zinc-900 px-3 py-1.5 text-xs font-semibold hover:opacity-90 transition cursor-pointer"
              >
                <SparklesIcon size={12} />
                <span>Retry with AI</span>
              </button>
            </div>
          ) : mcqs.length === 0 ? (
            <div className="rounded-xl border border-neutral-200/80 dark:border-white/10 p-5 text-center space-y-3">
              <p className="text-xs text-neutral-600 dark:text-zinc-300">
                Ready to test what you learned in this lesson?
              </p>
              <button
                type="button"
                onClick={() => void handleGenerate(false)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 text-xs font-semibold transition cursor-pointer"
              >
                <SparklesIcon size={13} />
                <span>Generate AI Quiz</span>
              </button>
            </div>
          ) : (
            <>
              {errorMessage && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-300/70 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-300">
                  <span className="truncate">{errorMessage}</span>
                  <button
                    type="button"
                    onClick={() => void handleGenerate(true)}
                    className="font-semibold underline shrink-0 cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <SparklesIcon size={12} className="text-emerald-500 shrink-0" />
                  <span>{sourceBadgeText}</span>
                </span>
              </div>

              {showResults && (
                <div className="flex items-center justify-between rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-zinc-800/40 px-3.5 py-2.5 text-xs">
                  <span className="font-semibold text-neutral-900 dark:text-zinc-100">
                    Score: {correctCount} of {mcqs.length} correct
                  </span>
                  <span className="text-[11px] text-neutral-500 dark:text-zinc-400">
                    {correctCount === mcqs.length ? "Great job!" : "Review explanations below"}
                  </span>
                </div>
              )}

              <div className="space-y-4">
                {mcqs.map((q, qIndex) => {
                  const chosen = selectedAnswers[q.id];
                  const hasChosen = chosen !== undefined;
                  const isCorrect = chosen === q.correct;

                  return (
                    <div key={q.id} className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-medium text-neutral-900 dark:text-zinc-100 leading-relaxed">
                          <span className="text-neutral-400 dark:text-zinc-500 mr-2 font-mono">
                            {qIndex + 1}.
                          </span>
                          {q.question}
                        </p>
                        {showResults && hasChosen && (
                          <span
                            className={`text-[10px] font-semibold shrink-0 ${
                              isCorrect ? "text-emerald-500" : "text-red-400"
                            }`}
                          >
                            {isCorrect ? "Correct ✓" : "Incorrect ✕"}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1.5 pt-1">
                        {q.options.map((opt, optIdx) => {
                          const isSelected = chosen === optIdx;
                          let style =
                            "border-neutral-200/80 dark:border-white/[0.06] bg-transparent text-neutral-700 dark:text-zinc-300 hover:bg-neutral-50 dark:hover:bg-white/[0.03]";

                          if (showResults) {
                            if (optIdx === q.correct) {
                              style =
                                "border-emerald-500/50 bg-emerald-500/10 text-emerald-900 dark:text-emerald-300 font-medium";
                            } else if (isSelected && !isCorrect) {
                              style =
                                "border-red-500/50 bg-red-500/10 text-red-900 dark:text-red-300";
                            }
                          } else if (isSelected) {
                            style =
                              "border-emerald-500/60 bg-emerald-500/10 text-neutral-900 dark:text-white font-medium";
                          }

                          return (
                            <button
                              key={optIdx}
                              type="button"
                              onClick={() => handleSelectOption(q.id, optIdx)}
                              className={`w-full text-left rounded-lg border px-3.5 py-2.5 text-xs transition flex items-center justify-between cursor-pointer ${style}`}
                            >
                              <span className="leading-relaxed">{opt}</span>
                              {isSelected && !showResults && (
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0 ml-2" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {showResults && (
                        <p className="text-[11px] text-neutral-600 dark:text-zinc-400 bg-neutral-50 dark:bg-white/[0.02] p-2.5 rounded-lg border border-neutral-200/60 dark:border-white/[0.05] leading-relaxed">
                          <strong className="text-neutral-900 dark:text-zinc-200 font-medium">
                            Why:
                          </strong>{" "}
                          {q.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 dark:border-white/5">
                <div className="flex items-center gap-2">
                  {!showResults ? (
                    <button
                      type="button"
                      onClick={() => setShowResults(true)}
                      disabled={Object.keys(selectedAnswers).length === 0}
                      className="rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-zinc-900 hover:opacity-90 px-3.5 py-1.5 text-xs font-medium transition disabled:opacity-30 cursor-pointer"
                    >
                      Submit Answers
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAnswers({});
                        setShowResults(false);
                      }}
                      className="rounded-lg px-3 py-1.5 text-xs font-medium text-neutral-600 dark:text-zinc-400 hover:text-neutral-900 dark:hover:text-white transition cursor-pointer"
                    >
                      Retry Same
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleGenerate(true)}
                    disabled={loading}
                    className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 dark:border-white/10 px-2.5 py-1.5 text-xs font-medium text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-white/5 transition cursor-pointer"
                  >
                    <SparklesIcon size={12} className="text-emerald-500" />
                    <span>New Questions</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleSaveToNotes("quiz")}
                  disabled={savingNote}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-neutral-600 dark:text-zinc-300 hover:bg-neutral-100 dark:hover:bg-zinc-800 rounded-lg transition cursor-pointer"
                >
                  <CheckCircleIcon size={13} className="text-emerald-500" />
                  <span>{savingNote ? "Saving..." : "Save to Notes"}</span>
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Tab 3: Ask AI Tutor (SyncStudy Study Assistant) */}
      {activeTab === "ask" && (
        <div className="flex flex-col flex-1 min-h-0">
          {/* Scrollable Welcome / Chat Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {askError && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-red-200/80 dark:border-red-500/25 bg-red-50/70 dark:bg-red-500/10 px-3.5 py-2.5 text-xs text-red-800 dark:text-red-300">
                <span>{askError}</span>
                <button
                  type="button"
                  onClick={() => setAskError(null)}
                  className="font-semibold underline shrink-0 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {askingAi && (
              <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3 text-xs text-emerald-800 dark:text-emerald-300">
                <SparklesIcon size={14} className="animate-spin text-emerald-500 shrink-0" />
                <span>Gemini AI is analyzing this lesson moment...</span>
              </div>
            )}

            {chatMessages.length === 0 ? (
              <div className="min-h-[340px] flex flex-col items-center justify-center text-center px-3 py-6">
                <div className="relative mb-5">
                  <div className="absolute inset-0 bg-emerald-500/20 blur-[36px] rounded-full" />
                  <div className="relative w-16 h-16 mx-auto rounded-2xl bg-gradient-to-b from-neutral-50 to-white dark:from-[#1d2723] dark:to-[#141b18] border border-neutral-200/90 dark:border-white/10 shadow-xl flex items-center justify-center">
                    <svg
                      width="32"
                      height="32"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-emerald-500 dark:text-emerald-400 drop-shadow-[0_0_12px_rgba(52,211,153,0.45)]"
                    >
                      <path d="M12 8V4H8" />
                      <rect width="16" height="12" x="4" y="8" rx="2" />
                      <path d="M2 14h2" />
                      <path d="M20 14h2" />
                      <path d="M15 13v2" />
                      <path d="M9 13v2" />
                    </svg>
                  </div>
                </div>

                <h3 className="text-xl font-semibold text-neutral-900 dark:text-zinc-100 tracking-tight mb-1.5">
                  How can I help you today?
                </h3>
                <p className="text-xs text-neutral-500 dark:text-zinc-400 max-w-xs mb-6 leading-relaxed">
                  I can summarize the video, explain complex topics, or create a quiz for you.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-sm">
                  {[
                    "Summarize video",
                    "Explain concepts",
                    "Practical examples",
                    "Study guide",
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => {
                        setUserQuestion(chip);
                        void handleAskDoubt(chip);
                      }}
                      disabled={askingAi}
                      className="text-xs text-left px-3.5 py-3 rounded-xl bg-neutral-100/80 dark:bg-white/[0.04] hover:bg-neutral-100 dark:hover:bg-white/[0.08] border border-neutral-200/70 dark:border-white/10 hover:border-emerald-500/40 text-neutral-600 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-2.5 shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="opacity-50 shrink-0"
                      >
                        <circle cx="12" cy="12" r="10" />
                        <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                        <line x1="12" y1="17" x2="12.01" y2="17" />
                      </svg>
                      <span className="font-medium truncate">{chip}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className="rounded-xl border border-neutral-200/80 dark:border-white/10 bg-neutral-50/70 dark:bg-white/[0.03] p-3.5 space-y-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-neutral-200/60 dark:border-white/10">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-500/15 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                          Q
                        </span>
                        <span className="font-semibold text-neutral-900 dark:text-zinc-100 truncate">
                          {msg.question}
                        </span>
                        <span className="text-[10px] text-neutral-400 dark:text-zinc-500 font-mono shrink-0">
                          @{msg.timeStr}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSaveToNotes("chat", msg)}
                        disabled={savingNote}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-500 dark:text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 shrink-0 cursor-pointer"
                      >
                        <CheckCircleIcon size={12} className="text-emerald-500" />
                        <span>Save</span>
                      </button>
                    </div>
                    <div className="pt-0.5">
                      <CleanAiMessageView text={msg.answer} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bottom Sticky Input Bar (SyncStudy Style) */}
          <div className="p-3 pt-2 bg-white dark:bg-[#141b18] border-t border-neutral-200/70 dark:border-white/10">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAskDoubt();
              }}
              className="relative flex items-center bg-neutral-100/90 dark:bg-[#1a231f] border border-neutral-200/90 dark:border-white/10 rounded-xl overflow-hidden shadow-xs focus-within:border-emerald-500/50 focus-within:ring-4 focus-within:ring-emerald-500/10 transition"
            >
              <input
                type="text"
                placeholder="Ask anything about this lesson..."
                value={userQuestion}
                onChange={(e) => setUserQuestion(e.target.value)}
                className="flex-1 bg-transparent text-sm text-neutral-900 dark:text-zinc-100 placeholder:text-neutral-400 dark:placeholder:text-zinc-500 px-4 py-3 font-medium outline-none"
              />
              <button
                type="submit"
                disabled={askingAi || !userQuestion.trim()}
                className="mr-1.5 px-3.5 py-2 bg-neutral-900 dark:bg-emerald-500 hover:bg-neutral-800 dark:hover:bg-emerald-400 text-white dark:text-zinc-950 rounded-lg flex items-center gap-1.5 text-xs font-semibold transition disabled:opacity-35 cursor-pointer"
                title="Send question"
              >
                {askingAi ? (
                  <SparklesIcon size={13} className="animate-spin" />
                ) : (
                  <ArrowRightIcon size={13} />
                )}
                <span>{askingAi ? "Thinking" : "Ask"}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
