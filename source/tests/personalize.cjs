/* Unit integration without a browser socket; actual canvas codec with simulated UI file inputs. */
'use strict';
const assert=require('node:assert/strict'), {createCanvas,loadImage}=require('@napi-rs/canvas');
class El{
 constructor(tag){this.tag=tag;this.children=[];this.listeners={};this.attrs={};this.classList={add(){},remove(){}};this.style={setProperty(){}};this.scrollTop=0}
 append(...c){c.forEach(x=>{this.children.push(x);x.parent=this})}remove(){this.parent?.children.splice(this.parent.children.indexOf(this),1)}
 replaceChildren(){this.children=[]}setAttribute(k,v){this.attrs[k]=v}removeAttribute(k){delete this.attrs[k];delete this[k]}addEventListener(k,fn){this.listeners[k]=fn}
 click(){if(!this.disabled)return this.onclick?.()}showModal(){this.open=true}close(){this.open=false}
 focus(){doc.activeElement=this}getBoundingClientRect(){return {top:0,height:32,bottom:32}}
 walk(test){if(test(this))return this;for(const c of this.children){const r=c.walk(test);if(r)return r}}
}
const doc=global.document={head:new El('head'),body:new El('body'),createElement(t){return t==='canvas'?createCanvas(1,1):t==='a'?Object.assign(new El(t),{onclick(){downloadName=this.download;}}):new El(t)},getElementById(id){return this.body.walk(x=>x.id===id)}};
global.createImageBitmap=async f=>loadImage(Buffer.from(await f.arrayBuffer()));require('../dist/personalize.js');
global.FileReader=class{
 readAsDataURL(file){file.arrayBuffer().then(bytes=>{
  this.result='data:'+file.type+';base64,'+Buffer.from(bytes).toString('base64');this.onload();
 },()=>this.onerror());}
};
let photos,letter,style,music,html,blob,downloadName;const W=WinterPersonalize, buildHTML=json=>'<!doctype html><script id="wish-data" type="application/json">'+json+'</script>';
const find=fn=>doc.body.walk(fn),cl=c=>find(n=>n.className===c),ar=s=>find(n=>n.attrs['aria-label']===s);
const defaultStyle={blueHue:200,pinkHue:333,saturation:100,glowBrightness:100};
function file(name,w,h,type='image/png'){let c=createCanvas(w,h);return new File([c.toBuffer(type)],name,{type})}
const wav=Buffer.alloc(46);
wav.write('RIFF',0);wav.writeUInt32LE(38,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);
wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);
wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(2,40);
(async()=>{
 let appearanceChanges=0;
 const open=W.init({onPhotos:p=>photos=p,onLetter:l=>letter=l,onStyle:s=>{style=s;appearanceChanges++;},onMusic:m=>music=m,buildHTML});open.open();assert.equal(doc.getElementById('wish-studio').open,true);assert.equal(music,null);
 const guide=id=>doc.getElementById('wish-guide'+(id?'-'+id:''));
 const assertGuide=(step,target)=>{
  assert(!guide().hidden);assert.equal(guide().attrs['data-step'],step);
  assert.equal(find(n=>n.attrs['data-guide-target'])?.id,target);
 };
 const assertGuideClosed=()=>{
  assert(guide().hidden);assert.equal(guide('start').attrs['aria-expanded'],'false');
  assert.equal(find(n=>n.attrs['data-guide-target']),undefined);
 };
 const studioDialog=doc.getElementById('wish-studio'),initialTarget=doc.getElementById('wish-photo-upload');
 guide().getBoundingClientRect=()=>({top:26,height:32,bottom:58});
 initialTarget.getBoundingClientRect=()=>({top:160-studioDialog.scrollTop});
 assertGuideClosed();guide('start').click();assertGuide('photos','wish-photo-upload');assert(guide('prev').disabled);
 assert.equal(initialTarget.getBoundingClientRect().top,guide().getBoundingClientRect().bottom+8);
 delete guide().getBoundingClientRect;delete initialTarget.getBoundingClientRect;
 guide('next').click();assertGuide('photo-details','wish-photo-upload');
 guide('control').click();assert.equal(doc.activeElement.id,'wish-photo-upload');
 assert.deepEqual(style,defaultStyle);
 const hue1=doc.getElementById('wish-blue-hue'),hue2=doc.getElementById('wish-pink-hue'),saturation=doc.getElementById('wish-saturation');
 assert([hue1,hue2,saturation].every(field=>field.type==='range'&&field.min==='0'&&field.step==='1'));
 assert.deepEqual([hue1.max,hue2.max,saturation.max],['360','360','200']);
 const getPreset=name=>doc.getElementById('wish-preset-'+name);
 assert.equal(getPreset('pink-blue').attrs['aria-pressed'],'true');
 hue1.value='360';hue1.listeners.input();assert.equal(hue1.attrs['aria-valuetext'],'黑色');
 assert.equal(style.blueHue,360);assert.equal(style.pinkHue,333,'the two hues are independent');
 hue2.value='32';hue2.listeners.input();saturation.value='127';saturation.listeners.input();
 const brightness=doc.getElementById('wish-glow-brightness');assert.equal(brightness.tag,'select');
 assert.deepEqual(brightness.children.map(option=>option.value),['45','100','130','160']);
 brightness.value='130';brightness.listeners.change();
 assert.deepEqual(style,{blueHue:360,pinkHue:32,saturation:127,glowBrightness:130});
 const presets=[['pink-blue','粉蓝雪夜',[200,333,100]],['black-red','绯红黑夜',[360,0,175]],['silver','银霜月色',[200,333,0]],
  ['black','午夜墨黑',[360,360,100]],['red-gold','红金烛光',[0,42,165]],['aurora','极光青紫',[165,266,155]],['berry-rose','莓紫暮色',[336,284,150]],
  ['evergreen','松林暖金',[150,42,140]],['amber-ice','琥珀冰蓝',[31,206,155]]];
 for(const [id,label,[blueHue,pinkHue,saturationValue]] of presets){
  const button=getPreset(id),before=appearanceChanges;
  assert.equal(button.children[1].textContent,label);button.click();
  assert.deepEqual(style,{blueHue,pinkHue,saturation:saturationValue,glowBrightness:130});
  assert.equal(appearanceChanges,before+1,'preset applies three values at once');
  assert.deepEqual([hue1.value,hue2.value,saturation.value],[blueHue,pinkHue,saturationValue].map(String));
  assert.deepEqual(presets.filter(([key])=>getPreset(key).attrs['aria-pressed']==='true').map(([key])=>key),[id]);
  button.click();assert.equal(appearanceChanges,before+1);
 }
 assert.match(getPreset('silver').children[0].style.background,/#bdc1c4/);
 assert.match(getPreset('black').children[0].style.background,/#171619/);
 saturation.value='200';saturation.listeners.input();assert.equal(style.saturation,200);
 assert(presets.every(([key])=>getPreset(key).attrs['aria-pressed']==='false'));
 const chosenStyle={blueHue:0,pinkHue:42,saturation:165,glowBrightness:130};
 getPreset('red-gold').click();assert.deepEqual(style,chosenStyle);
 assert.deepEqual(W.normalize({style:{blueHue:-15,pinkHue:360.8,saturation:72.6,glowBrightness:123}}).style,{blueHue:0,pinkHue:360,saturation:73,glowBrightness:130});
 assert.equal(W.normalize({style:{saturation:240.5}}).style.saturation,200);
 assert.deepEqual(W.normalize({style:{blueHue:Infinity,pinkHue:null,saturation:NaN,glowBrightness:'45'}}).style,defaultStyle);
 const upload=find(n=>n.type==='file'&&n.multiple);upload.files=[file('first.png',2032,508),file('second.webp',7,16,'image/webp')];await upload.onchange();assert.deepEqual(photos.map(p=>[p.w,p.h]),[[1600,400],[7,16]]);
 assertGuide('photo-details','wish-photo-list');guide('control').click();assert.equal(doc.activeElement.id,'wish-photo-name-0');
 const beforeGuideNavigation=open.getData();
 for(const [step,target] of [['appearance','wish-appearance'],['letter','wish-letter-fields'],['background','wish-letter-background-panel'],
  ['music','wish-music-panel'],['export','wish-export-panel'],['drafts','wish-draft-tools']]){guide('next').click();assertGuide(step,target);}
 assert.equal(guide('next').textContent,'完成');guide('prev').click();assertGuide('export','wish-export-panel');
 guide('next').click();guide('next').click();assertGuideClosed();assert.deepEqual(open.getData(),beforeGuideNavigation);
 guide('start').click();let prevented=false;doc.getElementById('wish-studio').listeners.cancel({preventDefault(){prevented=true;}});
 assert(prevented);assertGuideClosed();assert(doc.getElementById('wish-studio').open);
 guide('start').click();guide('close').click();assertGuideClosed();
 guide('start').click();open.close();open.open();assertGuideClosed();
 const name=doc.getElementById('wish-photo-name-1');
 assert.equal(name.value,'second');assert.equal(name.maxLength,140);
 name.value='first';name.listeners.input();
 assert.deepEqual(open.getData().photos.map(photo=>photo.name),['first','first']);
 assert.equal(doc.getElementById('wish-photo-name-1'),name,'renaming keeps the existing input mounted');
 assert.equal(photos[1].name,'second','the preview update waits for the photo edit to settle');
 const caption=doc.getElementById('wish-photo-caption-1'),wish='愿雪后的晴光，留在这一帧。 </script> &';
 assert.equal(caption.attrs['aria-label'],'相框文字：first');
 caption.value=wish;caption.listeners.input();caption.listeners.change();
 assert.equal(photos[1].name,'first');assert.equal(photos[1].caption,wish);assert.equal(photos[0].caption,undefined);
 name.value='   ';name.listeners.input();name.listeners.change();assert.equal(name.value,'冬日照片');
 name.value='  等雪  ';name.listeners.input();name.listeners.change();assert.equal(name.value,'等雪');
 ar('上移：等雪').click();assert.equal(photos[0].name,'等雪');assert.equal(photos[0].caption,wish);
 assert.equal(doc.getElementById('wish-photo-name-0').value,'等雪');
 ar('替换：等雪').click();const replacement=find(n=>n.type==='file'&&!n.multiple);replacement.files=[file('新雪.jpg',150,260,'image/jpeg')];await replacement.onchange();assert.equal(photos.length,2);assert.equal(photos[0].name,'新雪');assert.equal(photos[0].caption,wish);
 const finalName='窗边的雪 </script> &',renamed=doc.getElementById('wish-photo-name-0');
 renamed.value=finalName;renamed.listeners.input();
 let field=doc.getElementById('wish-body');field.value='雪</script><script>alert(1)</script> & $& \u2028\n';field.listeners.input();assert.equal(letter.body,field.value);
 const backgroundInput=doc.getElementById('wish-letter-background'),thumbnail=doc.getElementById('wish-letter-background-preview');
 assert.equal(backgroundInput.multiple,undefined);
 assert(thumbnail.hidden);
 backgroundInput.files=[file('信纸.png',2000,800)];await backgroundInput.onchange();
 const background=letter.background,backgroundImage=await loadImage(background);
 assert.match(background,/^data:image\/jpeg;base64,/);
 assert.deepEqual([backgroundImage.width,backgroundImage.height],[1600,640]);
 assert.equal(open.getData().photos.length,2,'letter paper has its own photo slot');
 assert.equal(thumbnail.src,background);assert(!thumbnail.hidden);
 const backgroundSize=new Blob([buildHTML(W.safeJSON({...open.getData(),mode:'share'}))]).size;
 assert(find(n=>n.textContent?.startsWith('分享文件预计')).textContent.includes((backgroundSize/1048576).toFixed(2)+' MB'));
 backgroundInput.files=[new File(['<svg/>'],'无效.svg',{type:'image/svg+xml'})];await backgroundInput.onchange();
 assert.equal(open.getData().letter.background,background,'a rejected upload preserves current letter paper');
 const backgroundHeader=background.replace('image/jpeg','image/png');
 for(const invalid of ['https://example.invalid/photo.jpg','data:image/svg+xml;base64,PHN2Zy8+','data:image/jpeg;base64,AAAA',backgroundHeader]){
  assert.equal(W.normalize({letter:{background:invalid}}).letter.background,undefined);
 }
 for(const mimeType of ['image/png','image/webp']){
  const data='data:'+mimeType+';base64,'+Buffer.from(await file('valid',8,10,mimeType).arrayBuffer()).toString('base64');
  assert.equal(W.normalize({letter:{background:data}}).letter.background,data);
 }
 const musicInput=doc.getElementById('wish-music'),musicStatus=doc.getElementById('wish-music-status');
 musicInput.files=[new File([wav],'冬日轻响.wav',{type:'audio/x-wav'})];await musicInput.onchange();
 const sceneMusic={name:'冬日轻响.wav',src:'data:audio/wav;base64,'+wav.toString('base64')};
 assert.deepEqual(music,{scene:sceneMusic});assert.equal(doc.getElementById('wish-music-name').textContent,sceneMusic.name);
 const otherWav=Buffer.from(wav);otherWav.writeUInt16LE(256,44);
 const letterMusic={name:'来信轻响.wav',src:'data:audio/wav;base64,'+otherWav.toString('base64')};
 const letterMusicInput=doc.getElementById('wish-letter-music');
 letterMusicInput.files=[new File([otherWav],letterMusic.name)];await letterMusicInput.onchange();
 const selectedMusic={scene:sceneMusic,letter:letterMusic};assert.deepEqual(music,selectedMusic);
 assert.equal(open.getData().photos.length,2);assert.equal(open.getData().letter.background,background);
 const estimatedSize=new Blob([buildHTML(W.safeJSON({...open.getData(),mode:'share'}))]).size;
 assert(find(n=>n.textContent?.startsWith('分享文件预计')).textContent.includes((estimatedSize/1048576).toFixed(2)+' MB'));
 musicInput.files=[{name:'太大.wav',type:'audio/wav',size:20*1024*1024+1}];await musicInput.onchange();
 assert.match(musicStatus.textContent,/20 MB/);assert.deepEqual(music,selectedMusic);
 assert.equal(W.normalize({music:{scene:{name:'错误',src:sceneMusic.src.replace('audio/wav','audio/mp4')}}}).music,undefined);
 assert.equal(W.normalize({music:{letter:{name:'链接',src:'https://example.invalid/music.mp3'}}}).music,undefined);
 const beforeError=musicStatus.textContent;open.reportMusicError(letterMusic,'scene');assert.equal(musicStatus.textContent,beforeError);
 open.reportMusicError(sceneMusic,'scene');assert.match(musicStatus.textContent,/无法播放/);
 assert.doesNotMatch(doc.getElementById('wish-letter-music-status').textContent,/无法播放/);
 const timers=global.setTimeout;global.setTimeout=()=>{};URL.createObjectURL=b=>{blob=b;return 'blob:download'};
 find(n=>n.textContent==='下载草稿').click();assert.equal(downloadName,'A_Winter_Wish_Draft.json');
 const draft=JSON.parse(await blob.text());assert.deepEqual(draft.style,chosenStyle);assert.equal(draft.letter.background,background);
 assert.deepEqual(draft.music,selectedMusic);
 const downloadHTML=doc.getElementById('wish-share-download'),shareButton=doc.getElementById('wish-share-file');
 assert(downloadHTML.parent.hidden);await cl('save').click();assert.equal(downloadName,'A_Winter_Wish_Gift.html');
 assert(!downloadHTML.parent.hidden);assert.equal(downloadHTML.href,'blob:download');
 global.matchMedia=()=>({matches:true});downloadName=undefined;await cl('save').click();delete global.matchMedia;
 assert.equal(downloadName,undefined,'touch devices present a choice before downloading');
 assert.equal(blob.type,'text/html');assert(blob instanceof File);
 let checked,shared;global.navigator.canShare=data=>{checked=data;return true};global.navigator.share=async data=>{shared=data};
 await shareButton.click();assert.deepEqual(checked,shared);assert.deepEqual(shared,{files:[blob]});assert.equal(shared.files[0],blob);
 global.navigator.canShare=()=>false;await shareButton.click();assert.match(cl('status').textContent,/不支持直接分享/);
 global.navigator.canShare=()=>true;global.navigator.share=async()=>{throw Object.assign(Error('cancelled'),{name:'AbortError'})};
 await shareButton.click();assert.match(cl('status').textContent,/取消分享/);assert(!downloadHTML.parent.hidden);
 delete global.navigator.canShare;delete global.navigator.share;
 downloadHTML.click();assert.equal(downloadName,'A_Winter_Wish_Gift.html');
 html=await blob.text();assert.equal(html.split('</script>').length,2);let j=html.slice(html.indexOf('>','<!doctype html>'.length)+1,html.lastIndexOf('</script>'));let d=JSON.parse(j);assert.equal(d.mode,'share');assert.equal(d.letter.body,field.value);assert.equal(d.photos[0].caption,wish);assert.equal(d.photos[0].name,finalName);
 assert.deepEqual(d.style,chosenStyle);assert.equal(d.letter.background,background);assert.deepEqual(d.music,selectedMusic);
 open.dispose();global.setTimeout=timers;const count=doc.body.children.length;const share=W.init({data:d,onPhotos:p=>photos=p,onLetter:l=>letter=l,onStyle:s=>style=s,onMusic:m=>music=m});assert.equal(doc.body.children.length,count);assert.equal(photos.length,2);assert.deepEqual([photos[0].name,photos[0].w,photos[0].h],[finalName,150,260]);const im=await loadImage(photos[0].src);assert.equal(im.height,260);assert.deepEqual(music,selectedMusic);
 assert.deepEqual(style,chosenStyle);assert.equal(doc.getElementById('wish-blue-hue'),undefined);
 assert.equal(letter.background,background);assert.equal(doc.getElementById('wish-letter-background'),undefined);
 assert.ok(!share.open);assert.equal(photos[0].caption,wish);assert.equal(W.normalize({photos:[{src:'blob:foo'}]}).photos.length,0);
 assert.equal(W.normalize({photos:[{...d.photos[0],caption:'雪'.repeat(100)}]}).photos[0].caption.length,64);
 let w=W.init({data:{photos:d.photos},onPhotos:p=>photos=p});ar('删除：'+finalName).click();ar('删除：first').click();assert.equal(photos.length,0);w.dispose();
 const restored=W.init({onStyle:s=>style=s,onLetter:l=>letter=l,onMusic:m=>music=m});
 const restoredInput=doc.getElementById('wish-draft-file');restoredInput.files=[new File([JSON.stringify(draft)],'draft.json',{type:'application/json'})];await restoredInput.onchange();
 assert.deepEqual(style,chosenStyle);assert.equal(doc.getElementById('wish-glow-brightness').value,'130');
 assert.equal(getPreset('red-gold').attrs['aria-pressed'],'true');
 assert.equal(letter.background,background);assert.equal(doc.getElementById('wish-letter-background-preview').src,background);
 assert.deepEqual(music,selectedMusic);doc.getElementById('wish-music-remove').click();
 assert.deepEqual(music,{letter:letterMusic});assert.equal(letter.background,background);
 doc.getElementById('wish-letter-music-remove').click();assert.equal(music,null);
 doc.getElementById('wish-letter-background-remove').click();
 assert.equal(letter.background,undefined);assert(doc.getElementById('wish-letter-background-preview').hidden);
 const createBitmap=global.createImageBitmap;
 let releaseDecode;const stalled=new Promise(resolve=>{releaseDecode=resolve});
 global.createImageBitmap=async source=>{await stalled;return createBitmap(source);};
 const pendingInput=doc.getElementById('wish-letter-background');
 pendingInput.files=[file('later.png',8,10)];const pendingUpload=pendingInput.onchange();
 assert(cl('save').disabled,'sharing waits while the photo is being processed');
 find(n=>n.textContent==='清除草稿').click();find(n=>n.textContent==='清除并重置').click();
 releaseDecode();await pendingUpload;global.createImageBitmap=createBitmap;
 assert.equal(letter.background,undefined,'a slow upload cannot overwrite a reset draft');
 assert.deepEqual(style,defaultStyle);assert.equal(doc.getElementById('wish-blue-hue').value,'200');restored.dispose();
 const backup=W.init({onPhotos:p=>photos=p,onStyle:s=>style=s,onLetter:l=>letter=l});
 const legacy={format:'A Winter Wish Draft',version:1,mode:'creator',photos:[{...d.photos[1],name:'  '}],letter:{...d.letter}};
 delete legacy.letter.background;
 const draftInput=doc.getElementById('wish-draft-file');
 draftInput.files=[new File([JSON.stringify(legacy)],'legacy.json',{type:'application/json'})];await draftInput.onchange();
 assert.deepEqual(photos.map(photo=>photo.name),['冬日照片'],'old drafts with a whitespace-only basename still open');
 assert.deepEqual(style,defaultStyle,'old drafts keep the existing appearance');
 assert.equal(letter.background,undefined,'old drafts use the built-in letter paper');
 backup.dispose();
 console.log('PASS nine presets, opt-in guide and real targets, music/letter media, draft round-trip, and exact standalone HTML download / native share file.');
})().catch(e=>{console.error(e);process.exitCode=1});
