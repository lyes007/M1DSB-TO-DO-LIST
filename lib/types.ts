export type Resource = {
  id: string;
  name: string;
};

export type SessionType = "standard" | "compact";

export type SubjectDef = {
  id: string;
  order: number;
  title: string;
  folder: string;
  dayFR: string;
  date: string;
  start: string;
  end: string;
  duration: string;
  session: SessionType;
  baseline: string;
  resources: Resource[];
};

export type SubjectPersist = {
  resourceCompletion: Record<string, boolean>;
  summaryCreated: boolean;
  summaryRevised: boolean;
  notes: string;
};

export type AppPersistState = {
  schemaVersion: 1;
  theme: "light" | "dark";
  subjects: Record<string, SubjectPersist>;
};
