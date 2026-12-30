import {makeGame} from './engine.js';
import {makeAudio} from './audio.js';
import {bowling,record,marks,count,kicks,starts} from './rules.js';

const $=s=>document.getElementById(s), hud=$('hud'),panel=$('panel'),canvas=$('track'),home=$('home');
const audio=makeAudio();
let game,stage='home',bowl,match,shots,last,muted=false,tabTime=0;
const held={},pointers=new Map(),input={};
const touch=matchMedia('(pointer:coarse),(hover:none)').matches;
function text(id,str){const el=$(id);if(el.textContent!==String(str))el.textContent=str}
function syncInput(){
  for(const key of ['left','right','gas','brake']){
    input[key]=Object.values(held).includes(key)||Array.from(pointers.values()).includes(key);
    document.querySelector('[data-key="'+key+'"]').classList.toggle('engaged',input[key])
  }
}
function clear(){
  for(let k in held)delete held[k];
  pointers.clear();syncInput()
}
function toggleMute(){
  muted=!muted;audio.unlock();audio.mute(muted);
  $('audio').querySelector('use').setAttribute('href',muted?'#muted':'#sound');
  $('audio').setAttribute('aria-label',muted?'Enable audio':'Mute audio');
  if(!muted)audio.play('click')
}
function tools(onTrack){
  $('context').querySelector('use').setAttribute('href',onTrack?'#bars':'#helpIcon');
  $('context').setAttribute('aria-label',onTrack?'Pause':'How to play');
  $('context').title=onTrack?'Pause (Esc)':'How to play'
}
function dialog(kind,eyebrow,title,copy,options){
  clear();audio.active(false);stage=kind;
  text('eyebrow',eyebrow);text('title',title);$('copy').innerHTML=copy;
  const area=$('choices');area.replaceChildren();
  for(const [title,action] of options){
    const btn=document.createElement('button');btn.textContent=title;
    btn.onclick=()=>{audio.unlock();audio.play('click');panel.close();action()};
    area.append(btn)
  }
  if(!panel.open)panel.showModal();
  area.firstChild.focus()
}
function menu(){
  panel.close();clear();stage='home';canvas.hidden=hud.hidden=true;home.hidden=false;
  audio.active(false);tools(false);$('loading').hidden=true
}
const controls=()=>touch?'Hold GAS to drive. Use the arrows to steer and BRAKE to slow down.':
  '<kbd>W</kbd> Gas &nbsp; <kbd>A</kbd><kbd>D</kbd> Steer &nbsp; <kbd>S</kbd> Brake &nbsp; <kbd>R</kbd> Reset<br>Arrow keys work too. Press Esc to pause.';
const lesson=(icon,title,content)=>'<div class="tutorial"><svg><use href="#'+icon+'"/></svg><div><b>'+title+'</b>'+content+'</div></div>';
function help(){
  dialog('help','Apex Motorpark','How to play',
    lesson('pins','Car Bowling','Aim the arrows at the pins. Once the nose crosses the yellow line, steering locks. Clear the rack in one roll for a strike or two for a spare. Play ten frames.')+
    lesson('goal','Field Goals','Drive the scoop into the blue barrel. Keep the gas down and hit near its center to send it between the posts, above the bar. Five kicks, three points each.')+
    '<p>'+controls()+'</p>',[['Back',menu]])
}
function pause(){
  if(stage==='replay'){endReplay();return}
  if(stage!=='play')return;
  const actions=[['Resume',resume]];
  if(!game.run.car.locked)actions.push(['Reset run',next]);
  actions.push(['Main menu',menu]);
  dialog('paused',bowl?'Car Bowling':'Field Goals','Paused',
    '<p>'+(bowl?'Line up before the yellow stripe. Steering locks when your bumper reaches it.':'Use the front scoop to launch the barrel over the crossbar. A hit off-center sends the barrel sideways.')+'</p><p>'+controls()+'</p>'+card(),actions)
}
function resume(){panel.close();stage='play';tabTime=performance.now();audio.active(true)}
function resultsScore(){return bowl?match.score:shots.filter(Boolean).length*3}
function card(){
  let body='';
  const tile=(a,b,c,current)=>'<div class="'+(current?'current':'')+'"><small>'+a+'</small><strong>'+b+'</strong><b>'+c+'</b></div>';
  if(bowl){
    match.frames.forEach((f,i)=>body+=tile(i+1,marks(f)||'·',match.totals[i]??'·',i===last?.index))
  }else{
    kicks.forEach((k,i)=>body+=tile(k.yards+' yd',i>=shots.length?'·':shots[i]?'Good':'Miss',i>=shots.length?'·':shots[i]?'+3':'0',i===last?.index))
  }
  return '<div class="card">'+body+'</div>'
}
function finish(){
  const r=game.run;
  if(r.replay){endReplay();return}
  let index,over,title,caption,action;
  const speed=Math.round(r.contact*2.23694)+' mph';
  if(bowl){
    index=match.frame;
    const out=record(match,r.remaining);over=out.over;
    title=out.strike?'Strike!':out.spare?'Spare!':out.hit===0?'Nothing down':out.hit===1?'1 pin down':out.hit+' pins down';
    caption=out.strike?'All ten pins in one hit.':out.spare?'You cleared the rest of the rack.':out.complete?'Frame complete.':count(match.rack)+' still standing.';
    if(over)caption='Final score <strong>'+match.score+' / 300</strong>';
    else caption+=' &nbsp; '+speed+' at the line';
    action=out.complete?'Next frame':match.frame===9 && (match.frames[9][0]===10 || match.frames[9].length===2)?'Bonus roll':'Second roll';
    if(!out.strike&&!out.spare)audio.play(out.hit?'score':'miss')
  }else{
    index=shots.length;
    const good=r.result==='Field goal';shots.push(good);over=shots.length===kicks.length;
    title=good?'Field goal! +3':r.result;
    if(!good)audio.play('miss');
    const tip={'Fell short':'Keep the gas down for more distance.','Missed barrel':'Line the center of the hood up with the barrel.','Wide left':'Hit a little farther left on the barrel.','Wide right':'Hit a little farther right on the barrel.','Off the post':'Close! Hit nearer the center.','Too low':'Carry more speed into the barrel.','Crossbar':'Add a little speed to clear the bar.'};
    caption=good?kicks[index].yards+' yards &nbsp; • &nbsp; '+speed+' at impact':tip[title];
    if(over)caption+='<br>Final score <strong>'+resultsScore()+' / 15</strong> &nbsp; • &nbsp; '+shots.filter(Boolean).length+' of 5 good';
    action='Next kick'
  }
  text('score',resultsScore());
  last={index,over,title,caption,action};
  if(over){
    try{
      const key='cbk.best.'+(bowl?'bowl':'kick');
      const best=Math.max(Number(localStorage.getItem(key))||0,resultsScore());
      localStorage.setItem(key,best);
      last.caption+=' &nbsp; • &nbsp; Best '+best
    }catch{}
  }
  showResult()
}
function showResult(){
  const {index,over,title,caption,action}=last;
  const label=over?'Game complete':bowl?'Frame '+(index+1)+' of 10':'Kick '+(index+1)+' of 5';
  dialog('result',label,title,'<p>'+caption+'</p>'+card(),[
    [over?'Play again':action,over?newMatch:next],['Replay',replay],['Main menu',menu]
  ])
}
function replay(){
  stage='replay';game.replay();tabTime=performance.now();audio.active(true);
  hud.classList.add('replaying');
  $('context').setAttribute('aria-label','End replay');$('context').title='End replay';
  $('context').querySelector('use').setAttribute('href','#arrow');update()
}
function endReplay(){
  hud.classList.remove('replaying');tools(true);showResult()
}
function next(){
  clear();panel.close();
  const k=shots.length,idx=match.frame;
  const kick=kicks[k];
  const turn=bowl?match.frames[idx].length+1:k+1;
  const start=bowl?starts[idx]*(turn===2?-.72:1):kick.start;
  game.reset({bowl,start,rack:match.rack,kick});
  $('eventIcon').setAttribute('href',bowl?'#pins':'#goal');
  text('round',bowl?'Frame '+(idx+1)+'/10':'Kick '+turn+'/5');
  text('detail',bowl?'Roll '+turn:kick.yards+' yards');
  text('score',resultsScore());
  stage='play';tabTime=performance.now();audio.active(true);update()
}
function newMatch(){
  last=null;match=bowling();shots=[];next()
}
async function openMode(mode){
  if(stage!=='home')return;
  stage='loading';bowl=mode==='bowl';audio.unlock();audio.play('click');
  $('loading').hidden=false;canvas.hidden=false;
  try{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    if(!game)game=await makeGame(canvas,audio);
    game.resize();newMatch();
    home.hidden=true;hud.hidden=false;tools(true);$('loading').hidden=true;
    if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  }catch(error){
    console.error(error);menu();
    dialog('error','Apex Motorpark','Track unavailable','<p>Try reloading with WebGL 2 and hardware acceleration enabled.</p><p id="error"></p>',[['Back',menu]]);
    text('error',error.message)
  }
}
function update(){
  const r=game.run,c=r.car;
  text('mph',Math.round(c.speed*2.23694));
  $('rpm').style.transform='scaleX('+c.speed/32+')';
  $('rhint').hidden=c.locked;
  const distance=Math.max(0,Math.ceil((c.z-r.tee-3.14)/.9144));
  const drive=touch?'Hold GAS to drive':'Hold W or ↑ to drive';
  let headline='',note='',hint='';
  if(r.replay){headline='Replay';hint=touch?'Tap › to return':'Space to return'}
  else if(bowl){
    if(c.locked){
      headline='Steering locked';
      if(r.phase==='pins'){headline='';note=''}
      else note=Math.max(1,Math.ceil(c.z+62))+' m to pins'
    }else{
      headline='Line up your shot';
      note=Math.ceil(r.until)+' m to steering lock';
      if(r.ready||c.speed===0)hint=drive;
      else if(r.until<15)hint='Hold your line';
    }
  }else{
    if(!c.locked){
      headline='Kick the barrel';
      note=distance+' yd to contact';
      hint=r.ready||c.speed===0?drive:r.good?(input.left||input.right?'Release steering':'Lined up'):r.aimError<0?'← Aim left':'Aim right →'
    }else{
      headline=r.result||'In flight';
      if(!r.result)note=Math.max(0,Math.ceil((r.b.z+91.44)/.9144))+' yd to goal';
    }
  }
  text('direction',headline);text('aimInfo',note);text('guide',hint);
  $('direction').style.color=c.locked?'#ffdc45':'white';
}
function loop(now){
  if(stage==='play'||stage==='replay'){
    game.frame(Math.max(0,(now-tabTime)/1000),input);
    update();
    if(game.run.ended)finish()
  }
  tabTime=now;requestAnimationFrame(loop)
}
requestAnimationFrame(loop);
for(const btn of document.querySelectorAll('[data-mode]'))btn.onclick=()=>openMode(btn.dataset.mode);
$('audio').onclick=e=>{toggleMute();e.currentTarget.blur()};
$('context').onclick=e=>{e.currentTarget.blur();audio.unlock();if(stage==='home')help();else pause()};
const keys={KeyW:'gas',ArrowUp:'gas',KeyS:'brake',ArrowDown:'brake',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'};
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.code==='KeyM'&&!e.repeat){toggleMute();return}
  if(panel.open)return;
  if(stage==='home'&&!e.repeat){if(e.code==='Digit1')openMode('bowl');if(e.code==='Digit2')openMode('kick');return}
  if(stage==='replay'&&['Escape','Space','Enter'].includes(e.code)){e.preventDefault();endReplay();return}
  if(stage!=='play')return;
  if(keys[e.code]){
    e.preventDefault();if(!e.repeat){held[e.code]=keys[e.code];syncInput();audio.unlock()}
  }else if(!e.repeat && (e.code==='Escape'||e.code==='KeyP')){e.preventDefault();pause()}
  else if(!e.repeat && e.code==='KeyR' && !game.run.car.locked)next()
});
addEventListener('keyup',e=>{if(keys[e.code]){delete held[e.code];syncInput()}});
for(const btn of document.querySelectorAll('[data-key]')){
  btn.onpointerdown=e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);pointers.set(e.pointerId,btn.dataset.key);syncInput();audio.unlock()};
  btn.onpointerup=btn.onlostpointercapture=btn.onpointercancel=e=>{pointers.delete(e.pointerId);syncInput()};
  btn.oncontextmenu=e=>e.preventDefault()
}
panel.oncancel=e=>{e.preventDefault();if(stage==='paused')resume();else if(stage==='help'||stage==='error')menu();else if(stage==='result')menu()};
addEventListener('blur',()=>{clear();if(stage==='play'&&!game.run.ready)pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
addEventListener('resize',()=>{if(game){game.resize();if(game.run&&!canvas.hidden)game.render(0,input)}});
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();dialog('error','Graphics interrupted','Device paused','Chrome stopped the 3D display. Reload the game to start a fresh session.',[['Reload',()=>location.reload()]])
});
