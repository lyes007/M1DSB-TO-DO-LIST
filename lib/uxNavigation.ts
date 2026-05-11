import { SUBJECTS } from "./subjects";
import { score } from "./scoring";
import type { AppPersistState } from "./types";

/** First subject in exam order with readiness below 100%, or null if all complete. */
export function firstSubjectBelowFullReadiness(
  subjects: AppPersistState["subjects"],
): string | null {
  for (const s of SUBJECTS) {
    if (score(s.id, subjects) < 100) return s.id;
  }
  return null;
}
