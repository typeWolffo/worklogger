import { ENVIRONMENTS } from '../utils/config';
import { authStore } from '../utils/storage';

export default defineContentScript({
  matches: ENVIRONMENTS.map((environment) => `${new URL(environment.frontend).origin}/*`),
  main() {
    const env = ENVIRONMENTS.find((e) => e.frontend === location.origin);
    if (!env) return;

    const sync = () => syncToken(env.api, env.frontend);
    sync();
    setInterval(sync, 60_000);
    window.addEventListener('focus', sync);
  },
});

async function syncToken(apiBase: string, frontendOrigin: string) {
  const found = readFreshestAuth0Token();

  if (!found) return;

  await authStore.setValue({
    token: found.token,
    expiresAt: found.expiresAt,
    apiBase,
    frontendOrigin,
  });
}

function readFreshestAuth0Token(): { token: string; expiresAt: number } | null {
  let best: { token: string; expiresAt: number } | null = null;

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);

    if (!key?.startsWith('@@auth0spajs@@')) continue;

    try {
      const raw = localStorage.getItem(key);

      if (!raw) continue;

      const parsed = JSON.parse(raw);
      const token: unknown = parsed?.body?.access_token;
      const expiresAt: number = typeof parsed?.expiresAt === 'number' ? parsed.expiresAt : 0;

      if (typeof token === 'string' && token && (!best || expiresAt > best.expiresAt)) {
        best = { token, expiresAt };
      }
    } catch {
      // ignore malformed cache entry
    }
  }

  return best;
}
