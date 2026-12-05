import {t,organs,languages} from './content.js';
import {initialState,reduce,needsFrame,displayedIndex,isReviewing,journeyView} from './state.js';
import {SceneRenderer} from './scenes.js';
import {AudioEngine} from './audio.js';
import {EatingSimulator} from './eating.js';

const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const preferredLanguage=params.get('lang')||window.DIGESTIVE_CONFIG?.language;
let lang=languages.includes(preferredLanguage)?preferredLanguage:'ms';
let sound=true;try{sound=localStorage.getItem('edcloud-digestive-sound')!=='false';}catch{}
let state=initialState(),labels=true,raf=0,lastTime=0,sharedGuide=null,guideActive=false,modalWasPaused=false;
let celebrationShown=false,completionCount=0,drag=null,sharedReady=false,viewportFullscreen=false,activeTab='journey';
const audio=new AudioEngine(sound),renderer=new SceneRenderer();
const eating=new EatingSimulator({audio,onCorrected:()=>showConfetti(24),onClear:clearConfetti,canRun:()=>activeTab==='eating'&&!guideActive});
const tr=key=>t(key,lang);
const index=()=>displayedIndex(state);
const guideLang=()=>lang==='ms'?'bm':lang;
const guideKeys=()=>activeTab==='eating'?['eatGuideChoose','eatGuideStart','eatGuideObserve','eatGuideCorrect']:['guideDiscover','guideJourney1','guideJourney2','guideJourney3','guideJourney4','guideJourney5'];

function stopLoop() {if(raf)cancelAnimationFrame(raf);raf=0;lastTime=0;}
function requestFrame() {
  if(activeTab!=='journey'||raf||!needsFrame(state)||guideActive||document.hidden) return;
  raf=requestAnimationFrame(frame);
}
function frame(time) {
  raf=0;
  if(activeTab!=='journey'){lastTime=0;return;}
  const dt=lastTime?(time-lastTime)/1000:0;lastTime=time;
  dispatch({type:'TICK',dt},true);
  if(needsFrame(state)&&!guideActive&&!document.hidden)requestFrame();else lastTime=0;
}
function cleanupInteraction({keepMusic=false}={}) {
  stopLoop();if(keepMusic)audio.stopEffect();else audio.stop();cancelDrag();
  if($('actionButton').hasPointerCapture?.(activePointer))try{$('actionButton').releasePointerCapture(activePointer);}catch{}
  activePointer=-1;
}
function dispatch(action,fromFrame=false) {
  if(activeTab!=='journey')return;
  if(guideActive&&!['PAUSE','RESUME','HOLD'].includes(action.type))return;
  const before=state;
  if(['RESET','SELECT','PREVIOUS','NEXT','PLAYBACK','ORGAN','RETURN_CURRENT'].includes(action.type)) {
    cleanupInteraction();
    if(action.type==='RESET'||action.type==='SELECT') {celebrationShown=false;closeSuccess();}
  }
  state=reduce(state,action);
  if((before.running||before.holding)&&!state.running&&!state.holding&&state.progress<1)audio.stopEffect();
  if(before.stageIndex!==state.stageIndex)audio.play('transition');
  if(action.type==='FEED'&&!before.fed&&state.fed)audio.play('swallow');
  if(action.type==='CHEW'&&state.progress!==before.progress)audio.play('chew');
  if(action.type==='TICK'&&state.progress!==before.progress) {
    const beat=state.stageIndex===0?5:state.stageIndex===1?2:state.stageIndex===2?10:state.stageIndex===3?12:state.stageIndex===4?10:2;
    if(Math.floor(state.progress*beat)>Math.floor(before.progress*beat))audio.play(['chew','swallow','mix','nutrient','water','swallow'][state.stageIndex]);
  }
  audio.setPaused(state.paused||isReviewing(state)||guideActive||document.hidden);
  if(!fromFrame||before.stageIndex!==state.stageIndex||before.completed!==state.completed||before.progress<1&&state.progress===1)render();
  else renderFrame();
  if(!before.completed&&state.completed)celebrate();
  if(!fromFrame) {if(needsFrame(state))requestFrame();else stopLoop();}
}
function renderRoute() {
  const active=index();
  if(!$('routeStrip').childElementCount) {
    $('routeStrip').innerHTML=organs.map((_,i)=>`<button type="button" class="route-item" data-route="${i}"><b>${i+1}</b><span></span></button>`).join('');
  }
  $('routeStrip').querySelectorAll('[data-route]').forEach((button,i)=>{
    button.classList.toggle('active',i===active);
    button.classList.toggle('current',i===active);
    button.classList.toggle('done',!!state.history[i]);
    button.disabled=state.fed&&i!==state.stageIndex&&!state.history[i];
    button.setAttribute('aria-pressed',String(i===active));
    if(state.fed&&i===state.stageIndex)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');
    button.querySelector('span').textContent=organs[i].name(lang);
  });
}
function routeText() {
  return organs.map(o=>o.name(lang)).join(' → ');
}
function render() {
  document.documentElement.lang=lang;
  document.title=tr('title')+' · Edcloud';
  $('workspace').hidden=activeTab!=='journey';$('eatingPanel').hidden=activeTab!=='eating';
  document.querySelector('.page-shell').classList.toggle('eating-active',activeTab==='eating');
  document.querySelectorAll('[data-tab]').forEach(button=>{const active=button.dataset.tab===activeTab;button.classList.toggle('active',active);button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;});
  document.querySelectorAll('[data-i18n]').forEach(n=>n.textContent=tr(n.dataset.i18n));
  document.querySelectorAll('[data-label]').forEach(n=>n.setAttribute('aria-label',tr(n.dataset.label)));
  document.querySelectorAll('[data-lang]').forEach(n=>{n.classList.toggle('active',n.dataset.lang===lang);n.setAttribute('aria-pressed',String(n.dataset.lang===lang));});
  $('labelsToggle').textContent=tr(labels?'labelsOn':'labelsOff');$('labelsToggle').setAttribute('aria-pressed',String(labels));
  $('soundToggle').setAttribute('aria-pressed',String(sound));$('soundLabel').textContent=tr(sound?'soundOn':'soundOff');
  $('soundToggle').setAttribute('aria-label',tr(sound?'soundOn':'soundOff'));
  $('soundIcon').src=`assets/ui-icons/sound-${sound?'on':'off'}.png`;
  const full=!!document.fullscreenElement||viewportFullscreen;
  $('fullscreenToggle').setAttribute('aria-pressed',String(full));$('fullscreenToggle').setAttribute('aria-label',tr(full?'exitFullscreen':'fullscreen'));
  $('fullscreenToggle').querySelector('.button-label').textContent=tr(full?'exitFullscreen':'fullscreen');
  const o=organs[index()];$('organName').textContent=o.name(lang);$('organFact').textContent=o.fact(lang);
  $('mapCaption').textContent=state.fed?`${tr(isReviewing(state)?'review':'stage')} ${index()+1} / 6 · ${o.name(lang)}`:tr('exploreHint');
  $('viewStatus').textContent=tr(!state.fed?'freeExplore':isReviewing(state)?'review':'currentSimulation');
  $('workspace').classList.toggle('is-reviewing',isReviewing(state));
  $('foodChoices').querySelectorAll('[data-food]').forEach(n=>{n.classList.toggle('active',n.dataset.food===state.foodSelected);n.setAttribute('aria-pressed',String(n.dataset.food===state.foodSelected));n.disabled=false;n.querySelector('span').textContent=tr(n.dataset.food);n.setAttribute('aria-label',tr(n.dataset.food));});
  $('feedButton').hidden=state.fed;$('feedButton').disabled=state.fed||state.paused;
  const review=isReviewing(state);
  $('instruction').textContent=review?tr('reviewHint'):state.completed?tr('finished'):state.progress===1?tr('readyNext'):!state.fed?tr('dragHint'):o.instruction(lang);
  $('chewNote').hidden=review||state.stageIndex!==0||!state.fed;
  $('actionButton').textContent=review?tr('returnCurrent'):state.running&&state.stageIndex>=3?tr('running'):o.action(lang);
  $('actionButton').hidden=!state.fed;
  $('actionButton').disabled=!review&&(!state.fed||state.progress===1||state.paused||state.playbackMode==='auto');
  $('actionButton').setAttribute('aria-pressed',String(state.holding||state.running));
  $('holdAlternative').hidden=review||!state.fed||state.stageIndex<1||state.stageIndex>2;
  $('holdAlternative').disabled=$('actionButton').disabled;
  $('holdAlternative').setAttribute('aria-pressed',String(state.running));
  $('holdAlternative').textContent=tr(state.running?'running':'holdAlternative');
  $('previousButton').disabled=!state.fed||index()===0;
  $('nextButton').disabled=!state.fed||!review&&(state.progress!==1||state.stageIndex===5);
  $('pauseButton').textContent=tr(state.paused?'resume':'pause');$('pauseButton').disabled=review||!state.fed||state.completed;
  $('manualButton').disabled=review||!state.fed;
  $('autoButton').disabled=review||!state.fed||state.completed;
  $('manualButton').classList.toggle('active',state.playbackMode==='manual');$('manualButton').setAttribute('aria-pressed',String(state.playbackMode==='manual'));
  $('autoButton').classList.toggle('active',state.playbackMode==='auto');$('autoButton').setAttribute('aria-pressed',String(state.playbackMode==='auto'));
  $('completeRoute').hidden=!state.completed;
  if(state.completed)$('completeRoute').innerHTML=`<strong>${tr('route')}</strong><span>${routeText()}</span>`;
  $('guideSteps').innerHTML=guideKeys().map(k=>`<li>${tr(k)}</li>`).join('');
  const teacherSections=activeTab==='eating'?[['goals','eatTeacherGoals'],['science','eatTeacherScience'],['classroom','eatTeacherActivity'],['representation','eatTeacherLimits']]:[['goals','teacherIntro'],['curriculum','teacherScope'],['science','teacherScience'],['classroom','teacherActivity'],['representation','teacherLimits'],['textbook','teacherTextbook']];
  $('teacherContent').innerHTML=teacherSections.map(([head,body])=>`<h3>${tr(head)}</h3><p>${tr(body)}</p>`).join('');
  renderRoute();renderFrame();
  eating.render(lang);
  sharedGuide?.setLanguage(guideLang());
}
function renderFrame() {
  const view=journeyView(state);$('workspace').dataset.stage=String(view.currentStage);$('stageProgress').value=view.progress;$('progressOutput').textContent=Math.round(view.progress*100)+'%';
  $('foodForm').hidden=!state.fed||isReviewing(state);
  $('foodForm').textContent=tr(state.stageIndex===5||state.stageIndex===4&&state.progress>=.7?'stool':state.foodForm);
  $('actionButton').setAttribute('aria-pressed',String(state.holding||state.running));
  renderer.update(state,lang,labels);
}
function celebrate() {
  if(celebrationShown)return;
  celebrationShown=true;completionCount++;audio.stopEffect();audio.play('success');
  const shared=window.EdCloudCorrectCelebration;
  if(sharedReady&&typeof shared?.show==='function') {
    shared.show({animation:'random',language:guideLang(),title:tr('congratulations'),message:tr('success'),answerLabel:tr('route'),answerText:routeText(),reviewText:tr('finish'),nextText:tr('replay'),soundEnabled:false,onReview:closeSuccess,onNext:()=>dispatch({type:'RESET'}),onClose:closeSuccess});
  } else {
    $('successDialog').showModal();
    showConfetti();
  }
}
function closeSuccess() {
  if($('successDialog').open)$('successDialog').close();
  clearConfetti();audio.stopEffect();
}
function clearConfetti(){$('confetti').hidden=true;$('confetti').innerHTML='';}
function showConfetti(count=45){if(renderer.reduced)return;$('confetti').hidden=false;$('confetti').innerHTML=Array.from({length:count},(_,i)=>`<i style="--left:${(i*37)%100}%;--delay:${(i%8)*.07}s"></i>`).join('');}
function switchTab(next){
  if(guideActive||next===activeTab||!['journey','eating'].includes(next))return;
  cleanupInteraction({keepMusic:true});eating.reset();closeSuccess();
  state=reduce(state,{type:'RESET'});celebrationShown=false;activeTab=next;
  audio.setPaused(document.hidden);$('feedback').textContent='';render();updateSharedSteps();
}
function pauseForGuide() {modalWasPaused=state.paused;guideActive=true;state=reduce(state,{type:'PAUSE'});stopLoop();eating.setSuspended(true);audio.setPaused(true);}
function resumeAfterGuide() {guideActive=false;state=reduce(state,{type:modalWasPaused?'PAUSE':'RESUME'});audio.setPaused(document.hidden||activeTab==='journey'&&(state.paused||isReviewing(state)));render();if(activeTab==='eating')eating.setSuspended(false);else requestFrame();}
function openDialog(id) {if(guideActive)return;pauseForGuide();$(id).showModal();}
function updateSharedSteps() {
  if(!sharedGuide||guideActive)return;
  const targets=activeTab==='eating'?['#eatingChoices','#eatStart','#eatingStage','#eatingStatus']:['#routeStrip','#foodBar','#interactionArea','#detailStage','#detailStage','#transport'];
  sharedGuide.configure({steps:guideKeys().map((key,i)=>({id:activeTab+'-'+i,target:targets[i],content:{bm:{title:t('guide','ms'),body:t(key,'ms')},zh:{title:t('guide','zh'),body:t(key,'zh')},en:{title:t('guide','en'),body:t(key,'en')}}}))});
}
async function initShared() {
  try {
    const shared=await window.EdCloudOperationGuideReady;sharedReady=true;
    if(shared?.mount){sharedGuide=shared.mount({guideId:'science-y3-human-digestive-system',language:guideLang(),soundEnabled:false,dockOffset:{right:16,bottom:20,mobileRight:10,mobileBottom:20},steps:[]});updateSharedSteps();sharedGuide.addEventListener('guide-started',pauseForGuide);sharedGuide.addEventListener('guide-closed',resumeAfterGuide);$('guideButton').hidden=true;$('eatingGuideButton').hidden=true;}
  } catch {sharedReady=false;}
}

renderer.mountMap(i=>{if(!state.fed||i===state.stageIndex||state.history[i])dispatch({type:'ORGAN',value:i});});
$('foodChoices').innerHTML=['grape','biscuit','rice'].map(food=>`<button type="button" class="food-choice" data-food="${food}" aria-pressed="false"><img src="assets/food/${food}-whole.png" alt="" width="48" height="48" draggable="false"><span></span></button>`).join('');
document.addEventListener('pointerdown',()=>{if(!guideActive)void audio.unlock();},{passive:true});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!guideActive)void audio.unlock();});
$('activityTabs').addEventListener('click',e=>{const button=e.target.closest('[data-tab]');if(button)switchTab(button.dataset.tab);});
$('activityTabs').addEventListener('keydown',e=>{
  const button=e.target.closest('[data-tab]');if(!button||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();const next=e.key==='Home'?'journey':e.key==='End'?'eating':button.dataset.tab==='journey'?'eating':'journey';switchTab(next);document.querySelector(`[data-tab="${next}"]`).focus();
});
$('languageSwitch').addEventListener('click',e=>{const b=e.target.closest('[data-lang]');if(!b)return;lang=b.dataset.lang;render();$('feedback').textContent='';updateSharedSteps();});
$('labelsToggle').addEventListener('click',()=>{labels=!labels;render();});
$('routeStrip').addEventListener('click',e=>{const b=e.target.closest('[data-route]');if(b&&!b.disabled)dispatch({type:'ORGAN',value:Number(b.dataset.route)});});
$('foodChoices').addEventListener('click',e=>{const b=e.target.closest('[data-food]');if(b)dispatch({type:'SELECT',value:b.dataset.food});});
$('feedButton').addEventListener('click',()=>dispatch({type:'FEED'}));
$('bodyMap').querySelector('#dropTarget').addEventListener('click',()=>dispatch({type:'FEED'}));
$('manualButton').addEventListener('click',()=>dispatch({type:'PLAYBACK',value:'manual'}));
$('autoButton').addEventListener('click',()=>dispatch({type:'PLAYBACK',value:'auto'}));
$('pauseButton').addEventListener('click',()=>dispatch({type:state.paused?'RESUME':'PAUSE'}));
$('previousButton').addEventListener('click',()=>dispatch({type:'PREVIOUS'}));
$('nextButton').addEventListener('click',()=>dispatch({type:'NEXT'}));
$('resetButton').addEventListener('click',()=>{dispatch({type:'RESET'});$('feedback').textContent='';});
$('replayButton').addEventListener('click',()=>dispatch({type:'RESET'}));
$('guideButton').addEventListener('click',()=>openDialog('guideDialog'));
$('teacherButton').addEventListener('click',()=>openDialog('teacherDialog'));
$('eatingGuideButton').addEventListener('click',()=>openDialog('guideDialog'));
$('eatingTeacherButton').addEventListener('click',()=>openDialog('teacherDialog'));
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.close).close()));
for(const id of ['guideDialog','teacherDialog'])$(id).addEventListener('close',resumeAfterGuide);
$('successDialog').addEventListener('close',closeSuccess);
$('confetti').addEventListener('animationend',e=>{e.target.remove();if(!$('confetti').childElementCount)$('confetti').hidden=true;});
$('soundToggle').addEventListener('click',()=>{sound=!sound;audio.setEnabled(sound);try{localStorage.setItem('edcloud-digestive-sound',String(sound));}catch{}render();});
$('fullscreenToggle').addEventListener('click',async()=>{
  if(viewportFullscreen){setViewportFullscreen(false);return;}
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
  catch{setViewportFullscreen(true);}
});
document.addEventListener('fullscreenchange',()=>{document.body.classList.toggle('is-fullscreen',!!document.fullscreenElement);render();});
function setViewportFullscreen(value){viewportFullscreen=value;document.body.classList.toggle('viewport-fullscreen',value);document.body.classList.toggle('is-fullscreen',value);render();}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&viewportFullscreen&&!document.querySelector('dialog[open]'))setViewportFullscreen(false);});

let activePointer=-1;
const action=$('actionButton');
action.addEventListener('pointerdown',e=>{
  if(action.disabled||isReviewing(state)||state.stageIndex<1||state.stageIndex>2||e.button!==0)return;
  e.preventDefault();activePointer=e.pointerId;action.setPointerCapture(e.pointerId);dispatch({type:'HOLD',value:true});
});
function releaseHold(e) {
  if(activePointer===-1||e&&e.pointerId!==undefined&&e.pointerId!==activePointer)return;
  activePointer=-1;if(state.holding)dispatch({type:'HOLD',value:false});audio.stopEffect();
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])action.addEventListener(event,releaseHold);
action.addEventListener('keydown',e=>{if(!isReviewing(state)&&[' ','Enter'].includes(e.key)&&!e.repeat&&state.stageIndex>=1&&state.stageIndex<=2){e.preventDefault();dispatch({type:'HOLD',value:true});}});
action.addEventListener('keyup',e=>{if(!isReviewing(state)&&[' ','Enter'].includes(e.key)&&state.stageIndex>=1&&state.stageIndex<=2){e.preventDefault();dispatch({type:'HOLD',value:false});audio.stopEffect();}});
action.addEventListener('blur',()=>{if(state.holding)dispatch({type:'HOLD',value:false});});
action.addEventListener('click',()=>{if(isReviewing(state))dispatch({type:'RETURN_CURRENT'});else if(state.stageIndex===0)dispatch({type:'CHEW'});else if(state.stageIndex>=3)dispatch({type:'RUN'});});
$('holdAlternative').addEventListener('click',()=>dispatch({type:'RUN'}));

// Unified Pointer Events drag: mouse, pen and touch share one path. Native HTML
// dragging is deliberately avoided so mobile has the same behaviour.
$('foodChoices').addEventListener('pointerdown',e=>{
  const button=e.target.closest('[data-food]');if(!button||state.fed||guideActive||e.button!==0)return;
  dispatch({type:'SELECT',value:button.dataset.food});
  drag={id:e.pointerId,startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,food:button.dataset.food,moved:false,button};button.setPointerCapture(e.pointerId);
});
function moveDrag(e) {
  if(!drag||drag.id!==e.pointerId)return;
  drag.x=e.clientX;drag.y=e.clientY;
  if(Math.hypot(drag.x-drag.startX,drag.y-drag.startY)>7)drag.moved=true;
  if(!drag.moved)return;
  e.preventDefault();
  if(!drag.ghost){drag.ghost=document.createElement('img');drag.ghost.className='drag-ghost';drag.ghost.alt='';drag.ghost.src=`assets/food/${drag.food}-whole.png`;document.body.append(drag.ghost);}
  drag.ghost.style.left=drag.x+'px';drag.ghost.style.top=drag.y+'px';
  const target=$('dropTarget'),r=target.getBoundingClientRect();target.classList.toggle('drag-over',drag.x>=r.left-12&&drag.x<=r.right+12&&drag.y>=r.top-12&&drag.y<=r.bottom+12);
}
function cancelDrag(){if(drag){drag.ghost?.remove();try{drag.button.releasePointerCapture(drag.id);}catch{}drag=null;}$('dropTarget')?.classList.remove('drag-over');}
document.addEventListener('pointermove',moveDrag,{passive:false});
document.addEventListener('pointerup',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const target=$('dropTarget'),r=target.getBoundingClientRect(),feed=drag.moved&&e.clientX>=r.left-12&&e.clientX<=r.right+12&&e.clientY>=r.top-12&&e.clientY<=r.bottom+12;
  cancelDrag();if(feed)dispatch({type:'FEED'});
});
document.addEventListener('pointercancel',cancelDrag);
$('foodChoices').addEventListener('lostpointercapture',()=>{if(drag)cancelDrag();});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){releaseHold();cancelDrag();if(activeTab==='journey'&&state.fed&&!state.completed)state=reduce(state,{type:'PAUSE'});stopLoop();eating.setSuspended(true);audio.setPaused(true);render();}
  else {audio.setPaused(guideActive||activeTab==='journey'&&(state.paused||isReviewing(state)));if(activeTab==='eating')eating.setSuspended(false);}
});
window.addEventListener('blur',()=>{releaseHold();cancelDrag();});
window.addEventListener('pagehide',()=>{cleanupInteraction();eating.stop();sharedGuide?.destroy?.();});
// Read-only inspection for meaningful browser acceptance tests; no test bypass
// or mechanism for mutating progress is exposed by the production application.
window.DigestiveTool=Object.freeze({getState:()=>({...state,history:[...state.history],viewIndex:index(),liveProgress:state.progress,...journeyView(state),lang,sound,labels,activeTab}),getEatingState:()=>eating.getState(),diagnostics:()=>({rafPending:!!raf,eatingRafPending:!!eating.raf,completionCount,fullscreenMode:document.fullscreenElement?'native':viewportFullscreen?'viewport':'none',audioContextState:audio.context?.state??'not-started',musicInstances:audio.music?1:0,musicLooping:audio.music?.loop??false,musicGain:audio.musicGain?.gain.value??0,effectGain:audio.sfxGain?.gain.value??0,effectInstances:audio.effect?1:0,effectPlayCount:audio.playCount,effectsPlayed:[...audio.playedTypes],sharedReady,sharedGuide:!!sharedGuide})});
render();void initShared();

