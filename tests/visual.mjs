import {browserSession,delay} from './cdp.mjs';
import {createPreviewServer} from '../scripts/preview-server.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
mkdirSync('test-results',{recursive:true});
const server=createPreviewServer(8766);
let b;
try{
  b=await browserSession('http://127.0.0.1:8766/index-preview.html?lang=zh',1366,768);
  await b.waitFor('!!window.DigestiveTool');await delay(350);
  writeFileSync('test-results/desktop-explore.png',Buffer.from((await b.call('Page.captureScreenshot',{captureBeyondViewport:true})).data,'base64'));
  console.log(JSON.stringify({state:await b.evaluate('DigestiveTool.getState()'),diagnostics:await b.evaluate('DigestiveTool.diagnostics()'),errors:b.errors,requests:b.requests}));
  await b.click('#feedButton');await b.click('#actionButton');
  await delay(150);
  writeFileSync('test-results/desktop-mouth.png',Buffer.from((await b.call('Page.captureScreenshot',{captureBeyondViewport:true})).data,'base64'));
  console.log('Layout:',JSON.stringify(await b.evaluate('({width:innerWidth,height:innerHeight,pageHeight:document.documentElement.scrollHeight,controlsBottom:document.querySelector("#transport").getBoundingClientRect().bottom+scrollY,sceneHeight:document.querySelector(".experiment-grid").getBoundingClientRect().height})')));
  await b.click('#eatingTab');await b.waitFor('DigestiveTool.getEatingState().assetsReady');
  for(const [width,height] of [[1366,768],[1920,1080],[390,844]]){
    await b.call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<760});
    for(const lang of ['ms','zh','en']){await b.click(`[data-lang="${lang}"]`);await b.evaluate('window.scrollTo({top:0,behavior:"instant"})');console.log('Eating layout:',JSON.stringify(await b.evaluate('({width:innerWidth,height:innerHeight,buttonBottom:document.querySelector("#eatStart").getBoundingClientRect().bottom,pageHeight:document.documentElement.scrollHeight,textColor:getComputedStyle(document.querySelector(".behaviour-choice")).color,scrollWidth:document.documentElement.scrollWidth})')));}
    writeFileSync(`test-results/eating-final-${width}.png`,Buffer.from((await b.call('Page.captureScreenshot',{captureBeyondViewport:true})).data,'base64'));
  }
}finally{await b?.close();server.close();}
