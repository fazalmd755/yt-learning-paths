"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { PlannedOperation } from "@/app/api/ai/planner/route";
import { ArrowRightIcon, CheckIcon, CloseIcon, PencilIcon, PlayIcon, SparklesIcon } from "@/components/Icons";
import PlannerAiAssistant from "@/components/PlannerAiAssistant";
import { createClient } from "@/lib/supabase/client";
import type { CourseSummary } from "@/lib/data";

type UndoSnapshot = {
  createdIds: string[];
  updatedBefore: StudyTask[];
  deletedRows: StudyTask[];
};

export type StudyTask = {
  id: string;
  title: string;
  details: string;
  subject: string;
  task_date: string;
  start_time: string | null;
  is_completed: boolean;
};

type PlannerView = "day" | "week" | "month" | "year";

function addDays(date: string, count: number) {
  const value = new Date(`${date}T12:00:00`);
  value.setDate(value.getDate() + count);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}

function dateString(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatDay(date: string) {
  return new Intl.DateTimeFormat("en", { weekday: "short", day: "numeric", month: "short" }).format(new Date(`${date}T12:00:00`));
}

export default function StudyPlanner({
  userId,
  today,
  initialTasks,
  courses,
}: {
  userId: string;
  today: string;
  initialTasks: StudyTask[];
  courses: CourseSummary[];
}) {
  const supabase = useMemo(() => createClient(), []);
  const [tasks, setTasks] = useState(initialTasks);
  const [selectedDate, setSelectedDate] = useState(today);
  const [view, setView] = useState<PlannerView>("week");
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [details, setDetails] = useState("");
  const [startTime, setStartTime] = useState("");
  const [saving, setSaving] = useState(false);
  const [savingTask, setSavingTask] = useState("");
  const [message, setMessage] = useState("");
  const [undoSnapshot, setUndoSnapshot] = useState<UndoSnapshot | null>(null);
  const [undoBusy, setUndoBusy] = useState(false);

  // Inline task editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editSubject, setEditSubject] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editStartTime, setEditStartTime] = useState("");
  const [editDetails, setEditDetails] = useState("");

  const week = Array.from({ length: 7 }, (_, index) => addDays(selectedDate, index));
  const selectedDateValue = new Date(`${selectedDate}T12:00:00`);
  const monthStart = new Date(selectedDateValue.getFullYear(), selectedDateValue.getMonth(), 1);
  const monthGridStart = new Date(monthStart);
  monthGridStart.setDate(monthStart.getDate() - monthStart.getDay());
  const monthGrid = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(monthGridStart);
    date.setDate(monthGridStart.getDate() + index);
    return dateString(date);
  });
  const yearMonths = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(selectedDateValue.getFullYear(), index, 1);
    const monthKey = dateString(date).slice(0, 7);
    const monthTasks = tasks.filter((task) => task.task_date.startsWith(monthKey));
    return { date, monthKey, tasks: monthTasks.length, completed: monthTasks.filter((task) => task.is_completed).length };
  });
  const dailyTasks = useMemo(
    () => tasks.filter((task) => task.task_date === selectedDate).sort((a, b) => (a.start_time ?? "").localeCompare(b.start_time ?? "")),
    [selectedDate, tasks],
  );
  const doneCount = dailyTasks.filter((task) => task.is_completed).length;
  const remainingMinutes = dailyTasks.filter((task) => !task.is_completed).length * 45;
  const dateLabel = view === "day"
    ? formatDay(selectedDate)
    : view === "year"
    ? String(selectedDateValue.getFullYear())
    : new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(selectedDateValue);

  function moveDate(direction: number) {
    const date = new Date(`${selectedDate}T12:00:00`);
    if (view === "day") date.setDate(date.getDate() + direction);
    if (view === "week") date.setDate(date.getDate() + direction * 7);
    if (view === "month" || view === "year") {
      const day = date.getDate();
      date.setDate(1);
      if (view === "month") date.setMonth(date.getMonth() + direction);
      else date.setFullYear(date.getFullYear() + direction);
      date.setDate(Math.min(day, new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()));
    }
    setSelectedDate(dateString(date));
  }

  async function addTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setMessage("Add a task title before saving.");
      return;
    }
    setSaving(true);
    setMessage("");
    const payload = {
      user_id: userId,
      title: cleanTitle,
      subject: subject.trim(),
      details: details.trim(),
      task_date: selectedDate,
      start_time: startTime || null,
    };
    const { data, error } = await supabase.from("study_tasks").insert(payload)
      .select("id, title, details, subject, task_date, start_time, is_completed").single();
    if (error) {
      setMessage(`Could not add task: ${error.message}`);
    } else {
      setTasks((current) => [...current, data]);
      setTitle("");
      setDetails("");
      setStartTime("");
    }
    setSaving(false);
  }

  async function toggleTask(task: StudyTask) {
    setSavingTask(task.id);
    setMessage("");
    const { error } = await supabase.from("study_tasks")
      .update({ is_completed: !task.is_completed, updated_at: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("id", task.id);
    if (error) {
      setMessage(`Could not update task: ${error.message}`);
    } else {
      setTasks((current) => current.map((item) => item.id === task.id ? { ...item, is_completed: !task.is_completed } : item));
    }
    setSavingTask("");
  }

  async function deleteTask(taskId: string) {
    setSavingTask(taskId);
    setMessage("");
    const { error } = await supabase.from("study_tasks").delete().eq("user_id", userId).eq("id", taskId);
    if (error) {
      setMessage(`Could not remove task: ${error.message}`);
    } else {
      setTasks((current) => current.filter((task) => task.id !== taskId));
      if (editingId === taskId) setEditingId(null);
    }
    setSavingTask("");
  }

  function startEditTask(task: StudyTask) {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditSubject(task.subject ?? "");
    setEditDate(task.task_date);
    setEditStartTime(task.start_time ? task.start_time.slice(0, 5) : "");
    setEditDetails(task.details ?? "");
    setMessage("");
  }

  async function saveEditedTask(event: React.FormEvent<HTMLFormElement>, taskId: string) {
    event.preventDefault();
    const cleanTitle = editTitle.trim();
    if (!cleanTitle) {
      setMessage("Task title cannot be empty.");
      return;
    }
    setSavingTask(taskId);
    setMessage("");
    const { data, error } = await supabase
      .from("study_tasks")
      .update({
        title: cleanTitle.slice(0, 160),
        subject: editSubject.trim().slice(0, 80),
        details: editDetails.trim().slice(0, 500),
        task_date: editDate || selectedDate,
        start_time: editStartTime || null,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId)
      .eq("id", taskId)
      .select("id, title, details, subject, task_date, start_time, is_completed")
      .single();

    if (error) {
      setMessage(`Could not save changes: ${error.message}`);
    } else if (data) {
      setTasks((current) => current.map((t) => (t.id === taskId ? data : t)));
      setEditingId(null);
    }
    setSavingTask("");
  }

  async function applyAiOperations(ops: PlannedOperation[]) {
    setMessage("");

    const createOps = ops.filter((op): op is Extract<PlannedOperation, { action: "create" }> => op.action === "create");
    const updateOps = ops.filter((op): op is Extract<PlannedOperation, { action: "update" }> => op.action === "update");
    const deleteOps = ops.filter((op): op is Extract<PlannedOperation, { action: "delete" }> => op.action === "delete");

    const updatedBefore: StudyTask[] = [];
    for (const op of updateOps) {
      const prev = tasks.find((t) => t.id === op.taskId);
      if (prev) updatedBefore.push({ ...prev });
    }

    const deletedRows: StudyTask[] = [];
    for (const op of deleteOps) {
      const prev = tasks.find((t) => t.id === op.taskId);
      if (prev) deletedRows.push({ ...prev });
    }

    let insertedRows: StudyTask[] = [];
    if (createOps.length > 0) {
      const insertPayloads = createOps.map((op) => ({
        user_id: userId,
        title: op.title,
        subject: op.subject,
        details: op.details,
        task_date: op.task_date,
        start_time: op.start_time,
      }));
      const { data, error } = await supabase
        .from("study_tasks")
        .insert(insertPayloads)
        .select("id, title, details, subject, task_date, start_time, is_completed");
      if (error) throw new Error(`Could not create planned tasks: ${error.message}`);
      insertedRows = data ?? [];
    }

    const updatedRows: StudyTask[] = [];
    if (updateOps.length > 0) {
      const results = await Promise.all(
        updateOps.map((op) => {
          const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
          if (op.title !== undefined) patch.title = op.title;
          if (op.subject !== undefined) patch.subject = op.subject;
          if (op.details !== undefined) patch.details = op.details;
          if (op.task_date !== undefined) patch.task_date = op.task_date;
          if (op.start_time !== undefined) patch.start_time = op.start_time;
          if (op.is_completed !== undefined) patch.is_completed = op.is_completed;
          return supabase
            .from("study_tasks")
            .update(patch)
            .eq("user_id", userId)
            .eq("id", op.taskId)
            .select("id, title, details, subject, task_date, start_time, is_completed")
            .single();
        })
      );
      for (const r of results) {
        if (r.error) throw new Error(`Could not update task: ${r.error.message}`);
        if (r.data) updatedRows.push(r.data);
      }
    }

    const deleteIds = deleteOps.map((op) => op.taskId);
    if (deleteIds.length > 0) {
      const { error } = await supabase
        .from("study_tasks")
        .delete()
        .eq("user_id", userId)
        .in("id", deleteIds);
      if (error) throw new Error(`Could not delete tasks: ${error.message}`);
    }

    const updatedMap = new Map(updatedRows.map((row) => [row.id, row]));
    const deleteSet = new Set(deleteIds);

    setTasks((current) => {
      const next = current
        .filter((item) => !deleteSet.has(item.id))
        .map((item) => updatedMap.get(item.id) ?? item);
      return [...next, ...insertedRows];
    });

    setUndoSnapshot({
      createdIds: insertedRows.map((r) => r.id),
      updatedBefore,
      deletedRows,
    });

    // Jump to earliest touched date if none of the touched dates match currently viewed day
    const touchedDates = [
      ...insertedRows.map((r) => r.task_date),
      ...updatedRows.map((r) => r.task_date),
    ].sort();
    if (touchedDates.length > 0 && !touchedDates.includes(selectedDate)) {
      setSelectedDate(touchedDates[0]);
    }

    setMessage(`Applied ${ops.length} AI planner ${ops.length === 1 ? "change" : "changes"}.`);
  }

  async function undoLastAiChanges() {
    if (!undoSnapshot || undoBusy) return;
    setUndoBusy(true);
    setMessage("");
    try {
      const { createdIds, updatedBefore, deletedRows } = undoSnapshot;

      if (createdIds.length > 0) {
        const { error } = await supabase
          .from("study_tasks")
          .delete()
          .eq("user_id", userId)
          .in("id", createdIds);
        if (error) throw new Error(error.message);
      }

      if (updatedBefore.length > 0) {
        const restoreResults = await Promise.all(
          updatedBefore.map((prev) =>
            supabase
              .from("study_tasks")
              .update({
                title: prev.title,
                details: prev.details,
                subject: prev.subject,
                task_date: prev.task_date,
                start_time: prev.start_time,
                is_completed: prev.is_completed,
                updated_at: new Date().toISOString(),
              })
              .eq("user_id", userId)
              .eq("id", prev.id)
          )
        );
        for (const r of restoreResults) {
          if (r.error) throw new Error(r.error.message);
        }
      }

      let reInserted: StudyTask[] = [];
      if (deletedRows.length > 0) {
        const { data, error } = await supabase
          .from("study_tasks")
          .insert(
            deletedRows.map((row) => ({
              id: row.id,
              user_id: userId,
              title: row.title,
              details: row.details,
              subject: row.subject,
              task_date: row.task_date,
              start_time: row.start_time,
              is_completed: row.is_completed,
            }))
          )
          .select("id, title, details, subject, task_date, start_time, is_completed");
        if (error) throw new Error(error.message);
        reInserted = data ?? [];
      }

      const createdSet = new Set(createdIds);
      const prevMap = new Map(updatedBefore.map((row) => [row.id, row]));

      setTasks((current) => {
        const base = current
          .filter((item) => !createdSet.has(item.id))
          .map((item) => prevMap.get(item.id) ?? item);
        return [...base, ...reInserted];
      });
      setUndoSnapshot(null);
      setMessage("Reverted the last AI planner update.");
    } catch (err: unknown) {
      setMessage(
        err instanceof Error ? `Could not undo: ${err.message}` : "Could not undo last AI update."
      );
    } finally {
      setUndoBusy(false);
    }
  }

  return (
    <div className="planner-layout">
      <section className="planner-main">
        <PlannerAiAssistant
          today={today}
          selectedDate={selectedDate}
          courses={courses}
          canUndo={Boolean(undoSnapshot)}
          undoBusy={undoBusy}
          onUndo={undoLastAiChanges}
          onApplyOperations={applyAiOperations}
        />

        <div className="planner-view-toolbar">
          <div className="planner-view-switch" aria-label="Planner view">
            {(["day", "week", "month", "year"] as PlannerView[]).map((item) => <button key={item} type="button" className={view === item ? "active" : ""} aria-pressed={view === item} onClick={() => setView(item)}>{item[0].toUpperCase() + item.slice(1)}</button>)}
          </div>
          <div className="planner-date-navigation"><button type="button" aria-label="Previous period" onClick={() => moveDate(-1)}>←</button><strong>{dateLabel}</strong><button type="button" aria-label="Next period" onClick={() => moveDate(1)}>→</button></div>
          <label className="planner-date-picker"><span>Jump to date</span><input type="date" value={selectedDate} onChange={(event) => event.target.value && setSelectedDate(event.target.value)} /></label>
        </div>

        {view === "week" && <div className="planner-week" aria-label="Choose a day">
          {week.map((date) => {
            const count = tasks.filter((task) => task.task_date === date).length;
            return <button type="button" className={`planner-day ${selectedDate === date ? "selected" : ""}`} key={date} onClick={() => { setSelectedDate(date); setMessage(""); }}>
              <span>{formatDay(date)}</span><strong>{count}</strong><small>{count === 1 ? "task" : "tasks"}</small>
            </button>;
          })}
        </div>}
        {view === "month" && <div className="planner-month-calendar" aria-label="Choose a day in the month">
          {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => <span className="planner-month-weekday" key={`${day}-${index}`}>{day}</span>)}
          {monthGrid.map((date) => {
            const count = tasks.filter((task) => task.task_date === date).length;
            const inMonth = date.slice(0, 7) === selectedDate.slice(0, 7);
            return <button key={date} type="button" className={`planner-month-day ${inMonth ? "" : "outside-month"} ${selectedDate === date ? "selected" : ""}`} onClick={() => { setSelectedDate(date); setMessage(""); }}><strong>{Number(date.slice(-2))}</strong>{count > 0 && <small>{count}</small>}</button>;
          })}
        </div>}
        {view === "year" && <div className="planner-year-grid" aria-label="Choose a month">
          {yearMonths.map((month) => {
            const key = dateString(month.date);
            return <button key={key} type="button" className={`planner-year-month ${selectedDate.slice(0, 7) === month.monthKey ? "selected" : ""}`} onClick={() => { setSelectedDate(key); setView("month"); }}><strong>{new Intl.DateTimeFormat("en", { month: "long" }).format(month.date)}</strong><span>{month.tasks} {month.tasks === 1 ? "task" : "tasks"}</span><small>{month.completed} done</small></button>;
          })}
        </div>}

        <div className="planner-summary">
          <div><span className="card-kicker">DAILY PLAN</span><h2>{selectedDate === today ? "Today" : formatDay(selectedDate)}</h2></div>
          <div className="planner-summary-stats"><span><strong>{dailyTasks.length}</strong> tasks</span><span><strong>{doneCount}</strong> done</span><span><strong>{remainingMinutes}</strong> min left</span></div>
        </div>

        <div className="planner-task-list">
          {dailyTasks.length === 0 ? (
            <div className="planner-empty">
              <span aria-hidden="true">
                <SparklesIcon size={20} />
              </span>
              <strong>Your day is open</strong>
              <p>Add a study session below or continue one of your courses.</p>
            </div>
          ) : (
            dailyTasks.map((task) => (
              <article className={`planner-task ${task.is_completed ? "planner-task-done" : ""}`} key={task.id}>
                {editingId === task.id ? (
                  <form className="planner-task-edit-form" onSubmit={(e) => saveEditedTask(e, task.id)}>
                    <div className="planner-task-edit-grid">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        placeholder="Task title"
                        maxLength={160}
                        required
                      />
                      <input
                        type="text"
                        value={editSubject}
                        onChange={(e) => setEditSubject(e.target.value)}
                        placeholder="Subject"
                        maxLength={80}
                      />
                      <input
                        type="date"
                        value={editDate}
                        onChange={(e) => setEditDate(e.target.value)}
                        required
                      />
                      <input
                        type="time"
                        value={editStartTime}
                        onChange={(e) => setEditStartTime(e.target.value)}
                      />
                      <input
                        type="text"
                        value={editDetails}
                        onChange={(e) => setEditDetails(e.target.value)}
                        placeholder="Notes"
                        maxLength={500}
                        className="planner-task-edit-notes"
                      />
                    </div>
                    <div className="planner-task-edit-actions">
                      <button
                        type="button"
                        className="planner-task-cancel-btn"
                        onClick={() => setEditingId(null)}
                        disabled={savingTask === task.id}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="planner-task-save-btn"
                        disabled={savingTask === task.id}
                      >
                        {savingTask === task.id ? "Saving…" : "Save"}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <button
                      type="button"
                      aria-label={task.is_completed ? `Reopen ${task.title}` : `Complete ${task.title}`}
                      aria-pressed={task.is_completed}
                      className={`planner-task-check ${task.is_completed ? "checked" : ""}`}
                      disabled={savingTask === task.id}
                      onClick={() => toggleTask(task)}
                    >
                      {task.is_completed ? <CheckIcon size={12} /> : null}
                    </button>
                    <div className="planner-task-copy">
                      <div className="planner-task-meta">
                        {task.start_time && <span>{task.start_time.slice(0, 5)}</span>}
                        {task.subject && <span>{task.subject}</span>}
                      </div>
                      <h3>{task.title}</h3>
                      {task.details && <p>{task.details}</p>}
                    </div>
                    <div className="planner-task-actions">
                      <button
                        type="button"
                        className="planner-task-edit"
                        aria-label={`Edit ${task.title}`}
                        disabled={savingTask === task.id}
                        onClick={() => startEditTask(task)}
                      >
                        <PencilIcon size={13} />
                      </button>
                      <button
                        type="button"
                        className="planner-task-delete"
                        aria-label={`Delete ${task.title}`}
                        disabled={savingTask === task.id}
                        onClick={() => deleteTask(task.id)}
                      >
                        <CloseIcon size={14} />
                      </button>
                    </div>
                  </>
                )}
              </article>
            ))
          )}
        </div>

        <form className="planner-add-form" onSubmit={addTask}>
          <div className="planner-add-heading"><span className="card-kicker">PLAN A STUDY SESSION</span><strong>Add a task for {formatDay(selectedDate)}</strong></div>
          <div className="planner-form-grid">
            <label>Task<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Revise chemical bonding" maxLength={160} required /></label>
            <label>Subject<input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Chemistry" maxLength={80} /></label>
            <label>Start time<input type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} /></label>
            <label>Notes<input value={details} onChange={(event) => setDetails(event.target.value)} placeholder="What do you want to cover?" maxLength={500} /></label>
          </div>
          <div className="planner-add-footer"><span>45 min estimated per task · Edit or remove anytime</span><button type="submit" disabled={saving}>{saving ? "Saving…" : <>Add to my plan <span aria-hidden="true">+</span></>}</button></div>
          {message && <p className="inline-feedback" role="status" aria-live="polite">{message}</p>}
        </form>
      </section>

      <aside className="planner-sidebar">
        <div className="planner-focus-card">
          <span className="card-kicker">A GENTLE REMINDER</span>
          <span className="planner-focus-icon" aria-hidden="true">
            <SparklesIcon size={18} />
          </span>
          <h3>One session at a time.</h3>
          <p>Your plan is yours. A small, realistic session is better than a perfect plan you cannot follow.</p>
          <div className="planner-focus-foot">YOUR STUDY SPACE · PRIVATE BY DEFAULT</div>
        </div>
        <div className="planner-courses-card">
          <div className="panel-heading"><div><span className="card-kicker">KEEP YOUR MOMENTUM</span><h2>Continue a course</h2></div></div>
          {courses.length === 0 ? (
            <p className="planner-no-courses">Add a YouTube playlist to your dashboard to see it here.</p>
          ) : (
            courses.slice(0, 4).map((course) => (
              <Link href={course.continueVideoId ? `/watch/${course.id}/${course.continueVideoId}` : `/courses/${course.id}`} className="planner-course-link" key={course.id}>
                <span className="planner-course-mark" aria-hidden="true">
                  <PlayIcon size={12} />
                </span>
                <span>
                  <strong>{course.title}</strong>
                  <small>{course.completedVideos} of {course.totalVideos} lessons complete</small>
                </span>
                <ArrowRightIcon size={14} className="shrink-0" />
              </Link>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
