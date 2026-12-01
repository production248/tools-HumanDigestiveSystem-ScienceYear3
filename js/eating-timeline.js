// Seconds on the same simulation clock drive poses, local details and sounds.
// These timings describe the demonstration, not real safe chewing times.
export const eatingDurations={normal:5,fast:4,talking:5.8,running:4.68,jumping:4};

export function eatingPose(id,elapsed){
  const duration=eatingDurations[id],time=Math.max(0,Math.min(elapsed,duration-1e-6));
  let frame=0,phase='ready',speaker=-1;
  if(id==='normal'){
    frame=time<.7?0:time<1.5?1:time<2?2:time<4.5?3:0;
    phase=time<.7?'ready':time<1.5?'lift':time<2?'bite':time<4.5?'chew':'recover';
  }else if(id==='fast'){
    const cycle=time%2;
    frame=cycle<.45?0:cycle<.85?1:cycle<1.15?2:3;
    phase=frame===2?'bite':frame===3&&cycle<1.4?'chew':'scoop';
  }else if(id==='talking'){
    frame=time<.85?0:time<1.7?1:time<2.7?2:time<3.6?3:time<4.5?2:3;
    phase=frame===0?'bite':frame===1?'turn':'talk';
    speaker=frame===2?0:frame===3?1:-1;
  }else if(id==='running'){
    frame=Math.floor(time/.13)%4;phase='run';
  }else if(id==='jumping'){
    const cycle=time%1;
    frame=cycle<.2?0:cycle<.4?1:cycle<.65?2:3;
    phase=['crouch','rise','air','land'][frame];
  }
  return {frame,phase,speaker,time,duration};
}

export function eatingSounds(id){
  const cues=[];
  const add=(time,type)=>cues.push({time,type});
  if(id==='normal'){
    add(.72,'utensil');for(const time of [1.55,2.08,2.68,3.28,3.88])add(time,'chew');add(4.55,'utensil');
  }else if(id==='fast'){
    for(const offset of [0,2]){add(offset+.46,'utensil');add(offset+.86,'eatingFast');add(offset+1.2,'eatingFast');}
  }else if(id==='talking'){
    add(.1,'chew');for(const time of [1.75,2.25,2.8,3.3,3.68,4.18,4.6,5.1,5.58])add(time,'talk');
  }else if(id==='running'){
    for(let step=0;step<18;step++)add(step*.26,'footstep');
  }else if(id==='jumping'){
    for(let cycle=0;cycle<4;cycle++)add(cycle+.65,'landing');
  }
  return cues.sort((a,b)=>a.time-b.time);
}
