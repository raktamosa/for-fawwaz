function getCountdown(now, year) {
  const end = new Date(year, 0, 1, 0, 0, 0, 0);
  const total = Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000));
  return { days: Math.floor(total/86400), hours: Math.floor(total/3600)%24, minutes: Math.floor(total/60)%60, seconds: total%60, complete: total===0 };
}
function getNoState(clicks) { return { scale: Math.max(0,1-clicks*0.22), hidden: clicks >= 4 }; }
function isTelegramUrl(url) { try { const u=new URL(url);return u.protocol==='https:' && (u.hostname==='t.me'||u.hostname==='telegram.me') && u.pathname.length>1; } catch {return false;} }

const $ = id => document.getElementById(id);
const reducedPreference = matchMedia('(prefers-reduced-motion: reduce)').matches;
let reducedMotion = reducedPreference, currentPage = 0, unlocked = 0, holding=false, holdStart=0, holdFrame=0, travelling=false, travelStart=0, revealed=false, noClicks=0;
let animationFrame=0;
const targetYear = Number($('countdown-title').dataset.year) || new Date().getFullYear()+1;
const holdText = {label:$('hold-label').textContent, hint:$('hold-hint').textContent};
document.querySelectorAll('.memory-photo img').forEach(img=>{const miss=()=>img.parentElement.classList.add('empty');img.addEventListener('error',miss);if(img.complete&&!img.naturalWidth)miss();});
if(reducedMotion) document.body.classList.add('reduce-motion');
function showPage(n) {
  currentPage=n; unlocked=Math.max(unlocked,n);
  document.querySelectorAll('.page').forEach((page,i)=>{page.classList.toggle('active',i===n);page.inert=i!==n;});
  document.querySelectorAll('.nav-dot').forEach((button,i)=>{button.classList.toggle('active',i===n);button.disabled=i>unlocked;if(i===n)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');});
  window.scrollTo({top:0,behavior:'instant'});
  const heading=$('page-'+n).querySelector('h1');heading.tabIndex=-1;heading.focus({preventScroll:true});
  if(n===2&&!revealed)requestAnimationFrame(drawScratch);
}
document.querySelectorAll('.nav-dot').forEach(button=>button.addEventListener('click',()=>showPage(Number(button.dataset.page))));
document.querySelectorAll('[data-back]').forEach(button=>button.addEventListener('click',()=>showPage(Number(button.dataset.back))));
$('to-letter').onclick=()=>showPage(2);$('to-question').onclick=()=>showPage(3);
function updateCountdown(){const time=getCountdown(new Date(),targetYear);['days','hours','minutes','seconds'].forEach(key=>$(key).textContent=String(time[key]).padStart(2,'0'));if(time.complete)$('countdown-title').textContent=$('countdown-title').dataset.done;}
updateCountdown();setInterval(updateCountdown,1000);


const starCanvas=$('stars'),starCtx=starCanvas.getContext('2d');let width=0,height=0,starList=[],lastStarFrame=0;
function resizeStars(){width=innerWidth;height=innerHeight;const ratio=Math.min(devicePixelRatio||1,1.5);starCanvas.width=width*ratio;starCanvas.height=height*ratio;starCtx.setTransform(ratio,0,0,ratio,0,0);starList=Array.from({length:width<700?55:105},()=>({x:Math.random()*width,y:Math.random()*height,size:Math.random()*1.15+.3,phase:Math.random()*6.3,speed:Math.random()*.3+.08}));if(reducedMotion)paintStars(0);}
function paintStars(t){starCtx.clearRect(0,0,width,height);const cx=width/2,cy=height/2;starList.forEach(star=>{let x=star.x,y=star.y;let alpha=reducedMotion?.28:.18+(Math.sin(t*.0007+star.phase)+1)*.15;starCtx.fillStyle='rgba(156,111,79,'+alpha+')';if(travelling&&!reducedMotion){const progress=Math.min(1,(t-travelStart)/3000);const factor=1+progress*progress*10;x=cx+(star.x-cx)*factor;y=cy+(star.y-cy)*factor;starCtx.strokeStyle='rgba(188,149,94,'+Math.min(.7,progress+.15)+')';starCtx.lineWidth=star.size*1.6;starCtx.beginPath();starCtx.moveTo(cx+(star.x-cx)*(factor-.35-progress),cy+(star.y-cy)*(factor-.35-progress));starCtx.lineTo(x,y);starCtx.stroke();}else{starCtx.beginPath();starCtx.arc(x,y,star.size,0,Math.PI*2);starCtx.fill();}});}
function starLoop(t){if(document.hidden){animationFrame=requestAnimationFrame(starLoop);return;}if(t-lastStarFrame>32){paintStars(t);lastStarFrame=t;}if(!reducedMotion||travelling)animationFrame=requestAnimationFrame(starLoop);}
function startStarLoop(){cancelAnimationFrame(animationFrame);if(!reducedMotion)animationFrame=requestAnimationFrame(starLoop);else paintStars(0);}
resizeStars();startStarLoop();window.addEventListener('resize',()=>{resizeStars();if(currentPage===2&&!revealed)drawScratch();});
function finishHold(){holding=false;travelling=true;travelStart=performance.now();document.body.classList.add('travel');startStarLoop();$('hold-label').textContent=$('hold-label').dataset.done;$('hold-button').disabled=true;setTimeout(()=>{travelling=false;document.body.classList.remove('travel');showPage(1);$('hold-button').disabled=false;$('hold-label').textContent=holdText.label;$('hold-hint').textContent=holdText.hint;$('hold-progress').style.strokeDashoffset='578';$('hold-button').classList.remove('holding');},reducedMotion?180:3200);}
function holdTick(t){if(!holding)return;const progress=Math.min(1,(t-holdStart)/1800);$('hold-progress').style.strokeDashoffset=String(578*(1-progress));if(progress>=.5&&!musicCued){musicCued=true;musicPending=!playing;startMusic();}if(progress>=1){finishHold();return;}holdFrame=requestAnimationFrame(holdTick);}
function beginHold(){if(holding||travelling)return;holding=true;holdStart=performance.now();musicCued=false;$('hold-button').classList.add('holding');holdFrame=requestAnimationFrame(holdTick);}
function cancelHold(){if(!holding)return;holding=false;cancelAnimationFrame(holdFrame);$('hold-progress').style.strokeDashoffset='578';$('hold-button').classList.remove('holding');}
$('hold-button').addEventListener('pointerdown',e=>{e.preventDefault();$('hold-button').setPointerCapture(e.pointerId);beginHold();});
['pointerup','pointercancel','lostpointercapture'].forEach(event=>$('hold-button').addEventListener(event,cancelHold));
$('hold-button').addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();beginHold();}});
$('hold-button').addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();cancelHold();}});
window.addEventListener('blur',cancelHold);


const scratch=$('scratch-canvas'),scratchCtx=scratch.getContext('2d');let scratchDown=false,lastPoint=null,erased=new Set(),scratchW=0,scratchH=0;
function drawScratch(){if(revealed)return;const bounds=$('scratch-shell').getBoundingClientRect();scratchW=bounds.width;scratchH=bounds.height;const ratio=Math.min(devicePixelRatio||1,2);scratch.width=scratchW*ratio;scratch.height=scratchH*ratio;scratchCtx.setTransform(ratio,0,0,ratio,0,0);scratchCtx.globalCompositeOperation='source-over';const gradient=scratchCtx.createLinearGradient(0,0,scratchW,scratchH);gradient.addColorStop(0,'#8b485c');gradient.addColorStop(1,'#572031');scratchCtx.fillStyle=gradient;scratchCtx.fillRect(0,0,scratchW,scratchH);for(let i=0;i<60;i++){scratchCtx.fillStyle='rgba(255,243,220,'+(Math.random()*.3+.15)+')';scratchCtx.beginPath();scratchCtx.arc(Math.random()*scratchW,Math.random()*scratchH,Math.random()+.4,0,Math.PI*2);scratchCtx.fill();}scratchCtx.strokeStyle='#d9b992';scratchCtx.lineWidth=1;scratchCtx.strokeRect(scratchW/2-31,scratchH/2-45,62,43);scratchCtx.beginPath();scratchCtx.moveTo(scratchW/2-31,scratchH/2-45);scratchCtx.lineTo(scratchW/2,scratchH/2-23);scratchCtx.lineTo(scratchW/2+31,scratchH/2-45);scratchCtx.stroke();scratchCtx.fillStyle='#fff3dc';scratchCtx.textAlign='center';scratchCtx.font='italic '+Math.round(26*Math.min(1,scratchW/420))+'px Georgia';scratchCtx.fillText('A little something for you',scratchW/2,scratchH/2+36);scratchCtx.font='9px Arial';scratchCtx.fillStyle='#dfceba';scratchCtx.fillText('SWIPE TO FIND IT',scratchW/2,scratchH/2+62);erased.clear();}
function revealLetter(){if(revealed)return;revealed=true;scratch.classList.add('revealed');scratch.tabIndex=-1;scratch.setAttribute('aria-hidden','true');$('hidden-letter').setAttribute('aria-hidden','false');$('reveal-button').hidden=true;$('to-question').hidden=false;}
function brush(e){if(!scratchDown||revealed)return;const rect=scratch.getBoundingClientRect();const p={x:e.clientX-rect.left,y:e.clientY-rect.top};scratchCtx.globalCompositeOperation='destination-out';scratchCtx.lineWidth=62;scratchCtx.lineCap='round';scratchCtx.beginPath();scratchCtx.moveTo(lastPoint?lastPoint.x:p.x,lastPoint?lastPoint.y:p.y);scratchCtx.lineTo(p.x,p.y);scratchCtx.stroke();scratchCtx.beginPath();scratchCtx.arc(p.x,p.y,31,0,Math.PI*2);scratchCtx.fill();const steps=lastPoint?Math.ceil(Math.hypot(p.x-lastPoint.x,p.y-lastPoint.y)/10):1;for(let i=0;i<=steps;i++){const x=lastPoint?lastPoint.x+(p.x-lastPoint.x)*i/steps:p.x,y=lastPoint?lastPoint.y+(p.y-lastPoint.y)*i/steps:p.y;for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++){const gx=Math.floor(x/16)+dx,gy=Math.floor(y/16)+dy;if(gx>=0&&gy>=0&&gx<Math.ceil(scratchW/16)&&gy<Math.ceil(scratchH/16))erased.add(gx+','+gy);}}lastPoint=p;const amount=erased.size/(Math.ceil(scratchW/16)*Math.ceil(scratchH/16));if(amount>.43)revealLetter();}
scratch.addEventListener('pointerdown',e=>{scratchDown=true;lastPoint=null;scratch.setPointerCapture(e.pointerId);brush(e);});scratch.addEventListener('pointermove',brush);['pointerup','pointercancel'].forEach(event=>scratch.addEventListener(event,()=>{scratchDown=false;lastPoint=null;}));scratch.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();revealLetter();}});$('reveal-button').onclick=revealLetter;
$('no-button').onclick=()=>{noClicks++;const state=getNoState(noClicks);$('no-button').style.transform='scale('+state.scale+')';$('answer-hint').textContent=$('answer-hint').dataset.hints.split('|')[Math.min(noClicks,4)-1]||'';if(state.hidden){$('no-button').hidden=true;$('yes-button').focus();}};
$('yes-button').onclick=()=>{const overlay=$('cream-transition');overlay.hidden=false;requestAnimationFrame(()=>requestAnimationFrame(()=>overlay.classList.add('visible')));$('transition-title').tabIndex=-1;$('transition-title').focus();const url=$('telegram-link').href;if(isTelegramUrl(url))setTimeout(()=>{window.top.location.href=url;},reducedMotion?350:1900);else{$('telegram-link').hidden=true;$('return-button').hidden=false;}};
$('return-button').onclick=()=>{$('cream-transition').classList.remove('visible');setTimeout(()=>{$('cream-transition').hidden=true;$('yes-button').focus();},reducedMotion?180:1500);};

const song=$('song'),island=$('island'),hasSong=Boolean(song.getAttribute('src'));
let audioContext=null,masterGain=null,melodyTimer=null,playing=false,noteIndex=0,musicCued=false,musicPending=false;
const melody=[261.63,329.63,392,523.25,440,392,329.63,293.66,261.63,329.63,440,523.25,493.88,392,329.63,293.66];
function playNote(){if(!audioContext||!playing)return;const now=audioContext.currentTime;const frequency=melody[noteIndex++%melody.length];[1,2].forEach((multiple,i)=>{const osc=audioContext.createOscillator(),gain=audioContext.createGain();osc.type='sine';osc.frequency.value=frequency*multiple;gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(i?.022:.12,now+.045);gain.gain.exponentialRampToValueAtTime(.0001,now+2.2);osc.connect(gain);gain.connect(masterGain);osc.start(now);osc.stop(now+2.3);});}
function syncMusicUI(){island.classList.toggle('playing',playing);$('music-pause').textContent=playing?'❚❚':'▶';$('music-pause').setAttribute('aria-label',playing?'Pause':'Play');}
async function startMusic(){if(playing)return;try{if(hasSong){song.volume=Number($('volume').value);await song.play();playing=true;}else{if(!audioContext){audioContext=new(window.AudioContext||window.webkitAudioContext)();masterGain=audioContext.createGain();masterGain.gain.value=Number($('volume').value);masterGain.connect(audioContext.destination);}await audioContext.resume();if(playing)return;playing=true;playNote();clearInterval(melodyTimer);melodyTimer=setInterval(playNote,650);}}catch{playing=false;}if(playing)musicPending=false;syncMusicUI();}
['pointerup','touchend','keyup'].forEach(event=>window.addEventListener(event,()=>{if(musicPending)startMusic();},true));
function pauseMusic(){playing=false;musicPending=false;song.pause();if(audioContext)audioContext.suspend();clearInterval(melodyTimer);syncMusicUI();}
$('music-pause').onclick=()=>playing?pauseMusic():startMusic();
$('volume').addEventListener('input',()=>{const value=Number($('volume').value);song.volume=value;if(masterGain)masterGain.gain.value=value;});
function toggleIsland(open){if(open)island.classList.remove('fresh');island.classList.toggle('open',open);$('island-body').inert=!open;$('island-toggle').setAttribute('aria-expanded',String(open));}
$('island-toggle').onclick=()=>toggleIsland(!island.classList.contains('open'));
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleIsland(false);});
document.addEventListener('pointerdown',e=>{if(!island.contains(e.target))toggleIsland(false);});

const letter=document.querySelector('.romantic-letter'),finalPage=$('page-3'),letterChars=[];
letter.querySelectorAll('.greeting,#final-letter p,#sender').forEach(el=>{const chars=[...el.textContent].map(c=>{const s=document.createElement('span');s.textContent=c;s.className='ch';return s;});el.replaceChildren(...chars);letterChars.push(...chars);});
let written=0,writeTimer=null;
const writer=$('writer');
function moveWriter(){const c=letterChars[Math.max(0,written-1)];if(!c||!letter.clientHeight)return;const h=writer.getBoundingClientRect().height,y=Math.max(12,Math.min(c.offsetTop-h/2,letter.clientHeight-h-12));writer.style.transform='translateY('+y+'px)';}
window.addEventListener('resize',moveWriter);
function finishLetter(){clearInterval(writeTimer);writeTimer=null;letterChars.forEach(s=>s.classList.add('on'));written=letterChars.length;letter.classList.add('done');moveWriter();}
function writeLetter(){if(written>=letterChars.length||writeTimer)return;if(reducedMotion){finishLetter();return;}writeTimer=setInterval(()=>{letterChars[written++].classList.add('on');moveWriter();if(written>=letterChars.length)finishLetter();},45);}
new MutationObserver(()=>{if(finalPage.classList.contains('active'))setTimeout(writeLetter,900);else{clearInterval(writeTimer);writeTimer=null;}}).observe(finalPage,{attributes:true,attributeFilter:['class']});
letter.addEventListener('click',finishLetter);