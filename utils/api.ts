import { DEFAULT_HAPPIX } from './config';
import { authStore } from './storage';
import type { AuthToken, Project, WorklogStatRow } from './types';

export class NoTokenError extends Error {
  constructor() {
    super('No valid token - please open Office app in your browser to refresh.');
    this.name = 'NoTokenError';
  }
}

export function errorMessage(e: unknown, fallback: string): string {
  return e instanceof Error ? e.message : fallback;
}

async function requireAuth(): Promise<AuthToken> {
  const auth = await authStore.getValue();

  if (!auth?.token || auth.expiresAt * 1000 <= Date.now()) {
    throw new NoTokenError();
  }

  return auth;
}

const JSON_API = 'application/vnd.api+json';

export async function searchProjects(query: string): Promise<Project[]> {
  const auth = await requireAuth();
  const url = new URL(`${auth.apiBase}/projects`);
  url.searchParams.set('filter[name][match]', query);
  url.searchParams.set('filter[archived]', 'false');
  url.searchParams.set('fields[projects]', 'name,wuid');
  url.searchParams.set('page[size]', '25');

  const res = await fetch(url.toString(), {
    headers: { Accept: JSON_API, Authorization: `Bearer ${auth.token}` },
  });

  if (!res.ok) {
    throw new Error(`Search failed (HTTP ${res.status}).`);
  }

  const json = await res.json();

  return (json?.data ?? [])
    .map((d: { id: string; attributes?: { name?: string; wuid?: string } }) => ({
      id: String(d.id),
      name: d.attributes?.name ?? '',
      wuid: d.attributes?.wuid ?? '',
    }))
    .filter((p: Project) => p.wuid);
}

export async function submitWorklog(line: string, happix = DEFAULT_HAPPIX) {
  const auth = await requireAuth();
  const res = await fetch(`${auth.apiBase}/schedule/time_entry_imports`, {
    method: 'POST',
    headers: {
      'Content-Type': JSON_API,
      Accept: JSON_API,
      Authorization: `Bearer ${auth.token}`,
    },
    body: JSON.stringify({
      data: {
        type: 'schedule_time_entry_imports',
        attributes: { time_entries_raw: line, happix },
      },
    }),
  });

  const json = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(extractError(json) ?? `Sending failed (HTTP ${res.status}).`);
  }

  return json;
}

function extractError(json: unknown): string | null {
  const errors = (json as { errors?: Array<Record<string, unknown>> } | null)?.errors;
  if (!Array.isArray(errors)) return null;
  const messages = errors
    .map(
      (e) =>
        (e.detail ?? e.title ?? (e.meta as { message?: string } | undefined)?.message) as
          | string
          | undefined,
    )
    .filter(Boolean);

  return messages.length ? messages.join('; ') : null;
}

export async function fetchWorklogStats(
  periodStart: string,
  periodEnd: string,
): Promise<WorklogStatRow[]> {
  const auth = await requireAuth();
  const url = new URL(`${auth.apiBase}/schedule/time_entries_stats`);

  url.searchParams.set('filter[period]', `${periodStart},${periodEnd}`);
  url.searchParams.set('include', 'work_unit');

  const res = await fetch(url.toString(), {
    headers: { Accept: JSON_API, Authorization: `Bearer ${auth.token}` },
  });

  if (!res.ok) {
    throw new Error(`Loading history failed (HTTP ${res.status}).`);
  }

  return parseWorklogStats(await res.json());
}

type JsonApiResource = {
  id: string;
  type: string;
  attributes?: Record<string, unknown>;
  relationships?: Record<string, { data?: { id?: string } | null }>;
};

function parseWorklogStats(json: {
  data?: JsonApiResource[];
  included?: JsonApiResource[];
}): WorklogStatRow[] {
  const workUnits = new Map<string, { wuid: string; name: string }>();

  for (const inc of json?.included ?? []) {
    if (inc.type === 'work_units') {
      workUnits.set(String(inc.id), {
        wuid: (inc.attributes?.wuid as string) ?? '',
        name: (inc.attributes?.name as string) ?? '',
      });
    }
  }

  return (json?.data ?? []).map((row) => {
    const wuId = row.relationships?.work_unit?.data?.id;
    const wu = wuId != null ? workUnits.get(String(wuId)) : undefined;

    return {
      wuid: wu?.wuid ?? '',
      name: wu?.name ?? '',
      workedMinutes: Number(row.attributes?.worked_minutes_exclusive ?? 0),
      comment: (row.attributes?.comment as string) ?? '',
    };
  });
}
