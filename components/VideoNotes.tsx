"use client";

import { useMemo, useState } from "react";
import { ArrowRightIcon, ClockIcon, DownloadIcon, PlayIcon, SparklesIcon } from "@/components/Icons";
import { createClient } from "@/lib/supabase/client";

export type VideoNote = {
  id: string;
  timestamp_seconds: number;
  content: string;
  created_at: string;
};

function formatTime(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const remainder = s % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function parseTimeToSeconds(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^\d+$/.test(trimmed)) return parseInt(trimmed, 10);
  const parts = trimmed.split(":").map(Number);
  if (parts.some((n) => isNaN(n) || n < 0)) return null;
  if (parts.length === 2) {
    const [m, s] = parts;
    return m * 60 + s;
  }
  if (parts.length === 3) {
    const [h, m, s] = parts;
    return h * 3600 + m * 60 + s;
  }
  return null;
}

export default function VideoNotes({
  userId,
  courseId,
  videoId,
  durationSeconds,
  notes: initialNotes,
  watchBaseHref,
  youtubeVideoId,
  videoTitle,
  description,
  courseTitle,
}: {
  userId: string;
  courseId: string;
  videoId: string;
  youtubeVideoId?: string;
  videoTitle?: string;
  description?: string;
  courseTitle?: string;
  durationSeconds: number;
  notes: VideoNote[];
  watchBaseHref?: string;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [notes, setNotes] = useState(initialNotes);
  const [timestamp, setTimestamp] = useState("00:00");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [draftingAi, setDraftingAi] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [message, setMessage] = useState("");

  function captureCurrentTime() {
    if (typeof window !== "undefined") {
      const getTime = (window as any).__watchlifyGetCurrentTime || (window as any).__watchifyGetCurrentTime;
      if (typeof getTime === "function") {
        const pos = getTime();
        setTimestamp(formatTime(pos));
      }
    }
  }

  async function generateAiNoteDraft() {
    captureCurrentTime();
    setDraftingAi(true);
    setMessage("");

    const seconds = parseTimeToSeconds(timestamp) ?? 0;

    try {
      const res = await fetch("/api/ai/study-assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ask",
          question: `Provide a concise, 1-2 bullet summary of the key concept taught around timestamp ${timestamp} for my study notes. Keep it clear, direct, and actionable.`,
          videoId,
          youtubeVideoId,
          videoTitle,
          description,
          courseTitle,
          currentTimestamp: seconds,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.answer) {
        const cleanAnswer = data.answer
          .replace(/^#{1,6}\s+/gm, "")
          .replace(/^[-*_]{3,}\s*$/gm, "")
          .trim();
        setContent((prev) => (prev ? `${prev}\n\n${cleanAnswer}` : cleanAnswer));
        setMessage("AI note drafted! Review and save.");
      } else {
        setMessage(data?.message || data?.error || "Could not generate AI draft. Please try again.");
      }
    } catch (err: any) {
      setMessage(`AI Draft error: ${err.message || "Failed"}`);
    } finally {
      setDraftingAi(false);
    }
  }

  function exportNotes() {
    if (notes.length === 0) return;
    const dateStr = new Date().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
    const contentLines = [
      `# Lesson Notes`,
      `*Exported from Watchlify on ${dateStr}*\n`,
      `---`,
      ...notes.map((note) => `- **[${formatTime(note.timestamp_seconds)}]** ${note.content}`),
      `\n---`,
    ];
    const blob = new Blob([contentLines.join("\n\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `watchlify-notes-${videoId.slice(0, 8)}.md`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function addNote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const seconds = parseTimeToSeconds(timestamp);
    const text = content.trim();
    if (seconds === null || !Number.isInteger(seconds) || seconds < 0 || (durationSeconds > 0 && seconds > durationSeconds)) {
      setMessage(
        durationSeconds > 0
          ? `Enter a valid timestamp like "04:15" or seconds up to ${formatTime(durationSeconds)}.`
          : "Enter a valid timestamp (e.g. 04:15 or 120)."
      );
      return;
    }
    if (!text || text.length > 5000) {
      setMessage("Write a note (up to 5,000 characters) before saving.");
      return;
    }
    setSaving(true);
    setMessage("");
    const { data, error } = await supabase.from("video_notes")
      .insert({ user_id: userId, video_id: videoId, timestamp_seconds: seconds, content: text })
      .select("id, timestamp_seconds, content, created_at")
      .single();
    if (error) {
      setMessage(`Could not save your note: ${error.message}`);
    } else {
      setNotes((current) => [...current, data].sort((a, b) => a.timestamp_seconds - b.timestamp_seconds));
      setContent("");
      setMessage("Note saved.");
      setTimeout(() => setMessage(""), 3000);
    }
    setSaving(false);
  }

  async function deleteNote(noteId: string) {
    setDeletingId(noteId);
    setMessage("");
    const { error } = await supabase.from("video_notes").delete().eq("user_id", userId).eq("id", noteId);
    if (error) {
      setMessage(`Could not delete your note: ${error.message}`);
    } else {
      setNotes((current) => current.filter((note) => note.id !== noteId));
    }
    setDeletingId("");
  }

  return (
    <section className="video-notes-panel">
      <div className="video-notes-heading">
        <div>
          <h2>Lesson notes</h2>
          <p>Save notes with timestamps to jump back during review.</p>
        </div>
        <div className="video-note-tools">
          {notes.length > 0 && (
            <button
              type="button"
              className="video-note-export-btn"
              onClick={exportNotes}
              title="Export all notes for this lesson as Markdown"
            >
              <DownloadIcon size={14} className="inline-block mr-1.5" />
              Export (.md)
            </button>
          )}
          <span className="notes-count">{notes.length} {notes.length === 1 ? "note" : "notes"}</span>
        </div>
      </div>

      <form className="video-note-form" onSubmit={addNote}>
        <div className="video-note-time-group">
          <label htmlFor="note-timestamp">
            Timestamp <span>MM:SS or sec</span>
          </label>
          <div className="video-note-time-input-wrap">
            <input
              id="note-timestamp"
              type="text"
              value={timestamp}
              onChange={(event) => setTimestamp(event.target.value)}
              placeholder="00:00"
              required
            />
            <button
              type="button"
              className="video-note-capture-btn"
              onClick={captureCurrentTime}
              title="Capture current playback timestamp from player"
            >
              <ClockIcon size={14} className="inline-block mr-1" />
              Current time
            </button>
            <button
              type="button"
              className="video-note-capture-btn !bg-emerald-500/15 !text-emerald-700 dark:!text-emerald-300 hover:!bg-emerald-500/25 border !border-emerald-500/30 font-semibold"
              onClick={generateAiNoteDraft}
              disabled={draftingAi}
              title="Ask AI to draft a note for this timestamp"
            >
              <SparklesIcon size={13} className={`inline-block mr-1 ${draftingAi ? "animate-spin" : ""}`} />
              {draftingAi ? "Drafting..." : "AI Draft"}
            </button>
          </div>
        </div>

        <label className="video-note-content">
          <span>Note</span>
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="Write down a key idea, formula, or question..."
            maxLength={5000}
            required
          />
        </label>

        <button type="submit" disabled={saving}>
          {saving ? "Saving..." : <>Save note <ArrowRightIcon size={14} className="inline-block ml-1" /></>}
        </button>
      </form>

      {message && <p className="inline-feedback" role="status">{message}</p>}

      {notes.length === 0 ? (
        <div className="notes-empty space-y-2">
          <p>No notes saved yet for this lesson.</p>
          <p className="text-[11px] opacity-75">
            Type your thoughts above, click <strong>AI Draft</strong> to generate a quick bullet point, or view full lesson highlights in the AI tab.
          </p>
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined") {
                window.dispatchEvent(new CustomEvent("watchlify-open-ai-tutor", { detail: { action: "summary" } }));
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 transition mt-1"
          >
            <SparklesIcon size={12} />
            <span>Generate Full AI Lesson Summary</span>
          </button>
        </div>
      ) : (
        <ol className="video-note-list">
          {notes.map((note) => (
            <li className="video-note-item" key={note.id}>
              <button
                type="button"
                className="video-note-time"
                onClick={() => {
                  if (typeof window !== "undefined") {
                    const seekTo = (window as any).__watchlifySeekTo || (window as any).__watchifySeekTo;
                    if (typeof seekTo === "function") {
                      seekTo(note.timestamp_seconds);
                    }
                  }
                }}
                title={`Jump video to ${formatTime(note.timestamp_seconds)}`}
                aria-label={`Jump to ${formatTime(note.timestamp_seconds)}`}
              >
                <PlayIcon size={10} className="inline-block mr-1" /> {formatTime(note.timestamp_seconds)}
              </button>
              <p>{note.content}</p>
              <button
                type="button"
                className="video-note-delete"
                aria-label="Delete note"
                disabled={deletingId === note.id}
                onClick={() => deleteNote(note.id)}
              >
                ×
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
