import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {browserSession,delay} from './cdp.mjs';
import {createPreviewServer} from '../scripts/preview-server.mjs';
import {eatingDurations} from '../js/eating-timeline.js';

const server=createPreviewServer(8772),results=[],observations={};let b;
mkdirSync('test-results',{recursive:true});
const pass=test=>{results.push({test,passed:true});console.log('PASS '+test);};
const snapshot=()=>b.evaluate('DigestiveTool.getEatingState()');
try{
  const manifest=JSON.parse(readFileSync('assets/eating-behaviour/frames/manifest.json','utf8').replace(/^\uFEFF/,''));
  assert.equal(manifest.groups.length,5);assert.equal(manifest.scale,1);
  for(const group of manifest.groups){
    assert.equal(group.frames.length,4);
    const source=readFileSync('assets/eating-behaviour/'+group.source);
    assert.equal(createHash('sha256').update(source).digest('hex'),group.sha256);assert.equal(source[0],255);assert.equal(source[1],216);
    for(const frame of group.frames){const png=readFileSync('assets/eating-behaviour/frames/'+frame.file);assert.equal(png.readUInt32BE(16),688);assert.equal(png.readUInt32BE(20),384);assert.equal(png[25],6);}
    if(group.id==='jumping')assert.ok(group.frames.every(frame=>frame.translation[1]===0),'Original jump height retained');
  }
  pass('Five original JPEG sheets unchanged; 20 RGBA frames in reading order on equal 688x384 canvases, with no per-frame scaling');
  b=await browserSession('http://127.0.0.1:8772/index-preview.html?lang=zh',1366,768);
  await b.waitFor('!!window.DigestiveTool&&DigestiveTool.getEatingState().assetsReady');await b.click('#eatingTab');
  assert.equal(await b.evaluate('visualViewport.scale'),1);
  const alpha=await b.evaluate(`(async()=>{const out=[];for(const id of ['normal','fast','talking','running','jumping'])for(let n=1;n<=4;n++){const image=new Image();image.src='assets/eating-behaviour/frames/'+id+'-'+n+'.png';await image.decode();const canvas=document.createElement('canvas');canvas.width=688;canvas.height=384;const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);const pixels=ctx.getImageData(0,0,688,384).data;let clear=0,white=0,shoes=0;for(let i=0;i<pixels.length;i+=4){if(pixels[i+3]===0)clear++;if(pixels[i+3]>230&&pixels[i]>180&&pixels[i+1]>180&&pixels[i+2]>175){white++;if(i/4/688>300)shoes++;}}out.push({id,frame:n,clear,white,shoes});}return out;})()`);
  assert.ok(alpha.every(f=>f.clear>180000&&f.white>180&&f.shoes>120),JSON.stringify(alpha));observations.alpha=alpha;
  pass('All 20 frames decoded in the browser; real transparent background and retained light foreground/shoe pixels');
  for(const id of Object.keys(eatingDurations)){
    await b.click(`[data-behaviour="${id}"]`);await b.click('#eatStart');await b.evaluate('window.scrollTo({top:0,behavior:"instant"})');
    const started=Date.now(),seen=new Set(),sequence=[],tables=new Set();let previousFrame=-1;
    while(true){
      const state=await snapshot();
      if(state.animation.frame!==previousFrame){sequence.push({time:state.elapsed,frame:state.animation.frame,phase:state.animation.phase});previousFrame=state.animation.frame;}
      if(!seen.has(state.animation.frame)&&state.phase==='running'){
        seen.add(state.animation.frame);
        const clip=await b.evaluate('(()=>{const r=document.querySelector("#eatingStage").getBoundingClientRect();return {x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:1};})()');
        writeFileSync(`test-results/sprite-${id}-${state.animation.frame+1}.png`,Buffer.from((await b.call('Page.captureScreenshot',{clip,captureBeyondViewport:true})).data,'base64'));
      }
      if(['normal','fast','talking'].includes(id))tables.add(await b.evaluate('(()=>{const e=document.querySelector("#eatingFurniture");return e.getAttribute("href")+"|"+e.getAttribute("transform")+"|"+document.querySelector("#eatingPlacement").getAttribute("transform")})()'));
      assert.ok(await b.evaluate('document.querySelectorAll("[data-action-frame][style*=inline]").length===1'));
      if(state.phase==='feedback'){
        assert.equal(state.elapsed,eatingDurations[id]);assert.equal(seen.size,4,id+' shows every key pose');
        const seconds=(Date.now()-started)/1000;assert.ok(seconds>=eatingDurations[id]-.15,'Feedback is not premature');
        assert.ok(state.soundEvents.every(e=>e.actual>=e.scheduled&&e.actual-e.scheduled<=.081),JSON.stringify(state.soundEvents));
        if(tables.size)assert.equal(tables.size,1,'Table image and its placement are unchanged');
        if(id==='running'){assert.equal(state.animation.history.length,36,'Nine complete gait cycles');assert.ok(state.animation.history.every((step,index)=>step.frame===index%4),'Every alternating pose actually rendered in sequence');}
        if(id==='jumping')assert.equal(state.animation.frame,3,'Finish after landing');
        if(id==='normal')assert.ok(sequence.some(step=>step.frame===0&&step.time>=4.5),'Return to initial pose');
        observations[id]={duration:state.elapsed,observedSeconds:seconds,sequence,renderedFrames:state.animation.history,soundEvents:state.soundEvents,tableSignatures:tables.size};break;
      }
      // Read elapsed time and the modal atomically: a previous state snapshot
      // can legitimately finish while a CDP screenshot/request is in flight.
      assert.equal(await b.evaluate(`(()=>{const s=DigestiveTool.getEatingState();return document.querySelector('#eatingFeedbackDialog').open&&s.elapsed<${eatingDurations[id]}})()`),false,'No feedback before the full animation');
      if(Date.now()-started>10000)throw Error('Animation did not finish');
      await delay(35);
    }
    pass(id+': four real poses, full intended duration, stable furniture, single visible frame and sound cues within one simulation tick');
    await b.evaluate('if(document.querySelector("#eatingFeedbackDialog").open)document.querySelector("#eatingFeedbackDialog").close()');
  }
  // At 130 ms per pose, asynchronous screenshots can capture the next gait
  // pose. After real playback, render each exact reference time using the same
  // production renderer, with no animation loop, to make the visual evidence
  // deterministic. The running application's state is not modified.
  await b.evaluate(`(async()=>{const {EatingScene}=await import('./js/eating-scenes.js');window.frameFixture=new EatingScene(document.querySelector('#eatingStage'));await frameFixture.preload();document.querySelector('#eatingStatus').textContent='观察动作和咀嚼方式。';})()`);
  const referenceTimes={normal:[.3,1.05,1.75,3],fast:[.2,.65,1,1.6],talking:[.4,1.2,2.2,3.1],running:[.05,.18,.31,.44],jumping:[.1,.3,.5,.8]};
  for(const [id,times] of Object.entries(referenceTimes))for(const [index,time] of times.entries()){
    await b.evaluate(`(async()=>{const {t}=await import('./js/content.js');const {behaviours}=await import('./js/eating-content.js');document.querySelector('#eatingName').textContent=t(behaviours.find(b=>b.id===${JSON.stringify(id)}).name,'zh');frameFixture.mount(${JSON.stringify(id)});frameFixture.update(${time},true);})()`);
    assert.equal(await b.evaluate('frameFixture.currentFrame'),index);
    const clip=await b.evaluate('(()=>{const r=document.querySelector("#eatingStage").getBoundingClientRect();return {x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:1};})()');
    writeFileSync(`test-results/sprite-${id}-${index+1}.png`,Buffer.from((await b.call('Page.captureScreenshot',{clip,captureBeyondViewport:true})).data,'base64'));
  }
  await b.evaluate('frameFixture.observer.disconnect();delete window.frameFixture');
  pass('Exact screenshots of all 20 reference poses rendered by the production scene module after real playback');
  // Exercise real keyboard tab navigation without changing browser zoom.
  await b.evaluate('document.querySelector("#eatingTab").focus()');
  await b.call('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowLeft',code:'ArrowLeft'});await b.call('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowLeft',code:'ArrowLeft'});
  assert.equal(await b.evaluate('DigestiveTool.getState().activeTab'),'journey');assert.equal((await snapshot()).phase,'idle');
  pass('Keyboard tab switch resets the old sprite run; browser viewport remains at 100%');
  assert.deepEqual(b.errors,[]);assert.deepEqual(b.requests,[]);pass('No console errors or failed resources during all sprite animations');
}catch(error){results.push({test:String(error.stack),passed:false});console.error(error);process.exitCode=1;}
finally{writeFileSync('test-results/eating-frame-results.json',JSON.stringify({date:new Date().toISOString(),results,observations,errors:b?.errors,requests:b?.requests},null,2));await b?.close();server.close();}
