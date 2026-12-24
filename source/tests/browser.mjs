// Run this with a WebGL-capable browser on an attached/compatible machine:
// npm i --no-save playwright && npx playwright install chromium && node tests/browser.mjs
import {createRequire} from 'node:module';import {pathToFileURL,fileURLToPath} from 'node:url';import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=fileURLToPath(new URL('../',import.meta.url)),output=process.env.WINTER_QA_OUT??path.join(root,'captures');fs.mkdirSync(output,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.WINTER_BROWSER?{executablePath:process.env.WINTER_BROWSER}:{}),args:['--autoplay-policy=user-gesture-required',...(process.env.WINTER_SWIFTSHADER?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:[])]});
const creator=pathToFileURL(path.join(root,'offline','A_Winter_Wish_Letter_Song_Lite.html')).href;const errors=[],requests=[];
const hook=page=>{page.on('pageerror',e=>errors.push(String(e)));page.on('console',log=>{if(log.type()==='error')errors.push(log.text())});page.on('request',req=>{if(/^https?:/.test(req.url()))requests.push(req.url())});};
function observeAudio(){
 window.testAudioContexts=0;
 window.playedTracks=[];
 window.clicksOutsideEnvelope=0;
 window.addEventListener('click',event=>{
  if(event.isTrusted&&!event.composedPath().some(node=>node.id==='open-envelope'))window.clicksOutsideEnvelope++;
 },true);
 const NativeContext=window.AudioContext;
 window.AudioContext=class extends NativeContext{
  constructor(...args){super(...args);window.testAudioContexts++;}
 };
 const start=AudioBufferSourceNode.prototype.start;
 AudioBufferSourceNode.prototype.start=function(...args){
  const result=start.apply(this,args);
  if(this.buffer)window.playedTracks.push(this.buffer.duration);
  return result;
 };
}
function observeFullscreenRequests(){
 window.testFullscreenAttempts=0;
 if(screen.orientation)Object.defineProperty(screen.orientation,'lock',{configurable:true,value:()=>Promise.reject(new DOMException('Requires fullscreen','NotAllowedError'))});
 for(const method of ['requestFullscreen','webkitRequestFullscreen']){
  const original=Element.prototype[method];
  if(typeof original!=='function')continue;
  Element.prototype[method]=function(...args){
   window.testFullscreenAttempts++;
   return original.apply(this,args);
  };
 }
}
const assertSilent=async page=>{
 const audio=await page.evaluate(()=>({contexts:window.testAudioContexts,tracks:window.playedTracks}));
 assert.deepEqual(audio,{contexts:0,tracks:[]},'opening the page alone never initializes audio');
};
const waitForScore=page=>page.waitForFunction(()=>window.winterQA.audio.isRunning()&&window.playedTracks.some(seconds=>seconds>40&&seconds<43));
async function openEnvelope(page,{touch=false,beforeOpen}={}){
 const welcome=page.locator('#welcome');
 const button=welcome.getByRole('button',{name:'拆信 · 开启音乐',exact:true});
 await button.waitFor();
 assert.equal((await button.innerText()).trim(),'','the envelope has no visible labels');
 await beforeOpen?.();
 if(touch)await button.tap();
 else await button.click();
 await welcome.waitFor({state:'hidden'});
}
async function go(page,url,query,options){
 await page.goto(url+query);
 assert.equal(await page.evaluate(()=>document.fullscreenElement),null,'loading does not enter fullscreen');
 await openEnvelope(page,options);
 await page.locator('#scene[data-ready=true]').waitFor({timeout:20000});
 assert(await page.evaluate(()=>!!window.winterQA?.renderer?.getContext()));
 if(options?.touch){
  const state=await page.evaluate(()=>({portrait:innerHeight>innerWidth,attempts:window.testFullscreenAttempts}));
  assert.deepEqual(state,{portrait:true,attempts:0},'a phone that rejects a pre-lock stays portrait without requesting fullscreen');
 }else await waitForFullscreen(page,true);
}
function waitForFullscreen(page,active){
 return page.waitForFunction(active=>{
  const button=document.querySelector('#fullscreen-toggle');
  return (document.fullscreenElement===document.documentElement)===active&&
   button.getAttribute('aria-label')===(active?'退出全屏':'进入全屏');
 },active);
}
const readHudOpacity=page=>page.evaluate(()=>['#mast','#controls'].map(selector=>Number(getComputedStyle(document.querySelector(selector)).opacity)));
function waitForHud(page,opacity){
 return page.waitForFunction(expected=>['#mast','#controls'].every(selector=>{
  const node=document.querySelector(selector);
  return Math.abs(Number(getComputedStyle(node).opacity)-expected)<.01;
 }),opacity);
}
const treeYaw=page=>page.evaluate(()=>window.winterQA.scene.getObjectByName('Stationary tree assembly').rotation.y);
const waitForPhotoTint=(page,tint)=>page.waitForFunction(tint=>{
 let face;
 window.winterQA.scene.traverse(node=>{if(node.isMesh&&node.userData.photo===0)face=node});
 return face?.visible&&face.material.color.getHex()===tint;
},tint);
const readPearlStyle=page=>page.evaluate(()=>{
 const u=window.winterQA.scene.getObjectByName('Surface-sampled fir, powder and gold').material.uniforms;
 return {first:u.firBluePearlDark.value.toArray(),second:u.firPinkPearlDark.value.toArray(),mode:u.firPaletteMode.value.toArray(),saturation:u.firSaturation.value,brightness:u.firGlowBrightness.value};
});
function waitForTreeTurn(page,yaw,amount){
 return page.waitForFunction(({yaw,amount})=>window.winterQA.scene.getObjectByName('Stationary tree assembly').rotation.y-yaw>amount,{yaw,amount},{timeout:20000});
}
async function dragTreeOnTouch(page,steps=[148,168,188,208]){
 const session=await page.context().newCDPSession(page);
 const send=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
 const point=x=>({x,y:365,id:0});
 try{
  await send('touchStart',[point(128)]);
  for(const x of steps)await send('touchMove',[point(x)]);
  await send('touchEnd',[]);
 }finally{await session.detach();}
}
async function observeMountedPhotoSwing(page){
 await page.waitForFunction(()=>{
  let photo;
  window.winterQA.scene.traverse(node=>{if(node.isMesh&&node.userData.photo===0)photo=node;});
  return !!photo;
 });
 await page.evaluate(()=>{
  const {scene,photos}=window.winterQA,update=photos.update;
  let face;
  scene.traverse(node=>{if(node.isMesh&&node.userData.photo===0)face=node;});
  const resting=face.parent.quaternion.clone(),swing={peak:0,angle:0};
  window.testMobileSwing=swing;
  photos.update=(...args)=>{
   const result=update(...args);
   swing.angle=resting.angleTo(face.parent.quaternion);
   swing.peak=Math.max(swing.peak,swing.angle);
   return result;
  };
 });
}
async function verifyTouchFlight(page){
 const timing=await page.evaluate(()=>{
  const {s,seq}=window.winterQA;
  return {state:s.flightSeconds,scene:seq.flightTiming().secondsPerProgress};
 });
 assert(timing.state>=5.8&&timing.state<=6.2,'the sleigh uses the unhurried phone timing');
 assert.equal(timing.scene,timing.state,'the camera and snow sequence share the same flight timing');
 // CDP-injected drags can suppress the next synthesized tap in headless Chrome.
 await page.locator('#flight-direct').press('Enter');
 await page.waitForFunction(()=>{
  const {s,seq}=window.winterQA;
  return s.phase==='flight'&&s.t>3.2&&seq.rig.visible;
 },null,{timeout:25000});
}
async function verifyTouchShowcase(page){
 await page.evaluate(()=>{
  const {photos,act,s}=window.winterQA,update=photos.update;
  const sample={min:Infinity,max:0,origin:null,originDrift:0,featured:false};
  window.testTouchOrbit=sample;
  photos.update=(time,open,formation,options)=>{
   const featured=update(time,open,formation,options);
   sample.featured=featured;
   if(s.target>.5&&open>.93&&Number.isFinite(options.orbitTurn)){
    const speed=act.yawSpeed();
    sample.min=Math.min(sample.min,speed);sample.max=Math.max(sample.max,speed);
    const origin=options.orbitPhase-2*Math.PI*(options.orbitCycle+options.orbitTurn);
    sample.origin??=origin;
    sample.originDrift=Math.max(sample.originDrift,Math.abs(origin-sample.origin));
   }
   return featured;
  };
 });
 await page.getByRole('button',{name:'散开回忆'}).press('Enter');
 await page.waitForFunction(()=>{
  const sample=window.testTouchOrbit;
  if(!sample.featured||sample.max-sample.min<.14)return false;
  window.winterQA.s.lock=true;
  return true;
 },null,{timeout:25000});
 try{
  const {min,max,originDrift}=await page.evaluate(()=>window.testTouchOrbit);
  assert(min>.48&&max<.96,'the reduced-motion orbit eases at a gentler phone pace');
  assert(originDrift<.03,'the featured photo shares the continuous orbit phase');
  await page.screenshot({path:path.join(output,'10b-mobile-showcase.png')});
 }finally{
  await page.evaluate(()=>{window.winterQA.s.lock=false;});
 }
}
try{
 const c=await browser.newContext({offline:true,viewport:{width:1024,height:700},acceptDownloads:true});
 await c.addInitScript(observeAudio);
 const p=await c.newPage();hook(p);
 await go(p,creator,'?qa=1&phase=tree',{beforeOpen:async()=>{
  await assertSilent(p);
  await p.screenshot({path:path.join(output,'00-envelope.png')});
  await p.mouse.click(5,5);
  assert.equal(await p.evaluate(()=>window.clicksOutsideEnvelope),1,'a real click lands outside the envelope button');
  assert(await p.locator('#welcome').isVisible(),'clicking outside leaves the envelope sealed');
  await assertSilent(p);
 }});
 assert.deepEqual(await readHudOpacity(p),[0,0],'opening the envelope at the center leaves both desktop rails hidden');
 await waitForScore(p);
 const openStudio=async()=>{
  await p.mouse.move(12,12);
  await p.locator('#wish-open').click();
 };
 await openStudio();
 const studio=p.locator('#wish-studio');
 assert(await studio.locator('#wish-guide').isHidden(),'opening the studio never starts the tutorial');
 await studio.locator('#wish-guide-start').click();
 await studio.locator('#wish-guide').waitFor({state:'visible'});
 await studio.locator('#wish-guide-close').click();
 assert(await studio.locator('#wish-guide').isHidden());
 await p.evaluate(()=>document.exitFullscreen());
 await waitForFullscreen(p,false);
 assert(await studio.isVisible(),'the creator stays open after leaving fullscreen');
 await studio.getByRole('button',{name:'进入全屏'}).click();
 await waitForFullscreen(p,true);
 assert(await studio.getByRole('button',{name:'退出全屏'}).isVisible());
 const appearanceSliders={blueHue:p.locator('#wish-blue-hue'),pinkHue:p.locator('#wish-pink-hue'),saturation:p.locator('#wish-saturation')};
 const brightness=p.locator('#wish-glow-brightness');
 const customStyle={blueHue:0,pinkHue:42,saturation:200,glowBrightness:130};
 assert.deepEqual(await Promise.all(Object.values(appearanceSliders).map(input=>input.inputValue())),['200','333','100']);
 assert.equal(await studio.locator('input[type=range]').count(),3);
 assert.equal(await brightness.inputValue(),'100');
 assert.equal(await studio.locator('button[id^="wish-preset-"]').count(),9);
 assert.equal(await studio.locator('#wish-preset-pink-blue').getAttribute('aria-pressed'),'true');
 const original=await readPearlStyle(p);
 await appearanceSliders.blueHue.fill('360');
 const black=await readPearlStyle(p);
 assert.deepEqual(black.mode,[2,0],'the first color can turn black independently');
 assert.deepEqual(black.second,original.second);
 await studio.locator('#wish-preset-black-red').click();
 assert.deepEqual((await readPearlStyle(p)).mode,[2,1],'black and red remain separate in the preset');
 await studio.locator('#wish-preset-black').click();
 assert.deepEqual((await readPearlStyle(p)).mode,[2,2],'the black preset applies to both palettes');
 await studio.locator('#wish-preset-silver').click();
 const silver=await readPearlStyle(p);
 assert.equal(silver.saturation,0);
 assert(silver.first.every(channel=>Math.abs(channel-silver.first[0])<1e-6),'the silver preset neutralizes colored pearls');
 await brightness.selectOption(String(customStyle.glowBrightness));
 const redGold=studio.getByRole('button',{name:'红金烛光',exact:true});
 await redGold.click();
 assert.equal(await redGold.getAttribute('aria-pressed'),'true');
 assert.deepEqual(await Promise.all(Object.values(appearanceSliders).map(input=>input.inputValue())),['0','42','165']);
 assert.equal(await brightness.inputValue(),'130','choosing a color preset leaves glow brightness alone');
 const presetColors=await readPearlStyle(p);
 assert.equal(await appearanceSliders.saturation.getAttribute('max'),'200');
 await appearanceSliders.saturation.fill('200');
 assert.equal(await redGold.getAttribute('aria-pressed'),'false','custom values clear the preset highlight');
 const recolored=await readPearlStyle(p);
 assert.deepEqual(recolored.mode,[1,1]);
 assert(recolored.first[0]>.8&&recolored.first[1]<presetColors.first[1]&&recolored.first[2]<presetColors.first[2],'the upper saturation range produces a purer red');
 assert(recolored.second[0]>recolored.second[1]&&recolored.second[1]>recolored.second[2],'the second family changes from pink to gold');
 assert.equal(recolored.saturation,2);
 assert(Math.abs(recolored.brightness-1.3)<1e-6);
 const demo=JSON.parse(fs.readFileSync(path.join(root,'offline','demo-data-flurry.json'),'utf8')).photos.slice(0,3);
 await p.locator('#wish-studio').getByText(/最多\s*24\s*张照片/).waitFor();
 await studio.locator('input[type=file][multiple]').setInputFiles(demo.map((it,i)=>({name:'offline-'+i+'.jpg',mimeType:'image/jpeg',buffer:Buffer.from(it.src.split(',')[1],'base64')})));
 await p.getByText('3 / 24 张',{exact:false}).waitFor();await p.locator('#wish-title').fill('离线验证');await p.locator('#wish-recipient').fill('亲爱的朋友：');const body='温暖的冬夜。</script> & $&';
 const photoName='窗边的第一场雪';
 const nameInput=p.locator('#wish-photo-name-0');
 assert.equal(await nameInput.inputValue(),'offline-0','the displayed name starts as the uploaded basename');
 await nameInput.fill(photoName);
 const frameWish='愿照片里的笑声，在每个冬天都响起。';
 await p.getByRole('textbox',{name:'相框文字：'+photoName}).fill(frameWish);
 await p.locator('#wish-body').fill(body);await p.locator('#wish-signature').fill('');
 const letterBackground=p.locator('#wish-letter-background');
 const backgroundPreview=p.locator('#wish-letter-background-preview');
 const removeBackground=p.locator('#wish-letter-background-remove');
 // Use a two-colour image whose marks survive JPEG encoding and the stationery's wash.
 const backgroundPng=await p.evaluate(()=>{
  const canvas=document.createElement('canvas');canvas.width=96;canvas.height=108;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#ee00eb';ctx.fillRect(0,0,48,108);
  ctx.fillStyle='#00d651';ctx.fillRect(48,0,48,108);
  return canvas.toDataURL('image/png').split(',')[1];
 });
 const backgroundFile={name:'letter-background.png',mimeType:'image/png',buffer:Buffer.from(backgroundPng,'base64')};
 assert(await backgroundPreview.isHidden(),'an untouched draft uses the default stationery');
 await letterBackground.setInputFiles(backgroundFile);
 await backgroundPreview.waitFor({state:'visible'});
 const backgroundSource=await backgroundPreview.getAttribute('src');
 assert.match(backgroundSource,/^data:image\/jpeg;base64,/,'the thumbnail uses the portable background');
 await removeBackground.click();
 await backgroundPreview.waitFor({state:'hidden'});
 assert(await removeBackground.isHidden(),'restoring the default clears the custom background');
 await letterBackground.setInputFiles(backgroundFile);
 await backgroundPreview.waitFor({state:'visible'});
 assert.equal(await backgroundPreview.getAttribute('src'),backgroundSource);
 assert.equal(await studio.locator('.rows .row').count(),3,'the letter background does not use a gallery slot');
 await p.getByText('已保存到此浏览器',{exact:false}).waitFor();
 await go(p,creator,'?qa=1&phase=tree');await openStudio();
 await p.getByText('3 / 24 张',{exact:false}).waitFor();
 assert.equal(await nameInput.inputValue(),photoName,'the editable name survives local draft reload');
 assert.equal(await p.getByRole('textbox',{name:'相框文字：'+photoName}).inputValue(),frameWish,'photo wording survives local draft reload');
 assert.equal(await p.locator('#wish-body').inputValue(),body,'draft restores text offline after refresh');
 assert.equal(await p.locator('#wish-signature').inputValue(),'','draft keeps intended empty fields');
 await backgroundPreview.waitFor({state:'visible'});
 assert.equal(await backgroundPreview.getAttribute('src'),backgroundSource,'IndexedDB restores the letter background');
 for(const [key,input] of Object.entries(appearanceSliders))assert.equal(await input.inputValue(),String(customStyle[key]),'draft restores '+key);
 assert.equal(await brightness.inputValue(),String(customStyle.glowBrightness),'draft restores the flyaway glow');
 const waitingForDraft=p.waitForEvent('download');
 await studio.getByRole('button',{name:'下载草稿',exact:true}).click();
 const draftDownload=await waitingForDraft;
 const draft=JSON.parse(fs.readFileSync(await draftDownload.path(),'utf8'));
 assert.equal(draft.letter.background,backgroundSource,'the portable draft contains the same background');
 assert.equal(draft.photos.length,3);
 const save=p.waitForEvent('download');await p.getByRole('button',{name:'导出分享 HTML'}).click();const download=await save,exported=path.join(output,'test-export.html');await download.saveAs(exported);await c.close();
 const r=await browser.newContext({offline:true,viewport:{width:1024,height:700}});
 await r.addInitScript(observeAudio);
 const recipient=await r.newPage();hook(recipient);const share=pathToFileURL(exported).href;
 await go(recipient,share,'?qa=1&phase=tree',{beforeOpen:()=>assertSilent(recipient)});
 assert.equal(await recipient.locator('#wish-data').evaluate(data=>JSON.parse(data.textContent).letter.background),backgroundSource,'the gift embeds the custom letter background');
 assert.deepEqual(await recipient.locator('#wish-data').evaluate(data=>JSON.parse(data.textContent).style),customStyle,'the standalone HTML embeds the exact appearance settings');
 assert.deepEqual(await readPearlStyle(recipient),recolored,'the standalone HTML applies the exact palette and glow in WebGL');
 await waitForScore(recipient);
 await recipient.waitForFunction(()=>window.winterQA.photos.items.length===3);
 assert.equal(await recipient.evaluate(()=>window.winterQA.photos.items[0].title),photoName,'the displayed name is in the standalone share');
 assert.equal(await recipient.evaluate(()=>window.winterQA.photos.items[0].caption),frameWish,'the frame wording is in the standalone share');
 await recipient.waitForFunction(()=>{
  const strip=window.winterQA.scene.getObjectByName('Photo blessing strip');
  return strip?.parent?.userData.photo===0&&strip.material.map.image.width>=600;
 });
 assert.equal(await recipient.locator('#wish-open').count(),0);
 assert.equal(await recipient.locator('#wish-studio, #wish-letter-background, #wish-letter-background-remove').count(),0,'the gift has no background editing controls');
 const firstYaw=await recipient.evaluate(()=>{const q=window.winterQA;q.play();return q.scene.getObjectByName('Stationary tree assembly').rotation.y;});
 await recipient.waitForFunction(yaw=>window.winterQA.scene.getObjectByName('Stationary tree assembly').rotation.y>yaw+.0001,firstYaw);
 assert.deepEqual(await readHudOpacity(recipient),[0,0],'the turning tree does not reveal either rail');
 const {width,height}=recipient.viewportSize();
 await recipient.mouse.move(width/2,10);
 await waitForHud(recipient,1);
 await recipient.getByRole('button',{name:'退出全屏'}).click();
 await waitForFullscreen(recipient,false);
 await recipient.getByRole('button',{name:'进入全屏'}).click();
 await waitForFullscreen(recipient,true);
 await recipient.evaluate(()=>document.exitFullscreen());
 await waitForFullscreen(recipient,false);
 await recipient.mouse.move(width/2,height/2);
 await waitForHud(recipient,0);
 await recipient.mouse.move(width/2,height-10);
 await waitForHud(recipient,1);
 await recipient.getByRole('button',{name:'散开回忆',exact:true}).click();
 await recipient.waitForFunction(()=>window.winterQA.s.target>.5);
 assert((await readHudOpacity(recipient)).every(opacity=>opacity>.99),'clicking to scatter photos leaves both rails visible');
 await recipient.mouse.move(width/2,height/2);
 await waitForHud(recipient,0);
 await recipient.mouse.move(width/2,height-10);
 await waitForHud(recipient,1);
 await recipient.getByRole('button',{name:'收拢照片',exact:true}).click();
 await recipient.waitForFunction(()=>window.winterQA.s.target===0);
 assert((await readHudOpacity(recipient)).every(opacity=>opacity>.99),'clicking to gather photos leaves both rails visible');
 assert.equal(await recipient.locator('#letter-body').textContent(),body);
 await recipient.mouse.move(12,12);await recipient.locator('#time-control summary').click();const dial=recipient.locator('#daylight');assert.equal(await dial.inputValue(),'100');
 for(const [value,label] of [['0','白天'],['50','黄昏'],['100','夜晚']]){
  await dial.fill(value);assert.equal(await dial.getAttribute('aria-valuetext'),label);
 }
 await recipient.locator('#time-control summary').click();
 const quiet=()=>recipient.evaluate(()=>{let n=window.winterQA.seq.rig;while(n){if(!n.visible)return true;n=n.parent}return false});
 assert(await quiet());await recipient.evaluate(()=>window.winterQA.seek('intro',.88));await recipient.waitForTimeout(250);assert(await quiet());
 const paper=recipient.locator('#letter-preview');
 let wipeTilt=0;
 const shots=[['01-initial','intro',.17],['02-forming','intro',.77],['03-tree','tree',0],['04-orbit','orbit',0],['04b-bell','bell',36],['04c-bell-closed','bell-closed',36],['05-distant-santa','flight',.31],['06-drift','flight',.68],['07-covered','snow',0],['08-partial-letter','snow',.44],['09-letter','letter',1]];
 for(const [name,phase,v] of shots){
  await recipient.evaluate(([a,b])=>window.winterQA.seek(a,b),[phase,v]);
  await recipient.waitForTimeout(280);
  if(phase==='snow'){
   assert(await paper.isHidden(),'the WebGL wipe still covers the letter');
   wipeTilt=await recipient.evaluate(()=>window.winterQA.scene.getObjectByName('Letter paper').parent.rotation.z);
   assert(Math.abs(wipeTilt)>.035,'the photograph stays tilted during the snow wipe');
  }
  if(phase==='letter'){
   await paper.waitFor({state:'visible'});
   assert(await paper.evaluate(p=>p.querySelector('canvas').width>=p.clientWidth*devicePixelRatio),'the paper raster matches display density');
   const shape=await paper.evaluate(p=>{
    const css=getComputedStyle(p),matrix=new DOMMatrixReadOnly(css.transform);
    return {ratio:parseFloat(css.width)/parseFloat(css.height),rotation:Math.abs(Math.atan2(matrix.b,matrix.a))};
   });
   assert(Math.abs(shape.ratio-.8)<.002&&Math.abs(shape.rotation-Math.abs(wipeTilt))<.001,'the 4:5 photograph keeps its tilt after the wipe');
   await recipient.waitForFunction(()=>{
    const canvas=document.querySelector('#letter-preview canvas');
    const ctx=canvas?.getContext('2d');
    if(!ctx)return false;
    const pixel=x=>ctx.getImageData(Math.floor(canvas.width*x),Math.floor(canvas.height*.14),1,1).data;
    const [leftR,leftG,leftB]=pixel(.1),[rightR,rightG]=pixel(.9);
    return leftR-leftG>20&&leftB-leftG>20&&rightG-rightR>20;
   });
  }
  await recipient.screenshot({path:path.join(output,name+'.png')});
 }
 await recipient.locator('#scene').click({position:{x:width/2,y:height/2}});
 assert.equal(await recipient.evaluate(()=>window.winterQA.s.phase),'letter','clicking the paper still stays in the scene');
 await recipient.mouse.move(width/2,height-10);await waitForHud(recipient,1);
 await recipient.locator('#read').click();assert.equal(await recipient.locator('#letter-body').textContent(),body);
 const readerBackground=await recipient.locator('#letter-copy').evaluate(copy=>getComputedStyle(copy).getPropertyValue('--letter-photo'));
 assert(readerBackground.includes(backgroundSource),'the full-text reader applies the custom background');
 await recipient.locator('#close-letter').click();
 await recipient.setViewportSize({width:390,height:844});await recipient.evaluate(()=>window.winterQA.seek('tree'));await recipient.waitForTimeout(400);await recipient.screenshot({path:path.join(output,'10-mobile.png')});
 await r.close();
 const phone=await browser.newContext({offline:true,viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 await phone.addInitScript(observeAudio);
 await phone.addInitScript(observeFullscreenRequests);
 const mobile=await phone.newPage();hook(mobile);
 await go(mobile,share,'?qa=1&phase=tree',{touch:true,beforeOpen:()=>assertSilent(mobile)});
 await waitForScore(mobile);
 assert(await mobile.evaluate(()=>window.winterQA.s.reduced),'system reduced motion stays in effect on touch');
 await mobile.evaluate(()=>window.winterQA.play());
 const mobileIdleYaw=await treeYaw(mobile);
 const idleLights=await mobile.evaluate(()=>{
  const {scene}=window.winterQA,flow=scene.getObjectByName('Gold flows around stationary tree');
  const bulbs=scene.getObjectByName('Selective bulb halos').geometry.getAttribute('aData');
  return {time:flow.material.uniforms.time.value,pulses:Array.from({length:8},(_,i)=>bulbs.getY(i))};
 });
 await mobile.waitForTimeout(3400);
 await waitForTreeTurn(mobile,mobileIdleYaw,.06);
 await mobile.waitForFunction(({time,pulses})=>{
  const {scene}=window.winterQA,flow=scene.getObjectByName('Gold flows around stationary tree');
  const bulbs=scene.getObjectByName('Selective bulb halos').geometry.getAttribute('aData');
  return flow.visible&&flow.material.uniforms.time.value>time+.05&&
   pulses.some((alpha,i)=>Math.abs(bulbs.getY(i)-alpha)>.005);
 },idleLights,{timeout:20000});
 await observeMountedPhotoSwing(mobile);
 await waitForPhotoTint(mobile,0xffffff);
 const mobileDragYaw=await treeYaw(mobile);
 await dragTreeOnTouch(mobile,[160,220,282]);
 await waitForTreeTurn(mobile,mobileDragYaw,.5);
 await mobile.waitForFunction(()=>window.testMobileSwing.peak>.35,{},{timeout:10000});
 await mobile.waitForFunction(()=>window.testMobileSwing.angle<.12,{},{timeout:12000});
 assert.deepEqual(await readHudOpacity(mobile),[1,1],'touch-only HUD stays available without hovering');
 await verifyTouchShowcase(mobile);
 await waitForPhotoTint(mobile,0xf1f1f1);
 await mobile.getByRole('button',{name:'随机抓一张'}).tap();
 const originalPhoto=await mobile.evaluate(()=>{
  const image=document.querySelector('#print');
  const index=parseInt(document.querySelector('#index').textContent,10)-1;
  return image.getAttribute('src')===window.winterQA.photos.items[index].url&&getComputedStyle(image).filter==='none';
 });
 assert(originalPhoto,'random capture opens the untinted original picture');
 const blessings=mobile.locator('#photo-blessing');
 await blessings.waitFor();
 const firstBlessing=await blessings.innerText();
 assert(firstBlessing.length>=12,'each photo carries a distinct wish');
 await mobile.getByRole('button',{name:'下一张'}).tap();
 assert.notEqual(await blessings.innerText(),firstBlessing);
 await mobile.getByRole('button',{name:'关闭相册'}).tap();
 await mobile.getByRole('button',{name:'收拢照片'}).tap();
 assert.equal(await mobile.evaluate(()=>window.winterQA.s.target),0);
 await verifyTouchFlight(mobile);
 await mobile.evaluate(()=>window.winterQA.seek('snow'));await mobile.getByRole('button',{name:'直接读信'}).tap();
 assert.equal(await mobile.locator('#accessible-letter #letter-body').innerText(),body);
 await mobile.getByRole('button',{name:'关闭来信'}).tap();await mobile.screenshot({path:path.join(output,'11-mobile-snow.png')});
 await mobile.evaluate(()=>window.winterQA.seek('letter'));await mobile.locator('#letter-preview').waitFor({state:'visible'});await mobile.screenshot({path:path.join(output,'12-mobile-letter.png')});
 await mobile.getByRole('button',{name:'返回圣诞树'}).tap();
 assert.equal(await mobile.evaluate(()=>window.winterQA.s.phase),'tree');
 assert(await mobile.locator('#letter-preview').isHidden(),'returning to the tree hides the page');
 await phone.close();
 const regularPhone=await browser.newContext({offline:true,viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
 await regularPhone.addInitScript(observeFullscreenRequests);
 const regularMobile=await regularPhone.newPage();hook(regularMobile);
 await go(regularMobile,share,'?qa=1',{touch:true});
 const intro=await regularMobile.evaluate(()=>({phase:window.winterQA.s.phase,time:window.winterQA.s.t}));
 assert(intro.phase==='intro'&&intro.time<5,'the normal phone experience begins with the intro');
 const introYaw=await treeYaw(regularMobile);
 await dragTreeOnTouch(regularMobile);
 assert.equal(await regularMobile.evaluate(()=>window.winterQA.s.phase),'tree','a horizontal touch drag makes the scene interactive during the intro');
 await waitForTreeTurn(regularMobile,introYaw,.5);
 await verifyTouchFlight(regularMobile);
 await regularPhone.close();
 const deniedContext=await browser.newContext({offline:true,viewport:{width:1024,height:700},reducedMotion:'reduce'});
 const denied=await deniedContext.newPage();hook(denied);
 await denied.addInitScript(()=>{
  Element.prototype.requestFullscreen=()=>Promise.reject(new DOMException('Fullscreen denied','NotAllowedError'));
 });
 await denied.goto(share);await openEnvelope(denied);
 await denied.getByRole('status').filter({hasText:'直接打开 HTML'}).waitFor();
 assert.equal(await denied.evaluate(()=>document.fullscreenElement),null);
 assert.equal(await denied.locator('#fullscreen-toggle').getAttribute('aria-label'),'进入全屏');
 await deniedContext.close();
 const fallback=await browser.newContext({offline:true,viewport:{width:390,height:844}});
 const reader=await fallback.newPage();
 await reader.addInitScript(()=>{
  Object.defineProperty(document,'fullscreenEnabled',{value:false});
  const getContext=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/.test(type)?null:getContext.call(this,type,...args);};
 });
 reader.on('pageerror',e=>errors.push(String(e)));
 await reader.goto(share);await openEnvelope(reader);await reader.locator('#failure').waitFor();
 assert.equal(await reader.locator('#fullscreen-toggle').getAttribute('aria-label'),'全屏帮助');
 assert.equal(await reader.evaluate(()=>document.fullscreenElement),null);
 assert.equal(await reader.locator('#fallback-letter #letter-body').innerText(),body);
 assert(await reader.locator('#fallback-letter #letter-signature').isHidden());
 await reader.getByRole('button',{name:'查看随信照片'}).click();
 assert.equal(await reader.locator('#index').innerText(),'1 / 3');
 assert.equal(await reader.locator('#caption').innerText(),photoName,'the fallback gallery uses the edited name');
 assert.equal(await reader.locator('#photo-blessing').innerText(),frameWish,'the text remains available in the fallback gallery');
 await reader.waitForFunction(()=>document.querySelector('#print').naturalWidth>0);
 await fallback.close();
 assert.deepEqual(requests,[],'network requests');assert.deepEqual(errors,[],'renderer/console/errors');
 console.log('PASS real offline file:// envelope, fullscreen entry and exit, original score, creator, export, fresh recipient, synchronized desktop HUD, phone lights and orbit showcase, touch drag and sleigh timing, fallback, screenshots, and no external requests.');
}finally{await browser.close()}
