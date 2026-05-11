import { SUBJECTS } from "./subjects";
import {
  createInitialAppState,
  defaultSubjectState,
} from "./scoring";
import type { AppPersistState } from "./types";

export const STORAGE_KEY = "s2prep-tracker-v1";

export function testStorageAvailable(): boolean {
  try {
    if (typeof window === "undefined") return false;
    localStorage.setItem("_s2prep_test", "1");
    localStorage.removeItem("_s2prep_test");
    return true;
  } catch {
    return false;
  }
}

export function parseStoredState(raw: string | null): AppPersistState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<AppPersistState>;
    if (parsed.schemaVersion !== 1 || !parsed.subjects || typeof parsed.subjects !== "object")
      return null;
    const base = createInitialAppState();
    const theme = parsed.theme === "dark" ? "dark" : "light";
    const subjects: AppPersistState["subjects"] = { ...base.subjects };
    for (const s of SUBJECTS) {
      const incoming = parsed.subjects[s.id] as SubjectPersistPartial | undefined;
      if (!incoming) continue;
      const def = defaultSubjectState(s);
      subjects[s.id] = {
        summaryCreated: Boolean(incoming.summaryCreated),
        summaryRevised: Boolean(incoming.summaryRevised),
        notes: typeof incoming.notes === "string" ? incoming.notes : "",
        resourceCompletion: {
          ...def.resourceCompletion,
          ...(typeof incoming.resourceCompletion === "object" &&
          incoming.resourceCompletion
            ? incoming.resourceCompletion
            : {}),
        },
      };
    }
    return { schemaVersion: 1, theme, subjects };
  } catch {
    return null;
  }
}

type SubjectPersistPartial = {
  resourceCompletion?: Record<string, boolean>;
  summaryCreated?: boolean;
  summaryRevised?: boolean;
  notes?: string;
};

export function serializeState(state: AppPersistState): string {
  return JSON.stringify(state);
}
