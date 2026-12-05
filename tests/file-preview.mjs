import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
import {browserSession,delay} from './cdp.mjs';
let b;const results=[];
try{
 for(const entry of ['index.html','index-preview.html']){
  b=await browserSession(pathToFileURL(resolve(entry)).href+'?lang=zh',1366,768);
  await b.waitFor('!!window.DigestiveTool&&DigestiveTool.getEatingState().assetsReady');
  assert.equal(await b.evaluate('document.querySelector(".page-shell").hidden'),false);
  await b.click('[data-food="rice"]');await b.click('#feedButton');await b.click('#actionButton');assert.equal(await b.evaluate('DigestiveTool.getState().progress'),.2);
  writeFileSync('test-results/file-mouth-'+entry+'.png',Buffer.from((await b.call('Page.captureScreenshot',{captureBeyondViewport:true})).data,'base64'));
  await b.click('#eatingTab');await b.click('#eatStart');await b.waitFor('DigestiveTool.getEatingState().phase==="feedback"',10000);
  await b.click('#eatReset');await b.click('[data-behaviour="running"]');await b.click('#eatStart');await delay(800);
  writeFileSync('test-results/file-preview-'+entry+'.png',Buffer.from((await b.call('Page.captureScreenshot',{captureBeyondViewport:true})).data,'base64'));
  assert.deepEqual(b.errors,[]);assert.deepEqual(b.requests,[]);results.push({entry,passed:true});await b.close();b=null;
 }
 console.log('PASS both file: entries: local assets decode, both tabs interact, slow animation completes; no server and no browser errors');
}catch(e){console.error(e);process.exitCode=1;results.push({passed:false,error:String(e)});}
finally{await b?.close();writeFileSync('test-results/file-preview-results.json',JSON.stringify(results,null,2));}
