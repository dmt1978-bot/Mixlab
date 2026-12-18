(function(global){
  'use strict';
  const NOTE_NAMES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  const SCALES={
    major:[0,2,4,5,7,9,11],
    minor:[0,2,3,5,7,8,10],
    'major-pentatonic':[0,2,4,7,9],
    'minor-pentatonic':[0,3,5,7,10],
    blues:[0,3,5,6,7,10],
    chromatic:[0,1,2,3,4,5,6,7,8,9,10,11]
  };
  function detectPitch(frame,sampleRate,minHz=70,maxHz=1000){
    const n=frame.length, minLag=Math.max(2,Math.floor(sampleRate/maxHz)),maxLag=Math.min(n-2,Math.ceil(sampleRate/minHz));
    let mean=0;for(let i=0;i<n;i++)mean+=frame[i];mean/=n;
    let energy=0;for(let i=0;i<n;i++){const v=frame[i]-mean;energy+=v*v}
    if(energy/n<1e-7)return null;
    const diff=new Float64Array(maxLag+1),cmnd=new Float64Array(maxLag+1);let running=0;
    for(let lag=1;lag<=maxLag;lag++){let sum=0;for(let i=0;i<n-maxLag;i++){const a=frame[i]-mean,b=frame[i+lag]-mean,d=a-b;sum+=d*d}diff[lag]=sum;running+=sum;cmnd[lag]=running?diff[lag]*lag/running:1}
    let tau=-1;for(let lag=minLag;lag<maxLag;lag++){if(cmnd[lag]<0.16){while(lag+1<=maxLag&&cmnd[lag+1]<cmnd[lag])lag++;tau=lag;break}}
    if(tau<0){let best=Infinity;for(let lag=minLag;lag<=maxLag;lag++)if(cmnd[lag]<best){best=cmnd[lag];tau=lag}if(best>0.30)return null}
    const a=cmnd[tau-1]??cmnd[tau],b=cmnd[tau],c=cmnd[tau+1]??b,den=2*(2*b-a-c);
    const refined=tau+(Math.abs(den)>1e-9?(a-c)/den:0),frequency=sampleRate/refined;
    if(!Number.isFinite(frequency)||frequency<minHz||frequency>maxHz)return null;
    return {frequency,confidence:Math.max(0,Math.min(1,1-b))};
  }
  function nearestScaleNote(midi,tonic,scale){
    const allowed=SCALES[scale]||SCALES.major;let best=null;
    for(let octave=Math.floor(midi/12)-1;octave<=Math.floor(midi/12)+1;octave++)for(const interval of allowed){
      const candidate=octave*12+((tonic+interval)%12),distance=candidate-midi;
      if(!best||Math.abs(distance)<Math.abs(best.distance))best={midi:candidate,distance};
    }
    return best;
  }
  function analyze(buffer,settings={}){
    if(!buffer||!buffer.numberOfChannels)throw new Error('A decoded vocal audio track is required.');
    const sampleRate=buffer.sampleRate,hop=Math.max(1,Math.round(sampleRate*0.01)),frameSize= Math.max(2048,Math.round(sampleRate*0.046));
    const channel=buffer.getChannelData(0),tonic=NOTE_NAMES.indexOf(settings.key||'C'),scale=settings.scale||'major';
    const histogram=new Map(),frames=[];let voiced=0,confSum=0,outOfScale=0,absCents=0;
    for(let start=0;start+frameSize<=channel.length;start+=hop){
      const frame=channel.subarray(start,start+frameSize),pitch=detectPitch(frame,sampleRate);
      if(!pitch||pitch.confidence<0.55)continue;
      const midi=69+12*Math.log2(pitch.frequency/440),nearest=Math.round(midi),name=NOTE_NAMES[(nearest%12+12)%12],target=nearestScaleNote(midi,tonic,scale);
      voiced++;confSum+=pitch.confidence;if(Math.abs(target.distance)>0.5)outOfScale++;absCents+=Math.abs(target.distance*100);
      histogram.set(name,(histogram.get(name)||0)+1);
      if(frames.length<3000)frames.push({time:start/sampleRate,note:name,midi:+midi.toFixed(2),targetNote:NOTE_NAMES[(target.midi%12+12)%12],centsToScale:Math.round(target.distance*100),confidence:+pitch.confidence.toFixed(2)});
    }
    if(!voiced)throw new Error('No stable voiced notes were detected. Use an isolated lead-vocal track with a clear signal.');
    const dominant=[...histogram.entries()].sort((a,b)=>b[1]-a[1])[0];
    return {voicedFrames:voiced,averageConfidence:confSum/voiced,dominantNote:dominant[0],dominantPercent:dominant[1]/voiced*100,outOfScalePercent:outOfScale/voiced*100,averageNearestScaleCents:absCents/voiced,frames,histogram:Object.fromEntries(histogram)};
  }

  function correctPitch(channels,sampleRate,settings={}){
    const strength=Math.max(0,Math.min(1,Number(settings.strength??0.75)));
    if(!Array.isArray(channels)||!channels.length)throw new Error('Audio channels are required.');
    const length=channels[0].length;
    if(channels.some(c=>c.length!==length))throw new Error('All audio channels must have the same length.');
    if(!strength)return channels.map(c=>Float32Array.from(c));
    const frameSize=Math.min(4096,Math.max(2048,2**Math.floor(Math.log2(Math.max(2048,sampleRate*0.09)))));
    const hop=Math.floor(frameSize/4),half=Math.floor(frameSize/2),tonic=NOTE_NAMES.indexOf(settings.key||'C'),scale=settings.scale||'major';
    if(tonic<0)throw new Error('Choose a valid song key.');
    const mono=new Float32Array(length);
    for(let i=0;i<length;i++){let sum=0;for(const channel of channels)sum+=channel[i];mono[i]=sum/channels.length}
    const ratios=[];
    for(let center=0;center<length;center+=hop){
      const start=Math.max(0,Math.min(length-frameSize,center-half));
      const frame=mono.subarray(start,start+frameSize),pitch=detectPitch(frame,sampleRate);
      let ratio=1;
      if(pitch&&pitch.confidence>=0.6){
        const midi=69+12*Math.log2(pitch.frequency/440),target=nearestScaleNote(midi,tonic,scale);
        const correction=Math.max(-1.5,Math.min(1.5,target.distance))*strength;
        ratio=Math.pow(2,-correction/12);
      }
      ratios.push({center,ratio});
    }
    const output=channels.map(()=>new Float32Array(length)),weights=new Float32Array(length);
    const window=new Float32Array(frameSize);
    for(let i=0;i<frameSize;i++)window[i]=0.5-0.5*Math.cos(2*Math.PI*i/(frameSize-1));
    for(const {center,ratio} of ratios){
      const outStart=center-half;
      for(let j=0;j<frameSize;j++){
        const oi=outStart+j;if(oi<0||oi>=length)continue;
        const source=center+(j-half)*ratio,si=Math.floor(source),frac=source-si;
        if(si<0||si+1>=length)continue;
        const w=window[j];weights[oi]+=w;
        for(let c=0;c<channels.length;c++){
          const a=channels[c][si],b=channels[c][si+1];
          output[c][oi]+=(a+(b-a)*frac)*w;
        }
      }
    }
    for(let i=0;i<length;i++)if(weights[i]>1e-7)for(let c=0;c<channels.length;c++)output[c][i]/=weights[i];
    return output;
  }
\n  global.PirahnaVocalPitch={detectPitch,analyze,correctPitch,nearestScaleNote,NOTE_NAMES,SCALES};
})(typeof window!=='undefined'?window:globalThis);
