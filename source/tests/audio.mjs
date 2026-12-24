import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {makeWishAudio,wishSleighDynamics} from '../dist/audio.js';
import {wishAudioMedia} from '../dist/audio-recordings.js';

const score=Buffer.from(wishAudioMedia.music,"base64");assert.equal(createHash("sha256").update(score).digest("hex"),"4e999469f3e5146ace9fe8c88c6e3266ff5c2dd31eca22d8a0e14893eb1798ea");
assert.equal(wishAudioMedia.credits.at(-1).author,'az_studio');
assert.equal(wishAudioMedia.credits.at(-1).license,'Pixabay Content License');
assert.match(wishAudioMedia.credits.at(-1).changes,/Content ID registered/);
assert.deepEqual(wishAudioMedia.credits.slice(0,3).map(c=>[c.author,c.license]),[['The Midnite Wolf','CC0 1.0'],['Nox_Sound','CC0 1.0'],['Percy Duke','CC BY 3.0']]);
for(const [key,sha] of Object.entries({
 bells:'6ecb7690f6e221aa21f575dd1768b72797f313e97d3820024112867dfe6c1107',
 slide:'8bbcc417ff648af8390f039e50ec3cbf38a654901ddd5fbbb3b26d8aceb2d099',
 drift:'d027eeb318e11a2c00ba9adcf0100a609e60e9fd476d077007a3d9f44de24e5e'
}))assert.equal(createHash('sha256').update(Buffer.from(wishAudioMedia[key],'base64')).digest('hex'),sha,key+' foley must remain byte-identical');
const snowPayloads=['slide','drift'].map(k=>Buffer.from(wishAudioMedia[k],'base64'));
assert(snowPayloads.every(x=>x.length>24000&&x.length<52000));
const payload=Buffer.from(wishAudioMedia.bells,'base64');assert(payload.length>55000&&payload.length<65000);
class Param{value=0;events=[];cancelAndHoldAtTime(){}setTargetAtTime(v,t,d){this.events.push({v,t,d});}setValueAtTime(v){this.value=v;}}
class FakeContext{
 state='suspended';currentTime=0;nodes=[];sources=[];decodes=[];destination={};
 node(kind){const v={kind,connect(){},disconnect(){}};this.nodes.push(v);return v;}
 createGain(){return Object.assign(this.node('gain'),{gain:new Param()});}
 createBuffer(){throw Error('synthesized audio must not be used');}
 createWaveShaper(){return this.node('peak-guard');}
 createBiquadFilter(){return Object.assign(this.node('eq'),{frequency:new Param(),gain:new Param()});}
 createStereoPanner(){return Object.assign(this.node('pan'),{pan:new Param()});}
 decodeAudioData(ab,ok){this.decodes.push(Buffer.from(ab));const b={duration:9.85};ok(b);return Promise.resolve(b);}
 createBufferSource(){
  const o=Object.assign(this.node('bufferSource'),{starts:[],stops:[],start(t,offset=0){this.starts.push({t,offset});},stop(t){this.stops.push(t);}});this.sources.push(o);return o;
 }
 resume(){this.state='running';return Promise.resolve();}
 suspend(){this.state='suspended';return Promise.resolve();}
 close(){this.state='closed';return Promise.resolve();}
}
const ctx=new FakeContext();let init=0;
const audio=makeWishAudio({ctxFactory:()=>{init++;return ctx;}});
audio.update({phase:'intro'});assert.equal(init,0);
audio.setMuted(true);assert.equal(await audio.unlock(),false);assert.equal(init,0);
audio.setMuted(false);assert.equal(await audio.unlock(),true);assert.equal(init,1);assert.deepEqual(ctx.decodes,[score,payload,...snowPayloads,Buffer.from(wishAudioMedia.letterMusic,'base64')]);
const guard=ctx.nodes.find(n=>n.kind==='peak-guard');
assert.equal(guard.oversample,'2x');
assert.equal(guard.curve[1536],.5,'typical music amplitude is unaltered');
assert(guard.curve[2048]<.94,'guard only catches peak pileups');
for(const phase of ['intro','tree','snow','letter'])audio.update({phase,flightProgress:.7});
assert.equal(ctx.sources.length,1,'only music begins outside flight');
assert.equal(ctx.sources.shift().loop,true,'recorded music loops after unlock');
const fly=(p,time)=>{ctx.currentTime=time;audio.update({phase:'flight',flightProgress:p,pan:p*2-1,depth:15-p*9});};
fly(-.169,0);
assert.equal(ctx.sources[0].starts[0].offset,2.27,'travel bells cue starts from the strong recorded double-jingle while sleigh is off-axis left');
assert(ctx.sources[0].loopEnd<7.1,'trim the quiet tail of the ring asset during slow flight');
assert.equal(ctx.sources[1].starts[0].offset,.64,'use the salient pickup of the independent continuous snow glide');
const far=wishSleighDynamics(-.13,-1,17);
assert(far.bell>.70&&far.pan<-.9&&far.glide>.19&&far.drift===0,'left edge hears stronger harness jingle distinct from snow');
for(let i=0;i<60;i++)fly(i/100,.06+i*.045);
assert.equal(ctx.sources.length,2,'arrival bells and runner glide, no scrape before visible runner throw');
assert(ctx.sources.every(x=>x.loop));
fly(.604,2.75);assert.equal(ctx.sources.length,2);
fly(.605,2.76);assert.equal(ctx.sources.length,3,'separate scrape begins exactly when runner throws snow');
assert.equal(ctx.sources[2].loop,false,'the drift scrape is a one-shot, never repeated in a flight');
for(let i=61;i<100;i++)fly(i/100,2.77+(i-61)*.045);
assert.equal(ctx.sources.length,4,'two arrival sources, one drift and one transition-only score');
const eq=ctx.nodes.find(o=>o.kind==='eq');
assert.equal(eq.type,'highshelf');assert.equal(eq.frequency.value,1550);
assert(eq.gain.events.some(x=>x.v>7.4)&&eq.gain.events.some(x=>x.v<.004),'arrival presence backs off before foreground');
const pan=ctx.nodes.find(o=>o.kind==='pan').pan.events;
assert(pan.some(x=>x.v<-.65)&&pan.some(x=>x.v>.64));
assert(ctx.sources.slice(0,3).every(x=>x.stops.length===1),'every sleigh sound fades/stops on exit');
const musicGain=ctx.nodes.filter(o=>o.kind==='gain')[1].gain;
assert(musicGain.events.some(({v})=>v<.365)&&musicGain.events.some(({v})=>v===0),'background score ducks only ~2 dB');
assert(Math.abs(musicGain.events.at(-1).v)<.004,'first score fades out across drift');
const exit=ctx.currentTime;
fly(.5,exit+.03);assert.equal(ctx.sources.length,4,'no quick replay overlap while previous pass fades');
fly(.5,exit+.16);assert.equal(ctx.sources.length,6);
audio.setMuted(true);assert(ctx.sources.slice(4).every(x=>x.stops.length===1));
await new Promise(r=>setTimeout(r,152));assert.equal(ctx.state,'suspended');
audio.setHidden(true);audio.setHidden(false);assert.equal(ctx.state,'suspended');
audio.setMuted(false);assert.equal(ctx.state,'running');
assert.equal(audio.jingleTree,undefined,'rejected ornament synth is not in the public audio API');
audio.update({phase:'tree'});ctx.currentTime+=.3;assert.equal(ctx.sources.length,6,'tree adds no sound source');
audio.dispose();assert.equal(ctx.state,'closed');
console.log('PASS exact offline bells/glide/drift MP3 playback, opt-in, spatial pan, no non-flight playback, exit and replay release, muted/hidden gating');

class FakeMedia{
 paused=true;ended=false;volume=1;currentTime=0;plays=0;loads=0;playedSources=[];
 set src(value){this.source=value;this.paused=true;this.ended=false;this.currentTime=0;this.error=null;}
 get src(){return this.source;}
 play(){
  this.plays++;this.playedSources.push(this.src);
  if(this.blocked||this.permission&&!this.permission())return Promise.reject(Object.assign(new Error('Gesture needed'),{name:'NotAllowedError'}));
  if(this.defer?.())return new Promise((_,reject)=>{this.rejectPlay=reject;});
  this.paused=false;return Promise.resolve();
 }
 pause(){this.paused=true;}
 end(){this.paused=this.ended=true;this.onended?.();}
 removeAttribute(name){assert.equal(name,'src');this.src='';}
 load(){this.loads++;}
}
const customSongs=[{name:'Snow',src:'data:audio/mpeg;base64,SUQz'},{name:'Star',src:'data:audio/wav;base64,UklGRg=='}];
function customAudio(configure){
 const ctx=new FakeContext(),media=[],errors=[];
 const player=makeWishAudio({ctxFactory:()=>ctx,onMusicError:(track,slot)=>errors.push({track,slot}),mediaFactory:()=>{
  const node=new FakeMedia();configure?.(node,media.length);media.push(node);return node;
 }});
 return {ctx,media,errors,player};
}
{
 const {ctx,media,player}=customAudio();
 player.setMusic({scene:customSongs[0]});player.update({phase:'intro'});player.setHidden(true);player.setHidden(false);
 assert.equal(media.length,0,'choosing music or changing visibility does not unlock sound');
 assert.equal(ctx.sources.length,0);
 assert.equal(await player.unlock(),true);
 const track=media[0];assert.equal(track.src,customSongs[0].src);assert.equal(track.loop,true);assert.equal(track.plays,1);
 assert.equal(ctx.sources.length,0,'selected music excludes the built-in album');
 track.currentTime=21;player.setMuted(true);assert.ok(track.paused);assert.equal(player.isRunning(),false);
 player.setMuted(false);assert.ok(!track.paused);assert.equal(track.currentTime,21);
 player.setHidden(true);assert.ok(track.paused);player.setHidden(false);assert.ok(!track.paused);
 player.setMusic({scene:{name:'Renamed',src:customSongs[0].src}});assert.equal(media.length,1);assert.equal(track.currentTime,21);
 player.update({phase:'flight',flightProgress:.61});
 assert.deepEqual(ctx.sources.map(source=>source.starts[0].offset),[2.27,.64,0],'custom score still gets all three sleigh effects');
 player.update({phase:'flight',flightProgress:.9});player.update({phase:'snow'});player.update({phase:'letter'});
 assert.equal(ctx.sources.length,4,'a custom scene loop leaves the default reading cue intact');
 assert.ok(track.paused);assert.equal(ctx.sources[3].loop,false);
 ctx.sources[3].onended();ctx.currentTime=.71;player.update({phase:'letter'});assert.ok(track.paused);
 ctx.currentTime=.74;player.update({phase:'letter'});assert.ok(!track.paused);assert.equal(track.currentTime,0);
 player.dispose();assert.ok(track.paused);assert.equal(track.src,'');assert.equal(track.loads,1);
}
{
 let gesture=false;
 const {ctx,media,player}=customAudio(node=>{let authorized=false;node.permission=()=>authorized||Boolean(authorized=gesture);});
 player.setMusic({letter:customSongs[1]});assert.equal(media.length,0);
 gesture=true;const unlocked=player.unlock();gesture=false;assert.equal(await unlocked,true);
 assert.equal(ctx.sources.length,1,'only letter replacement leaves the authored scene loop active');
 const track=media[0];const silent=Buffer.from(track.src.split(',')[1],'base64');
 assert.equal(silent.toString('ascii',0,4),'RIFF');assert.equal(silent.length,silent.readUInt32LE(4)+8);
 assert.ok(silent.subarray(44).every(byte=>byte===0),'priming cannot overlap audibly with the scene loop');
 player.update({phase:'flight',flightProgress:.855});assert.notEqual(track.src,customSongs[1].src);
 player.update({phase:'flight',flightProgress:.856});assert.equal(track.src,customSongs[1].src);assert.equal(track.loop,false);
 assert.equal(ctx.sources[0].stops.length,1);assert.equal(media.length,1,'the timed turn reuses the authorized element');
 assert.equal(await player.unlock(),true);assert.equal(ctx.sources.length,3,'only sleigh travel nodes supplement the letter track');
 track.end();ctx.currentTime=.74;player.update({phase:'letter'});
 assert.equal(ctx.sources.length,4);assert.equal(ctx.sources[3].loop,true, 'custom letter ending restores the authored scene loop');
 player.dispose();
}
{
 const {ctx,media,errors,player}=customAudio(node=>{node.blocked=true;});
 player.setMusic({scene:customSongs[0],letter:customSongs[1]});assert.equal(await player.unlock(),false);assert.equal(player.isRunning(),false);
 assert.deepEqual(errors,[],'a blocked autoplay may be retried');
 media[0].blocked=false;assert.equal(await player.unlock(),true);
 player.update({phase:'flight',flightProgress:.63});assert.equal(ctx.sources.length,3);
 player.update({phase:'flight',flightProgress:.88});assert.equal(media[0].src,customSongs[1].src);assert.equal(media[0].loop,false);
 assert.equal(media.length,1);player.update({phase:'letter'});
 media[0].error={code:3};media[0].onerror();assert.deepEqual(errors,[{track:customSongs[1],slot:'letter'}]);
 assert.equal(ctx.sources.length,3,'rejected letter does not overlap its default score');
 ctx.currentTime=.8;player.update({phase:'letter'});assert.equal(media[0].src,customSongs[0].src);assert.ok(!media[0].paused);
 player.setMusic(null);assert.equal(ctx.sources.length,4);assert.equal(ctx.sources[3].loop,true);
 player.dispose();
}
{
 const {ctx,media,errors,player}=customAudio();
 player.setMusic({scene:customSongs[0]});assert.equal(await player.unlock(),true);
 media[0].error={code:3};media[0].onerror();assert.deepEqual(errors,[{track:customSongs[0],slot:'scene'}]);
 assert.equal(ctx.sources.length,0,'decoder failure leaves the score silent');
 player.update({phase:'flight',flightProgress:.63});assert.equal(ctx.sources.length,3);
 player.update({phase:'tree'});player.setMusic(null);assert.equal(ctx.sources.length,4);assert.equal(ctx.sources[3].loop,true);
 player.dispose();
}
{
 const {media,errors,player}=customAudio(node=>{node.defer=()=>node.src===customSongs[0].src;});
 player.setMusic({scene:customSongs[0]});const first=player.unlock(),rejectOld=media[0].rejectPlay;
 player.setMusic({scene:customSongs[1]});assert.equal(await player.unlock(),true);
 rejectOld(Object.assign(new Error('Old source'),{name:'NotSupportedError'}));
 await first;assert.deepEqual(errors,[]);assert.equal(player.isRunning(),true);assert.equal(media.length,1);
 assert.equal(media[0].src,customSongs[1].src);
 player.dispose();
}
console.log('PASS independently replaced score sections, exclusive handoffs on one media element, opt-in/resume, preserved sleigh effects and slot-specific error recovery');
