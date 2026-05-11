"use client";

import type { ChangeEvent } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SubjectCard } from "@/components/SubjectCard";
import { SUBJECTS } from "@/lib/subjects";
import {
  countdown,
  createInitialAppState,
  formatDateLine,
  globalScore,
  isPast,
  nextExam,
  score,
} from "@/lib/scoring";
import {
  parseStoredState,
  serializeState,
  STORAGE_KEY,
  testStorageAvailable,
} from "@/lib/storage";
import type { AppPersistState } from "@/lib/types";
import { firstSubjectBelowFullReadiness } from "@/lib/uxNavigation";

function ThemeIcon({ dark }: { dark: boolean }) {
  if (dark) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden className="theme-icon-moon">
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  );
}

function IconUp() {
  return (
    <svg viewBox="0 0 24 24" width={20} height={20} aria-hidden>
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 19V5M5 12l7-7 7 7"
      />
    </svg>
  );
}

function IconList() {
  return (
    <svg viewBox="0 0 24 24" width={20} height={20} aria-hidden>
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"
      />
    </svg>
  );
}

export function PrepTrackerApp() {
  const [appState, setAppState] = useState<AppPersistState>(() => createInitialAppState());
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [storageOk, setStorageOk] = useState(true);
  const [tick, setTick] = useState(0);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveHintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const [saveHint, setSaveHint] = useState<"idle" | "saved" | "failed">("idle");
  const [banner, setBanner] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [fabVisible, setFabVisible] = useState(false);

  useEffect(() => {
    setStorageOk(testStorageAvailable());
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = parseStoredState(raw);
    if (parsed) {
      setAppState(parsed);
      document.documentElement.setAttribute(
        "data-theme",
        parsed.theme === "dark" ? "dark" : "light",
      );
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute(
      "data-theme",
      appState.theme === "dark" ? "dark" : "light",
    );
  }, [appState.theme]);

  useEffect(() => {
    if (!storageOk) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, serializeState(appState));
        setSaveHint("saved");
        if (saveHintTimerRef.current) clearTimeout(saveHintTimerRef.current);
        saveHintTimerRef.current = setTimeout(() => setSaveHint("idle"), 2200);
      } catch {
        setSaveHint("failed");
        if (saveHintTimerRef.current) clearTimeout(saveHintTimerRef.current);
        saveHintTimerRef.current = setTimeout(() => setSaveHint("idle"), 4000);
      }
    }, 300);
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [appState, storageOk]);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onScroll = () => setFabVisible(window.scrollY > 280);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.tagName === "SELECT" ||
          el.isContentEditable)
      ) {
        if (e.key === "Escape" && helpOpen) setHelpOpen(false);
        return;
      }
      if (e.key === "?" || (e.shiftKey && e.key === "/")) {
        e.preventDefault();
        setHelpOpen((v) => !v);
      }
      if (e.key === "Escape" && helpOpen) {
        e.preventDefault();
        setHelpOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [helpOpen]);

  useEffect(() => {
    if (!helpOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [helpOpen]);

  const ne = useMemo(() => nextExam(), [tick]);
  const gs = useMemo(() => globalScore(appState.subjects), [appState.subjects]);
  const cd = useMemo(() => countdown(ne.start), [ne.start, tick]);

  const subjectScores = useMemo(
    () =>
      SUBJECTS.map((s) => ({
        id: s.id,
        title: s.title,
        pct: score(s.id, appState.subjects),
      })),
    [appState.subjects],
  );

  const nextGapId = useMemo(
    () => firstSubjectBelowFullReadiness(appState.subjects),
    [appState.subjects],
  );

  const toggleTheme = useCallback(() => {
    setAppState((prev) => ({
      ...prev,
      theme: prev.theme === "dark" ? "light" : "dark",
    }));
  }, []);

  const toggleCollapsed = useCallback((id: string) => {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const expandAll = useCallback(() => {
    setCollapsed(Object.fromEntries(SUBJECTS.map((s) => [s.id, false])));
  }, []);

  const collapseAll = useCallback(() => {
    setCollapsed(Object.fromEntries(SUBJECTS.map((s) => [s.id, true])));
  }, []);

  const scrollToId = useCallback((id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const goNextGap = useCallback(() => {
    const id = firstSubjectBelowFullReadiness(appState.subjects);
    if (!id) {
      setBanner("All subjects are at 100% readiness.");
      setTimeout(() => setBanner(null), 3200);
      return;
    }
    setCollapsed((prev) => ({ ...prev, [id]: false }));
    window.setTimeout(() => {
      document.getElementById(`subj-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  }, [appState.subjects]);

  const exportBackup = useCallback(() => {
    const blob = new Blob([serializeState(appState)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `s2prep-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBanner("Backup file downloaded to your device.");
    setTimeout(() => setBanner(null), 4000);
  }, [appState]);

  const onImportFile = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    void file.text().then((text) => {
      const parsed = parseStoredState(text);
      if (!parsed) {
        setBanner("Import failed: the file is not a valid backup.");
        setTimeout(() => setBanner(null), 5500);
        return;
      }
      setAppState(parsed);
      document.documentElement.setAttribute(
        "data-theme",
        parsed.theme === "dark" ? "dark" : "light",
      );
      setBanner("Backup imported. On-screen progress now matches the file.");
      setTimeout(() => setBanner(null), 5500);
    });
  }, []);

  const onResourceChange = useCallback((sid: string, rid: string, checked: boolean) => {
    setAppState((prev) => {
      const sub = prev.subjects[sid];
      if (!sub) return prev;
      return {
        ...prev,
        subjects: {
          ...prev.subjects,
          [sid]: {
            ...sub,
            resourceCompletion: { ...sub.resourceCompletion, [rid]: checked },
          },
        },
      };
    });
  }, []);

  const onSummaryCreatedChange = useCallback((sid: string, checked: boolean) => {
    setAppState((prev) => {
      const sub = prev.subjects[sid];
      if (!sub) return prev;
      return {
        ...prev,
        subjects: {
          ...prev.subjects,
          [sid]: {
            ...sub,
            summaryCreated: checked,
            summaryRevised: checked ? sub.summaryRevised : false,
          },
        },
      };
    });
  }, []);

  const onSummaryRevisedChange = useCallback((sid: string, checked: boolean) => {
    setAppState((prev) => {
      const sub = prev.subjects[sid];
      if (!sub) return prev;
      return {
        ...prev,
        subjects: {
          ...prev.subjects,
          [sid]: {
            ...sub,
            summaryRevised: checked,
            summaryCreated: checked ? true : sub.summaryCreated,
          },
        },
      };
    });
  }, []);

  const onNotesChange = useCallback((sid: string, value: string) => {
    setAppState((prev) => {
      const sub = prev.subjects[sid];
      if (!sub) return prev;
      return {
        ...prev,
        subjects: {
          ...prev.subjects,
          [sid]: { ...sub, notes: value },
        },
      };
    });
  }, []);

  const dark = appState.theme === "dark";

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <div className={`persist-banner${storageOk ? "" : " is-visible"}`}>
        Persistence unavailable in this browser context. Progress will reset on close.
      </div>

      {banner ? (
        <div className="app-banner" role="status" aria-live="polite">
          {banner}
        </div>
      ) : null}

      <header className="site-header">
        <div className="header-inner">
          <div className="site-title">M1 DSB — Exams Planning</div>
          <div className="header-right">
            <div
              className="global-score"
              role="group"
              aria-label={`Overall readiness, ${gs}%`}
            >
              <span className="global-score-label" aria-hidden>
                <span className="global-score-label-full">Overall readiness</span>
                <span className="global-score-label-compact">Readiness</span>
              </span>
              <span className="global-score-val" aria-hidden>
                {gs}%
              </span>
            </div>
            <div className="header-actions">
              {storageOk ? (
                <span
                  className={`save-pill${saveHint === "saved" ? " save-pill--ok" : ""}${saveHint === "failed" ? " save-pill--bad" : ""}`}
                  role="status"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {saveHint === "idle" && "Auto-save on"}
                  {saveHint === "saved" && "Saved"}
                  {saveHint === "failed" && "Save failed"}
                </span>
              ) : null}
              <button
                type="button"
                className="icon-text-btn"
                onClick={() => setHelpOpen(true)}
                aria-expanded={helpOpen}
                aria-controls="help-panel"
              >
                Help
              </button>
            </div>
            <button
              type="button"
              className="theme-switch"
              role="switch"
              aria-checked={dark}
              aria-label="Toggle dark mode"
              onClick={toggleTheme}
            >
              <ThemeIcon dark={dark} />
              <span>{dark ? "Light mode" : "Dark mode"}</span>
            </button>
          </div>
        </div>
      </header>

      <div
        className="agenda-wrap"
        id="agenda-strip"
        role="navigation"
        aria-label="Exam timeline"
      >
        <div className="agenda">
          {SUBJECTS.map((s) => {
            const sc = score(s.id, appState.subjects);
            const isNext = s.id === ne.id;
            const past = isPast(s);
            return (
              <a
                key={s.id}
                className={`agenda-item${isNext ? " next-exam" : ""}${past ? " past-exam" : ""}`}
                href={`#subj-${s.id}`}
                aria-current={isNext ? "true" : undefined}
                aria-label={`${s.title}, ${s.date} ${s.start.slice(11)}, readiness ${sc}%`}
              >
                <span className="agenda-date">
                  {s.date.slice(0, 5)} {s.start.slice(11)}
                </span>
                <span className="agenda-subj">{s.title}</span>
                <span className={`agenda-score-pill${sc > 0 ? " done" : ""}`}>{sc}%</span>
              </a>
            );
          })}
        </div>
      </div>

      <main className="main" id="main-content" tabIndex={-1}>
        <div className="overview-card" id="overview">
          <div className="overview-grid">
            <div>
              <div className="overview-label">Next exam</div>
              <div className="next-exam-title">{ne.title}</div>
              <div className="next-exam-meta">{formatDateLine(ne)}</div>
              {cd ? <div className="next-exam-countdown">{cd}</div> : null}
            </div>
            <div>
              <div className="overview-label">Overall readiness</div>
              <div className="global-bar-wrap">
                <div className="global-bar-label">
                  <span>All subjects</span>
                  <span>{gs}%</span>
                </div>
                <div className="bar">
                  <div className="bar-fill" style={{ width: `${gs}%` }} />
                </div>
              </div>
              <div className="subject-scores-grid">
                {subjectScores.map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    className="score-chip score-chip--btn"
                    onClick={() => scrollToId(`subj-${row.id}`)}
                    aria-label={`Open ${row.title}, ${row.pct}% readiness`}
                  >
                    <div className="score-chip-name">{row.title}</div>
                    <div className="score-chip-val">{row.pct}%</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overview-actions" aria-label="Quick actions">
            <button type="button" className="btn-ghost" onClick={goNextGap} disabled={!nextGapId}>
              Next to review
            </button>
            <button type="button" className="btn-ghost" onClick={expandAll}>
              Expand all
            </button>
            <button type="button" className="btn-ghost" onClick={collapseAll}>
              Collapse all
            </button>
            <button type="button" className="btn-ghost" onClick={exportBackup}>
              Export backup
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => importInputRef.current?.click()}
            >
              Import backup
            </button>
            <input
              ref={importInputRef}
              type="file"
              className="visually-hidden"
              accept="application/json,.json"
              aria-label="Choose backup JSON file"
              onChange={onImportFile}
            />
          </div>
        </div>

        <div>
          {SUBJECTS.map((s) => (
            <SubjectCard
              key={s.id}
              subject={s}
              persist={appState.subjects[s.id]!}
              score={score(s.id, appState.subjects)}
              collapsed={Boolean(collapsed[s.id])}
              onToggleCollapsed={() => toggleCollapsed(s.id)}
              onResourceChange={(rid, checked) => onResourceChange(s.id, rid, checked)}
              onSummaryCreatedChange={(c) => onSummaryCreatedChange(s.id, c)}
              onSummaryRevisedChange={(c) => onSummaryRevisedChange(s.id, c)}
              onNotesChange={(v) => onNotesChange(s.id, v)}
            />
          ))}
        </div>
      </main>

      <div
        className={`fab-stack${fabVisible ? " fab-stack--visible" : ""}`}
        aria-label="Page navigation shortcuts"
      >
        <button
          type="button"
          className="fab"
          onClick={() => scrollToId("overview")}
          aria-label="Scroll to overview"
        >
          <IconUp />
        </button>
        <button
          type="button"
          className="fab"
          onClick={() => scrollToId("agenda-strip")}
          aria-label="Scroll to exam timeline"
        >
          <IconList />
        </button>
      </div>

      {helpOpen ? (
        <div className="help-backdrop" role="presentation" onClick={() => setHelpOpen(false)}>
          <div
            id="help-panel"
            className="help-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="help-panel-header">
              <h2 id="help-title" className="help-title">
                Using this planner
              </h2>
              <button
                type="button"
                className="help-close"
                onClick={() => setHelpOpen(false)}
                aria-label="Close help"
              >
                Close
              </button>
            </div>
            <ul className="help-list">
              <li>
                Progress is stored in this browser (about half a second after you change something).
                Use <strong>Export backup</strong> before clearing site data or switching devices.
              </li>
              <li>
                <strong>Import backup</strong> replaces what you see with the contents of a JSON file
                you exported earlier.
              </li>
              <li>
                <strong>Next to review</strong> jumps to the first exam block (in date order) that is
                still under 100% readiness.
              </li>
              <li>
                Each subject can show <strong>Incomplete only</strong> so long reading lists stay
                manageable.
              </li>
              <li>
                Press <kbd className="help-kbd">?</kbd> (or <kbd className="help-kbd">Shift</kbd> +{" "}
                <kbd className="help-kbd">/</kbd>) to toggle this panel. Press{" "}
                <kbd className="help-kbd">Esc</kbd> to close it.
              </li>
              <li>
                Score chips under overall readiness are buttons: they scroll straight to that
                subject.
              </li>
              <li>
                Floating buttons appear after you scroll: jump back to the overview or the timeline
                strip.
              </li>
            </ul>
          </div>
        </div>
      ) : null}
    </>
  );
}
