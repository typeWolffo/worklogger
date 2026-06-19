import tailwindcss from '@tailwindcss/vite';
import { loadEnv } from 'vite';
import { defineConfig } from 'wxt';

const env = loadEnv('production', process.cwd(), 'WXT_PUBLIC_');

const hostPermissions = [
  env.WXT_PUBLIC_LOCAL_FRONTEND,
  env.WXT_PUBLIC_LOCAL_API,
  env.WXT_PUBLIC_DEPLOYED_FRONTEND,
  env.WXT_PUBLIC_DEPLOYED_API,
].map((url) => `${new URL(url).origin}/*`);

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: {
    name: 'DM3 Worklogger',
    description: 'Timer + fast worklog entry for DM3',
    permissions: ['storage'],
    host_permissions: hostPermissions,
  },
});
