'use strict';
(() => {
// A gentle piano-style arrangement of We Wish You a Merry Christmas, with light bells.
const button = document.getElementById('music');
const AudioEngine = window.AudioContext || window.webkitAudioContext;
let audio, master, timer, enabled = true, initialized = false;
let next = 0, origin = 0, generation = 0;
const voices = new Set();
const beat = .54;
const bars = [
 [[72,1],[72,.5],[74,.5],[72,.5],[71,.5]], [[69,1],[69,1],[69,1]],
 [[74,1],[74,.5],[76,.5],[74,.5],[72,.5]], [[71,1],[67,1],[67,1]],
 [[76,1],[76,.5],[77,.5],[76,.5],[74,.5]], [[72,1],[69,1],[67,.5],[67,.5]],
 [[69,1],[74,1],[71,1]], [[72,3]],
 [[67,1],[72,1],[72,1]], [[72,1],[71,2]],
 [[71,1],[72,1],[71,1]], [[69,1],[67,2]],
 [[74,1],[76,1],[74,1]], [[72,1],[79,1],[67,.5],[67,.5]],
 [[69,1],[74,1],[71,1]], [[72,3]]
];
const chords = [
 [48,60,64,67],[41,57,60,65],[50,57,62,65],[43,55,59,62],
 [45,57,60,64],[45,57,60,64],[43,59,62,65],[48,60,64,67],
 [48,60,64,67],[43,55,59,62],[48,60,64,67],[43,55,59,62],
 [43,55,59,62],[48,60,64,67],[43,59,62,65],[48,60,64,67]
];
const score = [{time:0,pitch:67,duration:beat,volume:.18}];
bars.forEach((notes, bar) => {
 let time = 1 + bar * 3;
 for (const [pitch, duration] of notes) {
  score.push({time:time*beat,pitch,duration:duration*beat,volume:.19});
  time += duration;
 }
 const chord = chords[bar], offset=1+bar*3;
 score.push({time:offset*beat,pitch:chord[0],duration:2.3*beat,volume:.075});
 for(let i=0;i<6;i++) {
  const pitch=chord[1+(i%3)];
  score.push({time:(offset+i*.5+.04)*beat,pitch,duration:.9*beat,volume:.032});
 }
 if(bar%4===0)score.push({time:offset*beat,pitch:notes[0][0]+12,duration:2*beat,volume:.025,bell:true});
});
score.sort((a,b)=>a.time-b.time);
const length = (1 + bars.length * 3) * beat;
function addRoom() {
 const room=audio.createConvolver(),wet=audio.createGain();
 const count=Math.ceil(audio.sampleRate*1.7);
 const impulse=audio.createBuffer(2,count,audio.sampleRate);
 for(let channel=0;channel<2;channel++){
  const samples=impulse.getChannelData(channel);
  for(let i=0;i<count;i++)samples[i]=(Math.random()*2-1)*Math.exp(-i/(audio.sampleRate*.24))*.35;
 }
 room.buffer=impulse;wet.gain.value=.18;master.connect(room);room.connect(wet);wet.connect(audio.destination);
}
function paint() {
 button.hidden = !initialized;
 button.setAttribute('aria-pressed', String(enabled));
 button.textContent = enabled ? '♫ 音乐开' : '♫ 音乐关';
 button.setAttribute('aria-label', enabled ? '关闭背景音乐' : '开启背景音乐');
 button.dataset.audioState = audio ? audio.state : 'unavailable';
 button.title = 'We Wish You a Merry Christmas · 轻柔钢琴与铃声';
}
function clearVoices() {
 for (const oscillator of voices) {try {oscillator.stop();} catch {}}
 voices.clear();
}
function note(event, when) {
 const frequency = 440 * 2 ** ((event.pitch - 69) / 12);
 const duration = event.bell ? 2.1 : Math.max(1.15,event.duration*1.65);
 const partials = event.bell ? [[1,1],[2.01,.12],[3.98,.025]] : [[1,1],[2.001,.28],[3.003,.09],[4.008,.025]];
 for(const [ratio,weight] of partials){
  const oscillator=audio.createOscillator(),envelope=audio.createGain();
  oscillator.type='sine';oscillator.frequency.value=frequency*ratio;
  envelope.gain.setValueAtTime(0,when);
  const peak=event.volume*weight;
  envelope.gain.linearRampToValueAtTime(peak,when+.008);
  envelope.gain.exponentialRampToValueAtTime(Math.max(.0002,peak*.26),when+.22);
  envelope.gain.exponentialRampToValueAtTime(.0001,when+duration);
  oscillator.connect(envelope);envelope.connect(master);voices.add(oscillator);
  oscillator.onended=()=>{voices.delete(oscillator);oscillator.disconnect();envelope.disconnect();};
  oscillator.start(when);oscillator.stop(when+duration+.03);
 }
}
function schedule() {
 if(!audio || audio.state!=='running')return;
 while(origin+score[next].time<audio.currentTime+.3){
  const when=origin+score[next].time;
  if(when>=audio.currentTime)note(score[next],when);
  next++;
  if(next===score.length){next=0;origin+=length;}
 }
}
async function start() {
 if(!AudioEngine)return;
 const attempt=++generation;
 try {
  if(!audio){audio=new AudioEngine();master=audio.createGain();master.gain.value=.45;master.connect(audio.destination);addRoom();audio.addEventListener('statechange',paint);}
  initialized=true;paint();
  clearInterval(timer);clearVoices();
  await audio.resume();
  if(attempt!==generation)return;
  master.gain.cancelScheduledValues(audio.currentTime);
  master.gain.setTargetAtTime(enabled?.45:0,audio.currentTime,.06);
  origin=audio.currentTime+.08;next=0;schedule();timer=setInterval(schedule,120);paint();
 }catch{button.hidden=false;button.textContent='♫ 点击播放';button.dataset.audioState='error';}
}
button.addEventListener('click',()=>{
 if(!audio||audio.state!=='running'){enabled=true;start();return;}
 enabled=!enabled;
 master.gain.cancelScheduledValues(audio.currentTime);
 master.gain.setTargetAtTime(enabled?.45:0,audio.currentTime,.06);paint();
});
document.addEventListener('visibilitychange',()=>{
 if(!audio)return;
 if(document.hidden)audio.suspend().catch(()=>{});
 else if(initialized)audio.resume().then(schedule).catch(()=>{});
});
window.christmasMusic={start};
})();
