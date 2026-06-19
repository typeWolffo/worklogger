import type { DraftWorklog } from './types';

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function toTimeStr(d: Date): string {
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function elapsedLabel(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;

  return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
}

export function buildWorklogLine(d: DraftWorklog): string {
  const task = d.taskId.trim();
  const context = task ? `${d.wuid}-${task}` : d.wuid;
  const head = `${d.date}\t${d.start}\t${d.end}\t${context}`;
  const comment = d.comment.trim();

  return comment ? `${head} ${comment}` : head;
}

export function minutesToHm(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;

  return m ? `${h}h ${m}m` : `${h}h`;
}

export function monthLabel(year: number, month: number): string {
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(
    new Date(year, month, 1),
  );
}

export function monthRangeYMD(year: number, month: number): { start: string; end: string } {
  const lastDay = new Date(year, month + 1, 0).getDate();
  const mm = pad2(month + 1);

  return { start: `${year}-${mm}-01`, end: `${year}-${mm}-${pad2(lastDay)}` };
}

export function lastMonths(
  n: number,
): Array<{ year: number; month: number; key: string; label: string }> {
  const out: Array<{ year: number; month: number; key: string; label: string }> = [];
  const now = new Date();
  let y = now.getFullYear();
  let m = now.getMonth();

  for (let i = 0; i < n; i++) {
    out.push({ year: y, month: m, key: `${y}-${pad2(m + 1)}`, label: monthLabel(y, m) });
    m -= 1;

    if (m < 0) {
      m = 11;
      y -= 1;
    }
  }

  return out;
}
