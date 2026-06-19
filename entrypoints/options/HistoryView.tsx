import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { errorMessage, fetchWorklogStats } from '../../utils/api';
import { lastMonths, minutesToHm, monthRangeYMD } from '../../utils/format';
import type { WorklogStatRow } from '../../utils/types';

const MONTHS_BACK = 6;

type MonthState = {
  key: string;
  label: string;
  year: number;
  month: number;
  status: 'loading' | 'loaded' | 'error';
  rows: WorklogStatRow[];
  totalMinutes: number;
  error?: string;
};

function totalLabel(month: MonthState): string {
  switch (month.status) {
    case 'loading':
      return '…';
    case 'error':
      return '—';
    case 'loaded':
      return minutesToHm(month.totalMinutes);
  }
}

export function HistoryView() {
  const [months, setMonths] = useState<MonthState[]>([]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const initial: MonthState[] = lastMonths(MONTHS_BACK).map((month) => ({
      ...month,
      status: 'loading' as const,
      rows: [],
      totalMinutes: 0,
    }));
    setMonths(initial);
    const first = initial[0];
    if (first) setExpanded({ [first.key]: true });

    let cancelled = false;
    initial.forEach(async (month) => {
      const { start, end } = monthRangeYMD(month.year, month.month);

      try {
        const rows = await fetchWorklogStats(start, end);
        if (cancelled) return;
        const totalMinutes = rows.reduce((sum, row) => sum + row.workedMinutes, 0);
        setMonths((prev) =>
          prev.map((existing) =>
            existing.key === month.key
              ? { ...existing, status: 'loaded' as const, rows, totalMinutes }
              : existing,
          ),
        );
      } catch (e) {
        if (cancelled) return;
        const error = errorMessage(e, 'Error loading history.');
        setMonths((prev) =>
          prev.map((existing) =>
            existing.key === month.key
              ? { ...existing, status: 'error' as const, error }
              : existing,
          ),
        );
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const toggle = (key: string) => setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <Card>
      <CardTitle>Worklog history</CardTitle>
      <div className="flex flex-col gap-1.5">
        {months.map((month) => (
          <div key={month.key} className="overflow-hidden rounded-md border">
            <Button
              variant="ghost"
              onClick={() => toggle(month.key)}
              className="h-auto w-full justify-between rounded-none bg-background px-3 py-2.5 font-normal text-foreground text-sm"
            >
              <span className="font-bold">{month.label}</span>
              <span className="font-bold text-brand-500 tabular-nums">{totalLabel(month)}</span>
            </Button>

            {expanded[month.key] && month.status === 'error' && (
              <p className="px-3 pb-2.5 text-[13px] text-destructive">{month.error}</p>
            )}

            {expanded[month.key] &&
              month.status === 'loaded' &&
              (month.rows.length === 0 ? (
                <p className="px-3 pb-2.5 text-[13px] text-muted-foreground">No entries.</p>
              ) : (
                <ul className="m-0 flex list-none flex-col p-0">
                  {[...month.rows]
                    .filter((row) => row.workedMinutes > 0)
                    .sort((rowA, rowB) => rowB.workedMinutes - rowA.workedMinutes)
                    .map((row) => (
                      <li
                        key={`${month.key}-${row.wuid}-${row.name}`}
                        className="flex items-center gap-2 border-t px-3 py-2"
                      >
                        <span className="min-w-0 flex-1">
                          <strong>{row.name || row.wuid || '—'}</strong>
                          {row.comment ? (
                            <span className="text-muted-foreground"> — {row.comment}</span>
                          ) : null}
                        </span>
                        <span className="shrink-0 font-bold text-muted-foreground tabular-nums">
                          {minutesToHm(row.workedMinutes)}
                        </span>
                      </li>
                    ))}
                </ul>
              ))}
          </div>
        ))}
      </div>
    </Card>
  );
}
