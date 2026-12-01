import {t} from './content.js';
import {behaviours} from './eating-content.js';
import {EatingScene} from './eating-scenes.js';
import {eatingSounds} from './eating-timeline.js';
const $=id=>document.getElementById(id);
export class EatingSimulator {
  constructor({audio,onCorrected,onClear,canRun}){
    this.audio=audio;this.onCorrected=onCorrected;this.onClear=onClear;this.canRun=canRun;this.scene=new EatingScene($('eatingStage'));
    this.state={selected:'normal',phase:'idle',elapsed:0,correcting:false,runId:0};
    this.lang='ms';this.raf=0;this.lastTime=0;this.suspended=false;this.beat=-1;this.assetsReady=false;
    $('eatingChoices').innerHTML=behaviours.map(b=>`<button class="behaviour-choice" type="button" data-behaviour="${b.id}" aria-pressed="false"><img src="assets/eating-behaviour/processed/${b.id}-thumb.png" width="110" height="110" alt="" draggable="false"><span></span></button>`).join('');
    $('eatingChoices').addEventListener('click',e=>{const button=e.target.closest('[data-behaviour]');if(button)this.select(button.dataset.behaviour);});
    $('eatStart').addEventListener('click',()=>this.start());
    $('eatReset').addEventListener('click',()=>this.reset());
    $('eatRetry').addEventListener('click',()=>{this.closeFeedback();this.start();});
    $('eatCorrect').addEventListener('click',()=>{this.select('normal');this.start(true);});
    $('eatingFeedbackDialog').addEventListener('close',()=>{if(this.state.phase!=='running')this.audio.stopEffect();});
    this.render(this.lang);
    void this.scene.preload().then(ready=>{this.assetsReady=ready;this.render(this.lang);});
  }
  get behaviour(){return behaviours.find(b=>b.id===this.state.selected);}
  stop(){if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;this.lastTime=0;this.audio.stopEffect();}
  closeFeedback(){if($('eatingFeedbackDialog').open)$('eatingFeedbackDialog').close();}
  reset(){this.stop();this.closeFeedback();this.onClear();this.state={selected:'normal',phase:'idle',elapsed:0,correcting:false,runId:this.state.runId+1};this.suspended=false;this.render(this.lang);}
  select(id){
    if(!behaviours.some(b=>b.id===id))return;
    this.stop();this.closeFeedback();this.onClear();this.state={selected:id,phase:'idle',elapsed:0,correcting:false,runId:this.state.runId+1};this.render(this.lang);
  }
  start(correcting=false){
    if(!this.assetsReady||!this.canRun()||this.state.phase==='running')return;
    this.stop();this.closeFeedback();this.onClear();this.state={...this.state,phase:'running',elapsed:0,correcting,runId:this.state.runId+1};this.beat=-1;
    this.cues=eatingSounds(this.state.selected);this.cueIndex=0;this.soundEvents=[];this.render(this.lang);this.scene.update(0,true);this.soundForFrame(0);this.requestFrame();
  }
  setSuspended(value){this.suspended=value;if(value)this.stop();else this.requestFrame();}
  requestFrame(){
    if(this.raf||this.state.phase!=='running'||this.suspended||document.hidden||!this.canRun())return;
    const token=this.state.runId;
    this.raf=requestAnimationFrame(time=>{
      this.raf=0;if(token!==this.state.runId||!this.canRun()||this.suspended)return;
      const delta=this.lastTime?Math.min(.08,(time-this.lastTime)/1000):0;this.lastTime=time;
      this.state.elapsed=Math.min(this.behaviour.duration,this.state.elapsed+delta);
      this.scene.update(this.state.elapsed,true);this.soundForFrame(this.state.elapsed);
      if(this.state.elapsed>=this.behaviour.duration)this.finish();else this.requestFrame();
    });
  }
  soundForFrame(time){
    // Drain cues exactly once on the same clock as frame selection. On a slow
    // frame only the latest due cue plays, so effects cannot stack or drift.
    let latest=null;
    while(this.cueIndex<this.cues.length&&this.cues[this.cueIndex].time<=time)latest=this.cues[this.cueIndex++];
    if(latest){this.audio.play(latest.type);this.soundEvents.push({type:latest.type,scheduled:latest.time,actual:time});}
  }
  finish(){
    this.stop();this.state.phase='feedback';this.render(this.lang);
    if(this.behaviour.risk){this.audio.play('risk');$('eatingFeedbackDialog').showModal();}
    else {this.audio.play('success');if(this.state.correcting)this.onCorrected();}
  }
  render(lang){
    this.lang=lang;const tr=key=>t(key,lang),b=this.behaviour;
    $('eatingName').textContent=tr(b.name);
    $('eatingChoices').querySelectorAll('[data-behaviour]').forEach(button=>{
      const item=behaviours.find(v=>v.id===button.dataset.behaviour),selected=item.id===b.id;
      button.classList.toggle('active',selected);button.setAttribute('aria-pressed',String(selected));button.setAttribute('aria-label',tr(item.name));button.querySelector('span').textContent=tr(item.name);
    });
    $('eatStart').textContent=tr(this.state.phase==='running'?'eatObserving':'eatStart');$('eatStart').disabled=!this.assetsReady||this.state.phase==='running';
    const good=this.state.phase==='feedback'&&!b.risk;
    $('eatingStatus').classList.toggle('good',good);
    $('eatingStage').classList.toggle('good',good);
    $('eatingStatus').textContent=good?tr('eatGood')+' '+tr(this.state.correcting?'eatCorrected':'eatGoodExplanation'):this.state.phase==='feedback'?tr(b.risk):tr(this.state.phase==='running'?'eatObserve':'eatChoose');
    $('eatingRiskBehaviour').textContent=tr(b.name);
    $('eatingRiskText').textContent=b.risk?tr(b.risk):'';
    $('eatingImproveText').textContent=b.improve?tr(b.improve):'';
    this.scene.mount(b.id);
    if(this.state.phase==='idle'||this.state.elapsed===0)this.scene.update(0,false);
    this.scene.describe(tr(b.name));
  }
  getState(){return {...this.state,assetsReady:this.assetsReady,rafPending:!!this.raf,suspended:this.suspended,localTransforms:{...this.scene.lastTransforms},animation:this.scene.snapshot(),soundEvents:(this.soundEvents||[]).map(cue=>({...cue}))};}
}
