import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '../web/node_modules/playwright/index.mjs';

const root=new URL('../',import.meta.url),directory=new URL('docs/progress/P7/',root);
await mkdir(new URL('screenshots/',directory),{recursive:true});
const java=process.argv[2]??'/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home/bin/java';
const jar=fileURLToPath(new URL('server/build/libs/twisted-diary.jar',root));
const sarvam='http://127.0.0.1:18091',mock='http://127.0.0.1:8087';
assert.equal(await fetch(`${sarvam}/api/v1/health`).then(()=>true,()=>false),false,'Isolated capture port must be free.');
const app=spawn('/usr/bin/env',['SARVAM_API_KEY=fictional-p7-capture-key',java,'-jar',jar,'--server.port=18091','--spring.profiles.active=sarvam'],{cwd:fileURLToPath(root),stdio:['ignore','pipe','pipe']});
let output='';app.stdout.on('data',chunk=>{output+=chunk.toString();});app.stderr.on('data',chunk=>{output+=chunk.toString();});const exited=once(app,'exit');
const evidence=[],traffic=[];let browser;
try {
 let ready=false;
 for(let attempt=0;attempt<160;attempt++){assert.equal(app.exitCode,null);ready=await fetch(`${sarvam}/api/v1/health`).then(response=>response.ok,()=>false);if(ready)break;await new Promise(resolve=>setTimeout(resolve,100));}
 assert.ok(ready);assert.ok(output.includes('LIVE_SESSION_REQUIRED'));
 browser=await chromium.launch({channel:'chromium',headless:true,args:['--disable-gpu']});
 for(const [profile,base] of [['mock',mock],['sarvam-restricted',sarvam]]) {
  for(const [name,width] of [['mobile',390],['desktop',1440]]) {
   const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),page=await context.newPage();
   const record={profile,viewport:name,processingPosts:0,externalRequests:0,errors:[]};
   await page.route('**/*',route=>{const request=route.request(),url=new URL(request.url());if(url.origin!==base){record.externalRequests++;return route.abort();}if(!['GET','HEAD'].includes(request.method())){record.processingPosts++;return route.abort();}return route.continue();});
   page.on('pageerror',error=>record.errors.push(error.message));
   async function capture(state){await page.evaluate(()=>window.scrollTo(0,0));const layout=await page.evaluate(()=>({viewport:innerWidth,content:document.documentElement.scrollWidth}));assert.ok(layout.content<=layout.viewport);const file=`screenshots/${profile}-${name}-${state}.png`;await page.screenshot({path:fileURLToPath(new URL(file,directory)),fullPage:true});evidence.push({file,profile,width,state,horizontalOverflow:false});}
   await page.goto(`${base}/operator`);await page.getByRole('heading',{name:'Operator access',exact:true}).waitFor();await page.getByText(/Operator sign-in is unavailable here/).waitFor();await capture('operator');
   await page.goto(`${base}/sample`);await page.getByRole('button',{name:'Read in Hindi',exact:true}).click();await page.getByRole('button',{name:/Narrator.*Lekha/}).waitFor();await capture('sample-hindi');
   await page.getByRole('button',{name:'Listen',exact:true}).click();await page.getByRole('button',{name:'Pause',exact:true}).waitFor();await page.getByRole('button',{name:'Pause',exact:true}).click();
   assert.equal(record.processingPosts,0);assert.equal(record.externalRequests,0);assert.deepEqual(record.errors,[]);traffic.push(record);await context.close();
  }
 }
 assert.ok(!output.includes('fictional-p7-capture-key'));
} finally {await browser?.close();app.kill('SIGTERM');await exited;}
const artifactSha256=createHash('sha256').update(await readFile(jar)).digest('hex');
await writeFile(new URL('browser-capture.json',directory),JSON.stringify({artifactSha256,evidence,traffic,scope:'Actual packaged mock and unconfigured sarvam profiles; anonymous approved local sample playback only. No claim of a fresh Sarvam result.',paidProviderRequests:0,sarvamCredits:0,physicalMicrophone:false,physicalPhone:false},null,2)+'\n');
console.log(JSON.stringify({captures:evidence.length,providerPosts:0,sarvamCredits:0}));
