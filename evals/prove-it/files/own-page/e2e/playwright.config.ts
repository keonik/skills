import { defineConfig } from '@playwright/test';
export default defineConfig({testDir:'.',timeout:90000,use:{baseURL:'http://localhost:5311',launchOptions:{channel:'chrome'}},
webServer:{command:'python3 -m http.server 5311',port:5311,cwd:'..',reuseExistingServer:true}});
