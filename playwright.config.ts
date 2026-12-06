import {defineConfig} from '@playwright/test';
const prefix=process.env.GITHUB_ACTIONS?'/Cpp_trainer/':'/';
const baseURL='http://127.0.0.1:4173'+prefix;
export default defineConfig({
 testDir:'./browser',
 testMatch:'**/*.e2e.ts',
 workers:1,
 timeout:30000,
 use:{baseURL,browserName:'chromium',headless:true,trace:'retain-on-failure',screenshot:'only-on-failure'},
 webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4173',url:baseURL,reuseExistingServer:false,timeout:30000},
});
