export type Favorite = {
  wuid: string;
  name: string;
};

export type Project = {
  id: string;
  wuid: string;
  name: string;
};

export type RunningTimer = {
  wuid: string;
  name: string;
  startedAt: string;
};

export type AuthToken = {
  token: string;
  expiresAt: number;
  apiBase: string;
  frontendOrigin: string;
};

export type DraftWorklog = {
  date: string;
  start: string;
  end: string;
  wuid: string;
  taskId: string;
  comment: string;
};

export type WorklogStatRow = {
  wuid: string;
  name: string;
  workedMinutes: number;
  comment: string;
};
