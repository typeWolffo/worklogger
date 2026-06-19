import { storage } from '#imports';

import type { AuthToken, Favorite, RunningTimer } from './types';

export const favoritesStore = storage.defineItem<Favorite[]>('local:favorites', {
  fallback: [],
});

export const runningTimerStore = storage.defineItem<RunningTimer | null>('local:runningTimer', {
  fallback: null,
});

export const authStore = storage.defineItem<AuthToken | null>('local:dm3Auth', {
  fallback: null,
});
