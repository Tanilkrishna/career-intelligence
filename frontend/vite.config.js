import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { sentryVitePlugin } from '@sentry/vite-plugin';

const uploadMaps = Boolean(process.env.SENTRY_AUTH_TOKEN);

export default defineConfig({
  build: { sourcemap: uploadMaps ? 'hidden' : false },
  plugins: [
    react(),
    tailwindcss(),
    uploadMaps && sentryVitePlugin({
      org: 'career-intelligence-i2',
      project: 'career-intelligence-frontend',
      authToken: process.env.SENTRY_AUTH_TOKEN,
      sourcemaps: { filesToDeleteAfterUpload: ['./dist/**/*.map'] },
    }),
  ],
});
