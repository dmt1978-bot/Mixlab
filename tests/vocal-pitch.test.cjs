const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');
const context={globalThis:{},Float64Array,Math};vm.runInNewContext(fs.readFileSync('vocal-pitch.js','utf8'),context);const dsp=context.globalThis.PirahnaVocalPitch;
test('detects a clean 220 Hz voiced tone',()=>{const sr=44100,n=4096,a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=.5*Math.sin(2*Math.PI*220*i/sr);const p=dsp.detectPitch(a,sr);assert.ok(p);assert.ok(Math.abs(p.frequency-220)<2);assert.ok(p.confidence>.8)});
test('rejects silence',()=>{assert.equal(dsp.detectPitch(new Float32Array(4096),44100),null)});
test('finds nearest note in selected scale',()=>{const target=dsp.nearestScaleNote(61,0,'major');assert.equal(target.midi,60);assert.equal(target.distance,-1)});
test('analyzes a sustained A vocal sample',()=>{const sr=44100,n=sr*2,a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=.35*Math.sin(2*Math.PI*220*i/sr);const buffer={sampleRate:sr,numberOfChannels:1,getChannelData:()=>a};const result=dsp.analyze(buffer,{key:'A',scale:'minor'});assert.ok(result.voicedFrames>50);assert.equal(result.dominantNote,'A')});
