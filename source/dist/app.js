import * as T from './three.module.js';
import {makeFir} from './fir.js';
import {makeEnvironment} from './environment.js';
import {makePhotos,photoBlessing} from './photos.js';
import {createSleighSequence} from './sleigh-sequence.js';
import {defaultLetterBackground} from './letter-background.js';
import {createReindeer} from './reindeer.js';
import {makeBell,makeBellAct,BELL_WAIT,orbitRhythm,mobileOrbitRhythm} from './bell.js';
import {makeWishAudio} from './audio.js';
import {startWishSky} from './sky-background.js';
import {wishAudioMedia} from './audio-recordings.js';
import {makeWorldBuild} from './world-build.js';
import {makeState,clamp,portraitFlightFrame} from './state.js';
const $=x=>document.querySelector(x),canvas=$('#scene'),shell=$('#world');
// 定制动态星空背景层（照片漂移 + 流星），尽早插入到 WebGL 画布之下。
startWishSky();
const book=$('#book'),letterDialog=$('#accessible-letter'),fallbackGallery=$('#fallback-gallery');
const isTouchLayout=()=>matchMedia('(pointer: coarse)').matches||(globalThis.navigator?.maxTouchPoints>0&&innerWidth<700);
const letterCopy=$('#letter-copy');
const personal={photos:[],letter:{},style:{},music:null,audio:null,bridge:null};
let sceneFailed=false,entered=false,letterPhoto='';
function annotateLetter(letter){
 for(const key of ['title','recipient','body','signature']){
  const field=$('#letter-'+key),text=letter[key]??'';
  field.textContent=text;field.hidden=!text;
 }
 const photo=letter.background||defaultLetterBackground;
 if(photo!==letterPhoto){
  letterPhoto=photo;
  letterCopy.style.setProperty('--letter-photo','url("'+photo+'")');
  letterCopy.classList.toggle('custom-letter-photo',Boolean(letter.background));
 }
}
let galleryItems=()=>[],galleryIndex=0,galleryOpener=null;
let onGalleryOpen=()=>{},onGalleryClose=()=>{};
function album(i=0,opener=canvas){
 const items=galleryItems();
 if(!items.length)return;
 galleryIndex=(i+items.length)%items.length;
 const item=items[galleryIndex];
 $('#print').src=item.url;$('#print').alt=item.title;
 const blessing=$('#photo-blessing');
 blessing.textContent=item.caption||'';
 blessing.hidden=!item.caption;
 $('#caption').textContent=item.title;$('#index').textContent=(galleryIndex+1)+' / '+items.length;
 $('#prev').disabled=$('#next').disabled=items.length<2;
 if(!book.open){galleryOpener=opener;book.showModal();onGalleryOpen();}
}
$('#close').onclick=()=>book.close();
$('#prev').onclick=()=>album(galleryIndex-1);$('#next').onclick=()=>album(galleryIndex+1);
book.addEventListener('close',()=>{onGalleryClose();galleryOpener?.focus();galleryOpener=null});
document.addEventListener('keydown',e=>{
 if(!book.open)return;
 const offset=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
 if(offset){e.preventDefault();album(galleryIndex+offset);}
});
$('#close-letter').onclick=()=>letterDialog.close();
$('#retry').onclick=()=>location.reload();
fallbackGallery.onclick=()=>album(0,fallbackGallery);
function failure(e){
 if(sceneFailed)return;
 console.error(e);sceneFailed=true;personal.bridge=null;
 shell.classList.add('failed');$('#failure').hidden=false;$('#loading').hidden=true;
 $('#mast').inert=false;
 if(letterDialog.open)letterDialog.close();
 $('#fallback-letter').append(letterCopy);
 galleryItems=()=>personal.photos.map((photo,index)=>({
  url:photo.src,title:photo.name,caption:photo.caption?.trim()||photoBlessing(photo.name,index),
 }));
 onGalleryOpen=onGalleryClose=()=>{};
 fallbackGallery.hidden=!personal.photos.length;
 if(book.open){galleryOpener=personal.photos.length?fallbackGallery:$('#retry');book.close();}
}
const studioOpener=$('#wish-open');
const studio=window.WinterPersonalize?.init({
 opener:studioOpener,
 onPhotos:data=>{personal.photos=data;if(sceneFailed)fallbackGallery.hidden=!data.length;return personal.bridge?.photos(data)},
 onLetter:data=>{personal.letter=data||{};annotateLetter(personal.letter);personal.bridge?.letter(personal.letter)},
 onStyle:data=>{personal.style=data;personal.bridge?.style(data)},
 onMusic:data=>{personal.music=data;personal.audio?.setMusic(data)},
 onPreview:()=>{if(sceneFailed)$('#letter-copy').focus();else personal.bridge?.preview()},
 buildHTML:json=>window.buildWinterHTML?.(json),
});
if(studio?.getData()?.mode==='creator')studioOpener.hidden=false;else studioOpener?.remove();

// The top and bottom rails follow the same pointer movement and fade timer.
function wakeHUD(){
 let timer=0,near=false;
 shell.dataset.hud='off';
 const leave=()=>{
  if(!near)return;
  near=false;
  timer=setTimeout(()=>{shell.dataset.hud='off'},1650);
 };
 window.addEventListener('pointermove',e=>{
  if(!entered||e.pointerType==='touch'||e.target?.closest?.('dialog')||!Number.isFinite(e.clientY))return;
  const y=e.clientY;
  if(y>120&&y<innerHeight-142){leave();return;}
  near=true;
  clearTimeout(timer);
  shell.dataset.hud='on';
 },{passive:true});
 document.addEventListener('pointerleave',leave);window.addEventListener('blur',leave);
}

// The envelope reserves the first audio activation for its own click.
function setupAudio(){
 const audio=makeWishAudio({onMusicError:(track,slot)=>studio?.reportMusicError?.(track,slot)}),soundButton=$('#sound-toggle');let muted=false;
 const audioAvailable=typeof (globalThis.AudioContext||globalThis.webkitAudioContext||globalThis.Audio)==='function';
 let requestSound=()=>{};
 if(audioAvailable){
  soundButton.hidden=false;
  const syncSoundButton=()=>{
   const playing=!muted&&audio.isRunning();
   soundButton.setAttribute('aria-pressed',String(playing));
   soundButton.title=playing?'静音':'打开声音';
  };
  requestSound=()=>{audio.unlock().then(syncSoundButton);syncSoundButton();};
  const unlock=e=>{if(entered&&e.isTrusted&&!muted&&!audio.isRunning()&&!document.hidden&&!soundButton.hidden&&!soundButton.contains(e.target)&&(e.button==null||e.button===0)&&e.isPrimary!==false)requestSound()};
  // Once the recipient opens the envelope, later gestures can resume suspended audio.
  for(const type of ['pointerdown','pointerup','click'])window.addEventListener(type,unlock,{capture:true,passive:true});
  document.addEventListener('keydown',e=>{if(!e.repeat&&(e.key==='Enter'||e.code==='Space'))unlock(e)},true);
  soundButton.onclick=()=>{
   if(!entered)return;
   muted=!muted&&soundButton.getAttribute('aria-pressed')==='true'&&audio.isRunning();
   audio.setMuted(muted);if(!muted)requestSound();else syncSoundButton();
  };
  audio.setHidden(document.hidden);
  document.addEventListener('visibilitychange',()=>{audio.setHidden(document.hidden);if(entered&&!document.hidden&&!muted&&!soundButton.hidden)requestSound();else syncSoundButton();});
  syncSoundButton();
 }

 const audioInfo=$('#audio-info'),audioCredits=$('#audio-credits');
 const credits=wishAudioMedia.credits||[];
 audioInfo.hidden=!credits.some(item=>item.license?.startsWith('CC BY'));
 audioInfo.onclick=()=>{
  const list=$('#audio-credit-list');
  if(!list.children.length)for(const item of credits){
   const row=document.createElement('li'),th=document.createElement('strong'),links=document.createElement('div');
   th.textContent=[item.title,item.author].filter(Boolean).join(' · ');row.append(th);
   for(const [text,url] of [['原录音',item.url],[item.license,item.licenseUrl]]){
    if(typeof url!=='string'||!url.startsWith('https://'))continue;
    const a=document.createElement('a');a.textContent=text;a.href=url;a.target='_blank';a.rel='noopener noreferrer';links.append(a);
   }
   if(item.changes){const edits=document.createElement('small');edits.textContent=item.changes;row.append(edits);}
   row.append(links);list.append(row);
  }
  if(!audioCredits.open)audioCredits.showModal();
 };
 $('#close-audio-credits').onclick=()=>audioCredits.close();

 return {audio,audioAvailable,audioCredits,requestSound};
}

function setupFullscreen(){
 const root=document.documentElement,button=$('#fullscreen-toggle'),status=$('#fullscreen-status');
 const controls=new Map([[button,status]]);
 const studioTop=studio?.getData()?.mode==='creator'?$('#wish-studio .top'):null;
 if(studioTop){
  const studioButton=button.cloneNode(true),studioStatus=status.cloneNode(false);
  studioButton.id='studio-fullscreen';studioStatus.id='studio-fullscreen-status';
  studioTop.insertBefore(studioButton,studioTop.lastElementChild);
  studioTop.after(studioStatus);
  controls.set(studioButton,studioStatus);
 }
 const standard=typeof root.requestFullscreen==='function';
 const request=standard
  ? ()=>root.requestFullscreen({navigationUI:'hide'})
  : root.webkitRequestFullscreen?.bind(root);
 const exit=document.exitFullscreen?.bind(document)??document.webkitExitFullscreen?.bind(document);
 const current=()=>document.fullscreenElement??document.webkitFullscreenElement;
 const orientation=globalThis.screen?.orientation;
 const available=()=>Boolean(request&&(standard?document.fullscreenEnabled:document.webkitFullscreenEnabled)!==false&&(!isTouchLayout()||(standard&&typeof orientation?.lock==='function')));
 let noticeTimer=0,orientationHeld=false,entering=false;
 function clearNotice(){
  clearTimeout(noticeTimer);
  for(const notice of controls.values())notice.textContent='';
 }
 function explain(control){
  clearNotice();
  controls.get(control).textContent=current()?'暂时无法退出全屏，可以按 Esc。':isTouchLayout()?'浏览器暂时无法在保持当前方向的同时全屏，可以继续浏览。':'当前窗口未进入全屏。请在 Edge 或 Chrome 中直接打开 HTML 后重试。';
  noticeTimer=setTimeout(clearNotice,8500);
 }
 function sync(){
  const active=Boolean(current()),label=active?'退出全屏':available()?'进入全屏':'全屏帮助';
  for(const control of controls.keys()){
   control.hidden=false;control.dataset.active=String(active);
   control.setAttribute('aria-label',label);control.title=label;
  }
 }
 async function change(action,control){
  if(!action){explain(control);return;}
  try{await action();}catch{sync();explain(control);}
 }
 function releaseOrientation(){
  if(!orientationHeld)return;
  orientationHeld=false;
  try{orientation.unlock?.();}catch{}
 }
 async function enterKeepingOrientation(control,inform){
  if(entering)return;
  entering=true;
  try{
   const type=orientation.type;
   const portrait=typeof type==='string'?type.startsWith('portrait'):innerHeight>=innerWidth;
   // Confirm the screen direction before asking a phone browser for native fullscreen.
   await orientation.lock(portrait?'portrait':'landscape');
   orientationHeld=true;
   await request();
  }catch{if(inform)explain(control);}
  finally{entering=false;if(!current())releaseOrientation();sync();}
 }
 function enter(control=button,inform=true){
  if(current())return;
  if(!available()){if(inform)explain(control);return;}
  if(isTouchLayout())void enterKeepingOrientation(control,inform);else void change(request,control);
 }
 for(const control of controls.keys()){
  control.onclick=()=>{if(current())void change(exit,control);else enter(control);};
 }
 function onFullscreenChange(){if(!entering&&!current())releaseOrientation();clearNotice();sync();}
 document.addEventListener('fullscreenchange',onFullscreenChange);
 document.addEventListener('webkitfullscreenchange',onFullscreenChange);
 sync();
 return enter;
}

const soundtrack=setupAudio(),enterFullscreen=setupFullscreen();
personal.audio=soundtrack.audio;
personal.audio.setMusic(personal.music);
function showEnvelope(){
 const welcome=$('#welcome'),opener=$('#open-envelope'),gift=$('.gift-box');
 welcome.addEventListener('cancel',e=>e.preventDefault());
 opener.onclick=()=>{
  if(entered)return;
  entered=true;
  soundtrack.requestSound();
  enterFullscreen(undefined,!isTouchLayout());
  const finish=()=>{
   if(!welcome.open)return;
   welcome.close();
   (sceneFailed?$('#letter-copy'):canvas).focus();
  };
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!reduced&&gift){
   const colors=['#ffe99a','#fff7c8','#ffc2dc','#ff9fc8','#ffffff'];
   for(let i=0;i<52;i++){
    const particle=document.createElement('i');
    const angle=Math.random()*Math.PI*2;
    const distance=72+Math.random()*178;
    particle.className='gift-particle';
    particle.style.setProperty('--size',(3+Math.random()*6).toFixed(1)+'px');
    particle.style.setProperty('--dx',Math.round(Math.cos(angle)*distance)+'px');
    particle.style.setProperty('--dy',Math.round(Math.sin(angle)*distance-34-Math.random()*58)+'px');
    particle.style.setProperty('--rot',Math.round(Math.random()*540-270)+'deg');
    particle.style.setProperty('--delay',Math.round(2250+Math.random()*420)+'ms');
    particle.style.setProperty('--life',(.82+Math.random()*.48).toFixed(2)+'s');
    particle.style.setProperty('--color',colors[i%colors.length]);
    gift.append(particle);
   }
  }
  welcome.dataset.opening='yes';
  setTimeout(finish,reduced?260:3450);
 };
 welcome.showModal();
}

function reflections(){
 const w=128,h=64,bytes=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,lat=(y+.5)/h,lon=x/w*6.283;
 let sky=.19+.53*Math.pow(Math.abs(lat-.33),.9)+.16*Math.pow(Math.max(0,Math.sin(lon)),36);
 const warm=.53*Math.pow(Math.max(0,Math.cos(lon)),68)*Math.exp(-28*(lat-.52)**2);
 bytes[i]=255*clamp(sky+warm);bytes[i+1]=255*clamp(sky+warm*.68);bytes[i+2]=255*clamp(sky*1.07+warm*.39);bytes[i+3]=255;
 }
 const x=new T.DataTexture(bytes,w,h);x.mapping=T.EquirectangularReflectionMapping;x.colorSpace=T.SRGBColorSpace;x.needsUpdate=true;return x;
}
function launch(){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});renderer.setClearColor(0x000000,0);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.05,380);scene.add(camera);
 const pm=new T.PMREMGenerator(renderer),ref=reflections(),map=pm.fromEquirectangular(ref);scene.environment=map.texture;pm.dispose();ref.dispose();
 const orbitCenter=new T.Group();orbitCenter.name='Free orbit center';orbitCenter.position.set(0,2.55,0);scene.add(orbitCenter);
 const pivot=new T.Group();pivot.name='Stationary tree assembly';pivot.position.y=-2.55;orbitCenter.add(pivot);
 const touchScene=isTouchLayout();
 const s=makeState(matchMedia('(prefers-reduced-motion: reduce)').matches,{touchScene});
 const letterPreview=$('#letter-preview');
 const unadjustedPhotoSources=$('#wish-data')?.dataset?.example==='true'?personal.photos.map(photo=>photo.src):[];
 const env=makeEnvironment(T,scene,{webgl2:renderer.capabilities?.isWebGL2}),fir=makeFir(T,pivot),photos=makePhotos(T,pivot,{hasInitialPhotos:personal.photos.length>0,unadjustedPhotoSources}),seq=createSleighSequence(T,scene,camera,{lowQuality:innerWidth<700,flightSeconds:s.flightSeconds,groundHeight:env.groundHeight,makeReindeer:createReindeer,maxPaperAnisotropy:renderer.capabilities?.getMaxAnisotropy?.(),maxPaperTextureSize:renderer.capabilities?.maxTextureSize,letterPreview,defaultLetterBackground});
 // A small, steady turn keeps the scene visibly live on a phone, even in reduced motion.
 const idleTurn=s.reduced ? 0 : Math.PI*2/8;
 const animatedOrbit=touchScene||!s.reduced;
 const interactiveSpin=touchScene||!s.reduced;
 const touchOrbitSeconds=20;
 const orbitAt=touchScene ? t=>mobileOrbitRhythm(t,touchOrbitSeconds) : orbitRhythm;
 const slowFrameBudget=touchScene ? 18 : 24;
 const minimumDpr=touchScene ? Math.min(1,devicePixelRatio||1) : .75;
 const sequenceBudget=touchScene ? 1_450_000 : 2_600_000;
 const sceneQuality={pixels:touchScene?1_160_000:3_100_000,limit:touchScene?3_100_000:8_300_000,slow:0,fast:0,retryAt:0};
 const sequenceQuality={pixels:sequenceBudget,limit:sequenceBudget,slow:0,fast:0,retryAt:0};
 let lastQuality=null;
 const bufferSizeLimit=renderer.capabilities?.maxTextureSize||Infinity;
 const act=makeBellAct(orbitAt),bell=makeBell(T,camera);
 wakeHUD();
 const dial=$('#daylight'),dayText=$('#daylight-label');
 const timeOfDay=()=>{const n=100-Number(dial.value),period=n<25?'夜晚':n<74?'黄昏':'白天';dayText.value=period;dial.setAttribute('aria-valuetext',period);env.setDaylight?.(n/100)};
 dial.addEventListener('input',timeOfDay);timeOfDay();
 const timePanel=$('#time-control'),experience=$('#experience');timePanel.hidden=false;experience.hidden=false;
 const {audio,audioAvailable,audioCredits}=soundtrack;
 const soundPosition=new T.Vector3();
 let soundFrame={phase:s.phase,flightProgress:0};

 experience.onclick=()=>{timePanel.open=false;canvas.focus();};
 document.addEventListener('pointerdown',e=>{if(timePanel.open&&!timePanel.contains(e.target))timePanel.open=false});
 document.addEventListener('keydown',e=>{if(timePanel.open&&e.key==='Escape'){timePanel.open=false;timePanel.querySelector('summary').focus()}});

 // 纯星空版：不把地面/远山/林带交给构建粒子系统，避免它按进度重新显示地貌。
 const world=makeWorldBuild(T,scene,[],{density:innerWidth<700?.65:1});
 let aspect=1,portrait=false,age=0,last=0,frames=0,stamp='',manualZoom=1,launchZoom=1,pullZoom=1,orbitPhase=0,showcaseOffset=0,showcaseSeen=-1,lastDpr=0,restSpin=0;
 let touch=null,pinch=null,qaStill=false,resizePending=true,appearanceDirty=false;
 let sampledSpin=0,spinVelocity=0,spinAcceleration=0,spinAge=1;
 const clearSpin=()=>{sampledSpin=spinVelocity=spinAcceleration=0;spinAge=1;};
 const pointerSeconds=e=>Number.isFinite(e.timeStamp)?e.timeStamp*.001:performance.now()*.001;
 const orbitActions=$('#orbit-actions'),randomPhoto=$('#random-photo'),bellTap=$('#bell-pull'),bellScreen=new T.Vector3();
 const ray=new T.Raycaster(),pointer=new T.Vector2(),aim=new T.Vector3(),desired=new T.Vector3(),focus=new T.Vector3(),hitZone=new T.Sphere(new T.Vector3(0,2.55,0),2.55);
 const point=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)/r.width,1-(e.clientY-r.top)/r.height]};
 const reading=()=>s.phase==='snow'||s.phase==='letter';
 const canMoveTree=()=>s.phase==='tree'&&!s.lock&&act.pulled<0;
 const canSwingMountedPhotos=()=>interactiveSpin&&s.phase==='tree'&&s.target<.5&&s.open<.002&&act.pulled<0;
 const zoomBy=factor=>{manualZoom=clamp(manualZoom*factor,1,1.75)};
 function targetDpr(w,h,quality,pixels=quality.pixels){
  const dprLimit=quality===sceneQuality?Infinity:touchScene||w>=700?1.8:1.5;
  return Math.min(devicePixelRatio||1,dprLimit,Math.sqrt(pixels/(w*h)),bufferSizeLimit/Math.max(w,h));
 }
 function resize(w,h,dpr){
  aspect=w/h;portrait=aspect<1;camera.aspect=aspect;
  camera.fov=portrait?Math.max(41,2*Math.atan(2.50/(11.7*aspect))*180/Math.PI):40;camera.updateProjectionMatrix();
  lastDpr=dpr;renderer.setDrawingBufferSize(w,h,lastDpr);resizePending=false;
  if(fir.pointScale)fir.pointScale.value=Math.max(.56,lastDpr*h/720);
 }
 window.addEventListener('resize',()=>{resizePending=true});
 function rig(dt){const fly=s.phase==='flight'?clamp(seq.motionProgress?.(s.sleigh)??s.sleigh):0;const wobble=s.reduced?0:Math.exp(-(((fly-.69)*14)**2))*.036;
  const follow=portraitFlightFrame(fly,aspect);
  const n=clamp((s.sleigh+.17)/.14),flightFade=n*n*(3-2*n);
  const k=clamp(act.pulled/.95),reframe=k*k*(3-2*k);
  const z=s.phase==='tree'?(act.pulled>=0?1+(pullZoom-1)*(1-reframe):manualZoom):s.phase==='flight'?1+(launchZoom-1)*(1-flightFade):1;
  if(camera.zoom!==z){camera.zoom=z;camera.updateProjectionMatrix();}
  desired.set(Math.sin(age*.29)*wobble,1.86+Math.cos(age*67)*wobble,11.7+follow.pullBack);aim.set(portrait?follow.aimX:-.72,2.48,0);camera.position.lerp(desired,1-Math.exp(-dt*6));camera.lookAt(aim);camera.updateMatrixWorld(true);}
 camera.position.set(0,1.86,11.7);rig(1);
 const canCatchPhoto=()=>s.phase==='tree'&&s.target>.5&&act.pulled<0&&!book.open&&!$('#wish-studio')?.open&&photos.items.length>0;
 let randomSet=[],randomRemaining=[],lastRandom=-1;
 function display(){
  const canPull=s.phase==='tree'&&act.ready()&&act.pulled<0;
  const catchable=canCatchPhoto();orbitActions.hidden=randomPhoto.hidden=!catchable;
  const k=s.phase+'/'+(s.target>.5)+'/'+canPull+'/'+(act.pulled>=0);if(stamp===k)return;stamp=k;canvas.dataset.phase=s.phase;
  const tree=s.phase==='tree',intro=s.phase==='intro',snow=s.phase==='snow',read=s.phase==='letter';
  $('#hint').textContent=snow?'轻轻擦去雪花……':tree?(act.pulled>=0?'雪夜静候…':s.target>.5?'点一张照片，或点击树心收回':'点亮树上的回忆'):'';
  $('#mode').textContent=intro?'进入雪夜':s.target>.5?'收拢照片':'散开回忆';$('#mode').hidden=!tree&&!intro;$('#mode').classList.toggle('primary',intro);$('#mode').classList.toggle('secondary',!intro);
  bellTap.hidden=!canPull;$('#flight-direct').hidden=!tree;$('#flight-direct').disabled=!tree||act.pulled>=0;$('#mode').disabled=act.pulled>=0;$('#album').hidden=!tree;$('#replay').hidden=!read;
  $('#read').hidden=!read;$('#letter-actions').hidden=!snow;$('#canvas-letter-exit').hidden=!read;
 }
 function rolloverShowcase(){showcaseOffset+=showcaseSeen+1;showcaseSeen=-1;}
 function resetSceneMotion(){
  qaStill=false;touch=pinch=null;restSpin=0;clearSpin();rolloverShowcase();act.reset(true);
  orbitPhase=0;manualZoom=1;pivot.rotation.y=0;orbitCenter.rotation.x=0;seq.resetTrace();
 }
 function renderUI(){stamp='';display();}
 function reset(){
  resetSceneMotion();s.replay();renderUI();
 }
 function returnToTree(){
  if(!reading())return false;
  resetSceneMotion();launchZoom=pullZoom=1;
  letterPreview.hidden=true;seq.group.visible=false;s.returnTree();if(letterDialog.open)letterDialog.close();
  camera.position.set(0,1.86,11.7);rig(1);renderUI();canvas.focus();
  return true;
 }
 function frame(now){
  if(sceneFailed)return;
  requestAnimationFrame(frame);
  if(entered&&!qaStill)act.observe(now);
  const elapsed=last?Math.max(0,(now-last)*.001):0,dt=Math.min(.20,elapsed);last=now;if(document.hidden){last=0;return;}
  const modalOpen=book.open||$('#wish-studio')?.open||letterDialog.open||$('#welcome')?.open;
  if((!entered||modalOpen)&&frames>0){
   // The picture stays still, but the score still advances between tracks.
   if(entered&&audioAvailable)audio.update(soundFrame);
   if(appearanceDirty){renderer.render(scene,camera);appearanceDirty=false;}
   return;
  }
  const paused=s.lock||!entered||modalOpen;
  if(!paused){age+=dt;s.tick(dt);}
  if(!paused&&s.phase==='tree'){
   const live=s.target>.5||act.pulled>=0;
   if(s.target>.5)act.start();
   else if(s.open===0&&act.pulled<0&&act.orbitalTime>0){rolloverShowcase();act.orbitalTime=0;}
   const before=act.orbitalTime;
   const galaxyDragPaused=!!(touch&&touch.moved&&s.open>.002);
   const orbitElapsed=galaxyDragPaused?0:elapsed;
   if(live&&act.tick(dt,touchScene?dt:orbitElapsed)){manualZoom=launchZoom=1;s.flight(seq.flightEnd?.());seq.resetTrace?.();}
   if(live&&animatedOrbit&&!galaxyDragPaused)orbitPhase+=act.pulled>=0?act.yawSpeed()*dt:orbitAt(act.orbitalTime).angle-orbitAt(before).angle;
  }
  // Quiet assembled-tree turn only. Hold the attained angle across
  // dispersion, so nothing snaps and the independent photo clock is untouched.
  const quietTree=s.phase==='tree'&&idleTurn>0&&!touch&&act.pulled<0;
  const assembled=quietTree&&s.target<.5&&s.open<.002;
  if(!paused){
   restSpin+=(Number(assembled)-restSpin)*(1-Math.exp(-dt*(assembled?1.65:14)));
   if(quietTree&&s.open<.16){const u=clamp(s.open/.16);pivot.rotation.y+=idleTurn*restSpin*dt*(1-u*u*(3-2*u));}
  }
  if(!canSwingMountedPhotos())clearSpin();
  else if(!paused&&dt>0){
   if(!touchScene)spinAge+=elapsed;
   const target=spinAge<.075?sampledSpin:sampledSpin*Math.exp(-(spinAge-.075)*4.6);
   const prior=spinVelocity;
   spinVelocity+=(target-spinVelocity)*(1-Math.exp(-dt*18));
   const force=clamp((spinVelocity-prior)/dt,-38,38);
   spinAcceleration+=(force-spinAcceleration)*(1-Math.exp(-dt*14));
   if(touchScene)spinAge+=dt;
   if(spinAge>1.3&&Math.abs(spinVelocity)<.035)clearSpin();

  }
  const renderWidth=Math.max(1,canvas.clientWidth),renderHeight=Math.max(1,canvas.clientHeight);
  const quality=s.phase==='tree'?sceneQuality:sequenceQuality;
  let dpr=targetDpr(renderWidth,renderHeight,quality);
  if(!paused&&quality===lastQuality&&!resizePending){
   // The denser, glowing photo orbit benefits from earlier adaptation on desktop.
   const frameLimit=!touchScene&&quality===sceneQuality&&s.open>.5?.031:.038;
   if(elapsed>frameLimit){
    quality.slow+=Math.min(8,3*elapsed/frameLimit);quality.fast=0;
   }else{
    quality.slow=Math.max(0,quality.slow-1);
    quality.fast=elapsed>0&&elapsed<.022&&!touch&&Math.abs(s.target-s.open)<.01?quality.fast+elapsed:0;
   }
   if(quality.slow>=slowFrameBudget){
    const nextRatio=Math.max(minimumDpr,dpr*(elapsed>.10?.77:.88));
    if(nextRatio<dpr-.02)quality.pixels=renderWidth*renderHeight*nextRatio**2;
    quality.slow=0;quality.retryAt=now+6500;
   }else if(quality===sceneQuality&&quality.fast>1.8&&now>=quality.retryAt){
    // Raise resolution only after a smooth interval, and wait before another step.
    if(dpr<targetDpr(renderWidth,renderHeight,quality,quality.limit)-.02){
     quality.pixels=Math.min(quality.limit,renderWidth*renderHeight*dpr**2*1.22);
     quality.retryAt=now+2400;
    }
    quality.fast=0;
   }
   dpr=targetDpr(renderWidth,renderHeight,quality);
  }else{
   quality.slow=0;quality.fast=0;
  }
  lastQuality=quality;
  // 粒子树按物理像素绘制；DPR 最高锁到 2，避免高分屏点精灵尺寸和填充率失控。
  dpr=Math.min(2,globalThis.devicePixelRatio||1);
  // A drawing buffer resize clears WebGL. Allocate only in the same RAF as draw.
  if(resizePending||lastDpr!==dpr)resize(renderWidth,renderHeight,dpr);
  rig(dt);
  bell.update(s.phase==='tree'&&act.showTime>=0&&(act.pulled<0||act.physicalPull)?BELL_WAIT+act.showTime:-1,act.pulled);
  if(bell.root.visible&&act.ready()&&act.pulled<0){
   const anchor=bell.anchor??bell.root.children[0]?.children[0];
   if(anchor){anchor.getWorldPosition(bellScreen).project(camera);
    bellTap.style.left=(((bellScreen.x+1)*50).toFixed(2))+'%';
    bellTap.style.top=(((1-bellScreen.y)*50).toFixed(2))+'%';}
  }
  const t=s.reduced?0:age;
  env.update(t,s.world);world.update(t,s.world,lastDpr*renderHeight/720);
  const orbitalScale=act.orbitalScale(),turnRate=act.yawSpeed();
  const rhythm=orbitAt(act.orbitalTime);
  const orbitTurn=animatedOrbit&&s.phase==='tree'&&s.open>0?rhythm.turn:undefined;
  const treeTime=touchScene&&s.reduced?age*.72:t;
  fir.update(treeTime,s.open,s.formation,{orbitalScale,turnRate,orbitPhase,spinVelocity,spinAcceleration,dt:paused?0:dt});
  const featured=photos.update(t,s.open,s.formation,{camera,portrait,orbitalScale,orbitPhase,orbitTurn,orbitCycle:rhythm.cycle+showcaseOffset,reduced:s.reduced,interactiveSpin,spinVelocity,spinAcceleration,dt:paused?0:dt});
  if(featured&&s.target>.5)showcaseSeen=Math.max(showcaseSeen,rhythm.cycle);
  const film=s.phase==='flight'||reading();seq.group.visible=film;
  // The sleigh is present only in the feature triggered by the viewer.
  if(film)seq.update(s.phase==='flight'?s.sleigh:seq.flightEnd(),canvas.clientHeight,s.phase==='letter'?s.reveal:0,t);
  else{
   if(!letterPreview.hidden)letterPreview.hidden=true;
   seq.setIntro?.(0,t);
  }
  if(entered&&audioAvailable){
   const flying=s.phase==='flight';
   if(flying)seq.rig.getWorldPosition(soundPosition).applyMatrix4(camera.matrixWorldInverse);
   const depth=flying?-soundPosition.z:undefined;
   const pan=flying?clamp(soundPosition.applyMatrix4(camera.projectionMatrix).x,-1,1):undefined;
   soundFrame={phase:s.phase,flightProgress:flying?(seq.motionProgress?.(s.sleigh)??s.sleigh):0,pan,depth};
   audio.update(soundFrame);
  }
  display();canvas.dataset.open=s.open.toFixed(3);canvas.dataset.formation=s.formation.toFixed(3);
  const wishTitle=$('#wish-title');
  if(wishTitle){
   const titleStoryHidden=act.pulled>=0||s.phase==='flight'||s.phase==='snow'||s.phase==='letter';
   const titleVisible=entered&&!titleStoryHidden&&(
    (s.phase==='intro'&&s.formation>.68)||
    (s.phase==='tree'&&act.pulled<0)
   );
   if(wishTitle.dataset.visible!==String(titleVisible)){
    wishTitle.dataset.visible=String(titleVisible);
    wishTitle.classList.toggle('is-visible',titleVisible);
    wishTitle.setAttribute('aria-hidden',String(!titleVisible));
   }
  }
  renderer.render(scene,camera);
  appearanceDirty=false;
  if(frames++===0){$('#loading').hidden=true;canvas.dataset.ready='true'}
 }
 galleryItems=()=>photos.items;
 onGalleryOpen=()=>{$('#album').setAttribute('aria-current','page');experience.removeAttribute('aria-current');s.lock=true;};
 onGalleryClose=()=>{s.lock=false;$('#album').removeAttribute('aria-current');experience.setAttribute('aria-current','page');display();};
 randomPhoto.onclick=()=>{
  if(!canCatchPhoto())return;
  if(randomSet.length!==photos.items.length||randomSet.some((item,i)=>item!==photos.items[i])){
   randomSet=photos.items.slice();randomRemaining=[];lastRandom=-1;
  }
  if(!randomRemaining.length)randomRemaining=randomSet.map((_,i)=>i);
  // Don't repeat across reshuffles when two or more photos exist.
  const choices=randomRemaining.length>1?randomRemaining.filter(i=>i!==lastRandom):randomRemaining;
  const picked=choices[Math.floor(Math.random()*choices.length)];
  randomRemaining.splice(randomRemaining.indexOf(picked),1);lastRandom=picked;
  album(picked,randomPhoto);display();
 };
 $('#album').onclick=()=>{timePanel.open=false;album(0,$('#album'))};
 function pullBell(direct=false){
  if(s.phase!=='tree'||s.lock||!act.beginPull(direct))return false;
  pullZoom=camera.zoom;s.jump(0);stamp='';display();return true;
 }
 function closeOrbit(){s.jump(0);renderUI();canvas.focus();}
 $('#mode').onclick=()=>{
  if(act.pulled>=0)return;
  if(s.phase==='intro')s.ready();
  else if(s.target>.5)closeOrbit();
  else s.toggle();
 };
 $('#bell-pull').onclick=()=>pullBell();$('#flight-direct').onclick=()=>pullBell(true);$('#replay').onclick=reset;
 let letterOpener=null;
 function openLetter(opener){if(!reading()||letterDialog.open)return;letterOpener=opener;letterDialog.showModal();}
 $('#skip-wipe').onclick=()=>openLetter($('#skip-wipe'));
 $('#read').onclick=()=>openLetter($('#read'));
 $('#return-tree').onclick=$('#letter-return-tree').onclick=$('#canvas-letter-exit').onclick=returnToTree;
 let dialogTap=null;
 const outsideDialog=e=>{const r=letterDialog.getBoundingClientRect();return e.target===letterDialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);};
 letterDialog.addEventListener('pointerdown',e=>{dialogTap=e.button===0&&outsideDialog(e)?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;});
 letterDialog.addEventListener('pointercancel',()=>{dialogTap=null});
 letterDialog.addEventListener('pointerup',e=>{const tap=dialogTap;dialogTap=null;if(!tap||tap.id!==e.pointerId||!outsideDialog(e)||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>10)return;if(window.getSelection?.()?.toString())return;returnToTree();});
 letterDialog.addEventListener('close',()=>{if(!sceneFailed&&reading())letterOpener?.focus();letterOpener=null;});
 function trace(a,b){const c=seq.trace?.(...b,...a);if(Number.isFinite(c))s.expose(c)}
 const clientPoint=e=>[e.clientX,e.clientY];
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 function capturePointer(id){
  try{canvas.setPointerCapture?.(id);}
  catch(error){if(error.name!=='NotFoundError')throw error;}
 }
 function endPinch(id){
  if(!pinch?.positions.has(id))return false;
  touch=pinch=null;
  return true;
 }
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||pinch)return;
  if(touch){
   if(e.pointerType==='touch'&&touch.type==='touch'&&canMoveTree()){
    const second=clientPoint(e);
    pinch={positions:new Map([[touch.id,touch.client],[e.pointerId,second]]),start:Math.max(12,distance(touch.client,second)),zoom:manualZoom};
    capturePointer(e.pointerId);clearSpin();
   }
   return;
  }
  const p=point(e),yaw=pivot.rotation.y;
  capturePointer(e.pointerId);restSpin=0;
  touch={id:e.pointerId,type:e.pointerType,client:clientPoint(e),p,start:p,moved:false,yaw,pitch:orbitCenter.rotation.x,previousYaw:yaw,previousAt:pointerSeconds(e),tree:s.phase==='tree',letter:s.phase==='letter'&&s.reveal>.78};
  if(s.phase==='snow')trace(p,p);
 });
 canvas.addEventListener('pointermove',e=>{
  if(pinch){
   if(pinch.positions.has(e.pointerId)&&canMoveTree()){
    pinch.positions.set(e.pointerId,clientPoint(e));
    const [a,b]=pinch.positions.values();
    manualZoom=clamp(pinch.zoom*distance(a,b)/pinch.start,1,1.75);
   }
   return;
  }
  if(e.pointerId!==touch?.id)return;
  touch.client=clientPoint(e);
  const p=point(e),dx=p[0]-touch.start[0],dy=p[1]-touch.start[1];
  if(Math.hypot(dx,dy)>7/Math.min(canvas.clientWidth,canvas.clientHeight))touch.moved=true;
  if(touch.type==='touch'&&s.phase==='intro'&&!s.lock&&Math.abs(dx)*canvas.clientWidth>7){
   s.ready();touch.tree=true;
  }
  if(s.phase==='snow')trace(touch.p,p);
  else if(s.phase==='tree'&&touch.tree&&touch.moved){
   const yaw=touch.yaw+dx*5.0,at=pointerSeconds(e);
   const deltaYaw=yaw-touch.previousYaw;
   if(canSwingMountedPhotos()&&(touch.type!=='touch'||Math.abs(deltaYaw)>.004)){
    const sampleTime=clamp(at-touch.previousAt,.009,.18);
    sampledSpin=clamp(deltaYaw/sampleTime,-12,12);spinAge=0;
   }
   touch.previousYaw=yaw;touch.previousAt=at;pivot.rotation.y=yaw;
   orbitCenter.rotation.x=touch.pitch-dy*4.2;
  }
  touch.p=p;
 });
 for(const event of ['pointercancel','pointerleave','lostpointercapture'])canvas.addEventListener(event,e=>{if(!endPinch(e.pointerId)&&e.pointerId===touch?.id)touch=null});
 canvas.addEventListener('wheel',e=>{
  if(!canMoveTree()||e.ctrlKey||e.metaKey)return;
  e.preventDefault();
  const d=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1);
  zoomBy(Math.exp(-Math.max(-140,Math.min(140,d))*.00165));
 },{passive:false});

 canvas.addEventListener('pointerup',e=>{if(endPinch(e.pointerId)||e.pointerId!==touch?.id)return;const was=touch;touch=null;
  if(s.phase==='letter'&&was.letter&&!was.moved){
   const hitsLetter=p=>{pointer.set(p[0]*2-1,p[1]*2-1);ray.setFromCamera(pointer,camera);return seq.letterContains(ray.ray);};
   if(!hitsLetter(was.start)&&!hitsLetter(point(e)))returnToTree();
   return;
  }
  if(was.moved||(s.phase!=='tree'&&s.phase!=='intro')||act.pulled>=0)return;
  pointer.set(was.p[0]*2-1,was.p[1]*2-1);ray.setFromCamera(pointer,camera);
  if(bell.hit(ray)&&pullBell())return;
  if(s.phase!=='tree')return;
  const mountedPhoto=photos.pick(ray);
  if(mountedPhoto>=0){album(mountedPhoto);return;}
  if(s.target>.5||!act.running||ray.ray.intersectSphere(hitZone,focus))s.toggle();
 });
 document.addEventListener('keydown',e=>{
  if(!entered||sceneFailed||letterDialog.open||audioCredits.open||book.open||$('#wish-studio')?.open)return;
  if(e.key==='Escape'&&returnToTree()){e.preventDefault();return;}
  if(e.key==='Escape'&&s.target>.5&&canMoveTree()){e.preventDefault();closeOrbit();return;}
  if(e.target!==canvas&&e.target!==document.body)return;
  if(s.phase==='tree'&&act.pulled<0&&(e.code==='Space'||e.key==='Enter')){e.preventDefault();s.toggle()}
  else if(s.phase==='snow'&&e.code==='Space'){e.preventDefault();s.expose(1)}
  else if(e.target===canvas&&canMoveTree()&&!e.ctrlKey&&!e.metaKey){
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();pivot.rotation.y+=e.key==='ArrowLeft'?-.18:.18;}
   if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();orbitCenter.rotation.x+=e.key==='ArrowUp'?-.14:.14;}
   if(e.key==='+'||e.key==='='||e.key==='-'){e.preventDefault();zoomBy(e.key==='-'?1/1.12:1.12);}
  }
 });
 document.addEventListener('visibilitychange',()=>{last=0;lastQuality=null;});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();audio.dispose();$('#sound-toggle').hidden=true;failure('WebGL context lost')});
 personal.bridge={photos:x=>photos.replace(x),letter:x=>seq.setLetter?.(x),style:x=>{fir.setStyle(x);appearanceDirty=true;},preview:reset};
 if(personal.photos?.length)personal.bridge.photos(personal.photos);
 personal.bridge.letter(personal.letter);
 personal.bridge.style(personal.style);
 canvas.dataset.engine='Three.js r'+T.REVISION;
 // Local regression runner only, omitted unless explicitly requested.
 const qaParams=new URLSearchParams(location.search);
 if(qaParams.get('qa')==='1'){
  const seek=(phase='tree',v=0)=>{qaStill=true;s.lock=true;age=8;act.reset();s.replay();s.t=0;s.phase=phase;s.world=1;s.formation=1;s.open=s.target=0;
   if(phase==='intro'){s.world=clamp(v);s.formation=clamp((v-.44)/.52)}
   if(phase==='orbit'||phase==='bell'||phase==='bell-closed'){s.phase='tree';s.open=s.target=phase==='bell-closed'?0:1;if(phase!=='orbit'){act.start();act.time=Math.max(BELL_WAIT,v);act.showTime=act.time-BELL_WAIT}}
   if(phase==='flight')s.sleigh=seq.playbackProgress?.(clamp(v,-.17,1))??clamp(v,-.17,1);
   if(phase==='snow'||phase==='letter'){s.sleigh=seq.flightEnd?.()??1;seq.resetTrace?.()}
   if(phase==='snow'&&v>0){for(let j=0;j<v*12;j++)seq.trace?.(.68,.21+j*.043,.37,.22+j*.043,.047)}
   if(phase==='letter')s.reveal=v||1;
   stamp='';display();};
  window.winterQA={renderer,scene,camera,s,seq,photos,env,act,bell,audio,seek,reset,get orbitPhase(){return orbitPhase},pickPhotoAt:(clientX,clientY)=>{pointer.set(clientX/globalThis.innerWidth*2-1,-(clientY/globalThis.innerHeight)*2+1);ray.setFromCamera(pointer,camera);return photos.pick(ray);},play:()=>{qaStill=false;act.startedAt=performance.now()-act.time*1000;s.lock=false;}};
  if(qaParams.has('phase'))seek(qaParams.get('phase'),Number(qaParams.get('at')||0));
 }
 display();
 requestAnimationFrame(frame);
}
showEnvelope();
// Paint the envelope before constructing the scenery and compiling shaders.
requestAnimationFrame(()=>setTimeout(()=>{
 try{launch()}catch(e){failure(e)}
},0));
