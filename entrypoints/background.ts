import { browser } from 'wxt/browser';

import { ENVIRONMENTS } from '../utils/config';

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((message: { type?: string }) => {
    if (message?.type === 'OPEN_DM3_TO_REFRESH') {
      ENVIRONMENTS.forEach((env) => {
        browser.tabs.create({ url: env.frontend, active: false });
      });

      return Promise.resolve({ ok: true });
    }

    return undefined;
  });
});
