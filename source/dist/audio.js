// Plays the recordings embedded for offline use, with browser-controlled autoplay.
import {wishAudioMedia} from './audio-recordings.js';
import {wishCustomSong, wishCustomSongName} from './custom-song.js';

// 单曲贯穿定制版：拆信后播放这一首，雪橇送信与读信阶段不切换、不重启。
const wishSingleSong = typeof wishCustomSong === 'string' && wishCustomSong.startsWith('data:audio/')
 ? {name: wishCustomSongName || '有何不可', src: wishCustomSong}
 : null;

const wishAudioClamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
const wishBellEntryOffset=2.27; // first close double-jingle in the licensed harness recording
const wishSnowCue=.605; // runner contact/plume onset in sleigh-sequence.js geometry clock
const wishTurnStart=.465,wishTurnEnd=.856,wishScorePause=.72;
// 10 ms of silent PCM. An audible-capable element can be authorized during the envelope gesture.
const wishMediaPrime='data:audio/wav;base64,UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YaAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
const wishAudioEase=(a,b,x)=>{const v=wishAudioClamp((x-a)/(b-a));return v*v*(3-2*v);};
function wishAudioDecode(ctx,asset){
 const input=globalThis.atob(asset),bytes=new Uint8Array(input.length);
 for(let i=0;i<input.length;i++)bytes[i]=input.charCodeAt(i);
 return new Promise((resolve,reject)=>{
  try{ctx.decodeAudioData(bytes.buffer,resolve,reject)?.then?.(resolve,reject);}
  catch(e){reject(e);}
 });
}
// Follow the sleigh from its actual offscreen lead-in rather than waiting
// until it reaches the foreground. Geometry and camera depth both inform gain.
export function wishSleighDynamics(p,pan,depth){
 const approach=wishAudioEase(.07,.64,p);
 const near=Number.isFinite(depth)&&depth>0?wishAudioEase(16.2,6,depth):approach;
 const proximity=.55*approach+.45*near;
 const arrival=wishAudioEase(-.171,-.095,p);
 const bellArrival=wishAudioEase(-.171,-.130,p);
 const glideArrival=wishAudioEase(-.171,-.106,p);
 const departure=1-wishAudioEase(.81,.975,p);
 const fallback=-.89+1.34*wishAudioEase(-.1,.37,p)+.36*wishAudioEase(.38,.60,p)-1.63*wishAudioEase(.68,.99,p);
 const contact=1-.37*wishAudioEase(.22,.40,p)+.37*wishAudioEase(.49,.64,p);
 const digging=wishAudioEase(wishSnowCue,wishSnowCue+.037,p)*(1-wishAudioEase(.76,.925,p));
 return {
  bell:bellArrival*departure*(.71+.12*proximity),
  glide:glideArrival*departure*(.29+.232*proximity)*contact*(1-.34*digging),
  drift: .98*digging,
  music:1-.21*arrival*(1-wishAudioEase(.84,.975,p)),
  pan:wishAudioClamp(Number.isFinite(pan)?pan*.93:fallback,-1,1)
 };
}

export function makeWishAudio(options={}){
 let ctx,master,headroom,music,letterGain,bellGain,bellPresence,slideGain,driftGain,panner,album,letterTrack,actualBells,actualSlide,actualDrift,musicVoice,letterVoice,bellVoice,slideVoice,driftVoice,bootPromise,pauseTimer=null;
 let driftPlayed=false,disposed=false,muted=false,hidden=false,wasFlight=false,lastProgress=-1,bellReadyAt=0;
 let inPass=false,turnCueSent=false,letterPending=false,customLetter=false,nextScoreAt=0;
 let media,mediaSlot='',mediaSource='',mediaPlay,mediaAttempted=false,unlocked=false;
 const tracks={scene:wishSingleSong,letter:null},failed={scene:false,letter:false};
 const history=new WeakMap(),musicLevel=.45;
 function glide(param,value,duration){
  if(!param||history.has(param)&&(history.get(param)===value||value!==0&&Math.abs(history.get(param)-value)<.004))return;
  const t=ctx.currentTime;history.set(param,value);
  try{if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(t);else param.cancelScheduledValues(t);}catch{}
  param.setTargetAtTime(value,t,duration);
 }
 function fadeMaster(){if(ctx)glide(master?.gain,muted||hidden?0:.88,.043);}
 function stopBells(){
  if(!ctx)return;
  glide(bellGain?.gain,0,.024);glide(slideGain?.gain,0,.024);glide(driftGain?.gain,0,.024);
  if(bellVoice){bellReadyAt=ctx.currentTime+.095;try{bellVoice.stop(bellReadyAt);}catch{}bellVoice=null;}
  if(slideVoice||driftVoice){bellReadyAt=ctx.currentTime+.095;try{slideVoice?.stop(bellReadyAt);}catch{}try{driftVoice?.stop(bellReadyAt);}catch{}slideVoice=driftVoice=null;}
  driftPlayed=false;wasFlight=false;lastProgress=-1;
 }
 function sourceFor(buffer,dest,loop,rate=1,clip=null){
  const src=ctx.createBufferSource();src.buffer=buffer;src.loop=loop;if(src.playbackRate)src.playbackRate.value=rate;src.connect(dest);
  src.onended=()=>{try{src.disconnect();}catch{}};
  if(clip){src.loopStart=clip.loopStart;src.loopEnd=clip.loopEnd;}
  src.start(ctx.currentTime+.012,clip?.offset??0);return src;
 }
 function audible(){return ctx?.state==='running'&&!disposed&&!muted&&!hidden;}
 const scoreClock=()=>ctx?.currentTime??globalThis.performance.now()*.001;
 function isRunning(){
  if(disposed)return false;
  const slot=letterPending||customLetter?'letter':letterVoice?'':'scene';
  if(slot&&tracks[slot]&&!failed[slot]&&scoreClock()>=nextScoreAt)return mediaSlot===slot&&!media.paused&&!media.ended;
  return ctx?.state==='running';
 }
 function pauseMedia(rewind=false){
  mediaPlay=null;mediaAttempted=false;
  try{media?.pause();}catch{}
  if(rewind&&media)try{media.currentTime=0;}catch{}
 }
 function clearMediaSource(){
  if(!media)return;
  pauseMedia();mediaSlot=mediaSource='';media.onerror=media.onended=null;
  try{media.removeAttribute('src');media.load();}catch{}
 }
 function endCustomLetter(){
  if(!customLetter)return;
  customLetter=false;nextScoreAt=scoreClock()+wishScorePause;
 }
 function unavailableMedia(slot){
  if(!tracks[slot]||failed[slot])return;
  failed[slot]=true;
  if(mediaSlot===slot)clearMediaSource();
  if(slot==='letter')endCustomLetter();
  try{options.onMusicError?.(tracks[slot],slot);}catch{}
 }
 function mediaVolume(scale=1){
  if(!media)return;
  const volume=musicLevel*.88*scale;
  try{if(Math.abs(media.volume-volume)>.008)media.volume=volume;}catch{}
 }
 function configureMedia(slot,src){
  if(mediaSlot===slot&&mediaSource===src)return media;
  try{
   if(!media){
    const Audio=globalThis.Audio;
    if(!options.mediaFactory&&typeof Audio!=='function')return;
    media=options.mediaFactory?options.mediaFactory():new Audio();media.preload='metadata';
   }
   pauseMedia();mediaSlot=slot;mediaSource=src;media.loop=slot==='scene';
   mediaVolume(slot==='letter'?1.14:1);
   media.onerror=()=>{if(mediaSlot===slot&&mediaSource===src&&media.error)unavailableMedia(slot);};
   media.onended=()=>{if(mediaSlot==='letter'&&mediaSource===src&&media.ended)endCustomLetter();};
   media.src=src;return media;
  }catch{if(mediaSlot===slot)clearMediaSource();}
 }
 function startMedia(slot,retry=false){
  const track=tracks[slot];
  if(!track||failed[slot]||!unlocked||disposed||hidden||muted)return;
  const node=configureMedia(slot,track.src);
  if(!node){unavailableMedia(slot);return;}
  if(mediaPlay)return mediaPlay;
  if(!node.paused&&!node.ended)return Promise.resolve(true);
  if(mediaAttempted&&!retry)return;
  mediaAttempted=true;
  let result;
  try{result=node.play();}
  catch(error){if(error?.name==='NotSupportedError')unavailableMedia(slot);return;}
  const playing=Promise.resolve(result).then(()=>{
   if(mediaPlay!==playing)return false;
   if(hidden||muted||disposed){pauseMedia();return false;}
   return !node.paused&&!node.ended;
  },error=>{
   if(mediaPlay===playing&&(error?.name==='NotSupportedError'||node.error))unavailableMedia(slot);
   return false;
  }).finally(()=>{if(mediaPlay===playing)mediaPlay=null;});
  mediaPlay=playing;return playing;
 }
 function primeReadingMusic(){
  if(media||tracks.scene||!tracks.letter||failed.letter)return;
  const node=configureMedia('prime',wishMediaPrime);
  if(node)try{node.play()?.catch?.(()=>{});}catch{}
 }
 function stopScore(voice,bus){
  if(voice)try{voice.stop();}catch{}
  const gain=bus?.gain;
  if(!gain)return;
  // This also silences a prior source already scheduled to stop at the turn.
  try{gain.cancelScheduledValues?.(ctx.currentTime);gain.setValueAtTime(0,ctx.currentTime);history.set(gain,0);}
  catch{glide(gain,0,.022);}
 }
 function setMusic(value){
  if(disposed)return;
  // 单曲贯穿版只保留一个音乐槽：用户在创作面板上传的雪景音乐可覆盖默认单曲；
  // “读信音乐”槽位被忽略，避免雪橇转弯或读信时切换/重启音乐。
  const track=value?.scene,src=typeof track?.src==='string'&&/^data:audio\/(?:mpeg|mp3|mp4|m4a|x-m4a|aac|wav|wave|x-wav);base64,/i.test(track.src)?track.src:'';
  const previous=tracks.scene;
  let selected=src?{name:typeof track.name==='string'?track.name:'',src}:null;
  if(!selected&&wishSingleSong)selected={...wishSingleSong};
  tracks.letter=null;
  if(previous?.src!==selected?.src){
   tracks.scene=selected;
   failed.scene=false;
   if(mediaSlot==='scene'||mediaSlot==='letter')clearMediaSource();
   stopScore(musicVoice,music);musicVoice=null;
  }
  startMusic();
 }
 function startMusic(retry=false){
  // 单曲贯穿版：HTML 音频不受 WebAudio 总谱的转弯/读信调度守卫限制。
  if(tracks.scene)return startMedia('scene',retry);
  if(musicVoice||letterVoice||customLetter||letterPending||scoreClock()<nextScoreAt||(inPass&&turnCueSent))return;
  if(!audible()||!album)return;
  musicVoice=sourceFor(album,music,true);
  glide(music.gain,musicLevel,.065);
 }
 function startLetterMusic(){
  // 单曲贯穿版：读信不切换曲目，雪景音乐持续循环。
  return undefined;
 }
 function prepare(){
  if(ctx)return true;
  const C=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!options.ctxFactory&&!C)return false;
  ctx=options.ctxFactory?options.ctxFactory():new C({latencyHint:'interactive'});
  master=ctx.createGain();master.gain.value=0;
  // Hundreds of independent score offsets are possible when the sleigh
  // passes. Protect only exceptional coincident peaks; leave music level intact.
  headroom=ctx.createWaveShaper?.();
  if(headroom){
   const curve=new Float32Array(2049);
   for(let j=0;j<curve.length;j++){const x=j/1024-1,a=Math.abs(x);curve[j]=Math.sign(x)*(a<=.78?a:.78+.18*Math.tanh((a-.78)/.18));}
   headroom.curve=curve;headroom.oversample='2x';master.connect(headroom);headroom.connect(ctx.destination);
  }else master.connect(ctx.destination);
  music=ctx.createGain();music.gain.value=musicLevel;music.connect(master);
  bellGain=ctx.createGain();bellGain.gain.value=0;
  slideGain=ctx.createGain();slideGain.gain.value=0;driftGain=ctx.createGain();driftGain.gain.value=0;
  panner=ctx.createStereoPanner?.();
  // Lift the real harness recording above the music in its leftward opening
  // without touching the slide, scrape, score or their timing.
  bellPresence=ctx.createBiquadFilter?.();
  if(bellPresence){bellPresence.type='highshelf';bellPresence.frequency.value=1550;bellPresence.gain.value=7.5;bellGain.connect(bellPresence);bellPresence.connect(panner||master);}
  else bellGain.connect(panner||master);
  for(const bus of [slideGain,driftGain])bus.connect(panner||master);
  panner?.connect(master);
  letterGain=ctx.createGain();letterGain.gain.value=0;letterGain.connect(master);
  return true;
 }
 function unlock(){
  if(disposed||hidden||muted)return Promise.resolve(false);
  unlocked=true;
  // HTML media playback must be requested in the envelope or sound-button gesture itself.
  const custom=startLetterMusic(true)||startMusic(true);
  if(!custom)primeReadingMusic();
  try{
   if(!prepare())return custom??Promise.resolve(false);
   // Try on load, and resume again in a real gesture if autoplay is blocked.
   const restart=ctx.state==='running'?undefined:ctx.resume?.();
   if(!bootPromise){
    const musicDecode=wishAudioMedia.music?wishAudioDecode(ctx,wishAudioMedia.music).then(b=>{album=b;startMusic();},()=>{}):Promise.resolve();
    const bellDecode=wishAudioMedia.bells?wishAudioDecode(ctx,wishAudioMedia.bells).then(b=>{actualBells=b;},()=>{}):Promise.resolve();
    const slideDecode=wishAudioMedia.slide?wishAudioDecode(ctx,wishAudioMedia.slide).then(b=>{actualSlide=b;},()=>{}):Promise.resolve();
    const driftDecode=wishAudioMedia.drift?wishAudioDecode(ctx,wishAudioMedia.drift).then(b=>{actualDrift=b;},()=>{}):Promise.resolve();
    // 单曲贯穿版：不再解码/切换到读信音乐。
    bootPromise=Promise.all([musicDecode,bellDecode,slideDecode,driftDecode]).then(()=>Boolean(album||actualBells||actualSlide||actualDrift));
   }
   fadeMaster();
   const ready=Promise.all([Promise.resolve(restart),bootPromise]).then(([,ok])=>{
    if(disposed)return false;fadeMaster();startMusic();startLetterMusic();return ok&&ctx.state==='running';
   },()=>false);
   return custom?Promise.all([custom,ready]).then(()=>isRunning()):ready;
  }catch{return custom??Promise.resolve(false);}
 }
 function syncPlayback(){
  if(pauseTimer!==null){globalThis.clearTimeout(pauseTimer);pauseTimer=null;}
  if(disposed)return;
  if(hidden||muted)pauseMedia();else{startLetterMusic(true);startMusic(true);}
  if(!ctx)return;
  fadeMaster();
  if(hidden||muted){
   stopBells();
   pauseTimer=globalThis.setTimeout(()=>{pauseTimer=null;if((hidden||muted)&&!disposed){try{ctx.suspend?.()?.catch?.(()=>{});}catch{}}},140);
  }else{
   if(ctx.state!=='running'){try{ctx.resume?.()?.then?.(()=>{startMusic();startLetterMusic();},()=>{});}catch{}}
   startMusic();startLetterMusic();
  }
 }
 function setMuted(value){value=Boolean(value);if(value===muted)return;muted=value;syncPlayback();}
 function setHidden(value){value=Boolean(value);if(value===hidden)return;hidden=value;syncPlayback();}
 function update(frame={}){
  if(disposed)return;
  const phase=frame.phase;
  const p=Number(frame.flightProgress),flying=phase==='flight';
  if(flying&&!inPass){inPass=true;turnCueSent=false;}
  // 单曲贯穿版：雪橇转弯不再置位读信切歌状态。
  if(inPass&&!turnCueSent&&(flying&&p>=wishTurnEnd||!flying&&phase==='snow'))turnCueSent=true;
  if(!flying)inPass=false;
  startLetterMusic();startMusic();
  const active=audible(),flyCue=flying&&p>=-.171&&p<.975&&Number.isFinite(p);
  const d=flyCue&&(active||media)?wishSleighDynamics(p,frame.pan,frame.depth):null;
  const fade=1; // 单曲贯穿：转弯时不把音乐淡出到读信曲目。
  if(mediaSlot==='scene')mediaVolume((d?.music??1)*fade);
  else if(mediaSlot==='letter')mediaVolume(1.14*fade);
  if(!active)return;
  if(!flyCue){
   if(wasFlight)stopBells();
   if(musicVoice&&!letterPending)glide(music.gain,musicLevel,.09);
   return;
  }
  if(wasFlight&&p<lastProgress-.19)stopBells();
  wasFlight=true;lastProgress=p;
  const ready=ctx.currentTime>=bellReadyAt;
  if(actualBells&&!bellVoice&&ready)bellVoice=sourceFor(actualBells,bellGain,true,1,{offset:wishBellEntryOffset,loopStart:.044,loopEnd:7.025});
  if(actualSlide&&!slideVoice&&ready){
   // This is the separate continuous snow-glide recording. Skip its weak
   // pickup, without borrowing any of the later rear-runner scrape.
   slideVoice=sourceFor(actualSlide,slideGain,true,.94,{offset:.64,loopStart:.06,loopEnd:6.46});
  }
  if(actualDrift&&!driftPlayed&&ready&&p>=wishSnowCue&&p<.84){
   driftPlayed=true;driftVoice=sourceFor(actualDrift,driftGain,false,.93);
  }
  if(panner)glide(panner.pan,d.pan,.058);
  if(slideVoice)glide(slideGain.gain,d.glide,p<.04?.043:.072);
  if(driftVoice)glide(driftGain.gain,d.drift,.038);
  if(bellVoice){
   glide(bellGain.gain,d.bell,p<.08?.039:.078);
   glide(bellPresence?.gain,7.5*(1-wishAudioEase(.05,.38,p)),.075);
  }
  // Start fading at the visual yaw onset; the new cue enters as the runner finishes the arc.
  if(musicVoice)glide(music.gain,musicLevel*d.music*fade,p>=wishTurnStart?.041:.135);
  if(letterVoice&&!turnCueSent)glide(letterGain.gain,.52*fade,.041);
 }
 function dispose(){
  if(disposed)return;disposed=true;
  if(pauseTimer!==null)globalThis.clearTimeout(pauseTimer);
  clearMediaSource();media=null;tracks.scene=tracks.letter=null;
  if(!ctx)return;
  try{master.gain.setValueAtTime(0,ctx.currentTime);musicVoice?.stop();letterVoice?.stop();bellVoice?.stop();slideVoice?.stop();driftVoice?.stop();master.disconnect();ctx.close?.()?.catch?.(()=>{});}catch{}
  album=letterTrack=letterVoice=actualBells=actualSlide=actualDrift=musicVoice=bellVoice=slideVoice=driftVoice=null;
 }
 return {unlock,setMusic,setMuted,setHidden,update,dispose,isRunning};
}
