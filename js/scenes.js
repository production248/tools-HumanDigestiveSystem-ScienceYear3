import {overview,scenes} from './scene-manifest.js';
import {organs,t} from './content.js';
import {displayedIndex,isReviewing,formFor,journeyView} from './state.js';
const set=(node,attrs)=>{if(node)for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));};
const lerp=(a,b,p)=>a+(b-a)*p;
const clamp=v=>Math.max(0,Math.min(1,v));
export class SceneRenderer {
  constructor() {this.map=document.querySelector('#bodyMap');this.detail=document.querySelector('#detailStage');this.inset=document.querySelector('#absorptionInset');this.sceneKey='';this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;}
  mountMap(onSelect) {
    this.map.innerHTML=`<svg class="body-svg" viewBox="0 0 420 725" role="group" aria-label="" id="overviewSvg"><defs><filter id="organGlow" x="-60%" y="-60%" width="220%" height="220%"><feDropShadow dx="0" dy="0" stdDeviation="4" flood-color="#ffc129" flood-opacity=".8"/></filter><mask id="dimMask"><rect width="420" height="725" fill="white"/><path id="dimHole" fill="black"/></mask></defs><rect class="body-plate" x="0" y="0" width="420" height="725" rx="24"/><image class="overview-image" href="${overview.source}" width="420" height="725"/><rect class="map-dimmer" width="420" height="725" mask="url(#dimMask)"/><path class="overview-route" id="overviewRoute" d="${overview.stageRoutes.join(' ')}" pathLength="600" stroke-dasharray="0 600"/>${overview.stageRoutes.map((d,i)=>`<path data-stage-path="${i}" d="${d}" fill="none" stroke="none"/>`).join('')}${overview.organs.map((o,i)=>`<path class="hotspot" data-organ="${i}" d="${o.path}" tabindex="0" role="button"/><g class="map-label" data-map-label="${i}"><line x1="${o.label[0]+50}" y1="${o.label[1]+8}" x2="${o.anchor[0]}" y2="${o.anchor[1]}"/><text x="${o.label[0]}" y="${o.label[1]}"></text></g>`).join('')}<circle id="routeMarker" class="route-marker" r="7" hidden/></svg><button id="dropTarget" class="drop-target" type="button" hidden></button>`;
    this.map.querySelectorAll('.hotspot').forEach(node=>{
      node.addEventListener('click',()=>onSelect(Number(node.dataset.organ)));
      node.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(Number(node.dataset.organ));}});
    });
  }
  mountDetail(index,fed) {
    const s=scenes[index];this.sceneKey=`${index}-${fed}`;
    const gradients=`<radialGradient id="juiceGradient"><stop stop-color="#ffd27d" stop-opacity=".8"/><stop offset="1" stop-color="#eaa450" stop-opacity=".35"/></radialGradient><linearGradient id="waveGradient"><stop stop-color="#9b4e39"/><stop offset=".5" stop-color="#ffad88"/><stop offset="1" stop-color="#e5745f"/></linearGradient>`;
    this.detail.innerHTML=`<svg class="detail-svg" viewBox="${s.view.join(' ')}" id="detailSvg" role="img"><defs>${gradients}<clipPath id="cavity"><path d="${s.clip}"/></clipPath><clipPath id="localWall"><path d="${index===2?'M739 216 Q823 150 901 191 Q1015 247 965 420 Q888 582 733 607 Q584 624 528 521 L513 465 Q635 472 710 399 Q757 321 739 216 Z':s.clip}"/></clipPath><filter id="wallDeform" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".012 .008" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="0" xChannelSelector="R" yChannelSelector="G" id="wallDisplacement"/></filter></defs><image class="source-image" href="${s.source}" width="1376" height="768"/>${index===2?`<g clip-path="url(#localWall)"><image id="localWallImage" href="${s.source}" width="1376" height="768" filter="url(#wallDeform)"/></g>`:''}<path id="foodMotionPath" d="${s.path}" fill="none" stroke="none"/><g class="scene-overlay" id="sceneOverlay" hidden><g clip-path="url(#cavity)" id="insideCavity"><path id="juiceLayer" d="M395 415 Q520 394 666 424 T980 421 L980 635 L395 635 Z" fill="url(#juiceGradient)" opacity="0"/><g id="mainFood"><image id="foodA" href="" x="-40" y="-40" width="80" height="80"/><image id="foodB" href="" x="-40" y="-40" width="80" height="80" opacity="0"/></g><g id="salivaDrops">${Array.from({length:8},(_,i)=>`<ellipse cx="${505+i*14}" cy="${425+i%3*6}" rx="3" ry="2" fill="#a5dceb" opacity=".75"/>`).join('')}</g></g><g id="contractionWave" fill="none" stroke="url(#waveGradient)" stroke-width="8" stroke-linecap="round"><path id="waveLeft"/><path id="waveRight"/></g><g id="particles">${Array.from({length:18},()=>'<circle class="particle" r="5" opacity="0"/>').join('')}</g><g id="outletModel" hidden><path d="M678 558 Q676 580 677 604 M706 558 Q710 580 707 604" stroke="#d7866d" stroke-width="9" fill="none" stroke-linecap="round"/><ellipse cx="692" cy="573" rx="12" ry="4" fill="#934d38"/><image id="outletFood" width="44" height="44"/><path d="M658 610 Q692 622 726 610" fill="none" stroke="#d9bb92" stroke-width="3"/></g></g></svg>`;
    this.svg=this.detail.querySelector('#detailSvg');this.path=this.detail.querySelector('#foodMotionPath');
    this.nodes={};for(const id of ['sceneOverlay','mainFood','foodA','foodB','juiceLayer','salivaDrops','contractionWave','waveLeft','waveRight','particles','wallDisplacement','outletModel','outletFood'])this.nodes[id]=this.detail.querySelector('#'+id);
    if(fed&&(index===3||index===4)) {
      this.inset.hidden=false;
      this.inset.innerHTML=`<span data-inset-title></span><svg viewBox="0 0 630 112" role="img"><defs><linearGradient id="tubeFill" x2="0" y2="1"><stop stop-color="#eead8d"/><stop offset=".5" stop-color="#f9c5a1"/><stop offset="1" stop-color="#cb795f"/></linearGradient><clipPath id="insetLumen"><rect x="15" y="50" width="370" height="43" rx="20"/></clipPath></defs><path d="M15 50 Q185 37 385 50 L385 95 Q190 106 15 95 Z" fill="url(#tubeFill)" stroke="#c37b60" stroke-width="2"/><path d="M15 59 Q185 49 385 59 L385 84 Q185 93 15 84 Z" fill="#a75c43" opacity=".4"/><g clip-path="url(#insetLumen)" id="insetFood"></g><g id="insetParticles"></g><text class="inset-caption" id="particleLabel" x="405" y="42"></text><text class="inset-caption" id="bodyLabel" x="405" y="68"></text><text class="inset-caption" id="residueLabel" x="405" y="94"></text></svg>`;
    } else {this.inset.hidden=true;this.inset.innerHTML='';}
  }
  update(s,lang,labels) {
    const view=journeyView(s),index=view.currentStage,review=isReviewing(s),scene=scenes[index];
    this.map.dataset.stage=String(index);this.detail.dataset.stage=String(index);
    const key=`${index}-${s.fed}`;if(this.sceneKey!==key)this.mountDetail(index,s.fed);
    const organ=organs[index];this.svg.setAttribute('aria-label',organ.name(lang));
    this.map.querySelector('#overviewSvg').setAttribute('aria-label',t('overview',lang));
    this.map.querySelector('#dimHole').setAttribute('d',overview.organs[index].path);
    this.map.querySelectorAll('.hotspot').forEach((node,i)=>{
      const enabled=!s.fed||i===s.stageIndex||s.history[i];
      node.classList.toggle('selected',index===i);node.setAttribute('aria-label',organs[i].name(lang));node.setAttribute('aria-pressed',String(index===i));node.setAttribute('tabindex',enabled?'0':'-1');node.setAttribute('aria-disabled',String(!enabled));
    });
    this.map.querySelectorAll('.map-label').forEach((node,i)=>{node.style.display=labels?'':'none';node.querySelector('text').textContent=organs[i].name(lang);});
    const route=this.map.querySelector('#overviewRoute');
    const paths=[...this.map.querySelectorAll('[data-stage-path]')],lengths=paths.map(p=>p.getTotalLength());
    const travelled=s.completed&&!review?lengths.reduce((a,b)=>a+b,0):s.fed?lengths.slice(0,index).reduce((a,b)=>a+b,0)+lengths[index]*view.progress:0;
    const total=lengths.reduce((a,b)=>a+b,0);
    set(route,{pathLength:total,'stroke-dasharray':`${travelled} ${total}`});
    const marker=this.map.querySelector('#routeMarker');marker.toggleAttribute('hidden',!s.fed||s.completed||review);
    const markerPoint=paths[index].getPointAtLength(lengths[index]*view.progress);
    set(marker,{cx:markerPoint.x,cy:markerPoint.y,'data-stage':index});
    this.nodes.sceneOverlay.toggleAttribute('hidden',!s.fed);
    const drop=this.map.querySelector('#dropTarget');drop.hidden=s.fed;drop.textContent=t('drop',lang);drop.setAttribute('aria-label',t('feed',lang));
    if(!s.fed) return;
    // A completed-stage review is a still view. The live experiment stays intact.
    const p=review?1:s.progress,foodForm=review?formFor(index,1):s.foodForm;
    const point=this.path.getPointAtLength(this.path.getTotalLength()*p);
    let [x,y]=index===0?scene.anchor:[point.x,point.y];
    let size=index===0?.8:index===1?.52:index===2?lerp(1.4,2.25,p):index===3?.64:index===4?lerp(1,.60,p):.7;
    if(index===2){x=point.x;y=point.y;}
    set(this.nodes.mainFood,{transform:`translate(${x} ${y}) scale(${size})`,opacity:index===5&&p>.87?0:1});
    const sprite=form=>'assets/food/'+s.foodSelected+'-'+form+'.png';
    let formA=foodForm,formB=foodForm,blend=0;
    if(index===0&&p>0){formA='fragments';formB='bolus';blend=clamp((p-.6)/.4);}
    if(index===2){formA='bolus';formB='mixture';blend=clamp((p-.15)/.7);}
    if(index===3){formA='mixture';formB='residue';blend=clamp((p-.45)/.5);}
    set(this.nodes.foodA,{href:sprite(formA),opacity:1-blend});set(this.nodes.foodB,{href:sprite(formB),opacity:blend});
    set(this.nodes.salivaDrops,{opacity:index===0&&p>0?.65:0});
    set(this.nodes.juiceLayer,{opacity:index===2?lerp(.2,.8,p):0,transform:index===2?`translate(0 ${this.reduced?0:Math.sin(p*32)*4})`:''});
    set(this.nodes.wallDisplacement,{scale:index===2&&!this.reduced?Math.sin(p*36)*5:0});
    this.nodes.contractionWave.style.display=index===1&&p>0&&p<1?'':'none';
    if(index===1){const wave=this.path.getPointAtLength(this.path.getTotalLength()*clamp(p-.10));const wx=wave.x,wy=wave.y;set(this.nodes.waveLeft,{d:`M${wx-23} ${wy-29} Q${wx-1} ${wy} ${wx-22} ${wy+29}`});set(this.nodes.waveRight,{d:`M${wx+23} ${wy-29} Q${wx+1} ${wy} ${wx+22} ${wy+29}`});}
    this.nodes.particles.querySelectorAll('circle').forEach((node,i)=>{
      const phase=(p-(i*.047+.025))/.2,visible=(index===3||index===4)&&phase>=0&&phase<=1;
      if(!visible){set(node,{opacity:0});return;}
      const u=clamp(phase),isNutrient=index===3;
      const sx=isNutrient?695+(i%4)*17:937,sy=isNutrient?512+(i%3)*6:260+(i%7)*40;
      set(node,{cx:sx+(isNutrient?80:60)*u,cy:sy-(isNutrient?70:5)*u,r:isNutrient?5:6,fill:isNutrient?'#e7af20':'#4cafd9',opacity:Math.sin(u*Math.PI)});
    });
    if(index===3||index===4)this.updateInset({...s,stageIndex:index,progress:p,foodForm},lang,sprite);
    this.nodes.outletModel.toggleAttribute('hidden',!(index===5&&p>.83));
    if(index===5) {
      const outP=clamp((p-.83)/.17);
      set(this.nodes.outletFood,{href:sprite('residue'),x:670,y:550+outP*35,opacity:p===1?0:1});
    }
  }
  updateInset(s,lang,sprite) {
    const nutrient=s.stageIndex===3,p=s.progress;
    this.inset.querySelector('[data-inset-title]').textContent=t('magnified',lang);
    this.inset.querySelector('svg').setAttribute('aria-label',t(nutrient?'nutrient':'water',lang));
    this.inset.querySelector('#particleLabel').textContent=t(nutrient?'nutrient':'water',lang);
    this.inset.querySelector('#bodyLabel').textContent=t('body',lang);
    this.inset.querySelector('#residueLabel').textContent=t('residue',lang);
    this.inset.querySelector('#insetFood').innerHTML=`<image href="${sprite(s.foodForm)}" x="${30+p*245}" y="${nutrient?43:47+p*6}" width="${nutrient?60:lerp(66,43,p)}" height="${nutrient?60:lerp(55,38,p)}"/>`;
    this.inset.querySelector('#insetParticles').innerHTML=Array.from({length:12},(_,i)=>{
      const phase=(p-i*.065)/.26;if(phase<0||phase>1)return '';
      const x=60+i*24+phase*10,y=70-phase*61;
      return `<circle cx="${x}" cy="${y}" r="${nutrient?4:5}" fill="${nutrient?'#df9d08':'#389dd1'}" opacity="${Math.sin(phase*Math.PI)}"/>`;
    }).join('');
  }
}
