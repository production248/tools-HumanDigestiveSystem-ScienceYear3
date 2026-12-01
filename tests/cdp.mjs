import {spawn} from 'node:child_process';
import {existsSync,mkdtempSync,rmSync} from 'node:fs';
import {join,resolve,dirname,basename} from 'node:path';
import {tmpdir} from 'node:os';
export const delay=ms=>new Promise(r=>setTimeout(r,ms));
export async function browserSession(url,width=1440,height=1100) {
  const chrome=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync);
  if(!chrome)throw Error('Chrome / Edge not found');
  const port=9400+Math.floor(Math.random()*500),profile=mkdtempSync(join(tmpdir(),'edcloud-digestive-'));
  const browser=spawn(chrome,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,`--window-size=${width},${height}`,'about:blank'],{stdio:'ignore',windowsHide:true});
  let pages;
  for(let i=0;i<100;i++){try{pages=await fetch(`http://127.0.0.1:${port}/json`).then(r=>r.json());if(pages.some(p=>p.type==='page'))break;}catch{}await delay(100);}
  if(!pages)throw Error('Browser debug endpoint unavailable');
  const ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true});});
  let id=0;const pending=new Map(),events=[],errors=[],requests=[];
  ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}}else{events.push(m);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);if(m.method==='Log.entryAdded'&&m.params.entry.level==='error')errors.push(m.params.entry);if(m.method==='Network.responseReceived'&&m.params.response.status>=400)requests.push({url:m.params.response.url,status:m.params.response.status});}});
  function call(method,params={}){const n=++id;return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{pending.delete(n);reject(Error('CDP timeout '+method));},20000);pending.set(n,{resolve,reject,timer});ws.send(JSON.stringify({id:n,method,params}));});}
  async function evaluate(expression){const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;}
  async function waitFor(expression,timeout=12000){const started=Date.now();while(Date.now()-started<timeout){if(await evaluate(expression))return;await delay(50);}throw Error('Timed out: '+expression+' '+JSON.stringify(errors));}
  async function click(selector){const r=await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...r});await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...r});}
  async function close(){try{await call('Browser.close');}catch{}ws.close();browser.kill();await delay(400);try{const target=resolve(profile),tempRoot=resolve(tmpdir());if(dirname(target)!==tempRoot||!basename(target).startsWith('edcloud-digestive-'))throw Error('Unexpected test profile path');rmSync(target,{recursive:true,force:true,maxRetries:2});}catch{}}
  try{await call('Runtime.enable');await call('Log.enable');await call('Network.enable');await call('Page.enable');await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await call('Page.navigate',{url});}catch(error){await close();throw error;}
  return {call,evaluate,waitFor,click,close,events,errors,requests};
}
