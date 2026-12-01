// Original, deterministic instrumental loop and gentle illustrative effects.
// No remote audio or playback timers.
export class AudioEngine {
  constructor(enabled=true) {this.enabled=enabled;this.context=null;this.music=null;this.effect=null;this.blocked=true;this.paused=false;this.playCount=0;this.playedTypes=new Set();}
  async unlock() {
    if(!this.enabled) return;
    try {
      if(!this.context) {
        this.context=new (window.AudioContext||window.webkitAudioContext)();
        this.master=this.context.createGain();this.master.connect(this.context.destination);
        this.musicGain=this.context.createGain();this.musicGain.gain.value=.12;this.musicGain.connect(this.master);
        this.sfxGain=this.context.createGain();this.sfxGain.gain.value=.32;this.sfxGain.connect(this.master);
        this.musicBuffer=this.makeMusic();this.effects={};
        for(const type of ['chew','swallow','mix','nutrient','water','transition','success','eatingFast','talk','footstep','landing','risk','utensil']) this.effects[type]=this.makeEffect(type);
      }
      this.blocked=false;
      await this.context.resume();this.master.gain.value=1;this.startMusic();
    } catch {this.blocked=true;}
  }
  makeMusic() {
    const rate=this.context.sampleRate, seconds=24, buffer=this.context.createBuffer(2,rate*seconds,rate);
    const melody=[60,64,67,72,69,67,64,62,60,64,69,67,64,62,60,55];
    for(let ch=0;ch<2;ch++) {
      const data=buffer.getChannelData(ch);
      melody.forEach((note,k)=>{
        const start=Math.floor((k*1.5+.03*ch)*rate), f=440*2**((note-69)/12);
        for(let j=0;j<rate*2.7&&start+j<data.length;j++) {
          const time=j/rate,env=Math.min(1,time/.025)*Math.exp(-time*2.1);
          data[start+j]+=.23*env*(Math.sin(2*Math.PI*f*time)+.2*Math.sin(2*Math.PI*f*2*time));
        }
      });
      for(let k=0;k<4;k++) {
        const f=[130.81,174.61,164.81,196][k];
        for(let j=0;j<rate*5.8;j++) {const time=j/rate;data[k*6*rate+j]+=.045*Math.sin(Math.PI*time/5.8)*Math.sin(2*Math.PI*f*time);}
      }
    }
    return buffer;
  }
  makeEffect(type) {
    const seconds=type==='success'?1.4:type==='mix'?.65:type==='eatingFast'?.25:type==='footstep'?.18:type==='landing'?.25:type==='utensil'?.16:.42, rate=this.context.sampleRate;
    const buffer=this.context.createBuffer(1,Math.floor(rate*seconds),rate),data=buffer.getChannelData(0);
    let seed=731,low=0;
    for(let i=0;i<data.length;i++) {
      const time=i/rate,p=time/seconds;seed=(seed*16807)%2147483647;
      const noise=seed/1073741823.5-1;low=.91*low+.09*noise;
      const env=Math.sin(Math.PI*p)**2;
      if(type==='chew') data[i]=.36*env*(low+noise*.08)*(1+.5*Math.cos(time*50));
      else if(type==='eatingFast') data[i]=.3*env*(low+noise*.07)*(1+.4*Math.cos(time*78));
      else if(type==='talk') data[i]=.13*env*(Math.sin(2*Math.PI*145*time)+.35*Math.sin(2*Math.PI*390*time))*(.65+.35*Math.sin(time*43));
      else if(type==='footstep'||type==='landing') data[i]=env*Math.exp(-p*4)*((type==='landing'?.32:.22)*low+.09*Math.sin(2*Math.PI*(type==='landing'?108:155)*time));
      else if(type==='risk') data[i]=.13*env*Math.sin(2*Math.PI*(p<.5?392:330)*time);
      else if(type==='utensil') data[i]=.13*Math.exp(-p*7)*Math.sin(Math.PI*Math.min(1,p*8))*(Math.sin(2*Math.PI*1650*time)+.25*Math.sin(2*Math.PI*2240*time));
      else if(type==='mix') data[i]=env*.55*low*(.6+.4*Math.sin(time*27));
      else if(type==='swallow') data[i]=env*(.2*low+.09*Math.sin(2*Math.PI*(260*time-150*time*time)));
      else {
        const f=type==='nutrient'?660:type==='water'?880:type==='success'?[523.25,659.25,783.99,1046.5][Math.min(3,Math.floor(p*4))]:440;
        data[i]=env*.2*Math.sin(2*Math.PI*f*time)*(type==='water'?Math.exp(-5*p):1);
      }
    }
    return buffer;
  }
  startMusic() {
    if(this.music||!this.context||this.blocked||!this.enabled||this.paused||document.hidden) return;
    this.music=this.context.createBufferSource();this.music.buffer=this.musicBuffer;this.music.loop=true;
    this.music.connect(this.musicGain);this.music.start();
  }
  stopEffect() {if(this.effect){try{this.effect.stop();}catch{}this.effect=null;}}
  play(type) {
    if(!this.enabled||this.blocked||this.paused||!this.context||document.hidden) return;
    this.stopEffect();const source=this.context.createBufferSource();source.buffer=this.effects[type];
    if(!source.buffer) return;
    this.effect=source;source.connect(this.sfxGain);source.start();this.playCount++;this.playedTypes.add(type);
    source.onended=()=>{if(this.effect===source)this.effect=null;};
  }
  stop() {
    this.stopEffect();
    if(this.music){try{this.music.stop();}catch{}this.music=null;}
  }
  setPaused(value) {this.paused=value;if(value)this.stop();else this.startMusic();}
  setEnabled(value) {this.enabled=value;if(!value){this.stop();if(this.master)this.master.gain.value=0;}else void this.unlock();}
}
