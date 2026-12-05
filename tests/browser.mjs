import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {browserSession,delay} from './cdp.mjs';
import {createPreviewServer} from '../scripts/preview-server.mjs';
const port=8767,server=createPreviewServer(port),base=`http://127.0.0.1:${port}`;
mkdirSync('test-results',{recursive:true});
const results=[];let b;
const pass=message=>{results.push({test:message,passed:true});console.log('PASS '+message);};
const state=()=>b.evaluate('DigestiveTool.getState()');
const diag=()=>b.evaluate('DigestiveTool.diagnostics()');
function experiment(s) {
  const {organ,reviewIndex,viewIndex,lang,sound,labels,currentStage,currentStep,selectedFood,isAutoPlaying,liveProgress,progress,...actual}=s;
  return {...actual,progress:liveProgress??progress};
}
const save=async name=>{writeFileSync('test-results/'+name+'.png',Buffer.from((await b.call('Page.captureScreenshot',{captureBeyondViewport:true})).data,'base64'));};
async function point(selector){return b.evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);}
async function dragFood(food,touch=false) {
  await b.click(`[data-food="${food}"]`);
  // Both source and target must be visible for the real pointer/touch route.
  await b.evaluate('window.scrollTo({top:280,behavior:"instant"})');
  const source=await point(`[data-food="${food}"]`);
  const target=await b.evaluate('(()=>{const r=document.querySelector("#dropTarget").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()');
  if(touch) {
    await b.call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,...source}]});
    for(let i=1;i<=8;i++)await b.call('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x:source.x+(target.x-source.x)*i/8,y:source.y+(target.y-source.y)*i/8}]});
    await b.call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  } else {
    await b.call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...source});
    for(let i=1;i<=8;i++)await b.call('Input.dispatchMouseEvent',{type:'mouseMoved',button:'left',buttons:1,x:source.x+(target.x-source.x)*i/8,y:source.y+(target.y-source.y)*i/8});
    await b.call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...target});
  }
  assert.equal((await state()).fed,true,food+' drag feeds mouth');
  assert.notEqual(await b.evaluate('getComputedStyle(document.querySelector("#sceneOverlay")).display'),'none','Food overlay must actually be visible');
}
async function pauseCheck() {
  await b.click('#pauseButton');const p=(await state()).progress;await delay(220);assert.equal((await state()).progress,p,'Pause retains exact progress');await b.click('#pauseButton');
}
async function stageToEnd(stage,food) {
  if(stage<3) {
    const at=await point('#actionButton');
    await b.call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...at});
    await delay(250);await b.call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...at});
    const p=(await state()).progress;assert.ok(p>0&&p<1,'Hold advances');await delay(200);assert.equal((await state()).progress,p,'Release stops exactly');
    if(stage===1&&food==='grape') {
      await b.evaluate('document.querySelector("#actionButton").focus()');
      await b.call('Input.dispatchKeyEvent',{type:'keyDown',key:' ',code:'Space',windowsVirtualKeyCode:32});await delay(180);
      await b.call('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32});assert.ok((await state()).progress>p);
      pass('Keyboard hold/release controls oesophagus');
      const before=experiment(await state());
      await b.click('#previousButton');assert.equal((await state()).reviewIndex,0);
      await delay(250);assert.deepEqual(experiment(await state()),before);
      await b.click('[data-lang="zh"]');assert.deepEqual(experiment(await state()),before);
      await save('review-preserves-progress');
      await b.click('#actionButton');assert.equal((await state()).reviewIndex,null);assert.deepEqual(experiment(await state()),before);
      await b.click('[data-lang="en"]');
      pass('Previous reviews without clearing live progress, food, history or playback; returning preserves the experiment');
    }
    await b.click('#holdAlternative');
  } else await b.click('#actionButton');
  if(food==='grape'&&stage===2){await delay(650);await pauseCheck();await save('stomach-mixing');}
  if(food==='grape'&&(stage===3||stage===4)){await delay(2200);await save(stage===3?'nutrient-absorption':'water-absorption');}
  await b.waitFor(`DigestiveTool.getState().progress===1`,11000);
  assert.equal((await state()).stageIndex,stage);
  assert.notEqual(await b.evaluate('getComputedStyle(document.querySelector("#sceneOverlay")).display'),'none');
  if(stage===2)assert.equal(await b.evaluate('document.querySelector("#insideCavity").getAttribute("clip-path")'),'url(#cavity)');
  if(stage<5)assert.equal(await b.evaluate('document.querySelector("#nextButton").disabled'),false);
}
try {
  b=await browserSession(base+'/index-preview.html?lang=zh',1366,768);
  await b.waitFor('!!window.DigestiveTool');await b.waitFor('Array.from(document.images).every(i=>i.complete&&i.naturalWidth>0)');
  assert.equal((await state()).lang,'zh');assert.equal((await state()).playbackMode,'manual');
  assert.equal(await b.evaluate('document.querySelectorAll("[data-activity],#listenButton,#schoolSelect,.jaw-inset").length'),0);
  assert.equal(await b.evaluate('document.querySelectorAll("[data-tab]").length'),2);
  assert.equal((await state()).activeTab,'journey');
  assert.equal(await b.evaluate('document.querySelectorAll("#routeStrip>.route-item").length'),6);
  const sizes=await b.evaluate('Array.from(document.querySelectorAll(".route-item")).map(e=>({width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height,number:e.querySelector("b").textContent}))');
  assert.ok(sizes.every(s=>Math.abs(s.width-sizes[0].width)<1&&s.height===sizes[0].height));assert.deepEqual(sizes.map(s=>s.number),['1','2','3','4','5','6']);
  pass('Two tabs with digestion default; manual play, six equal organs, no read-aloud, school selector or 2D jaw');
  for(let i=0;i<6;i++) {
    const at=await point(`[data-organ="${i}"]`);
    // SVG bounding-box centre can lie in a ring hole; keyboard is precise.
    await b.evaluate(`document.querySelector('[data-organ="${i}"]').focus()`);
    await b.call('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await b.call('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
    assert.equal((await state()).organ,i);
    assert.equal((await state()).stageIndex,0);assert.equal((await state()).progress,0);assert.equal((await state()).fed,false);
    assert.equal(await b.evaluate('document.querySelectorAll(".hotspot.selected").length'),1);
    assert.equal(await b.evaluate('document.querySelector("#organName").textContent'),['口腔','食道','胃','小肠','大肠','肛门'][i]);
  }
  for(let i=0;i<6;i++){await b.click(`[data-route="${i}"]`);assert.equal((await state()).viewIndex,i);assert.equal((await state()).progress,0);}
  pass('Pre-feed exploration from all six route buttons and model hotspots preserves the unstarted experiment');
  await b.click('#labelsToggle');assert.equal(await b.evaluate('getComputedStyle(document.querySelector(".map-label")).display'),'none');await b.click('#labelsToggle');
  await b.click('[data-lang="ms"]');await b.click('[data-lang="en"]');assert.equal(await b.evaluate('document.documentElement.lang'),'en');
  assert.equal((await state()).lang,'en');assert.equal(await b.evaluate('document.querySelectorAll(".intestine-group").length'),0);
  pass('Label toggle and all three languages keep six independent organs');
  await save('desktop-explore');
  await b.click('#guideButton');assert.equal(await b.evaluate('document.querySelector("#guideDialog").open'),true);await b.click('[data-close="guideDialog"]');
  await b.click('#teacherButton');assert.equal(await b.evaluate('document.querySelectorAll("#teacherContent h3").length'),6);await b.click('[data-close="teacherDialog"]');
  pass('Operation and teacher guides match the integrated six-stage journey');
  const sprites=await b.evaluate(`(async()=>{const out=[];for(const f of ['grape','biscuit','rice'])for(const form of ['whole','fragments','bolus','mixture','residue']){const im=new Image();im.src='assets/food/'+f+'-'+form+'.png';await im.decode();const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');ctx.drawImage(im,0,0);const d=ctx.getImageData(0,0,256,256).data;let opaque=0,transparent=0,white=0;for(let i=0;i<d.length;i+=4){if(d[i+3]>200){opaque++;if(d[i]>200&&d[i+1]>200&&d[i+2]>190)white++;}if(!d[i+3])transparent++;}out.push({f,form,opaque,transparent,white});}return out;})()`);
  assert.equal(sprites.length,15);assert.ok(sprites.every(s=>s.opaque>1000&&s.transparent>5000));assert.ok(sprites.find(s=>s.f==='rice'&&s.form==='whole').white>3000);
  pass('All 15 decoded RGBA sprites contain foreground and transparency; white rice retained');
  for(const food of ['grape','biscuit','rice']) {
    if(food!=='grape')await b.click('#resetButton');
    await b.click('[data-route="4"]');
    await dragFood(food);assert.equal((await state()).foodSelected,food);
    assert.equal((await state()).viewIndex,0);assert.equal((await state()).stageIndex,0);
    assert.equal(await b.evaluate(`document.querySelector('[data-route="5"]').disabled`),true);
    await b.evaluate(`document.querySelector('[data-route="5"]').click()`);assert.equal((await state()).stageIndex,0);
    assert.equal(await b.evaluate('document.querySelector("#nextButton").disabled'),true);
    for(let i=0;i<5;i++)await b.click('#actionButton');
    assert.equal((await state()).progress,1,'Five actual chew clicks');
    const p=(await state()).progress;await b.click('[data-lang="zh"]');await b.click('[data-lang="ms"]');await b.click('[data-lang="en"]');assert.equal((await state()).progress,p);assert.equal((await state()).foodSelected,food);
    if(food==='grape')await save('manual-mouth');
    for(let stage=1;stage<6;stage++){await b.click('#nextButton');await stageToEnd(stage,food);}
    assert.equal((await state()).completed,true);await b.waitFor('document.querySelector("#successDialog").open');
    const completions=(await diag()).completionCount;
    if(food==='grape')await save('completion');
    await b.click('[data-close="successDialog"]');assert.equal((await state()).completed,true);assert.equal(await b.evaluate('document.querySelector("#completeRoute").hidden'),false);
    await delay(120);assert.equal((await diag()).completionCount,completions);assert.equal(await b.evaluate('document.querySelector("#successDialog").open'),false);
    pass(food+': actual drag, five chews, six manual stages, hold/release, language preservation, single success and retained result');
  }
  const finalResult=experiment(await state());const finalCount=(await diag()).completionCount;
  await b.click('#previousButton');assert.equal((await state()).stageIndex,5);assert.equal((await state()).reviewIndex,4);assert.deepEqual(experiment(await state()),finalResult);
  await b.click('#nextButton');assert.equal((await state()).reviewIndex,null);assert.equal((await diag()).completionCount,finalCount);
  await b.click('#soundToggle');assert.equal((await state()).sound,false);assert.equal((await diag()).musicInstances,0);assert.equal((await diag()).effectInstances,0);
  await b.click('#resetButton');assert.equal((await state()).sound,false);assert.equal((await state()).lang,'en');assert.equal((await state()).fed,false);
  await b.click('#soundToggle');
  assert.equal(await b.evaluate('Array.from(document.querySelectorAll(".route-item")).every(e=>!e.disabled)'),true);
  pass('Completed-stage review retains final results and never repeats success; Reset restores free exploration and retains language/sound');
  const audioStatus=await diag();
  assert.equal(audioStatus.audioContextState,'running');assert.equal(audioStatus.musicInstances,1);assert.equal(audioStatus.musicLooping,true);
  assert.ok(Math.abs(audioStatus.musicGain-.12)<.00001);assert.ok(Math.abs(audioStatus.effectGain-.32)<.00001);
  assert.deepEqual([...audioStatus.effectsPlayed].sort(),['chew','mix','nutrient','success','swallow','transition','water']);
  pass('Actual AudioContext starts on gesture; all seven effects are invoked; single music loop at 12% and effects at 32%');
  for(const food of ['grape','biscuit','rice']) {
    await b.click('#resetButton');await b.click(`[data-food="${food}"]`);await b.click('#feedButton');await b.click('#autoButton');
    if(food==='grape') {
      await delay(600);await pauseCheck();
      await b.click('#pauseButton');const before=(await state()).progress;await b.click('#manualButton');assert.equal((await state()).progress,before);await delay(100);assert.equal((await state()).progress,before);await b.click('#autoButton');
      await b.waitFor('DigestiveTool.getState().stageIndex===2&&DigestiveTool.getState().progress>.15',18000);
      await b.click('[data-route="0"]');const frozen=experiment(await state());await delay(300);assert.deepEqual(experiment(await state()),frozen);
      await b.click('#actionButton');await b.waitFor(`DigestiveTool.getState().progress>${frozen.progress}||DigestiveTool.getState().stageIndex>2`);
      pass('Review freezes Auto play and returning resumes the exact live stage');
    }
    await b.waitFor('DigestiveTool.getState().completed',55000);await b.click('[data-close="successDialog"]');
    assert.equal((await state()).foodSelected,food);assert.equal((await state()).history.filter(Boolean).length,6);assert.ok((await diag()).musicInstances<=1);assert.ok((await diag()).effectInstances<=1);
    pass(food+': full classroom Auto play shares the six-stage state and completes once');
  }
  await b.click('#resetButton');await b.click('#feedButton');for(let i=0;i<50;i++)await b.evaluate('document.querySelector("#actionButton").click()');
  assert.equal((await state()).progress,1);assert.equal((await state()).stageIndex,0);
  for(let i=0;i<20;i++)await b.evaluate('document.querySelector("#nextButton").click()');assert.equal((await state()).stageIndex,1);assert.equal((await state()).progress,0);
  await b.click('#holdAlternative');await delay(250);await b.click('#resetButton');await delay(200);
  assert.equal((await state()).fed,false);assert.equal((await state()).progress,0);assert.equal((await diag()).rafPending,false);
  pass('Rapid repeated controls cannot skip stages; Reset stops active animation and restores exploration');
  await b.click('#fullscreenToggle');await b.waitFor('DigestiveTool.diagnostics().fullscreenMode!=="none"');
  const fullscreenMode=(await diag()).fullscreenMode;
  await b.click('#fullscreenToggle');await b.waitFor('DigestiveTool.diagnostics().fullscreenMode==="none"');
  pass('Fullscreen enter and exit ('+fullscreenMode+'; native device fullscreen requires physical verification)');
  for(const [width,height] of [[1920,1080],[1366,768],[768,1024],[390,844],[320,720]]) {
    await b.call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<760});
    await b.click('#resetButton');
    for(const language of ['ms','zh','en']){await b.click(`[data-lang="${language}"]`);assert.ok(await b.evaluate(`document.documentElement.scrollWidth<=${width}+1`),`${width} ${language} no horizontal overflow`);assert.ok(await b.evaluate('Array.from(document.querySelectorAll(".top-actions button,.route-item,.food-choice")).every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=document.documentElement.clientWidth+1})'),`${width} ${language} controls fit the viewport`);}
    if(width===1366||width===1920){await b.evaluate('window.scrollTo({top:0,behavior:"instant"})');assert.ok(await b.evaluate(`document.querySelector('#transport').getBoundingClientRect().bottom<=${height}`),'Desktop controls fit on screen');}
    await save('responsive-'+width);
  }
  pass('Classroom/laptop/tablet/mobile layouts in all languages: six uniform buttons, no overflow, desktop controls fit');
  await b.call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await b.call('Emulation.setTouchEmulationEnabled',{enabled:true});
  await b.click('#resetButton');await dragFood('rice',true);await b.click('#actionButton');assert.equal((await state()).progress,.2);
  pass('Real emulated touch drag and mobile chew');
  await b.call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await b.call('Page.reload');await b.waitFor('!!window.DigestiveTool');assert.equal(await b.evaluate('getComputedStyle(document.querySelector(".route-item")).animationName'),'none');
  await b.click('#feedButton');await b.click('#actionButton');assert.equal((await state()).progress,.2);pass('Reduced motion retains essential interaction');
  assert.deepEqual(b.errors,[]);assert.deepEqual(b.requests,[]);pass('Preview console has no errors; no 404 or failed resource responses');
  await b.call('Page.navigate',{url:base+'/index.html'});await b.waitFor('document.querySelector("#authGate")?.classList.contains("is-error")');
  assert.equal(await b.evaluate('!!window.DigestiveTool'),false);assert.equal(await b.evaluate('document.querySelector(".page-shell").hidden'),true);pass('Production direct navigation is denied; application never starts before authorization');
  console.log(JSON.stringify({results,diagnosticLimits:['Real Edcloud token / server and official shared components unavailable','Headless browser cannot audition audio','Textbook originals and physical touch/fullscreen devices not supplied']},null,2));
} catch(error) {
  results.push({test:String(error.stack),passed:false});console.error(error);if(b)try{await save('failure');console.error('State:',await state());console.error('Console:',b.errors);}catch{}process.exitCode=1;
} finally {
  writeFileSync('test-results/browser-results.json',JSON.stringify({date:new Date().toISOString(),results,errors:b?.errors,requests:b?.requests},null,2));await b?.close();server.close();
}

