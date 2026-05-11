import { SUBJECTS } from "./subjects";
import type { AppPersistState, SubjectDef, SubjectPersist } from "./types";

export const W_RES = 0.7;
export const W_SUM = 0.3;

export function isExamFile(name: string): boolean {
  return /exam|Examen|Correction exam/i.test(name);
}

export function defaultSubjectState(s: SubjectDef): SubjectPersist {
  const resourceCompletion: Record<string, boolean> = {};
  s.resources.forEach((r) => {
    resourceCompletion[r.id] = false;
  });
  return {
    resourceCompletion,
    summaryCreated: false,
    summaryRevised: false,
    notes: "",
  };
}

export function createInitialAppState(): AppPersistState {
  const subjects: Record<string, SubjectPersist> = {};
  SUBJECTS.forEach((s) => {
    subjects[s.id] = defaultSubjectState(s);
  });
  return { schemaVersion: 1, theme: "light", subjects };
}

export function score(
  subjectId: string,
  subjects: Record<string, SubjectPersist>,
): number {
  const s = SUBJECTS.find((x) => x.id === subjectId);
  if (!s) return 0;
  const st = subjects[subjectId];
  if (!st) return 0;
  const R = s.resources.length;
  const r =
    R === 0 ? 0 : s.resources.filter((res) => st.resourceCompletion[res.id]).length;
  const S1 = st.summaryCreated ? 1 : 0;
  const S2 = st.summaryRevised ? 1 : 0;
  const Pres = R > 0 ? r / R : 0;
  const Psum = (S1 + S2) / 2;
  if (R === 0) return Math.round(100 * Psum);
  return Math.round(100 * (W_RES * Pres + W_SUM * Psum));
}

export function globalScore(subjects: Record<string, SubjectPersist>): number {
  const avg =
    SUBJECTS.reduce((a, s) => a + score(s.id, subjects), 0) / SUBJECTS.length;
  return Math.round(avg);
}

export function formatDateLine(s: SubjectDef): string {
  return `${s.dayFR} ${s.date} — ${s.start.slice(11)} → ${s.end.slice(11)}`;
}

export function countdown(startISO: string): string | null {
  const now = Date.now();
  const then = new Date(startISO).getTime();
  const diff = then - now;
  if (diff <= 0) return null;
  const days = Math.floor(diff / 86400000);
  const hrs = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  if (days > 0) return `in ${days}d ${hrs}h`;
  if (hrs > 0) return `in ${hrs}h ${mins}m`;
  return `in ${mins}m`;
}

export function nextExam(): SubjectDef {
  const now = Date.now();
  for (const s of SUBJECTS) {
    if (new Date(s.end).getTime() > now) return s;
  }
  return SUBJECTS[0]!;
}

export function isPast(s: SubjectDef): boolean {
  return new Date(s.end).getTime() < Date.now();
}
