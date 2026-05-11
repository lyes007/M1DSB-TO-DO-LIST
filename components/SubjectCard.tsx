"use client";

import { useCallback, useMemo, useState } from "react";
import { isExamFile } from "@/lib/scoring";
import type { SubjectDef, SubjectPersist } from "@/lib/types";

type Props = {
  subject: SubjectDef;
  persist: SubjectPersist;
  score: number;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onResourceChange: (resourceId: string, checked: boolean) => void;
  onSummaryCreatedChange: (checked: boolean) => void;
  onSummaryRevisedChange: (checked: boolean) => void;
  onNotesChange: (value: string) => void;
};

export function SubjectCard({
  subject: s,
  persist: st,
  score: sc,
  collapsed,
  onToggleCollapsed,
  onResourceChange,
  onSummaryCreatedChange,
  onSummaryRevisedChange,
  onNotesChange,
}: Props) {
  const [hideDone, setHideDone] = useState(false);
  const [copyHint, setCopyHint] = useState<"idle" | "copied" | "empty" | "fail">("idle");

  const isZeroRes = s.resources.length === 0;
  const examFiles = s.resources.filter((r) => isExamFile(r.name));
  const scoreNote = isZeroRes
    ? "Scoring adjusts when no files are listed — summaries carry 100% weight."
    : "";

  const materialsBlock =
    examFiles.length > 0 ? (
      <div className="materials-list">
        {examFiles.map((r) => (
          <span key={r.id} className="material-file">
            {r.name}
          </span>
        ))}
      </div>
    ) : (
      <span className="no-material">
        No dedicated exam PDF in the prep folder. Use course chapters and add your own
        past-paper links in notes.
      </span>
    );

  const visibleResources = useMemo(() => {
    if (!hideDone) return s.resources;
    return s.resources.filter((r) => !st.resourceCompletion[r.id]);
  }, [hideDone, s.resources, st.resourceCompletion]);

  const copyNotes = useCallback(async () => {
    const text = st.notes.trim();
    if (!text) {
      setCopyHint("empty");
      setTimeout(() => setCopyHint("idle"), 2000);
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopyHint("copied");
      setTimeout(() => setCopyHint("idle"), 2000);
    } catch {
      setCopyHint("fail");
      setTimeout(() => setCopyHint("idle"), 2800);
    }
  }, [st.notes]);

  const resourcesBlock = !isZeroRes ? (
    <div>
      <div className="section-label-row">
        <div className="section-label section-label--plain">Study resources</div>
        <label className="filter-chip">
          <input
            type="checkbox"
            checked={hideDone}
            onChange={(e) => setHideDone(e.target.checked)}
          />
          <span>Incomplete only</span>
        </label>
      </div>
      {hideDone && visibleResources.length === 0 ? (
        <p className="resource-filter-empty">
          Nothing left to tick here. Turn off Incomplete only to browse every file again.
        </p>
      ) : (
        <div className="resources-list">
          {visibleResources.map((r) => {
            const done = st.resourceCompletion[r.id] ?? false;
            return (
              <div key={r.id} className={`resource-row${done ? " is-done" : ""}`}>
                <span className="resource-name" title={r.name}>
                  {r.name}
                </span>
                <div className="resource-row-actions">
                  <span className="resource-status">{done ? "Done" : "Todo"}</span>
                  <label className="toggle" htmlFor={`res-${r.id}`}>
                    <span className="visually-hidden">Mark {r.name} as complete</span>
                    <input
                      id={`res-${r.id}`}
                      type="checkbox"
                      checked={done}
                      onChange={(e) => onResourceChange(r.id, e.target.checked)}
                    />
                    <span className="toggle-track" aria-hidden />
                    <span className="toggle-thumb" aria-hidden />
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  ) : (
    <div>
      <div className="section-label">Study resources</div>
      <div className="zero-res-notice">
        <strong>No materials in this folder yet.</strong> Add your own practice PDFs or links
        elsewhere, and use the checklist below: create a personal summary (one page or structured
        note file outside this app), then mark Summary created when done. After one full pass,
        mark Summary revised. This subject&apos;s progress score depends entirely on these two
        items.
      </div>
    </div>
  );

  return (
    <div className={`subject-card${collapsed ? " collapsed" : ""}`} id={`subj-${s.id}`}>
      <div
        className="subject-header"
        role="button"
        tabIndex={0}
        aria-expanded={!collapsed}
        aria-controls={`body-${s.id}`}
        onClick={onToggleCollapsed}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggleCollapsed();
          }
        }}
      >
        <div>
          <span className="subject-order">Exam {s.order} of 9</span>
          <div className="subject-title">{s.title}</div>
          <div className="subject-meta-row">
            <span className="subject-date">
              {s.dayFR} {s.date} &nbsp; {s.start.slice(11)}–{s.end.slice(11)}
            </span>
            <span
              className={`session-badge session-${s.session === "standard" ? "standard" : "compact"}`}
            >
              {s.session === "standard" ? "Standard session" : "Compact session"}
            </span>
          </div>
        </div>
        <div className="subject-header-right">
          <div className="subject-score-block">
            <div className="subject-pct">{sc}%</div>
            <div className="subject-pct-label">Readiness</div>
          </div>
          <button
            type="button"
            className="collapse-btn"
            aria-label="Toggle section"
            onClick={(e) => {
              e.stopPropagation();
              onToggleCollapsed();
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden>
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        </div>
      </div>
      <div className="subject-progress-bar">
        <div className="subject-progress-fill" style={{ width: `${sc}%` }} />
      </div>

      <div className="subject-body" id={`body-${s.id}`}>
        <div className="exam-info">
          <div className="exam-info-grid">
            <span className="info-key">Date</span>
            <span className="info-val">
              {s.dayFR}, {s.date}
            </span>
            <span className="info-key">Time</span>
            <span className="info-val">
              {s.start.slice(11)} → {s.end.slice(11)}
            </span>
            <span className="info-key">Duration</span>
            <span className="info-val">{s.duration}</span>
            <span className="info-key">Session</span>
            <span className="info-val">
              {s.session === "standard" ? "Standard session" : "Compact session"}
            </span>
            <span className="info-key">Materials</span>
            <span className="info-val">{materialsBlock}</span>
          </div>
        </div>

        <div className="baseline-block">
          <div className="baseline-label">Exam overview</div>
          <p className="baseline-text">{s.baseline}</p>
        </div>

        {resourcesBlock}

        <div>
          <div className="section-label">Personal summary</div>
          <div className="summary-controls">
            <label
              className={`checkbox-row${st.summaryCreated ? " is-checked" : ""}`}
              htmlFor={`sc-${s.id}`}
            >
              <input
                id={`sc-${s.id}`}
                type="checkbox"
                checked={st.summaryCreated}
                onChange={(e) => onSummaryCreatedChange(e.target.checked)}
              />
              <span className="checkbox-label">I created my own summary for this subject</span>
            </label>
            <label
              className={`checkbox-row${st.summaryRevised ? " is-checked" : ""}`}
              htmlFor={`sr-${s.id}`}
            >
              <input
                id={`sr-${s.id}`}
                type="checkbox"
                checked={st.summaryRevised}
                onChange={(e) => onSummaryRevisedChange(e.target.checked)}
              />
              <span className="checkbox-label">I revised my summary at least once</span>
            </label>
          </div>
        </div>

        <div>
          <div className="section-label-row">
            <div className="section-label section-label--plain">Notes</div>
            <div className="notes-toolbar">
              <button type="button" className="text-btn" onClick={copyNotes}>
                Copy notes
              </button>
              {copyHint !== "idle" ? (
                <span className="notes-toolbar-hint" role="status" aria-live="polite">
                  {copyHint === "copied" && "Copied"}
                  {copyHint === "empty" && "Nothing to copy"}
                  {copyHint === "fail" && "Copy blocked"}
                </span>
              ) : null}
            </div>
          </div>
          <textarea
            className="notes-field"
            id={`notes-${s.id}`}
            maxLength={2000}
            placeholder="Add study notes, reminders, or links for this subject..."
            aria-label={`Notes for ${s.title}`}
            value={st.notes}
            onChange={(e) => onNotesChange(e.target.value)}
          />
        </div>

        <div className="score-row">
          <span className="score-label">Subject readiness</span>
          <div className="score-bar-wrap">
            <div className="bar">
              <div className="bar-fill" style={{ width: `${sc}%` }} />
            </div>
            {scoreNote ? <div className="score-note">{scoreNote}</div> : null}
          </div>
          <span className="score-pct-inline">{sc}%</span>
        </div>
      </div>
    </div>
  );
}
