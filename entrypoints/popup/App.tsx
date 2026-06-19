import { useEffect, useState } from 'react';
import { browser } from 'wxt/browser';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { submitWorklog } from '../../utils/api';
import { buildWorklogLine, elapsedLabel, toDateStr, toTimeStr } from '../../utils/format';
import { authStore, favoritesStore, runningTimerStore } from '../../utils/storage';
import type { DraftWorklog, Favorite, RunningTimer } from '../../utils/types';

type Status =
  | { kind: 'idle' }
  | { kind: 'sending' }
  | { kind: 'error'; message: string }
  | { kind: 'success'; message: string };

export function App() {
  const [favorites, setFavorites] = useState<Favorite[] | null>(null);
  const [timer, setTimer] = useState<RunningTimer | null>(null);
  const [hasToken, setHasToken] = useState<boolean | null>(null);
  const [selectedWuid, setSelectedWuid] = useState('');
  const [draft, setDraft] = useState<DraftWorklog | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  useEffect(() => {
    const evalToken = (a: Awaited<ReturnType<typeof authStore.getValue>>) =>
      setHasToken(!!a?.token && a.expiresAt * 1000 > Date.now());

    favoritesStore.getValue().then(setFavorites);
    runningTimerStore.getValue().then(setTimer);
    authStore.getValue().then(evalToken);

    const unwatchFav = favoritesStore.watch(setFavorites);
    const unwatchTimer = runningTimerStore.watch(setTimer);
    const unwatchAuth = authStore.watch(evalToken);

    return () => {
      unwatchFav();
      unwatchTimer();
      unwatchAuth();
    };
  }, []);

  useEffect(() => {
    if (!timer) return;
    const id = setInterval(() => setNow(Date.now()), 1000);

    return () => clearInterval(id);
  }, [timer]);

  useEffect(() => {
    if (favorites?.length && !selectedWuid) setSelectedWuid(favorites[0].wuid);
  }, [favorites, selectedWuid]);

  const start = async () => {
    const fav = favorites?.find((f) => f.wuid === selectedWuid);
    if (!fav) return;
    setStatus({ kind: 'idle' });
    await runningTimerStore.setValue({
      wuid: fav.wuid,
      name: fav.name,
      startedAt: new Date().toISOString(),
    });
  };

  const stop = async () => {
    if (!timer) return;
    const startDate = new Date(timer.startedAt);
    const endDate = new Date();
    setDraft({
      date: toDateStr(startDate),
      start: toTimeStr(startDate),
      end: toTimeStr(endDate),
      wuid: timer.wuid,
      taskId: '',
      comment: '',
    });
    await runningTimerStore.setValue(null);
  };

  const send = async () => {
    if (!draft) return;
    setStatus({ kind: 'sending' });

    try {
      const res = await submitWorklog(buildWorklogLine(draft));
      const minutes: number | undefined = res?.data?.attributes?.minutes_imported;
      setStatus({ kind: 'success', message: minutes ? `Zapisano (${minutes} min).` : 'Zapisano.' });
      setDraft(null);
    } catch (e) {
      setStatus({ kind: 'error', message: e instanceof Error ? e.message : 'Błąd wysyłki.' });
    }
  };

  const patchDraft = (patch: Partial<DraftWorklog>) =>
    setDraft((d) => (d ? { ...d, ...patch } : d));

  const openOptions = async () => {
    try {
      await browser.runtime.openOptionsPage();
    } catch {
      await browser.tabs.create({ url: browser.runtime.getURL('/options.html') });
    }
  };

  const openHistory = () =>
    browser.tabs.create({ url: browser.runtime.getURL('/options.html#history') });

  if (favorites === null || hasToken === null) {
    return (
      <Shell>
        <p className="text-[13px] text-muted-foreground">Loading…</p>
      </Shell>
    );
  }

  const renderBody = (favs: Favorite[]) => {
    if (draft) {
      return (
        <EditForm
          draft={draft}
          onChange={patchDraft}
          onSend={send}
          onCancel={() => {
            setDraft(null);
            setStatus({ kind: 'idle' });
          }}
          sending={status.kind === 'sending'}
        />
      );
    }

    if (timer) {
      return (
        <div className="flex flex-col gap-2">
          <div className="flex flex-col items-center gap-1 rounded-lg border border-running-border bg-running p-4">
            <div className="text-center font-bold text-foreground" title={timer.wuid}>
              {timer.name}
            </div>
            <div className="text-[32px] font-extrabold text-brand-500 tabular-nums tracking-[1px]">
              {elapsedLabel(now - new Date(timer.startedAt).getTime())}
            </div>
          </div>
          <Button variant="destructive" onClick={stop}>
            Stop
          </Button>
        </div>
      );
    }

    if (favs.length === 0) {
      return (
        <div className="flex flex-col gap-2">
          <p className="text-[13px] text-muted-foreground">No favorites added.</p>
          <Button variant="outline" onClick={openOptions}>
            Add project in settings
          </Button>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-2">
        <Label htmlFor="fav">Project (wuid)</Label>
        <Select value={selectedWuid} onValueChange={setSelectedWuid}>
          <SelectTrigger id="fav">
            <SelectValue placeholder="Select a project" />
          </SelectTrigger>
          <SelectContent>
            {favs.map((f) => (
              <SelectItem key={f.wuid} value={f.wuid}>
                {f.name} — {f.wuid}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button onClick={start}>Start</Button>
        <Button variant="link" onClick={openOptions}>
          Manage projects
        </Button>
        <Button variant="link" onClick={openHistory}>
          History
        </Button>
      </div>
    );
  };

  return (
    <Shell>
      {hasToken === false && (
        <div className="flex items-center justify-between gap-2 rounded-md border border-brand-200 bg-brand-100 px-3 py-2 text-[13px] text-brand-600">
          <span>No valid DM3 token.</span>
          <Button
            variant="link"
            className="whitespace-nowrap font-bold text-brand-600 hover:text-brand-600"
            onClick={() => browser.runtime.sendMessage({ type: 'OPEN_DM3_TO_REFRESH' })}
          >
            Refresh (open DM3)
          </Button>
        </div>
      )}

      {renderBody(favorites)}

      {status.kind === 'error' && <p className="text-[13px] text-destructive">{status.message}</p>}
      {status.kind === 'success' && <p className="text-[13px] text-success">{status.message}</p>}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex w-80 flex-col gap-2 bg-background p-4">
      <header className="flex items-center justify-between border-b pb-3 font-extrabold text-base">
        <strong className="inline-flex items-center">
          <span className="mr-2 inline-block size-2.5 rounded-[3px] bg-brand-500" />
          DM3 Worklogger
        </strong>
      </header>
      {children}
    </div>
  );
}

function EditForm({
  draft,
  onChange,
  onSend,
  onCancel,
  sending,
}: {
  draft: DraftWorklog;
  onChange: (patch: Partial<DraftWorklog>) => void;
  onSend: () => void;
  onCancel: () => void;
  sending: boolean;
}) {
  const context = draft.taskId.trim() ? `${draft.wuid}-${draft.taskId.trim()}` : draft.wuid;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2 *:flex-1">
        <Field id="date" label="Date">
          <Input
            id="date"
            type="date"
            value={draft.date}
            onChange={(e) => onChange({ date: e.target.value })}
          />
        </Field>
      </div>
      <div className="flex gap-2 *:flex-1">
        <Field id="start" label="From">
          <Input
            id="start"
            type="time"
            value={draft.start}
            onChange={(e) => onChange({ start: e.target.value })}
          />
        </Field>
        <Field id="end" label="To">
          <Input
            id="end"
            type="time"
            value={draft.end}
            onChange={(e) => onChange({ end: e.target.value })}
          />
        </Field>
      </div>
      <Field id="task" label={`Task id (for wuid: ${draft.wuid})`}>
        <Input
          id="task"
          type="text"
          placeholder="e.g., ID10"
          value={draft.taskId}
          onChange={(e) => onChange({ taskId: e.target.value })}
        />
      </Field>
      <Field id="comment" label="Comment">
        <Input
          id="comment"
          type="text"
          placeholder="e.g., worked on the API integration"
          value={draft.comment}
          onChange={(e) => onChange({ comment: e.target.value })}
        />
      </Field>

      <code className="block whitespace-pre-wrap wrap-break-word rounded-md border bg-surface px-3 py-2 font-mono text-muted-foreground text-xs">
        {draft.date} {draft.start} {draft.end} {context}
        {draft.comment.trim() ? ` ${draft.comment.trim()}` : ''}
      </code>

      <div className="flex gap-2 *:flex-1">
        <Button onClick={onSend} disabled={sending}>
          {sending ? 'Sending…' : 'Send worklog'}
        </Button>
        <Button variant="neutral" onClick={onCancel} disabled={sending}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}
