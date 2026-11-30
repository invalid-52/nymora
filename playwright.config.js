import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir:'tests/browser', workers:2, timeout:45000,
  use:{baseURL:'http://127.0.0.1:4183',channel:process.env.CHROME_CHANNEL || undefined, reducedMotion:'reduce',colorScheme:'dark'},
  webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4183 --strictPort',url:'http://127.0.0.1:4183',reuseExistingServer:false},
});