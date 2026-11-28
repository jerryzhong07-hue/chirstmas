'use strict';
(() => {
// Original music-box waltz, synthesized locally without external audio files.
const button = document.getElementById('music');
const AudioEngine = window.AudioContext || window.webkitAudioContext;
let audio, master, timer, enabled = true, initialized = false;
let next = 0, origin = 0, generation = 0;
const voices = new Set();
const beat = .58;
const bars = [
 [[76,1],[79,.5],[81,.5],[79,1]], [[74,1],[77,1],[76,1]],
 [[72,1],[76,.5],[79,.5],[84,1]], [[83,1.5],[79,.5],[77,1]],
 [[76,.5],[79,.5],[81,1],[84,1]], [[83,1],[79,1],[76,1]],
 [[74,1],[77,.5],[79,.5],[81,1]], [[79,2],[76,1]],
 [[84,1],[88,.5],[86,.5],[84,1]], [[83,1],[79,1],[77,1]],
 [[81,1],[84,.5],[83,.5],[79,1]], [[77,1.5],[76,.5],[74,1]],
 [[76,1],[79,.5],[81,.5],[84,1]], [[83,1],[79,1],[77,1]],
 [[76,1],[74,1],[71,1]], [[72,3]]
];
const chords = [[48,55,60,64],[43,55,59,62],[45,57,60,64],[41,53,57,60],
 [48,55,60,64],[45,57,60,64],[41,53,57,60],[43,55,59,62],
 [48,55,60,64],[43,55,59,62],[45,57,60,64],[41,53,57,60],
 [48,55,60,64],[43,55,59,62],[41,53,57,60],[48,55,60,64]];
const score = [];
bars.forEach((notes, bar) => {
 let time = bar * 3;
 for (const [pitch, duration] of notes) {
  score.push({time:time*beat,pitch,duration:duration*beat,volume:.22,bell:true});
  time += duration;
 }
 const chord = chords[bar];
 score.push({time:bar*3*beat,pitch:chord[0],duration:2.5*beat,volume:.08,bell:false});
 for(let i=1;i<=2;i++)for(const pitch of chord.slice(1))
  score.push({time:(bar*3+i)*beat,pitch,duration:.8*beat,volume:.025,bell:false});
});
score.sort((a,b)=>a.time-b.time);
const length = bars.length * 3 * beat;
function paint() {
 button.hidden = !initialized;
 button.setAttribute('aria-pressed', String(enabled));
 button.textContent = enabled ? '♫ 音乐开' : '♫ 音乐关';
 button.setAttribute('aria-label', enabled ? '关闭背景音乐' : '开启背景音乐');
 button.dataset.audioState = audio ? audio.state : 'unavailable';
}
function clearVoices() {
 for (const oscillator of voices) {try {oscillator.stop();} catch {}}
 voices.clear();
}
function note(event, when) {
 const frequency = 440 * 2 ** ((event.pitch - 69) / 12);
 const duration = event.bell ? Math.max(1.5,event.duration*1.8) : event.duration;
 const partials = event.bell ? [[1,1],[2.01,.18],[3.98,.035]] : [[1,1]];
 for(const [ratio,weight] of partials){
  const oscillator=audio.createOscillator(),envelope=audio.createGain();
  oscillator.type='sine';oscillator.frequency.value=frequency*ratio;
  envelope.gain.setValueAtTime(0,when);
  envelope.gain.linearRampToValueAtTime(event.volume*weight,when+.012);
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
  if(!audio){audio=new AudioEngine();master=audio.createGain();master.gain.value=.45;master.connect(audio.destination);audio.addEventListener('statechange',paint);}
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
