import { existsSync } from 'fs';
import { defineConfig, devices } from '/home/user/schema-telegram-botnest/node_modules/@playwright/test';
const executablePath = ['/opt/pw-browsers/chromium'].find((p) => existsSync(p));
export default defineConfig({
  testDir: '/tmp/claude-0/-home-user-schema-telegram-botnest/48664153-76a2-5bc5-9ce1-e34b7496677e/scratchpad/shots',
  testMatch: ['cabinet-shots.spec.ts'],
  retries: 0,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { ...devices['Desktop Chrome'], launchOptions: { executablePath }, baseURL: 'http://127.0.0.1:4173' },
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort --host 127.0.0.1',
    cwd: '/home/user/schema-telegram-botnest/webapp',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
