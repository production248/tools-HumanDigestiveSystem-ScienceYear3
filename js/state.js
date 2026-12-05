export const durations = [4.5,5.2,7,7,7,4.5];
export function initialState() {
  return {organ:0, reviewIndex:null, foodSelected:'grape', fed:false, stageIndex:0,
    progress:0, foodForm:'whole', playbackMode:'manual', paused:false, completed:false,
    running:false, holding:false, history:[], runId:0, wait:0, chewPulse:0};
}
export const displayedIndex = s => !s.fed ? s.organ : s.reviewIndex ?? s.stageIndex;
export function journeyView(s){const currentStage=displayedIndex(s),progress=isReviewing(s)?1:s.progress;return {currentStage,currentStep:Math.min(5,Math.floor(progress*5)),selectedFood:s.foodSelected,isAutoPlaying:s.fed&&!s.completed&&s.playbackMode==='auto'&&!s.paused&&!isReviewing(s),progress};}
export const isReviewing = s => s.fed && s.reviewIndex !== null;
export function formFor(stage,p) {
  if(stage===0) return p===0?'whole':p<.8?'fragments':'bolus';
  if(stage===1) return 'bolus';
  if(stage===2) return p<.45?'bolus':'mixture';
  if(stage===3) return p<.65?'mixture':'residue';
  return 'residue';
}
// One reducer is used by pointer, keyboard and classroom autoplay.
export function reduce(state,action) {
  const s={...state, history:[...state.history]};
  switch(action.type) {
    case 'RESET': return {...initialState(),runId:s.runId+1};
    case 'ORGAN':
      if(!Number.isInteger(action.value)||action.value<0||action.value>5) return state;
      if(!s.fed) s.organ=action.value;
      else if(action.value===s.stageIndex) s.reviewIndex=null;
      else if(s.history[action.value]) s.reviewIndex=action.value;
      break;
    case 'RETURN_CURRENT': s.reviewIndex=null; break;
    case 'SELECT': if(['grape','biscuit','rice'].includes(action.value)&&(!s.fed||action.value!==s.foodSelected)) return {...initialState(),foodSelected:action.value,runId:s.runId+1}; break;
    case 'FEED': if(!s.fed) {s.fed=true; s.organ=0; s.paused=false;} break;
    case 'PLAYBACK':
      if(!s.fed||isReviewing(s)||!['manual','auto'].includes(action.value)) return state;
      s.playbackMode=action.value; s.holding=false; s.running=false; s.paused=false; s.runId++;
      break;
    case 'PAUSE': s.paused=true; s.holding=false; break;
    case 'RESUME': s.paused=false; break;
    case 'HOLD': if(!isReviewing(s)&&s.fed&&s.stageIndex>0&&s.stageIndex<3&&s.progress<1&&!s.paused&&s.playbackMode==='manual') s.holding=action.value; break;
    case 'RUN': if(!isReviewing(s)&&s.fed&&s.stageIndex>0&&s.progress<1&&s.playbackMode==='manual'&&!s.paused) s.running=!s.running; break;
    case 'CHEW':
      if(!isReviewing(s)&&s.fed&&s.stageIndex===0&&s.progress<1&&!s.paused&&s.playbackMode==='manual') {
        s.progress=Math.min(1,Math.round((s.progress+.2)*10)/10); s.chewPulse=.38;
      } break;
    case 'PREVIOUS':
      if(s.fed&&displayedIndex(s)>0) s.reviewIndex=displayedIndex(s)-1;
      break;
    case 'NEXT':
      if(isReviewing(s)) {
        const next=s.reviewIndex+1;
        s.reviewIndex=next<s.stageIndex?next:null;
      } else if(s.fed&&s.progress===1&&s.stageIndex<5) {s.stageIndex++;s.progress=0;s.running=false;s.holding=false;s.wait=0;s.runId++;}
      break;
    case 'TICK': {
      const dt=Math.min(.08,Math.max(0,action.dt));
      if(s.paused||isReviewing(s)) return state;
      s.chewPulse=Math.max(0,s.chewPulse-dt);
      if(s.completed||!s.fed) break;
      if(s.progress===1) {
        if(s.playbackMode==='auto'&&s.stageIndex<5) {
          s.wait+=dt;
          if(s.wait>=.7) return reduce(s,{type:'NEXT'});
        }
        break;
      }
      if(s.playbackMode==='auto'||s.running||s.holding) {
        const old=s.progress;
        s.progress=Math.min(1,s.progress+dt/durations[s.stageIndex]);
        if(s.stageIndex===0&&Math.floor(s.progress*5)>Math.floor(old*5)) s.chewPulse=.38;
      }
      break;
    }
  }
  s.foodForm=formFor(s.stageIndex,s.progress);
  if(s.progress===1&&s.fed) {
    s.history[s.stageIndex]=true; s.running=false; s.holding=false;
    if(s.stageIndex===5&&s.history.slice(0,6).filter(Boolean).length===6) s.completed=true;
  }
  return s;
}
export function needsFrame(s) {
  return !isReviewing(s)&&!s.paused&&(s.chewPulse>0||(!s.completed&&s.fed&&
    (s.playbackMode==='auto'||s.running||s.holding)));
}

