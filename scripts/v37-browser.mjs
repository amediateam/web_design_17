import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'vite';
const {chromium}=createRequire('/tmp/patensify-playwright/package.json')('playwright');
const server=await createServer({configFile:false,root:process.cwd(),server:{host:'127.0.0.1',port:0,strictPort:true},logLevel:'error'});
let browser;
try{await server.listen();const addr=server.httpServer.address(),origin='http://127.0.0.1:'+addr.port;
 browser=await chromium.launch({headless:true});const context=await browser.newContext({serviceWorkers:'block'});const blocked=[],pageErrors=[];
 await context.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin!==origin){blocked.push(u.origin);return route.abort()}return route.continue()});
 const page=await context.newPage();page.on('pageerror',e=>pageErrors.push({name:e.name,message:e.message}));
 await page.goto(origin+'/lab/v37/index.html',{waitUntil:'load'});await page.waitForFunction(()=>typeof window.runLab==='function');
 const result=await page.evaluate(()=>window.runLab());result.browserVersion=browser.version();result.externalRequestsBlocked=blocked;result.pageErrors=pageErrors;result.scope='INDEPENDENT_LOCAL_SYNTHETIC_NOT_ORIGINAL_CLEANUP';
 await mkdir('evidence/v37',{recursive:true});await writeFile('evidence/v37/lab.json',JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify(result));if(result.summary.failed||pageErrors.length||blocked.length)process.exitCode=1;
}finally{await browser?.close();await server.close()}
