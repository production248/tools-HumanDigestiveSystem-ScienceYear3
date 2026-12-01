import {browserSession} from './cdp.mjs';
import {createPreviewServer} from '../scripts/preview-server.mjs';
import {writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const server=createPreviewServer(8768);let b;mkdirSync('test-results',{recursive:true});
const measurements=[];
try{
 b=await browserSession('http://127.0.0.1:8768/index-preview.html?lang=en',390,844);await b.waitFor('!!window.DigestiveTool');
 for(const width of [1366,768,390,320]){
  const height=width===1366?768:844;
  await b.call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<760});
  await b.click('#resetButton');
  for(const lang of ['ms','zh','en']){
   await b.click(`[data-lang="${lang}"]`);
   console.log(JSON.stringify({width,lang,overflow:await b.evaluate('document.documentElement.scrollWidth-innerWidth'),elements:await b.evaluate('Array.from(document.querySelectorAll("body *")).filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,12).map(e=>({tag:e.tagName,id:e.id,cls:e.className,right:e.getBoundingClientRect().right}))')}));
  }
  if(width===1366){
   await b.click('#feedButton');for(let i=0;i<5;i++)await b.click('#actionButton');await b.click('#nextButton');
   for(const lang of ['ms','zh','en']){await b.click(`[data-lang="${lang}"]`);await b.evaluate('window.scrollTo({top:0,behavior:"instant"})');const metric=await b.evaluate('({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,scrollX,controlsBottom:document.querySelector("#transport").getBoundingClientRect().bottom})');measurements.push({lang,height,...metric});assert.ok(metric.controlsBottom<=height,'Active desktop controls fit for '+lang);assert.ok(metric.scrollWidth<=width);console.log('Active-stage layout:',JSON.stringify(metric));}
   await b.click('#previousButton');console.log('Review layout:',JSON.stringify(await b.evaluate('({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,scrollX})')));await b.click('#resetButton');
  }
  writeFileSync(`test-results/layout-${width}.png`,Buffer.from((await b.call('Page.captureScreenshot',{captureBeyondViewport:true})).data,'base64'));
 }
 await b.click('#fullscreenToggle');await b.waitFor('DigestiveTool.diagnostics().fullscreenMode!=="none"');console.log('Fullscreen:',await b.evaluate('DigestiveTool.diagnostics().fullscreenMode'));
 writeFileSync('test-results/layout-results.json',JSON.stringify({passed:true,activeDesktopMeasurements:measurements,errors:b.errors,failedResources:b.requests},null,2));
}finally{await b?.close();server.close();}
