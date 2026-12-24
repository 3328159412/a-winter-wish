/* Winter stationery studio. No external resources; original files never leave this browser. */
;(function(global){
'use strict';
const LIMIT=24,PHOTO_LONG_EDGE=1600,PHOTO_NAME_LIMIT=140,PHOTO_CAPTION_LIMIT=64,defaults={title:'一封冬日来信',recipient:'亲爱的朋友：',body:'这一年，有些瞬间像雪，轻轻落下，却一直没有融化。\n\n把它们挂在这棵树上，送给此刻读信的你。愿你在每一个寒冷的夜晚，都有一盏为你亮着的灯。',signature:'圣诞快乐'};
const bounds={title:48,recipient:60,body:1800,signature:70};
const BACKGROUND_DATA_LIMIT=4*1024*1024;
const MUSIC_SIZE_LIMIT=20*1024*1024,GIFT_FILENAME='A_Winter_Wish_Gift.html';
const musicSlots={scene:{id:'wish-music',label:'背景音乐'},letter:{id:'wish-letter-music',label:'读信音乐'}};
const musicExtensions={mp3:'audio/mpeg',m4a:'audio/mp4',wav:'audio/wav'};
const musicTypes=new Map([
 ['audio/mpeg','audio/mpeg'],['audio/mp3','audio/mpeg'],['audio/x-mp3','audio/mpeg'],['audio/x-mpeg','audio/mpeg'],
 ['audio/mp4','audio/mp4'],['audio/m4a','audio/mp4'],['audio/x-m4a','audio/mp4'],['audio/x-mp4','audio/mp4'],
 ['audio/wav','audio/wav'],['audio/wave','audio/wav'],['audio/x-wav','audio/wav'],['audio/vnd.wave','audio/wav'],
]);
const hueNames=['红色','橙色','黄色','黄绿色','绿色','青绿色','青色','蓝色','蓝紫色','紫色','紫红色','粉色'];
const hueText=value=>value===360?'黑色':hueNames[Math.floor((value+15)%360/30)]+' '+value+'°';
const glowOptions=[[45,'柔和'],[100,'默认'],[130,'明亮'],[160,'最亮']];
const appearanceSettings={
 blueHue:{id:'wish-blue-hue',label:'第一种颜色',max:360,defaultValue:200,ends:['红色','黑色'],text:hueText},
 pinkHue:{id:'wish-pink-hue',label:'第二种颜色',max:360,defaultValue:333,ends:['红色','黑色'],text:hueText},
 saturation:{id:'wish-saturation',label:'颜色饱和度',max:200,defaultValue:100,ends:['灰度','鲜艳'],text:value=>value+'%'},
 glowBrightness:{id:'wish-glow-brightness',label:'飞散光亮度',defaultValue:100,options:glowOptions},
};
const colorPresets=[
 ['wish-preset-pink-blue','粉蓝雪夜',{blueHue:200,pinkHue:333,saturation:100}],
 ['wish-preset-black-red','绯红黑夜',{blueHue:360,pinkHue:0,saturation:175}],
 ['wish-preset-silver','银霜月色',{blueHue:200,pinkHue:333,saturation:0}],
 ['wish-preset-black','午夜墨黑',{blueHue:360,pinkHue:360,saturation:100}],
 ['wish-preset-red-gold','红金烛光',{blueHue:0,pinkHue:42,saturation:165}],
 ['wish-preset-aurora','极光青紫',{blueHue:165,pinkHue:266,saturation:155}],
 ['wish-preset-berry-rose','莓紫暮色',{blueHue:336,pinkHue:284,saturation:150}],
 ['wish-preset-evergreen','松林暖金',{blueHue:150,pinkHue:42,saturation:140}],
 ['wish-preset-amber-ice','琥珀冰蓝',{blueHue:31,pinkHue:206,saturation:155}],
];
function appearanceSwatch(hue,saturation){
 if(hue===360)return '#171619';
 if(saturation===0)return '#bdc1c4';
 return `hsl(${hue}, ${Math.round(saturation/2)}%, 56%)`;
}
const DRAFT_FORMAT='A Winter Wish Draft',DRAFT_STORE='drafts';
const safeJSON=x=>JSON.stringify(x).replace(/[<>&\u2028\u2029]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
function appearanceValue(value,setting){
 if(!Number.isFinite(value))return setting.defaultValue;
 if(!setting.options)return Math.max(0,Math.min(setting.max,Math.round(value)));
 return setting.options.reduce((nearest,[option])=>Math.abs(option-value)<Math.abs(nearest-value)?option:nearest,setting.defaultValue);
}
function normalizePhotoName(value){
 const name=String(value||'').slice(0,PHOTO_NAME_LIMIT);
 return name.trim()?name:'冬日照片';
}
function isLetterBackground(value){
 if(typeof value!=='string'||value.length>BACKGROUND_DATA_LIMIT)return false;
 const match=/^data:image\/(jpeg|png|webp);base64,([A-Za-z\d+/]+={0,2})$/i.exec(value);
 if(!match||match[2].length%4!==0)return false;
 const header=atob(match[2].slice(0,16));
 switch(match[1].toLowerCase()){
  case 'jpeg':return header.startsWith('\xff\xd8\xff');
  case 'png':return header.startsWith('\x89PNG\r\n\x1a\n');
  case 'webp':return header.startsWith('RIFF')&&header.slice(8,12)==='WEBP';
  default:return false;
 }
}
function normalizeTrack(raw){
 const src=raw?.src;
 if(typeof src!=='string'||src.length>Math.ceil(MUSIC_SIZE_LIMIT/3)*4+64)return null;
 const match=/^data:([^;,]{1,40});base64,([A-Za-z\d+/]+={0,2})$/i.exec(src);
 if(!match||match[2].length%4!==0)return null;
 const format=musicTypes.get(match[1].toLowerCase()),data=match[2],padding=data.endsWith('==')?2:data.endsWith('=')?1:0;
 const length=data.length/4*3-padding;
 if(!format||length<16||length>MUSIC_SIZE_LIMIT)return null;
 const header=atob(data.slice(0,16));
 const valid=format==='audio/mpeg'?header.startsWith('ID3')||(header.charCodeAt(0)===255&&(header.charCodeAt(1)&0xe6)===0xe2):
  format==='audio/mp4'?header.slice(4,8)==='ftyp':
  (header.startsWith('RIFF')||header.startsWith('RF64'))&&header.slice(8,12)==='WAVE';
 if(!valid)return null;
 const name=typeof raw.name==='string'?raw.name.replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,140):'';
 const prefix='data:'+format+';base64,';
 return {name:name||'自定义音乐',src:src.startsWith(prefix)?src:prefix+data};
}
function normalizeMusic(raw){
 const music={};
 for(const key of Object.keys(musicSlots)){
  const track=normalizeTrack(raw?.[key]);if(track)music[key]=track;
 }
 return Object.keys(music).length?music:undefined;
}
function copyMusic(music){
 return music?Object.fromEntries(Object.entries(music).map(([key,track])=>[key,{...track}])):undefined;
}
async function readMusic(file){
 if(!file.size||file.size>MUSIC_SIZE_LIMIT)throw Error('请选择不超过 20 MB 的音乐文件。');
 const extension=file.name.split('.').pop().toLowerCase();
 const format=musicTypes.get(file.type.toLowerCase())||(Object.prototype.hasOwnProperty.call(musicExtensions,extension)?musicExtensions[extension]:null);
 if(!format)throw Error('请选择 MP3、M4A 或 WAV 文件。');
 const raw=await new Promise((resolve,reject)=>{
  const reader=new FileReader();reader.onload=()=>resolve(reader.result);
  reader.onerror=reader.onabort=()=>reject(Error('无法读取这段音乐。'));reader.readAsDataURL(file);
 });
 const track=typeof raw==='string'&&normalizeTrack({name:file.name,src:'data:'+format+';base64,'+raw.slice(raw.indexOf(',')+1)});
 if(!track)throw Error('无法读取这段音乐，请换用有效的 MP3、M4A 或 WAV 文件。');
 return track;
}
function normalize(raw={}){
 raw=raw||{};let letter={};for(const k in defaults)letter[k]=typeof raw.letter?.[k]==='string'?raw.letter[k].slice(0,bounds[k]):defaults[k];
 if(isLetterBackground(raw.letter?.background))letter.background=raw.letter.background;
 const photos=(Array.isArray(raw.photos)?raw.photos:[]).slice(0,LIMIT).filter(x=>x&&typeof x.src==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z\d+/]+=*$/i.test(x.src)).map(p=>{
  const photo={src:p.src,name:normalizePhotoName(p.name),w:Math.max(1,Math.min(PHOTO_LONG_EDGE,Number(p.w)||1)),h:Math.max(1,Math.min(PHOTO_LONG_EDGE,Number(p.h)||1))};
  if(typeof p.caption==='string'&&p.caption)photo.caption=p.caption.slice(0,PHOTO_CAPTION_LIMIT);
  return photo;
 });
 const style=Object.fromEntries(Object.entries(appearanceSettings).map(([key,setting])=>[key,appearanceValue(raw.style?.[key],setting)]));
 const state={version:1,mode:raw.mode==='share'?'share':'creator',photos,letter,style};
 const music=normalizeMusic(raw.music);if(music)state.music=music;
 return state;
}
function openDraftStore(){
 let request;
 try{request=global.indexedDB?.open('A Winter Wish',1)}catch{return null}
 if(!request)return null;
 return new Promise((resolve,reject)=>{
  request.onupgradeneeded=()=>request.result.createObjectStore(DRAFT_STORE);
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>resolve(request.result);
 });
}
function draftTransaction(database,mode,action){
 return new Promise((resolve,reject)=>{
  const transaction=database.transaction(DRAFT_STORE,mode);
  const result=action(transaction.objectStore(DRAFT_STORE));
  transaction.oncomplete=()=>resolve(result);
  transaction.onabort=()=>reject(transaction.error);
 });
}
async function readBackup(file){
 if(file.size>128*1024*1024+Math.ceil(MUSIC_SIZE_LIMIT/3)*8)throw Error('草稿文件过大，无法打开。');
 const value=JSON.parse(await file.text());
 if(value?.format!==DRAFT_FORMAT||value.version!==1||value.mode!=='creator')throw Error('请选择由工作室下载的草稿 JSON。');
 const draft=normalize(value);
 if(value.music!==undefined&&(!draft.music||Object.keys(musicSlots).some(key=>value.music[key]!==undefined&&!draft.music[key])))throw Error('草稿中的音乐无法读取。');
 const validLetter=Object.keys(bounds).every(key=>value.letter?.[key]===draft.letter[key])&&value.letter?.background===draft.letter.background;
 const validPhotos=Array.isArray(value.photos)&&value.photos.length===draft.photos.length&&value.photos.every((photo,i)=>{
  const item=draft.photos[i];
  return typeof photo.name==='string'&&photo.name.length>0&&photo.name.length<=PHOTO_NAME_LIMIT&&photo.w===item.w&&photo.h===item.h&&
   (photo.caption===undefined||photo.caption===(item.caption??''));
 });
 if(!validLetter||!validPhotos)throw Error('草稿的照片或信件内容不完整。');
 return draft;
}
async function encode(file,{quality=.92}={}){
 if(!file||file.size>50*1024*1024||(!/^image\/(jpeg|png|webp)$/i.test(file.type)&&!(file.type===''&&/\.(jpe?g|png|webp)$/i.test(file.name))))throw Error('请选择不超过 50 MB 的 JPG、PNG 或 WebP 图片。');
 let image=null,url=null,c;
 try{
  if(typeof createImageBitmap==='function'){try{image=await createImageBitmap(file,{imageOrientation:'from-image'})}catch{}}
  if(!image){url=URL.createObjectURL(file);image=new Image();image.src=url;await image.decode()}
  const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height,scale=Math.min(1,PHOTO_LONG_EDGE/Math.max(w,h));c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));
  const ctx=c.getContext('2d',{alpha:false});ctx.fillStyle='#f4f0e7';ctx.fillRect(0,0,c.width,c.height);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,c.width,c.height);
  return {name:normalizePhotoName(file.name.replace(/\.[^.]*$/,'')),w:c.width,h:c.height,src:c.toDataURL('image/jpeg',quality)};
 }finally{image?.close?.();if(url)URL.revokeObjectURL(url);if(c){c.width=c.height=1}}
}
const css=`
#wish-open{position:fixed;right:max(24px,env(safe-area-inset-right));top:max(26px,env(safe-area-inset-top));z-index:8;font:12px Georgia,"Songti SC",serif;letter-spacing:.12em;color:#fffcf1;text-shadow:0 1px 5px #332e28;background:rgba(49,48,43,.42);border:1px solid #fff6;border-radius:0;padding:7px 13px;cursor:pointer}
#wish-studio{box-sizing:border-box;position:fixed;inset:0 0 0 auto;margin:0;max-width:100vw;width:420px;height:100dvh;max-height:100dvh;overflow:auto;border:0;border-left:1px solid #c9c4b8;padding:26px 26px 34px;background:#f5f2ea;color:#38392f;text-align:left;font:14px/1.5 system-ui,sans-serif;box-shadow:-14px 0 60px #322d241a;color-scheme:light}
#wish-studio *{box-sizing:border-box}#wish-studio::backdrop{background:#25262058}#wish-studio h2{font:normal 30px/1.2 Georgia,"Songti SC",serif;letter-spacing:.05em;margin:4px 0 20px;color:#3c4138}#wish-studio .kicker{font:10px Georgia,serif;letter-spacing:.24em;color:#767667}#wish-studio .top{display:flex;justify-content:space-between;align-items:center}#wish-studio button{font:inherit;color:inherit;border-radius:0;cursor:pointer;background:none;border:1px solid #bcb9a9;padding:7px 11px}#wish-studio button:disabled{opacity:.4;cursor:default}#wish-studio .x{border:none;font-size:24px;padding:0 5px}
#wish-studio .drop{border:1px dashed #9c9f8b;padding:14px;width:100%;color:#435146;background:#ebece2}#wish-studio .drop.over{border:2px solid #5c6856}#wish-studio .info{font-size:12px;color:#66695d;margin:8px 0}
#wish-studio .rows{max-height:min(38dvh,325px);overflow-y:auto}
#wish-studio .row{display:grid;grid-template-columns:48px minmax(0,1fr);align-items:start;gap:8px;padding:8px 2px;border-bottom:1px solid #d6d4c7}
#wish-studio .row img{width:48px;height:40px;object-fit:contain;background:#e0ddd1}
#wish-studio .photo-line{display:flex;align-items:center;gap:4px;margin-bottom:5px}
#wish-studio .row button{flex:none;padding:3px 5px;font-size:12px}
#wish-studio label{display:block;margin:12px 0 3px;font-size:12px;letter-spacing:.08em}
#wish-studio .photo-name-label{margin:0 0 3px;letter-spacing:0}
#wish-studio input:not([type=file],[type=range]),#wish-studio textarea{width:100%;display:block;color:#32362d;background:#fffdf8;border:1px solid #cecabb;padding:8px;font:14px/1.55 Georgia,"Songti SC",serif;border-radius:0}
#wish-studio :is(input.photo-name,input.photo-caption){padding:6px 8px;font-size:16px}
#wish-studio input.photo-name{flex:1;min-width:0}
#wish-studio .appearance{border:1px solid #d6d4c7;margin:14px 0 0;padding:6px 10px 8px;min-width:0}
#wish-studio .appearance legend{padding:0 4px;font-size:12px;font-weight:600}
#wish-studio .color-presets{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-columns:repeat(auto-fit,minmax(min(100%,90px),1fr));gap:5px;margin:3px 0 10px}
#wish-studio .color-presets button{display:flex;align-items:center;justify-content:center;gap:6px;padding:4px 5px;font-size:12px;background:#fffdf8}
#wish-studio .color-presets button[aria-pressed=true]{background:#e6eae4;border-color:#687c70}
#wish-studio .color-swatch{flex:none;width:21px;height:11px;border:1px solid #393d3740;border-radius:8px}
#wish-studio .appearance-row{display:flex;align-items:center;justify-content:space-between;gap:8px}
#wish-studio .appearance-row label{margin:0;letter-spacing:0}
#wish-studio .appearance output,#wish-studio .range-scale{font-size:11px;color:#5c6559}
#wish-studio .appearance input{display:block;width:100%;height:24px;margin:0;accent-color:#65746d}
#wish-studio .appearance select{max-width:55%;font:inherit;font-size:16px;background:#fffdf8;color:#32362d;border:1px solid #cecabb;padding:4px 7px}
#wish-studio .hue-range{appearance:none;background:transparent;cursor:pointer;--hue-track:linear-gradient(90deg,#f04647,#fae94c 16.5%,#54d650 33%,#49dae5 49.5%,#4b5bea 66%,#ed56d1 82.5%,#f04647 98%,#232126 99%,#232126)}
#wish-studio .hue-range::-webkit-slider-runnable-track{height:7px;border-radius:5px;background:var(--hue-track)}
#wish-studio .hue-range::-moz-range-track{height:7px;border-radius:5px;background:var(--hue-track)}
#wish-studio .hue-range::-webkit-slider-thumb{appearance:none;width:17px;height:17px;margin-top:-5px;border:2px solid #fff;border-radius:50%;background:var(--hue-preview);box-shadow:0 0 0 1px #51564f}
#wish-studio .hue-range::-moz-range-thumb{width:13px;height:13px;border:2px solid #fff;border-radius:50%;background:var(--hue-preview);box-shadow:0 0 0 1px #51564f}
#wish-studio .range-scale{display:flex;justify-content:space-between}
#wish-studio .range-scale + .appearance-row{margin-top:7px}
#wish-studio .letter-background{border:1px solid #d6d4c7;margin:14px 0 0;padding:6px 10px 8px;min-width:0}
#wish-studio .letter-background legend{padding:0 4px;font-size:12px;font-weight:600}
#wish-studio .letter-background-body,#wish-studio .letter-background-actions{display:flex;align-items:center;gap:6px}
#wish-studio .letter-background-actions{flex-wrap:wrap}
#wish-studio .letter-background button{font-size:12px;padding:5px 8px}
#wish-letter-background-preview{width:54px;height:42px;flex:none;object-fit:cover;border:1px solid #cecabb;background:#e0ddd1}
#wish-studio .letter-background .info{margin:6px 0 0}
#wish-music-name{overflow-wrap:anywhere}
#wish-letter-music-name{overflow-wrap:anywhere}
#wish-studio .music-slot+.music-slot{margin-top:8px;padding-top:7px;border-top:1px solid #d6d4c7}
#wish-studio .music-slot-title{margin:0 0 4px;font-size:12px;font-weight:600}
#wish-share-download{display:inline-flex;min-height:34px;align-items:center;border:1px solid #bcb9a9;padding:7px 11px;color:#395b48;text-underline-offset:3px}
#wish-studio textarea{resize:vertical;min-height:100px}#wish-studio .actions{display:flex;gap:10px;align-items:center;margin-top:12px}#wish-studio .save{background:#3b4d40;color:#fffcf3;border-color:#3b4d40}#wish-studio .status{min-height:1.5em;color:#63563d;font-size:12px}#wish-studio :focus-visible,#wish-open:focus-visible{outline:2px solid #875730;outline-offset:2px}
#wish-studio .draft-tools{border-top:1px solid #d6d4c7;padding:8px 0 0}#wish-studio .draft-tools .actions{flex-wrap:wrap;gap:6px;margin-top:6px}#wish-studio .draft-tools button{font-size:12px;padding:5px 8px}#wish-studio .draft-confirm{margin-top:10px;padding:0 10px 10px;background:#ece8dd;display:flow-root}
#wish-studio .top{gap:7px}#wish-guide-start{margin-left:auto;white-space:nowrap}
#wish-studio #wish-guide-start,#wish-studio #wish-guide button{font-size:12px;padding:3px 7px}
#wish-guide{position:sticky;z-index:2;top:0;margin:0 0 11px;padding:8px 9px;background:#faf7ef;border:1px solid #85997d;box-shadow:0 2px 8px #343d2f24}
#wish-guide .guide-heading{display:flex;justify-content:space-between;align-items:baseline;gap:5px}
#wish-guide h3{margin:0;font-size:14px;font-weight:600}#wish-guide-progress{flex:none;color:#5c6957;font-size:11px}
#wish-guide p{margin:4px 0 6px;font-size:12px;line-height:1.4}
#wish-guide .guide-actions{display:flex;flex-wrap:wrap;gap:4px}
#wish-studio #wish-guide-next{background:#3b4d40;color:#fffcf3;border-color:#3b4d40}
#wish-studio [data-guide-target]{outline:2px solid #66825e;outline-offset:2px}
@media(max-width:600px){#wish-open{top:18px;right:15px}#wish-studio{padding:max(18px,env(safe-area-inset-top)) max(18px,env(safe-area-inset-right)) max(18px,env(safe-area-inset-bottom)) max(18px,env(safe-area-inset-left))}}
`;
function init({onPhotos=()=>{},onLetter=()=>{},onStyle=()=>{},onMusic=()=>{},onPreview=()=>{},buildHTML,data,opener}={}){
 let raw=data;
 if(raw===undefined){const tag=document.getElementById('wish-data');if(tag)raw=JSON.parse(tag.textContent)}
 const state=normalize(raw);
 const getData=()=>({...state,photos:state.photos.map(p=>({...p})),letter:{...state.letter},style:{...state.style},...(state.music?{music:copyMusic(state.music)}:{})});
 const emitPhotos=()=>onPhotos(state.photos.map(p=>({...p}))),emitLetter=()=>onLetter({...state.letter});
 const emitStyle=()=>onStyle({...state.style});
 const emitMusic=()=>onMusic(copyMusic(state.music)??null);
 emitPhotos();emitLetter();emitStyle();emitMusic();
 if(state.mode==='share')return {getData};
 const el=(name,txt,cls)=>{let n=document.createElement(name);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n};
 const style=el('style',css);document.head.append(style);
 const open=opener||el('button','定制信件 / 上传照片');if(!opener){open.id='wish-open';document.body.append(open)}
 const dialog=el('dialog');dialog.id='wish-studio';dialog.setAttribute('aria-labelledby','wish-heading');document.body.append(dialog);
 const top=el('div',undefined,'top'),close=el('button','×','x'),guideStart=el('button','使用教学');
 close.setAttribute('aria-label','关闭创作设置');guideStart.id='wish-guide-start';guideStart.setAttribute('aria-controls','wish-guide');guideStart.setAttribute('aria-expanded','false');
 top.append(el('small','A WINTER WISH  /  ATELIER','kicker'),guideStart,close);
 const heading=el('h2','写一封冬日来信');heading.id='wish-heading';
 const guide=el('section'),guideHeading=el('div',undefined,'guide-heading'),guideTitle=el('h3'),guideProgress=el('span'),guideText=el('p'),guideActions=el('div',undefined,'guide-actions');
 const guideBack=el('button','上一步'),guideNext=el('button','下一步'),guideJump=el('button','定位控件'),guideClose=el('button','退出教学');
 guide.id='wish-guide';guide.hidden=true;guide.setAttribute('aria-labelledby','wish-guide-title');
 guideTitle.id='wish-guide-title';guideTitle.tabIndex=-1;guideProgress.id='wish-guide-progress';
 guideText.id='wish-guide-text';guideText.setAttribute('aria-live','polite');guideText.setAttribute('aria-atomic','true');
 guideBack.id='wish-guide-prev';guideNext.id='wish-guide-next';guideJump.id='wish-guide-control';guideClose.id='wish-guide-close';
 guideHeading.append(guideTitle,guideProgress);guideActions.append(guideBack,guideNext,guideJump,guideClose);
 guide.append(guideHeading,guideText,guideActions);dialog.append(top,heading,guide);
 const drop=el('button','＋  选择或拖入（最多 '+LIMIT+' 张照片）','drop'),count=el('p','','info'),rows=el('div',undefined,'rows'),input=el('input'),replaceInput=el('input');
 drop.id='wish-photo-upload';rows.id='wish-photo-list';
 for(const f of [input,replaceInput]){f.type='file';f.accept='image/jpeg,image/png,image/webp';f.hidden=true}input.multiple=true;dialog.append(drop,input,replaceInput,count,rows);
 const appearance=el('fieldset',undefined,'appearance'),appearanceFields={},presetButtons=[];appearance.id='wish-appearance';
 appearance.append(el('legend','雪景效果'));
 const presets=el('div',undefined,'color-presets');presets.setAttribute('role','group');presets.setAttribute('aria-label','雪景配色预设');
 for(const [id,label,values] of colorPresets){
  const button=el('button'),swatch=el('span',undefined,'color-swatch');
  button.type='button';button.id=id;swatch.setAttribute('aria-hidden','true');
  const first=appearanceSwatch(values.blueHue,values.saturation),second=appearanceSwatch(values.pinkHue,values.saturation);
  swatch.style.background=`linear-gradient(90deg,${first} 50%,${second} 50%)`;
  button.append(swatch,el('span',label));button.onclick=()=>{updateAppearance(values);flushAppearanceEdit();};
  presetButtons.push([button,values]);presets.append(button);
 }
 appearance.append(presets);
 for(const [settingKey,setting] of Object.entries(appearanceSettings)){
  const row=el('div',undefined,'appearance-row'),label=el('label',setting.label);
  const field=el(setting.options?'select':'input');label.htmlFor=field.id=setting.id;
  let output;
  row.append(label);
  if(setting.options){
   for(const [value,text] of setting.options){const option=el('option',text);option.value=String(value);field.append(option);}
   row.append(field);appearance.append(row);
  }else{
   field.type='range';field.min='0';field.max=String(setting.max);field.step='1';
   if(setting.max===360)field.className='hue-range';
   output=el('output');output.setAttribute('for',field.id);output.setAttribute('aria-hidden','true');
   const scale=el('div',undefined,'range-scale');scale.setAttribute('aria-hidden','true');
   scale.append(el('span',setting.ends[0]),el('span',setting.ends[1]));
   row.append(output);appearance.append(row,field,scale);
  }
  appearanceFields[settingKey]={field,output};
  function applyValue(){
   updateAppearance({[settingKey]:appearanceValue(Number(field.value),setting)});
  }
  field.addEventListener('input',applyValue);
  field.addEventListener('change',()=>{applyValue();flushAppearanceEdit()});
 }
 syncAppearance();
 dialog.append(appearance);
 const fields={},letterFields=el('div');letterFields.id='wish-letter-fields';
 for(const [key,label] of Object.entries({title:'信件标题',recipient:'收信人',body:'正文',signature:'落款'})){const l=el('label',label),f=el(key==='body'?'textarea':'input');fields[key]=f;l.htmlFor=f.id='wish-'+key;f.maxLength=bounds[key];f.value=state.letter[key];f.addEventListener('input',()=>{state.letter[key]=f.value;emitLetter();estimate();persistDraft();syncControls()});letterFields.append(l,f)}
 dialog.append(letterFields);
 const backgroundPanel=el('fieldset',undefined,'letter-background'),backgroundRow=el('div',undefined,'letter-background-body'),backgroundActions=el('div',undefined,'letter-background-actions');
 backgroundPanel.id='wish-letter-background-panel';
 const backgroundInput=el('input'),backgroundPreview=el('img'),backgroundPick=el('button'),backgroundRemove=el('button'),backgroundStatus=el('p','','info');
 backgroundInput.type='file';backgroundInput.accept='image/jpeg,image/png,image/webp';backgroundInput.hidden=true;backgroundInput.id='wish-letter-background';
 backgroundPreview.id='wish-letter-background-preview';backgroundPreview.alt='自定义信纸背景预览';
 backgroundPick.id='wish-letter-background-button';backgroundRemove.id='wish-letter-background-remove';backgroundStatus.setAttribute('role','status');
 backgroundActions.append(backgroundPick,backgroundRemove);backgroundRow.append(backgroundPreview,backgroundActions);
 backgroundPanel.append(el('legend','信纸背景'),backgroundRow,backgroundInput,backgroundStatus);dialog.append(backgroundPanel);
 const musicPanel=el('fieldset',undefined,'letter-background'),musicControls={};musicPanel.id='wish-music-panel';
 musicPanel.append(el('legend','背景音乐'));
 musicPanel.append(el('p','默认《有何不可》：点火漆拆信后开始循环，雪橇送信和读信时都保持这一首，不会切换或重头播放。','info'));
 for(const [key,{id,label}] of Object.entries(musicSlots).filter(([slotKey])=>slotKey==='scene')){
  const group=el('div',undefined,'music-slot'),heading=el('p',label,'music-slot-title'),actions=el('div',undefined,'letter-background-actions');
  const input=el('input'),name=el('p','','info'),pick=el('button'),remove=el('button'),status=el('p','','info');
  group.setAttribute('role','group');heading.id=id+'-title';group.setAttribute('aria-labelledby',heading.id);
  input.type='file';input.accept='.mp3,.m4a,.wav,audio/mpeg,audio/mp4,audio/wav';input.hidden=true;input.id=id;
  pick.id=id+'-button';remove.id=id+'-remove';name.id=id+'-name';status.id=id+'-status';status.setAttribute('role','status');
  musicControls[key]={input,name,pick,remove,status,request:0,pending:false};
  pick.onclick=()=>input.click();remove.onclick=()=>removeMusic(key);input.onchange=()=>uploadMusic(key);
  actions.append(pick,remove);group.append(heading,actions,input,name,status);musicPanel.append(group);
 }
 dialog.append(musicPanel);
 const size=el('p','','info'),status=el('p','','status');status.setAttribute('role','status');const actions=el('div',undefined,'actions'),preview=el('button','从头预览'),save=el('button','导出分享 HTML','save');actions.append(preview,save);
 const exportChoices=el('div',undefined,'actions'),downloadHTML=el('a','下载 HTML'),shareFileButton=el('button','分享文件');
 downloadHTML.id='wish-share-download';downloadHTML.download=GIFT_FILENAME;shareFileButton.id='wish-share-file';exportChoices.hidden=true;
 const exportPanel=el('div');exportPanel.id='wish-export-panel';
 exportChoices.append(downloadHTML,shareFileButton);exportPanel.append(size,actions,exportChoices,status);dialog.append(exportPanel);
 const tools=el('div',undefined,'draft-tools'),draftStatus=el('p','','info'),draftActions=el('div',undefined,'actions');
 tools.id='wish-draft-tools';
 const downloadDraft=el('button','下载草稿'),uploadDraft=el('button','打开草稿'),clearDraft=el('button','清除草稿'),draftInput=el('input');
 draftStatus.id='wish-draft-state';draftInput.id='wish-draft-file';draftInput.type='file';draftInput.accept='.json,application/json';draftInput.hidden=true;
 const confirmation=el('div',undefined,'draft-confirm'),confirmText=el('p','','info'),confirm=el('button','确认'),cancel=el('button','取消');
 confirmation.hidden=true;confirmation.append(confirmText,confirm,cancel);draftActions.append(downloadDraft,uploadDraft,clearDraft);tools.append(draftStatus,draftActions,draftInput,confirmation);dialog.append(tools);
 const guideSteps=[
  ['photos','添加照片','点「选择或拖入」加入最多 24 张 JPG、PNG 或 WebP 照片。',()=>drop,()=>drop],
  ['photo-details','编辑照片与相框','添加照片后，可以改照片名称、写相框文字，用 ↑ ↓ 排序，也可以替换或删除单张照片。',()=>state.photos.length?rows:drop,()=>document.getElementById('wish-photo-name-0')||drop],
  ['appearance','调整树色和飞散光','选一组配色，或分别调整两种颜色和饱和度。下方还能设置飞散光亮度。',()=>appearance,()=>presetButtons[0][0]],
  ['letter','写一封来信','填写信件标题、收信人、正文和落款。',()=>letterFields,()=>fields.title],
  ['background','更换信纸背景','上传一张 JPG、PNG 或 WebP 照片作为信纸。点「恢复默认信纸」即可移除它。',()=>backgroundPanel,()=>backgroundPick],
  ['music','更换背景音乐','默认是《有何不可》，拆信后开始循环，雪橇送信和读信时都保持这一首。也可上传一首不超过 20 MB 的 MP3、M4A 或 WAV 替换。',()=>musicPanel,()=>musicControls.scene.pick],
  ['export','预览、导出和分享','点「从头预览」体验来信。画面右上角的月亮可切换白天、黄昏和夜晚，创作面板右上角可全屏。导出后可下载 HTML，设备支持时也可用系统分享。',()=>exportPanel,()=>preview],
  ['drafts','保存和继续创作','用「下载草稿」备份或换设备继续创作，用「打开草稿」恢复。清除本机草稿前会先确认。',()=>tools,()=>downloadDraft],
 ];
 let guideStep=-1,guideTarget=null;
 let busy=false,rep=-1,baseBytes=0,photoBytes=0,photoEditTimer=0,appearanceTimer=0;
 let backgroundRequest=0,backgroundPending=false;
 let giftFile=null,giftURL=null,sharing=false;
 const database=openDraftStore(),key=global.location?.pathname||'creator';
 const letterKey=[key,'letter'],photosKey=[key,'photos'],styleKey=[key,'style'],musicKey=[key,'music'];
 const initial=normalize(raw),photoButtons=[];
 const noStorage='此浏览器无法自动保存草稿。可下载草稿备份。';
 let restoring=!!database,canSave=false,disposed=false,hasLocalDraft=false;
 let unsaved=false,photosDirty=false,musicDirty=false,deleteDraft=false,saving=false,confirmAction=null,confirmOpener=null;
 draftStatus.textContent=restoring?'正在读取本机草稿…':noStorage;
 const payload=()=>safeJSON({...state,mode:'share'});
 const blocked=()=>busy||restoring;
 const musicPending=()=>Object.values(musicControls).some(control=>control.pending);
 const hasEdits=()=>state.photos.length!==initial.photos.length||state.photos.some((photo,i)=>{
  const first=initial.photos[i];
  return photo.src!==first?.src||photo.name!==first?.name||photo.caption!==first?.caption;
 })||Object.keys(bounds).some(k=>state.letter[k]!==initial.letter[k])||state.letter.background!==initial.letter.background||
  Object.keys(appearanceSettings).some(k=>state.style[k]!==initial.style[k])||
  Object.keys(musicSlots).some(k=>state.music?.[k]?.src!==initial.music?.[k]?.src||state.music?.[k]?.name!==initial.music?.[k]?.name);
 function refreshGuideTarget(scroll=false){
  if(guideStep<0)return;
  const [id,,,selectTarget]=guideSteps[guideStep],target=selectTarget();
  if(target!==guideTarget){guideTarget?.removeAttribute('data-guide-target');guideTarget=target;scroll=true;}
  target.setAttribute('data-guide-target',id);
  if(scroll){
   const top=target.getBoundingClientRect().top-dialog.getBoundingClientRect().top;
   dialog.scrollTop=Math.max(0,dialog.scrollTop+top-guide.getBoundingClientRect().height-8);
   // Sticky positioning can reserve the dialog's padding above the card.
   const gap=target.getBoundingClientRect().top-guide.getBoundingClientRect().bottom;
   if(gap<8)dialog.scrollTop=Math.max(0,dialog.scrollTop+gap-8);
  }
 }
 function showGuideStep(index,focusTitle=false){
  const step=guideSteps[index];if(!step)return;
  const moveFocus=focusTitle||(index===0&&document.activeElement===guideBack);
  guideStep=index;guide.hidden=false;guideStart.setAttribute('aria-expanded','true');guide.setAttribute('data-step',step[0]);
  guideTitle.textContent=step[1];guideText.textContent=step[2];guideProgress.textContent=(index+1)+' / '+guideSteps.length;
  guideBack.disabled=index===0;guideNext.textContent=index===guideSteps.length-1?'完成':'下一步';
  if(moveFocus)guideTitle.focus({preventScroll:true});
  refreshGuideTarget(true);
 }
 function closeGuide(restoreFocus=false){
  if(guideStep<0)return;
  guideStep=-1;guideTarget?.removeAttribute('data-guide-target');guideTarget=null;
  guide.hidden=true;guide.removeAttribute('data-step');guideStart.setAttribute('aria-expanded','false');
  if(restoreFocus)guideStart.focus();
 }
 guideStart.onclick=()=>{if(guideStep<0)showGuideStep(0,true);else closeGuide(true);};
 guideBack.onclick=()=>showGuideStep(guideStep-1);
 guideNext.onclick=()=>{if(guideStep===guideSteps.length-1)closeGuide(true);else showGuideStep(guideStep+1);};
 guideClose.onclick=()=>closeGuide(true);
 guideJump.onclick=()=>{
  if(guideStep<0)return;
  const target=guideSteps[guideStep][4]();
  if(!target.disabled)target.focus({preventScroll:true});
  refreshGuideTarget(true);
 };
 dialog.addEventListener('cancel',event=>{if(guideStep>=0){event.preventDefault();closeGuide(true);}});
 function syncAppearanceField(settingKey){
  const {field,output}=appearanceFields[settingKey],value=state.style[settingKey];
  if(field.value!==String(value))field.value=String(value);
  if(output){
   output.textContent=appearanceSettings[settingKey].text(value);
   field.setAttribute('aria-valuetext',output.textContent);
  }
 }
 function matchesAppearance(values){return Object.entries(values).every(([key,value])=>state.style[key]===value);}
 function syncAppearance(){
  for(const key of Object.keys(appearanceFields))syncAppearanceField(key);
  for(const key of ['blueHue','pinkHue']){
   const color=appearanceSwatch(state.style[key],state.style.saturation);
   appearanceFields[key].field.style.setProperty('--hue-preview',color);
  }
  for(const [button,values] of presetButtons)button.setAttribute('aria-pressed',String(matchesAppearance(values)));
 }
 function updateAppearance(values){
  if(matchesAppearance(values))return;
  Object.assign(state.style,values);clearGift();syncAppearance();emitStyle();estimate();queueAppearanceSave();syncControls();
 }
 function syncControls(){
  const disabled=blocked();
  for(const field of Object.values(fields))field.disabled=restoring;
  for(const {field} of Object.values(appearanceFields))field.disabled=restoring;
  for(const [button] of presetButtons)button.disabled=restoring;
  for(const [button,unavailable] of photoButtons)button.disabled=disabled||unavailable;
  drop.disabled=disabled||state.photos.length>=LIMIT;
  backgroundInput.disabled=backgroundPick.disabled=backgroundRemove.disabled=disabled;
  for(const {input,pick,remove} of Object.values(musicControls))input.disabled=pick.disabled=remove.disabled=disabled;
  preview.disabled=save.disabled=downloadDraft.disabled=disabled||backgroundPending||musicPending()||sharing;
  shareFileButton.disabled=disabled||sharing;
  uploadDraft.disabled=disabled;
  clearDraft.disabled=disabled||(!hasLocalDraft&&!hasEdits()&&!backgroundPending&&!musicPending());
 }
 function stopAppearanceTimer(){clearTimeout(appearanceTimer);appearanceTimer=0;}
 function queueAppearanceSave(){
  if(!canSave||disposed)return;
  stopAppearanceTimer();draftStatus.textContent='正在保存本机草稿…';
  appearanceTimer=setTimeout(persistDraft,200);
 }
 function flushAppearanceEdit(){if(appearanceTimer)persistDraft();}
 function persistDraft({photos:photosChanged=false,music:musicChanged=false,remove=false}={}){
  stopAppearanceTimer();clearGift();
  if(!canSave||disposed)return;
  photosDirty=photosDirty||photosChanged;
  musicDirty=musicDirty||musicChanged;
  deleteDraft=remove;
  unsaved=true;
  if(!saving)void flushDraft();
 }
 async function flushDraft(){
  saving=true;
  let message='正在保存本机草稿…';
  draftStatus.textContent=message;
  while(unsaved&&!disposed){
   const writePhotos=photosDirty,writeMusic=musicDirty,remove=deleteDraft;
   const photos=writePhotos?state.photos.slice():null,letter={...state.letter},style={...state.style},music=state.music??null;
   unsaved=photosDirty=musicDirty=false;
   try{
    await draftTransaction(await database,'readwrite',store=>{
     if(remove){store.delete(photosKey);store.delete(letterKey);store.delete(styleKey);store.delete(musicKey);return}
     if(photos)store.put(photos,photosKey);
     if(writeMusic)store.put(music,musicKey);
     store.put(letter,letterKey);store.put(style,styleKey);
    });
    hasLocalDraft=!remove;
    message=remove?'本机草稿已清除。':'已保存到此浏览器';
   }catch{
    photosDirty=photosDirty||writePhotos;
    musicDirty=musicDirty||writeMusic;
    message='本机草稿保存失败。可下载草稿备份。';
   }
  }
  saving=false;
  if(!disposed){if(!appearanceTimer)draftStatus.textContent=message;syncControls()}
 }
 async function restoreDraft(){
  try{
   const saved=await draftTransaction(await database,'readonly',store=>({letter:store.get(letterKey),photos:store.get(photosKey),style:store.get(styleKey),music:store.get(musicKey)}));
   if(disposed)return;
   canSave=true;
   const letter=saved.letter.result,photos=saved.photos.result,style=saved.style.result,music=saved.music.result;
   hasLocalDraft=letter!==undefined||photos!==undefined||style!==undefined||music!==undefined;
   if(hasLocalDraft)applyDraft(normalize({letter:letter??initial.letter,photos:photos??initial.photos,style:style??initial.style,music:music===undefined?initial.music:music}));
   draftStatus.textContent=hasLocalDraft?'已恢复本机草稿。':'更改会自动保存到此浏览器。';
  }catch{draftStatus.textContent=noStorage}
  finally{restoring=false;if(!disposed)syncControls()}
 }
 function estimate(){
  const letter={...state.letter},backgroundBytes=letter.background?.length??0;
  if(backgroundBytes)letter.background='';
  const music=copyMusic(state.music);let musicBytes=0;
  if(music)for(const track of Object.values(music)){musicBytes+=track.src.length;track.src='';}
  const length=new Blob([safeJSON({...state,letter,music,photos:[],mode:'share'})]).size+photoBytes+backgroundBytes+musicBytes+baseBytes;
  size.textContent='分享文件预计 '+(length/1048576).toFixed(2)+' MB · 包含信件与素材';
 }
 async function measure(){if(!buildHTML)return;try{const src=await buildHTML('{}');baseBytes=(src instanceof Blob?src.size:new Blob([src]).size)-2;estimate()}catch{size.textContent='导出时计算实际文件大小'}}
 function paint(){
  count.textContent=state.photos.length+' / '+LIMIT+' 张 · 图片仅在本机处理'+(!state.photos.length?'。未添加时展示冬日插画。':'。');rows.replaceChildren();photoButtons.length=0;
  state.photos.forEach((p,i)=>{
   const row=el('div',undefined,'row'),img=el('img'),name=el('input',undefined,'photo-name');
   const details=el('div'),line=el('div',undefined,'photo-line'),caption=el('input',undefined,'photo-caption');
   const nameLabel=el('label','照片名称','photo-name-label'),actionLabels=[];
   row.setAttribute('role','group');row.setAttribute('aria-label','第 '+(i+1)+' 张照片');
   name.type='text';nameLabel.htmlFor=name.id='wish-photo-name-'+i;name.maxLength=PHOTO_NAME_LIMIT;name.value=p.name;
   img.src=p.src;line.append(name);
   caption.type='text';caption.id='wish-photo-caption-'+i;caption.maxLength=PHOTO_CAPTION_LIMIT;
   caption.placeholder='相框文字（选填）';caption.value=p.caption??'';
   function updateNameLabels(title){
    img.alt=title;caption.setAttribute('aria-label','相框文字：'+title);
    for(const [button,label] of actionLabels)button.setAttribute('aria-label',label+'：'+title);
   }
   name.addEventListener('input',()=>{
    const photo=state.photos[i],title=normalizePhotoName(name.value.trim());
    if(title===photo.name)return;
    recordPhotoEdit(i,{...photo,name:title});updateNameLabels(title);
   });
   name.addEventListener('change',()=>{name.value=state.photos[i].name;flushPhotoEdits()});
   caption.addEventListener('input',()=>{
    const photo={...state.photos[i]},text=caption.value.slice(0,PHOTO_CAPTION_LIMIT);
    if(text===(photo.caption??''))return;
    if(text)photo.caption=text;else delete photo.caption;
    recordPhotoEdit(i,photo);
   });
   caption.addEventListener('change',flushPhotoEdits);
   photoButtons.push([name,false],[caption,false]);
   const btn=(s,label,fn,disabled=false)=>{const b=el('button',s);b.title=label;b.onclick=fn;line.append(b);photoButtons.push([b,disabled]);actionLabels.push([b,label])};
   const move=j=>{[state.photos[i],state.photos[j]]=[state.photos[j],state.photos[i]];changed()};
   btn('↑','上移',()=>move(i-1),i===0);btn('↓','下移',()=>move(i+1),i===state.photos.length-1);btn('换','替换',()=>{rep=i;replaceInput.click()});btn('删','删除',()=>{state.photos.splice(i,1);changed()});
   updateNameLabels(p.name);
   details.append(nameLabel,line,caption);row.append(img,details);rows.append(row);
  });syncControls();estimate();refreshGuideTarget();
 }
 function countPhotoBytes(){photoBytes=state.photos.reduce((n,p)=>n+new Blob([safeJSON({...p,src:''})]).size+p.src.length,0)+Math.max(0,state.photos.length-1)}
 function stopPhotoEditTimer(){clearTimeout(photoEditTimer);photoEditTimer=0;}
 function flushPhotoEdits(){if(photoEditTimer){stopPhotoEditTimer();emitPhotos();persistDraft({photos:true});}}
 function recordPhotoEdit(index,photo){
  state.photos[index]=photo;clearGift();countPhotoBytes();estimate();syncControls();
  stopPhotoEditTimer();photoEditTimer=setTimeout(flushPhotoEdits,280);
 }
 function changed(){stopPhotoEditTimer();countPhotoBytes();paint();emitPhotos();persistDraft({photos:true})}
 function paintLetterBackground(){
  const src=state.letter.background;
  backgroundPreview.hidden=!src;
  if(src){if(backgroundPreview.src!==src)backgroundPreview.src=src;}
  else if(backgroundPreview.src)backgroundPreview.removeAttribute('src');
  backgroundPick.textContent=src?'更换信纸背景':'上传信纸背景';
  backgroundRemove.hidden=!src&&!backgroundPending;
  backgroundRemove.textContent=backgroundPending?'取消处理':'恢复默认信纸';
 }
 function cancelBackgroundUpload(){backgroundRequest++;backgroundPending=false;}
 function setLetterBackground(src){
  if(src)state.letter.background=src;
  else delete state.letter.background;
  emitLetter();estimate();persistDraft();
 }
 backgroundPick.onclick=()=>backgroundInput.click();
 backgroundRemove.onclick=()=>{
  if(backgroundPending){
   cancelBackgroundUpload();backgroundStatus.textContent='已取消处理。';
  }else{
   setLetterBackground();backgroundStatus.textContent='已恢复默认圣诞信纸。';
  }
  paintLetterBackground();syncControls();backgroundPick.focus?.();
 };
 backgroundInput.onchange=async()=>{
  const file=backgroundInput.files?.[0];backgroundInput.value='';
  if(!file||blocked()||disposed)return;
  finishConfirmation();
  const request=++backgroundRequest;backgroundPending=true;
  backgroundStatus.textContent='正在处理信纸照片…';paintLetterBackground();syncControls();
  try{
   const {src}=await encode(file,{quality:.84});
   if(request!==backgroundRequest||disposed)return;
   if(!isLetterBackground(src))throw Error('信纸背景无法封装。');
   setLetterBackground(src);backgroundStatus.textContent='背景照片将随信一起分享。';
  }catch{
   if(request===backgroundRequest&&!disposed)backgroundStatus.textContent='无法使用这张照片，请换一张 50 MB 以内的 JPG、PNG 或 WebP。';
  }finally{
   if(request===backgroundRequest&&!disposed){backgroundPending=false;paintLetterBackground();syncControls();}
  }
 };
 function paintMusic(){
  for(const [key,{name,pick,remove,pending}] of Object.entries(musicControls)){
   const track=state.music?.[key],label=musicSlots[key].label;
   name.hidden=!track;name.textContent=track?.name??'';
   pick.textContent=(track?'更换':'上传')+label;
   remove.hidden=!track&&!pending;
   remove.textContent=pending?'取消读取':'恢复内置'+label;
  }
 }
 function cancelMusicUpload(control){control.request++;control.pending=false;}
 function setMusic(key,track){
  const next={...state.music};
  if(track)next[key]=track;else delete next[key];
  if(Object.keys(next).length)state.music=next;else delete state.music;
  emitMusic();estimate();persistDraft({music:true});
 }
 function reportMusicError(track,key){
  if(track?.src&&state.music?.[key]?.src===track.src)musicControls[key].status.textContent='当前浏览器无法播放这段音乐。可以换一首或恢复内置音乐。';
 }
 function removeMusic(key){
  const control=musicControls[key];
  if(control.pending){
   cancelMusicUpload(control);control.status.textContent='已取消读取。';
  }else{
   control.status.textContent='已恢复为默认单曲《有何不可》。';setMusic(key,null);
  }
  paintMusic();syncControls();control.pick.focus?.();
 }
 async function uploadMusic(key){
  const control=musicControls[key],{input,status}=control;
  const file=input.files?.[0];input.value='';
  if(!file||blocked()||disposed)return;
  finishConfirmation();const request=++control.request;control.pending=true;
  status.textContent='正在读取音乐…';paintMusic();syncControls();
  try{
   const track=await readMusic(file);
   if(request!==control.request||disposed)return;
   status.textContent='音乐将随分享文件一起保存。';setMusic(key,track);
  }catch(error){
   if(request===control.request&&!disposed)status.textContent=error?.message||'无法读取这段音乐。';
  }finally{
   if(request===control.request&&!disposed){control.pending=false;paintMusic();syncControls();}
  }
 }
 function applyDraft(draft){
  stopPhotoEditTimer();
  stopAppearanceTimer();
  clearGift();cancelBackgroundUpload();backgroundStatus.textContent='';
  for(const control of Object.values(musicControls)){cancelMusicUpload(control);control.status.textContent='';}
  state.letter={...draft.letter};state.photos=draft.photos.slice();state.style={...draft.style};
  if(draft.music)state.music=copyMusic(draft.music);else delete state.music;
  for(const [key,field] of Object.entries(fields))field.value=state.letter[key];
  syncAppearance();
  countPhotoBytes();paintLetterBackground();paintMusic();paint();emitLetter();emitPhotos();emitStyle();emitMusic();
 }
 function finishConfirmation(){confirmAction=confirmOpener=null;confirmation.hidden=true}
 function askConfirmation(text,label,action,opener){
  confirmText.textContent=text;confirm.textContent=label;confirmAction=action;confirmOpener=opener;confirmation.hidden=false;cancel.focus?.();
 }
 confirm.onclick=()=>{const action=confirmAction;finishConfirmation();action?.();downloadDraft.focus?.()};
 cancel.onclick=()=>{const opener=confirmOpener;finishConfirmation();opener?.focus?.()};
 dialog.addEventListener('close',finishConfirmation);
 function revokeAfterSave(url){setTimeout(()=>URL.revokeObjectURL(url),60000);}
 function download(blob,name){
  const url=URL.createObjectURL(blob),link=el('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
  revokeAfterSave(url);
 }
 function clearGift(){
  if(!giftURL)return;
  revokeAfterSave(giftURL);giftURL=giftFile=null;
  exportChoices.hidden=true;downloadHTML.removeAttribute('href');
 }
 shareFileButton.onclick=async()=>{
  const file=giftFile,nav=global.navigator;
  if(!file||sharing||blocked())return;
  try{
   const data={files:[file]};
   if(typeof nav?.canShare!=='function'||typeof nav?.share!=='function'||!nav.canShare(data)){
    status.textContent='当前浏览器不支持直接分享 HTML 文件，请下载后发送。';return;
   }
   sharing=true;syncControls();
   await nav.share(data);
   if(giftFile===file)status.textContent='已调用系统分享。';
  }catch(error){
   if(giftFile===file)status.textContent=error?.name==='AbortError'?'已取消分享，仍可下载 HTML。':'分享未能完成，请下载 HTML 后发送。';
  }finally{sharing=false;syncControls();}
 };
 downloadDraft.onclick=()=>{
  if(blocked()||backgroundPending)return;
  try{
   flushStudioEdits();
   download(new Blob([safeJSON({format:DRAFT_FORMAT,...state})],{type:'application/json'}),'A_Winter_Wish_Draft.json');
   status.textContent='已下载草稿。可在工作室打开它继续编辑。';
  }catch{status.textContent='草稿下载失败，请重试。'}
 };
 uploadDraft.onclick=()=>draftInput.click();
 draftInput.onchange=async()=>{
  const file=draftInput.files?.[0];draftInput.value='';
  if(!file||blocked())return;
  finishConfirmation();busy=true;syncControls();
  try{
   let backup;
   try{backup=await readBackup(file)}catch(error){throw error instanceof SyntaxError?Error('草稿文件无法读取，请选择工作室下载的 JSON。'):error}
   const load=()=>{applyDraft(backup);persistDraft({photos:true,music:true});status.textContent='草稿已打开，可以继续编辑。';};
   if(hasEdits())askConfirmation('打开这份草稿会替换工作室当前的内容和雪景设置。','替换并打开草稿',load,uploadDraft);
   else load();
  }catch(error){status.textContent=error.message}
  finally{busy=false;syncControls()}
 };
 clearDraft.onclick=()=>askConfirmation('清除会移除本机草稿，并将工作室恢复为初始内容。','清除并重置',()=>{
  applyDraft(initial);persistDraft({remove:true});status.textContent='工作室已重置。';
 },clearDraft);
 async function ingest(files,index=-1){
  if(blocked())return;const total=files.length,cap=index>=0?1:LIMIT-state.photos.length,queue=Array.from(files).slice(0,Math.max(0,cap));if(!queue.length){status.textContent='最多可放入 '+LIMIT+' 张照片。';return}
  finishConfirmation();busy=true;syncControls();let ok=0,err=0;
  try{for(const f of queue){
   status.textContent='正在处理 '+(ok+err+1)+' / '+queue.length+'…';
   try{
    const p=await encode(f);
    if(index>=0){
     if(state.photos[index]?.caption)p.caption=state.photos[index].caption;
     state.photos[index]=p;
    }else state.photos.push(p);
    ok++;
   }catch{err++}
  }}
  finally{busy=false;input.value=replaceInput.value='';rep=-1;if(ok)changed();else syncControls();status.textContent='已处理 '+ok+' 张。'+(err?'有 '+err+' 张无法读取，请使用 JPG、PNG 或 WebP。':'')+(total>queue.length?'超出数量限制的照片未加入。':'')}
 }
 input.onchange=()=>ingest(input.files);replaceInput.onchange=()=>ingest(replaceInput.files,rep);drop.onclick=()=>input.click();
 dialog.addEventListener('dragover',e=>{if(e.dataTransfer?.types?.includes('Files')){e.preventDefault();drop.classList.add('over')}});dialog.addEventListener('dragleave',()=>drop.classList.remove('over'));dialog.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('over');if(e.dataTransfer?.files?.length)ingest(e.dataTransfer.files)});
 function flushStudioEdits(){flushPhotoEdits();flushAppearanceEdit();}
 function closeStudio(){closeGuide();dialog.close();}
 open.onclick=()=>{if(!dialog.open){closeGuide();dialog.showModal();}if(!baseBytes)measure()};close.onclick=closeStudio;
 preview.onclick=()=>{flushStudioEdits();closeStudio();onPreview()};
 dialog.addEventListener('close',()=>{if(!dialog.open)closeGuide();flushStudioEdits();});
 save.onclick=async()=>{
  if(blocked()||backgroundPending||musicPending()||sharing)return;
  finishConfirmation();flushStudioEdits();busy=true;syncControls();status.textContent='正在封装独立文件…';
  try{
   if(!buildHTML)throw Error();
   const bytes=await buildHTML(payload());if(!bytes)throw Error();if(disposed)return;
   const file=new File([bytes],GIFT_FILENAME,{type:'text/html'}),url=URL.createObjectURL(file);
   clearGift();giftFile=file;giftURL=url;downloadHTML.href=url;exportChoices.hidden=false;
   if(global.matchMedia?.('(pointer: coarse)').matches!==true)downloadHTML.click();
   status.textContent='已生成 '+(file.size/1048576).toFixed(2)+' MB 的离线 HTML。';
  }catch{status.textContent='文件生成失败，请在完整的单文件创作版中重试。'}
  finally{busy=false;syncControls()}
 };
 countPhotoBytes();paintLetterBackground();paintMusic();paint();if(database)void restoreDraft();
 return {getData,reportMusicError,open:()=>open.click(),close:closeStudio,dispose:()=>{disposed=true;stopPhotoEditTimer();stopAppearanceTimer();cancelBackgroundUpload();Object.values(musicControls).forEach(cancelMusicUpload);clearGift();database?.then(db=>db.close(),()=>{});dialog.remove();style.remove();if(!opener)open.remove()}};
}
global.WinterPersonalize=Object.freeze({init,normalize,safeJSON,encode,LIMIT});
})(globalThis);
