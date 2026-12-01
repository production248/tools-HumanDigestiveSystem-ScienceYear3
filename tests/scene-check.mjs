import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {browserSession,delay} from './cdp.mjs';
import {createPreviewServer} from '../scripts/preview-server.mjs';
const server=createPreviewServer(8769);let b;mkdirSync('test-results',{recursive:true});
try {
  b=await browserSession('http://127.0.0.1:8769/index-preview.html');await b.waitFor('!!window.DigestiveTool');
  assert.equal(await b.evaluate('DigestiveTool.getState().lang'),'ms');
  const anchors=[[145,174],[209,286],[235,397],[209,512],[139,502],[210,605]];
  for(let i=0;i<6;i++) {
    const point=await b.evaluate(`(()=>{const svg=document.querySelector('#overviewSvg');svg.scrollIntoView({behavior:'instant',block:'center'});const p=new DOMPoint(${anchors[i][0]},${anchors[i][1]}).matrixTransform(svg.getScreenCTM());return {x:p.x,y:p.y};})()`);
    await b.call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point});await b.call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...point});
    assert.equal(await b.evaluate('DigestiveTool.getState().organ'),i,'Actual pointer organ '+i);
  }
  console.log('PASS default BM; all six organs select through actual model pointer clicks');
  await b.click('#feedButton');await b.click('#actionButton');
  assert.equal(await b.evaluate('DigestiveTool.getState().progress'),.2);
  await b.click('#resetButton');
  assert.equal(await b.evaluate('document.querySelectorAll(".jaw-inset,#jawFood").length'),0);
  assert.equal(await b.evaluate('DigestiveTool.getState().fed'),false);
  assert.equal(await b.evaluate('document.querySelector("#sceneOverlay").hasAttribute("hidden")'),true);
  console.log('PASS no 2D jaw; mouth Reset clears the food overlay');
  const outside=await b.evaluate(`(async()=>{const {scenes}=await import('./js/scene-manifest.js');const ns='http://www.w3.org/2000/svg',root=document.createElementNS(ns,'svg');root.style.position='fixed';root.style.visibility='hidden';document.body.append(root);const results=[];for(let i=0;i<6;i++){const path=document.createElementNS(ns,'path'),clip=document.createElementNS(ns,'path');path.setAttribute('d',scenes[i].path);clip.setAttribute('d',scenes[i].clip);root.append(path,clip);const length=path.getTotalLength();for(let k=0;k<=40;k++){const p=path.getPointAtLength(length*k/40);if(!clip.isPointInFill(p))results.push({stage:i,p:k/40,x:p.x,y:p.y});}path.remove();clip.remove();}root.remove();return results;})()`);
  console.log('Path calibration:',JSON.stringify(outside));assert.deepEqual(outside,[],'Every food path centre remains in its anatomical lumen');
  await b.click('[data-lang="zh"]');await b.click('#feedButton');await b.click('#autoButton');
  for(const [stage,p,name] of [[1,.4,'oesophagus-contraction'],[2,.57,'stomach-later'],[3,.42,'small-cutaway'],[4,.49,'large-cutaway'],[5,.91,'anal-outlet']]) {
    await b.waitFor(`DigestiveTool.getState().stageIndex===${stage}&&DigestiveTool.getState().progress>${p}`,48000);
    await b.click('#pauseButton');
    assert.notEqual(await b.evaluate('getComputedStyle(document.querySelector("#sceneOverlay")).display'),'none');
    if(stage===5)assert.notEqual(await b.evaluate('getComputedStyle(document.querySelector("#outletModel")).display'),'none');
    writeFileSync('test-results/'+name+'.png',Buffer.from((await b.call('Page.captureScreenshot',{captureBeyondViewport:true})).data,'base64'));
    await b.click('#pauseButton');
  }
  console.log('PASS visible food overlays, later gastric mixing, exposed intestine sections and simulated outlet captured at real progress');
  assert.deepEqual(b.errors,[]);assert.deepEqual(b.requests,[]);
  writeFileSync('test-results/scene-results.json',JSON.stringify({passed:true,actualPointerOrgans:6,calibratedPathSamples:246,outsideLumen:outside,no2DJaw:true,mouthResetClearsFood:true,screenshots:['oesophagus-contraction','stomach-later','small-cutaway','large-cutaway','anal-outlet'],consoleErrors:b.errors,failedResources:b.requests},null,2));
}finally{await b?.close();server.close();}
