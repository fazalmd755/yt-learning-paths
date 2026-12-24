"use client";

import { useRef, useState } from "react";
import type { AiPlannerResponse, PlannedOperation } from "@/app/api/ai/planner/route";
import type { CourseSummary } from "@/lib/data";
import { ArrowRightIcon, CheckIcon, CloseIcon, SparklesIcon, UndoIcon } from "@/components/Icons";

type Props = {
  today: string;
  selectedDate: string;
  courses: CourseSummary[];
  canUndo: boolean;
  undoBusy: boolean;
  onUndo: () => Promise<void>;
  onApplyOperations: (ops: PlannedOperation[]) => Promise<void>;
};

const QUICK_PROMPTS = [
  {
    label: "Exam from 7th (3 subjects)",
    text: "Mera exam 7 se suru hai aur mujhe 3 subjects (Subject 1, Subject 2, Subject 3) padhne hain — daily plan set kar do",
    autoSubmit: false,
  },
  {
    label: "Move today → tomorrow",
    text: "Move all incomplete tasks from today to tomorrow",
    autoSubmit: true,
  },
  {
    label: "Clear completed today",
    text: "Remove all completed tasks for today",
    autoSubmit: true,
  },
];

function formatShortDate(iso: string) {
  const parsed = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat("en", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(parsed);
}

export default function PlannerAiAssistant({
  today,
  selectedDate,
  courses,
  canUndo,
  undoBusy,
  onUndo,
  onApplyOperations,
}: Props) {
  const [instruction, setInstruction] = useState("");
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState("");
  const [proposal, setProposal] = useState<AiPlannerResponse | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const inputRef = useRef<HTMLInputElement>(null);

  async function requestPlan(promptText: string) {
    const clean = promptText.trim();
    if (!clean || loading || applying) return;

    setLoading(true);
    setError("");
    setProposal(null);

    try {
      const res = await fetch("/api/ai/planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instruction: clean,
          today,
          selectedDate,
          courses: courses.slice(0, 20).map((c) => ({
            title: c.title,
            completedVideos: c.completedVideos,
            totalVideos: c.totalVideos,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || "Could not generate planner update.");
      }

      const plan = data as AiPlannerResponse;
      setProposal(plan);
      setSelectedIds(new Set(plan.operations.map((op) => op.id)));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to contact Watchlify AI.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    requestPlan(instruction);
  }

  function toggleOp(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleApply() {
    if (!proposal || applying) return;
    const chosen = proposal.operations.filter((op) => selectedIds.has(op.id));
    if (chosen.length === 0) return;

    setApplying(true);
    setError("");
    try {
      await onApplyOperations(chosen);
      setProposal(null);
      setInstruction("");
      setSelectedIds(new Set());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not apply planner changes.");
    } finally {
      setApplying(false);
    }
  }

  const selectedCount = proposal
    ? proposal.operations.filter((op) => selectedIds.has(op.id)).length
    : 0;

  return (
    <section className="planner-ai-card" aria-label="AI Study Planner Assistant">
      <div className="planner-ai-header">
        <div className="planner-ai-title-wrap">
          <span className="planner-ai-badge" aria-hidden="true">
            <SparklesIcon size={15} />
          </span>
          <div>
            <span className="card-kicker">AI STUDY PLANNER</span>
            <h2>Schedule, edit, or clear plans with AI</h2>
          </div>
        </div>

        {canUndo && (
          <button
            type="button"
            className="planner-ai-undo-btn"
            onClick={onUndo}
            disabled={undoBusy || loading || applying}
          >
            <UndoIcon size={13} />
            <span>{undoBusy ? "Undoing…" : "Undo AI changes"}</span>
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="planner-ai-form">
        <input
          ref={inputRef}
          type="text"
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          placeholder="e.g. Exam starts on 7th, plan OS, DBMS & CN — or reschedule today's tasks..."
          maxLength={1500}
          disabled={loading || applying}
          className="planner-ai-input"
          aria-label="AI planner instruction"
        />
        <button
          type="submit"
          disabled={loading || applying || instruction.trim().length < 3}
          className="planner-ai-submit"
        >
          {loading ? (
            "Planning…"
          ) : (
            <>
              <span>Ask AI</span>
              <ArrowRightIcon size={14} className="shrink-0" />
            </>
          )}
        </button>
      </form>

      <div className="planner-ai-chips">
        {QUICK_PROMPTS.map((chip) => (
          <button
            key={chip.label}
            type="button"
            disabled={loading || applying}
            onClick={() => {
              setInstruction(chip.text);
              if (chip.autoSubmit) {
                requestPlan(chip.text);
              } else {
                inputRef.current?.focus();
              }
            }}
            className="planner-ai-chip"
          >
            {chip.label}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="planner-ai-error">
          {error}
        </p>
      )}

      {proposal && (
        <div className="planner-ai-proposal">
          <div className="planner-ai-proposal-head">
            <p className="planner-ai-reply">{proposal.reply}</p>
            <button
              type="button"
              onClick={() => setProposal(null)}
              className="planner-ai-close"
              aria-label="Dismiss AI proposal"
            >
              <CloseIcon size={14} />
            </button>
          </div>

          {proposal.operations.length > 0 && (
            <>
              <div className="planner-ai-ops-list">
                {proposal.operations.map((op) => {
                  const checked = selectedIds.has(op.id);
                  const badgeClass =
                    op.action === "create"
                      ? "is-create"
                      : op.action === "update"
                        ? "is-update"
                        : "is-delete";
                  const badgeLabel =
                    op.action === "create" ? "ADD" : op.action === "update" ? "EDIT" : "REMOVE";

                  return (
                    <label
                      key={op.id}
                      className={`planner-ai-op-row ${checked ? "is-checked" : ""}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleOp(op.id)}
                        className="sr-only"
                      />
                      <span className={`planner-ai-op-check ${checked ? "checked" : ""}`} aria-hidden="true">
                        {checked ? <CheckIcon size={11} /> : null}
                      </span>

                      <span className={`planner-ai-op-tag ${badgeClass}`}>{badgeLabel}</span>

                      <div className="planner-ai-op-copy">
                        {op.action === "create" && (
                          <>
                            <strong>{op.title}</strong>
                            <span className="planner-ai-op-meta">
                              {formatShortDate(op.task_date)}
                              {op.start_time ? ` · ${op.start_time}` : ""}
                              {op.subject ? ` · ${op.subject}` : ""}
                            </span>
                            {op.details && <small>{op.details}</small>}
                          </>
                        )}

                        {op.action === "update" && (
                          <>
                            <strong>{op.title ?? op.existing.title}</strong>
                            <span className="planner-ai-op-meta">
                              {op.task_date
                                ? `${formatShortDate(op.existing.task_date)} → ${formatShortDate(op.task_date)}`
                                : formatShortDate(op.existing.task_date)}
                              {op.start_time !== undefined
                                ? ` · ${op.existing.start_time ?? "Anytime"} → ${op.start_time ?? "Anytime"}`
                                : op.existing.start_time
                                  ? ` · ${op.existing.start_time}`
                                  : ""}
                              {op.subject !== undefined
                                ? ` · ${op.subject || "General"}`
                                : op.existing.subject
                                  ? ` · ${op.existing.subject}`
                                  : ""}
                              {op.is_completed !== undefined
                                ? ` · ${op.is_completed ? "Mark completed" : "Mark pending"}`
                                : ""}
                            </span>
                            {op.details !== undefined && op.details && <small>{op.details}</small>}
                          </>
                        )}

                        {op.action === "delete" && (
                          <>
                            <strong>{op.existing.title}</strong>
                            <span className="planner-ai-op-meta">
                              {formatShortDate(op.existing.task_date)}
                              {op.existing.start_time ? ` · ${op.existing.start_time}` : ""}
                              {op.existing.subject ? ` · ${op.existing.subject}` : ""}
                            </span>
                          </>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>

              <div className="planner-ai-proposal-actions">
                <button
                  type="button"
                  onClick={() => setProposal(null)}
                  disabled={applying}
                  className="planner-ai-discard-btn"
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={handleApply}
                  disabled={applying || selectedCount === 0}
                  className="planner-ai-apply-btn"
                >
                  {applying
                    ? "Applying…"
                    : `Apply ${selectedCount} ${selectedCount === 1 ? "Change" : "Changes"}`}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
