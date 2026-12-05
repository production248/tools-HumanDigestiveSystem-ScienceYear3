// Real action frames replace the former rigid-limb approximation. Furniture is
// locked to frame 1; only the people above the table change in seated scenes.
import {eatingPose} from './eating-timeline.js';
import {eatingFrameSource} from './eating-assets.js';
const initialRoot='assets/eating-behaviour/processed/';
const ids=['normal','fast','talking','running','jumping'];
const faces={
  normal:[[[332,96,359,96,344,117]],[[330,105,354,106,340,126]],[[335,103,360,105,346,130]],[[338,103,361,104,348,122]]],
  fast:[[[313,132,339,134,331,153]],[[319,117,341,118,333,143]],[[325,105,349,108,342,137]],[[326,118,350,120,336,140]]],
  talking:[[[259,106,280,103,269,128],[383,104,407,107,395,126]],[[264,104,281,104,273,124],[368,103,391,107,381,128]],[[254,95,277,94,267,116],[370,97,394,100,379,118]],[[249,98,271,98,261,118],[371,95,392,99,380,119]]]
};
const set=(node,key,value)=>node?.setAttribute(key,String(value));
export class EatingScene{
  constructor(host){
    this.host=host;this.id=null;this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.lastTransforms={};this.elapsed=0;this.running=false;this.currentFrame=null;
    this.observer=new ResizeObserver(()=>this.position());this.observer.observe(host);
  }
  preload(){
    const paths=['assets/eating-behaviour/eating-behaviour-canteen-background.jpg'];
    for(const id of ids)paths.push(initialRoot+id+'.png',...[1,2,3,4].map(n=>eatingFrameSource(id,n)));
    this.decoded=[];
    return Promise.allSettled(paths.map(async path=>{const image=new Image();image.src=path;await image.decode();this.decoded.push(image);})).then(results=>results.every(r=>r.status==='fulfilled'));
  }
  mount(id){
    if(this.id===id)return;
    this.id=id;this.seated=['normal','fast','talking'].includes(id);
    const regions=id==='talking'?'<path d="M192 0H318V198L293 207L235 212V273L192 278Z"/><path d="M340 0H501V196L416 198H367L340 195Z"/>':'<rect x="260" y="0" width="174" height="202"/>';
    const image=(href,extra='')=>`<image href="${href}" width="688" height="384" ${extra}/>`;
    const layers=[0,1,2,3].map(frame=>{
      const path=eatingFrameSource(id,frame+1);
      const details=(faces[id]?.[frame]||[]).map(([lx,ly,rx,ry,mx,my],actor)=>{
        const prefix=`face${frame}-${actor}`;
        return `<defs><clipPath id="${prefix}-mouth"><ellipse cx="${mx}" cy="${my}" rx="12" ry="7"/></clipPath><clipPath id="${prefix}-cheeks"><ellipse cx="${mx-13}" cy="${my-4}" rx="6" ry="7"/><ellipse cx="${mx+12}" cy="${my-4}" rx="6" ry="7"/></clipPath></defs><g clip-path="url(#${prefix}-mouth)">${image(path,`data-mouth data-actor="${actor}" data-my="${my}"`)}</g><g clip-path="url(#${prefix}-cheeks)">${image(path,`data-cheeks data-actor="${actor}" data-my="${my}"`)}</g>${[[lx,ly],[rx,ry]].map(([x,y])=>`<ellipse data-blink data-actor="${actor}" cx="${x}" cy="${y}" rx="6" ry="0" fill="#dfa779"/>`).join('')}`;
      }).join('');
      return `<g data-action-frame="${frame}" style="display:none">${image(path,this.seated?'clip-path="url(#eatingPeopleClip)"':'')}${details}${this.seated?`<g clip-path="url(#eatingPeopleClip)"><g clip-path="url(#eatingShirtClip)">${image(path,'data-breathing')}</g></g>`:''}</g>`;
    }).join('');
    this.host.innerHTML=`<svg class="eating-scene-svg" role="img"><defs><filter id="eatingShadowBlur" x="-50%" y="-180%" width="200%" height="460%"><feGaussianBlur stdDeviation="3"/></filter><clipPath id="eatingPeopleClip">${regions}</clipPath><mask id="eatingFurnitureMask"><rect width="688" height="384" fill="white"/><g fill="black">${regions}</g></mask><clipPath id="eatingShirtClip"><ellipse cx="${id==='talking'?239:375}" cy="174" rx="17" ry="19"/></clipPath></defs><image id="eatingBackground" href="assets/eating-behaviour/eating-behaviour-canteen-background.jpg" width="1376" preserveAspectRatio="xMidYMid slice"/><g id="eatingPlacement"><ellipse id="eatingShadow" cx="${id==='talking'?357:354}" cy="${this.seated?371:360}" rx="${id==='talking'?192:this.seated?115:54}" ry="7" fill="#624728" opacity=".22" filter="url(#eatingShadowBlur)"/><g id="eatingLocomotion"><g id="eatingInitial">${image(initialRoot+id+'.png')}</g><g id="eatingAction" style="display:none">${this.seated?image(eatingFrameSource(id,1),'id="eatingFurniture" mask="url(#eatingFurnitureMask)"'):''}${layers}</g></g></g></svg>`;
    this.svg=this.host.querySelector('svg');this.layers=[...this.host.querySelectorAll('[data-action-frame]')];
    this.update(0,false);
  }
  position(){
    if(!this.svg)return;const bounds=this.host.getBoundingClientRect();if(!bounds.width||!bounds.height)return;
    this.viewHeight=1376*bounds.height/bounds.width;
    set(this.svg,'viewBox',`0 0 1376 ${this.viewHeight}`);set(this.host.querySelector('#eatingBackground'),'height',this.viewHeight);
    const scale=this.viewHeight*.78/335;
    set(this.host.querySelector('#eatingPlacement'),'transform',`translate(${688-344*scale} ${this.viewHeight*.84-(this.seated?370:360)*scale}) scale(${scale})`);
    this.paint(this.elapsed,this.running);
  }
  update(time,running){if(!running||time===0)this.frameHistory=[];this.elapsed=time;this.running=running;this.position();}
  paint(time,running){
    const pose=eatingPose(this.id,time),frame=running?pose.frame:null;
    if(running&&this.frameHistory.at(-1)?.frame!==frame)this.frameHistory.push({frame,time});
    this.currentFrame=frame;
    set(this.host.querySelector('#eatingInitial'),'display',running?'none':'inline');
    this.host.querySelector('#eatingAction').style.display=running?'inline':'none';
    this.layers.forEach((layer,index)=>{layer.style.display=index===frame?'inline':'none';});
    let x=0,shadowScale=1;
    if(running&&!this.reduced&&this.id==='running')x=-Math.min(1,time/pose.duration)*200;
    if(running&&this.id==='jumping')shadowScale=[1,.8,.64,1.06][pose.frame];
    set(this.host.querySelector('#eatingLocomotion'),'transform',`translate(${x} 0)`);
    set(this.host.querySelector('#eatingShadow'),'transform',`translate(${x} 0)`);
    set(this.host.querySelector('#eatingShadow'),'rx',(this.id==='talking'?192:this.seated?115:54)*shadowScale);
    set(this.host.querySelector('#eatingShadow'),'opacity',.22*(.5+.5*shadowScale));
    const layer=this.layers[pose.frame];
    const chewing=running&&!this.reduced&&(pose.phase==='chew'||pose.phase==='bite');
    const talking=running&&!this.reduced&&pose.phase==='talk';
    let jaw=0,blink=0,breath=0;
    if(running&&!this.reduced){
      jaw=chewing?Math.sin(time*Math.PI*2*(this.id==='fast'?3:1.6))*.065:talking?Math.sin(time*Math.PI*2*3.4)*.08:0;
      blink=Math.max(0,1-Math.abs((time%2.2)-1.15)/.09);
      breath=Math.sin(time*Math.PI*.8)*.003;
    }
    layer.querySelectorAll('[data-mouth],[data-cheeks]').forEach(node=>{
      const actor=Number(node.dataset.actor),active=chewing?actor===0:talking&&actor===pose.speaker;
      const amplitude=active?jaw*(node.hasAttribute('data-cheeks')?.35:1):0,my=Number(node.dataset.my);
      set(node,'transform',`translate(0 ${-my*amplitude}) scale(1 ${1+amplitude})`);
    });
    layer.querySelectorAll('[data-blink]').forEach(node=>{
      const actor=Number(node.dataset.actor),amount=actor===0?blink:Math.max(0,1-Math.abs((time%2.2)-1.65)/.09);
      set(node,'ry',running&&!this.reduced?amount*4:0);
    });
    set(layer.querySelector('[data-breathing]'),'transform',`translate(0 ${-174*breath}) scale(1 ${1+breath})`);
    this.lastTransforms={jaw:running?jaw:0,blink:running?blink:0,breath:running?breath:0,x:running?x:0,y:0};
    this.pose=pose;
  }
  describe(label){this.svg?.setAttribute('aria-label',label);}
  snapshot(){return {frame:this.currentFrame,phase:this.pose?.phase,tableLocked:this.seated,source:'spritesheet',width:688,height:384,history:(this.frameHistory||[]).map(step=>({...step}))};}
}
