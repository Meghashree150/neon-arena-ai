import { Arena, MODES, LEVELS, STAGES } from './engine.js';
import { mountMiniGames } from './minigames.js';
import { ArcadeMusic, TRACKS } from './music.js';

const $ = id => document.getElementById(id);
const icons = {
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  trophy:'<path d="M8 3h8v7a4 4 0 0 1-8 0V3Zm0 2H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4m-4 2v5m-4 2h8"/>',
  medal:'<circle cx="12" cy="15" r="6"/><path d="m7 3 3 6m7-6-3 6M7 3h10m-5 9 1 2 2 .3-1.5 1.5.4 2-1.9-1-1.9 1 .4-2-1.5-1.5 2-.3Z"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5m0 3h.01"/>',
  settings:'<path d="m10 3 4 0 1 3 3 1 3 2-2 3 2 3-3 2-3 1-1 3h-4l-1-3-3-1-3-2 2-3-2-3 3-2 3-1Z"/><circle cx="12" cy="12" r="3"/>',
  layers:'<path d="m3 8 9-5 9 5-9 5Zm0 4 9 5 9-5M3 16l9 5 9-5"/>',
  volume:'<path d="M3 9h4l5-4v14l-5-4H3Zm13-1a6 6 0 0 1 0 8m2-11a10 10 0 0 1 0 14"/>',
  mute:'<path d="M3 9h4l5-4v14l-5-4H3Zm13 0 5 6m0-6-5 6"/>',
  crosshair:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>',
  expand:'<path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/>',
  play:'<path d="m7 4 13 8-13 8Z"/>',
  pause:'<path d="M8 5v14m8-14v14"/>',
  brain:'<path d="M12 5c-3-4-7-1-7 2-3 1-3 5-1 7-1 4 3 6 6 5l2-2m0-12c3-4 7-1 7 2 3 1 3 5 1 7 1 4-3 6-6 5l-2-2m0-12v12M5 8l3 2m-4 4 4-1m11-5-3 2m4 4-4-1"/>',
  activity:'<path d="M2 12h5l3-8 4 16 3-8h5"/>',
  zap:'<path d="m13 2-9 12h7l-1 8 10-13h-7Z"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  gamepad:'<path d="M8 7h8c3 0 4 3 5 8s-2 5-5 1H8c-3 4-6 4-5-1s2-8 5-8Zm0 3v5m-2-2h4m5-2h.1m3 3h.1"/>',
  diamond:'<path d="m12 2 8 10-8 10-8-10Z"/><path d="M4 12h16M12 2l-3 10 3 10 3-10Z"/>',
  shield:'<path d="M12 2 4 5v6c0 5 3 8 8 11 5-3 8-6 8-11V5Z"/><path d="m8 12 3 3 5-6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>',
  music:'<path d="M9 18V5l11-2v13M9 8l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="17" cy="16" rx="3" ry="2"/>'
};
function icon(name) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (icons[name] || '') + '</svg>'; }
document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));

const defaults = { name: 'Player One', sound: false, results: [], level: 'adaptive', stageUnlocked: 1, miniBest: {}, miniPlays: 0, musicTrack: 'pulse', musicVolume: 35 };
let profile;
try { profile = { ...defaults, ...JSON.parse(localStorage.getItem('neon-arena-profile') || '{}') }; }
catch { profile = { ...defaults }; }
if (!Array.isArray(profile.results)) profile.results = [];
if (!LEVELS[profile.level]) profile.level = 'adaptive';
profile.stageUnlocked = Math.max(1, Math.min(STAGES.length, Number(profile.stageUnlocked) || 1));
profile.miniBest ||= {};
function save() { try { localStorage.setItem('neon-arena-profile', JSON.stringify(profile)); } catch {} }
let mode = 'hunt', level = profile.level, state = 'preview', page = 'arena', stage = 1, stopMini = null;
let arena = new Arena(mode, level), last = 0, keys = new Set(), touch = new Set();
let audioContext;
const music = new ArcadeMusic();
music.track = TRACKS[profile.musicTrack] ? profile.musicTrack : 'pulse';
music.volume = Math.max(0, Math.min(100, Number(profile.musicVolume) || 0)) / 100;
function musicIndicator() {
  $('musicToggle').classList.toggle('on', music.enabled);
  $('musicToggle').setAttribute('aria-pressed', String(music.enabled));
  $('musicToggle').title = music.enabled ? 'Pause music' : 'Play music';
}
$('musicToggle').onclick = async () => {
  if (music.enabled) music.stop();
  else await music.play();
  musicIndicator();
};
let resumeMusic = false;
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) { resumeMusic = music.enabled; if (resumeMusic) music.stop(); }
  else if (resumeMusic) { resumeMusic = false; await music.play(); }
  musicIndicator();
});
function beep(freq = 620) {
  if (!profile.sound) return;
  try {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioContext.createOscillator(), gain = audioContext.createGain(), t = audioContext.currentTime;
    osc.type = 'sine'; osc.frequency.value = freq; gain.gain.setValueAtTime(.035, t);
    gain.gain.exponentialRampToValueAtTime(.001, t + .09);
    osc.connect(gain); gain.connect(audioContext.destination); osc.start(t); osc.stop(t + .1);
  } catch {}
}
const modeInfo = {
  hunt: ['diamond', 'Clear waves', '90 sec · rising difficulty'],
  survival: ['shield', 'Survive pursuit', '60 sec · 4 rivals'],
  sprint: ['clock', 'Beat the clock', '45 sec · 1 rival'],
  campaign: ['layers', 'Unlock stages', '5 levels · core goals']
};
function renderModes() {
  $('modeGrid').innerHTML = Object.entries(MODES).map(([id, m]) =>
    '<button class="mode-card ' + (id === mode ? 'selected' : '') + '" data-mode="' + id + '" aria-pressed="' + (id === mode) + '">' +
    '<span class="mode-icon" data-icon="' + modeInfo[id][0] + '">' + icon(modeInfo[id][0]) + '</span>' +
    (id === mode ? '<span class="mode-check">●</span>' : '') +
    '<strong>' + m.name + '</strong><small>' + modeInfo[id][1] + '<br>' + modeInfo[id][2] + '</small></button>').join('');
  $('modeGrid').querySelectorAll('button').forEach(b => b.onclick = () => {
    mode = b.dataset.mode; resetPreview(); renderModes(); beep();
  });
  renderStages();
  document.querySelectorAll('[data-level]').forEach(b => {
    b.classList.toggle('selected', b.dataset.level === level);
    b.setAttribute('aria-pressed', String(b.dataset.level === level));
  });
}
function renderStages() {
  $('stageSelect').hidden = mode !== 'campaign';
  if (mode !== 'campaign') return;
  $('stageProgress').textContent = profile.stageUnlocked + ' / ' + STAGES.length + ' UNLOCKED';
  $('stageGrid').innerHTML = STAGES.map((s,i) =>
    '<button class="stage-button '+(stage===i+1?'selected':'')+'" data-stage="'+(i+1)+'" '+(i+1>profile.stageUnlocked?'disabled':'')+'>'+
    '<small>LEVEL '+(i+1)+'</small><strong>'+s.name+'</strong><span>'+(i+1>profile.stageUnlocked?'Locked':s.target+' cores')+'</span></button>').join('');
  $('stageGrid').querySelectorAll('button').forEach(b => b.onclick = () => {
    stage = Number(b.dataset.stage); resetPreview(); renderStages(); beep();
  });
  const s = STAGES[stage - 1];
  $('stageGoal').textContent = 'Collect '+s.target+' cores within '+s.duration+' seconds to clear this level and unlock the next.';
}
function updateProfile() {
  const results = profile.results, cores = results.reduce((n,r) => n + (r.cores || 0), 0);
  const xp = results.reduce((n,r) => n + 50 + (r.cores || 0) * 10, 0) + (profile.miniPlays || 0) * 25;
  const rank = Math.floor(xp / 500) + 1;
  $('playerName').textContent = profile.name;
  $('avatar').textContent = (profile.name.trim()[0] || 'P').toUpperCase();
  $('playerLevel').textContent = 'Level ' + rank + ' · ' + (rank < 3 ? 'Rookie' : rank < 6 ? 'Runner' : 'Ace');
  $('xpBar').style.width = (xp % 500 / 5) + '%';
  $('xpText').textContent = (xp % 500) + ' / 500';
  $('bestScore').textContent = Math.max(0, ...results.map(r => r.score)).toLocaleString();
  $('totalCores').textContent = cores.toLocaleString();
  $('gamesPlayed').textContent = (results.length + (profile.miniPlays || 0)).toLocaleString();
  $('soundToggle').innerHTML = icon(profile.sound ? 'volume' : 'mute');
  $('soundToggle').setAttribute('aria-pressed', String(profile.sound));
}
function setState(next) {
  state = next;
  const labels = { preview: ['PREVIEW','Start game','play'], playing: ['LIVE','Pause','pause'],
    paused: ['PAUSED','Resume','play'], finished: ['COMPLETE','Play again','play'] };
  const [status, text, symbol] = labels[next];
  $('status').innerHTML = '<i></i> ' + status;
  $('startText').textContent = text;
  $('startBtn').firstElementChild.innerHTML = icon(symbol);
  $('closeGame').hidden = next === 'preview';
  $('stageOverlay').hidden = next !== 'paused' && next !== 'finished';
  if (next === 'paused') { $('overlayTitle').textContent = 'Paused'; $('overlayText').textContent = 'Resume when you are ready.'; }
  if (next === 'finished') {
    $('overlayTitle').textContent = arena.result().won ? (mode === 'campaign' ? 'Level '+stage+' cleared' : 'Run complete') : 'Run ended';
    $('overlayText').textContent = arena.score + ' points · ' + arena.coresCollected + ' cores collected';
  }
  keys.clear(); touch.clear(); last = 0;
}
function resetPreview() { arena = new Arena(mode, level, Math.random, stage); setState('preview'); }
function startAction() {
  if (state === 'playing') setState('paused');
  else if (state === 'paused') setState('playing');
  else { arena = new Arena(mode, level, Math.random, stage); setState('playing'); }
  beep();
}
$('startBtn').onclick = startAction;
$('closeGame').onclick = () => { resetPreview(); beep(); };
document.querySelectorAll('[data-level]').forEach(b => b.onclick = () => {
  level = b.dataset.level; profile.level = level; save(); resetPreview(); renderModes(); beep();
});
$('soundToggle').onclick = () => { profile.sound = !profile.sound; save(); updateProfile(); beep(); };
$('fullscreen').onclick = async () => {
  try { if (document.fullscreenElement) await document.exitFullscreen(); else await $('gameStage').requestFullscreen(); } catch {}
};
const movement = new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright']);
window.addEventListener('keydown', e => {
  if (e.target.matches('input,textarea,[contenteditable]') || $('dialog').open || page !== 'arena') return;
  const k = e.key.toLowerCase();
  if (k === 'shift' && !e.repeat && state === 'playing') { e.preventDefault(); activateDash(); }
  if (movement.has(k) && state === 'playing') { e.preventDefault(); keys.add(k); }
  if (k === ' ' && !e.repeat && !e.target.closest('button')) { e.preventDefault(); startAction(); }
});
window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
window.addEventListener('blur', () => { keys.clear(); touch.clear(); if (state === 'playing') setState('paused'); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'playing') setState('paused'); });
document.querySelectorAll('[data-dir]').forEach(b => {
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); touch.add(b.dataset.dir); });
  ['pointerup','pointercancel','lostpointercapture'].forEach(ev => b.addEventListener(ev, () => touch.delete(b.dataset.dir)));
});
function input() {
  const has = (...ks) => ks.some(k => keys.has(k) || touch.has(k));
  return { x: Number(has('d','arrowright','right')) - Number(has('a','arrowleft','left')),
    y: Number(has('s','arrowdown','down')) - Number(has('w','arrowup','up')) };
}
function activateDash() {
  if (state === 'playing' && arena.dash(input())) { beep(980); updateHud(); }
}
$('dashBtn').onclick = activateDash;
function updateHud() {
  const values = {
    hudScore: arena.score.toLocaleString(),
    hudHealth: '♥ '.repeat(arena.health) + '♡ '.repeat(3 - arena.health),
    hudTime: Math.ceil(Math.max(0, arena.duration - arena.elapsed)) + 's',
    hudPower: [arena.shield ? 'Shield' : '', arena.magnetTime > 0 ? 'Magnet ' + Math.ceil(arena.magnetTime) + 's' : ''].filter(Boolean).join(' · ') || 'None',
    dashText: arena.dashCooldown > 0 ? 'Dash ' + Math.ceil(arena.dashCooldown) + 's' : 'Dash'
  };
  for (const [id, value] of Object.entries(values)) if ($(id).textContent !== value) $(id).textContent = value;
  $('dashBtn').disabled = state !== 'playing' || arena.dashCooldown > 0;
  $('waveStrip').hidden = mode !== 'hunt';
  if (mode === 'hunt') {
    $('waveLabel').textContent = 'Wave ' + arena.wave;
    $('waveGoal').textContent = (arena.coresCollected % 3) + ' / 3 cores · Rivals grow faster each wave';
  }
}
function finish() {
  if (mode === 'campaign' && arena.result().won) {
    profile.stageUnlocked = Math.max(profile.stageUnlocked, Math.min(STAGES.length, stage + 1));
    renderStages();
  }
  profile.results.unshift({ ...arena.result(), date: new Date().toISOString() });
  profile.results = profile.results.slice(0, 200);
  save(); updateProfile(); setState('finished'); beep(360);
}

const ctx = $('game').getContext('2d');
const W = 900, H = 480;
function poly(points, fill, stroke, width = 1) {
  ctx.beginPath(); points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}
function line(x,y,xx,yy,color,width = 1) {
  ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(xx,yy); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
}
function circle(x,y,r,color,stroke,width = 1) {
  ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2);
  if (color) { ctx.fillStyle = color; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}
function glow(x,y,r,color) {
  const g = ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color); g.addColorStop(1,'transparent');
  ctx.fillStyle = g; ctx.fillRect(x-r,y-r,r*2,r*2);
}
function floor() {
  const bg = ctx.createLinearGradient(0,0,W,H);
  bg.addColorStop(0,'#102b30'); bg.addColorStop(.55,'#102127'); bg.addColorStop(1,'#14242d');
  ctx.fillStyle = bg; ctx.fillRect(0,0,W,H);
  glow(280,260,300,'#1d615544'); glow(710,190,230,'#56365e30');
  for (let x=0;x<W;x+=30) line(x,0,x,H,x%120===0?'#37605c88':'#31524e66');
  for (let y=0;y<H;y+=30) line(0,y,W,y,y%120===0?'#37605c88':'#31524e66');
  for (let x=30;x<W;x+=60) for (let y=30;y<H;y+=60) circle(x,y,1.5,'#52766b');
  ctx.save(); ctx.setLineDash([5,8]);
  ctx.strokeStyle = '#4c746d99'; ctx.lineWidth = 1.5; ctx.strokeRect(20,20,W-40,H-40);
  ctx.restore();
  // Field perimeter and inset corner plates.
  ctx.strokeStyle = '#4e8074'; ctx.lineWidth = 3; ctx.strokeRect(3,3,W-6,H-6);
  for (const [x,y,sx,sy] of [[8,8,1,1],[892,8,-1,1],[8,472,1,-1],[892,472,-1,-1]]) {
    poly([[x,y],[x+70*sx,y],[x+58*sx,y+9*sy],[x+9*sx,y+9*sy],[x+9*sx,y+43*sy],[x,y+53*sy]],'#294841','#5f9483');
    line(x+15*sx,y+5*sy,x+44*sx,y+5*sy,'#8cbf9a',2);
  }
  for (let x=100;x<830;x+=120) {
    ctx.fillStyle='#203b3a';ctx.fillRect(x,4,42,5);ctx.fillRect(x,H-9,42,5);
    line(x+5,7,x+32,7,'#548e75',2);line(x+5,H-7,x+32,H-7,'#548e75',2);
  }
  // Subtle center markings.
  ctx.save();ctx.setLineDash([4,7]);circle(450,240,68,null,'#3c666166',1);ctx.restore();
  line(442,240,458,240,'#426760');line(450,232,450,248,'#426760');
}
function core(c, t) {
  const bob = Math.sin(t*2+c.x)*2;
  glow(c.x,c.y,32,'#35ebd34a');
  ctx.save(); ctx.translate(c.x,c.y+bob);
  ctx.beginPath();ctx.ellipse(0,13,13,4,0,0,Math.PI*2);ctx.fillStyle='#0b1519aa';ctx.fill();
  poly([[0,-14],[10,-2],[0,12],[-10,-2]],'#3bbaa9','#82ffdf',1.6);
  poly([[0,-14],[0,-2],[-10,-2]],'#b8ffea');
  poly([[0,-14],[10,-2],[0,-2]],'#66e9c9');
  poly([[0,-2],[10,-2],[0,12]],'#168f86');
  line(-4,-2,4,-2,'#baffed',1.5);
  ctx.restore();
}
function powerup(item, t) {
  const shield = item.type === 'shield', color = shield ? '#ffc66e' : '#b79aff';
  glow(item.x,item.y,29,shield?'#ffc66e44':'#b79aff44');
  ctx.save();ctx.translate(item.x,item.y + Math.sin(t*2)*2);
  const points = Array.from({length:6},(_,i)=>[15*Math.cos(i*Math.PI/3-Math.PI/2),15*Math.sin(i*Math.PI/3-Math.PI/2)]);
  poly(points,'#20243a',color,2);
  ctx.strokeStyle=color;ctx.lineWidth=2;ctx.lineCap='round';ctx.lineJoin='round';
  ctx.beginPath();
  if (shield) {
    ctx.moveTo(0,-9);ctx.lineTo(8,-5);ctx.lineTo(7,2);ctx.lineTo(0,9);ctx.lineTo(-7,2);ctx.lineTo(-8,-5);ctx.closePath();
  } else {
    ctx.moveTo(-7,-7);ctx.lineTo(-7,1);ctx.arc(0,1,7,Math.PI,0,true);ctx.lineTo(7,-7);
  }
  ctx.stroke();ctx.restore();
}
function ship(x,y,angle,isPlayer,t) {
  const color = isPlayer ? '#baff48' : '#ff719e';
  glow(x,y,39,isPlayer?'#a5ff463b':'#ff5d9840');
  circle(x,y,26,null,isPlayer?'#9fd84299':'#d6628a88',1.5);
  ctx.save();ctx.setLineDash([3,5]);circle(x,y,31,null,isPlayer?'#8fbe3977':'#c55c8477');ctx.restore();
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  // Hover shadow, exhaust and layered hull.
  ctx.beginPath();ctx.ellipse(0,7,26,14,0,0,Math.PI*2);ctx.fillStyle='#050c14aa';ctx.fill();
  const flicker = 3*Math.sin(t*18);
  poly([[-18,-7],[-35-flicker,0],[-18,7]],isPlayer?'#80eecb88':'#ff689b88');
  poly([[-22,-11],[2,-16],[23,0],[2,17],[-22,11],[-16,0]],isPlayer?'#477d28':'#7e294c','#101b25',2);
  poly([[-22,-15],[2,-20],[25,-4],[3,12],[-22,7],[-16,-4]],isPlayer?'#8fc537':'#c44873',color,1.5);
  poly([[-17,-12],[1,-17],[18,-5],[-4,-5]],isPlayer?'#d4ff79':'#ff98b2');
  poly([[-4,-5],[18,-5],[3,9],[-17,5]],isPlayer?'#6d9d28':'#973455');
  poly([[-6,-11],[3,-13],[12,-6],[3,-2],[-7,-5]],'#17343d',isPlayer?'#baff48':'#ff9ab4');
  line(-17,-12,-10,-13,color,2);line(-17,5,-10,7,color,2);
  ctx.restore();
}
function tag(x,y,label,color) {
  ctx.font='bold 11px "Segoe UI", Arial';ctx.textAlign='center';ctx.textBaseline='middle';
  const width=ctx.measureText(label).width+16;
  ctx.fillStyle='#0a1621df';ctx.fillRect(x-width/2,y-9,width,18);
  ctx.strokeStyle=color;ctx.lineWidth=1;ctx.strokeRect(x-width/2,y-9,width,18);
  ctx.fillStyle=color;ctx.fillText(label,x,y);ctx.textAlign='left';ctx.textBaseline='alphabetic';
}
function draw(t) {
  floor();
  const preview = state === 'preview';
  const p = preview ? { x: 290, y: 255, vx: 1, vy: 0 } : arena.player;
  const bots = preview ? [{x:600,y:150},{x:710,y:310},{x:510,y:365},{x:790,y:210}].slice(0,arena.bots.length) : arena.bots;
  const cores = preview ? [{x:160,y:150},{x:405,y:116},{x:470,y:265},{x:775,y:120},{x:200,y:373},{x:795,y:403}] : arena.cores;
  if (preview) {
    ctx.save();ctx.setLineDash([5,7]);
    line(570,161,328,244,'#eb71977a',1.7);
    line(676,305,326,265,'#eb71975a',1.5);
    ctx.restore();
    // Player route and direction marker.
    ctx.save();ctx.setLineDash([4,6]);line(192,279,256,260,'#abed5788',1.7);ctx.restore();
  }
  cores.forEach(c=>core(c,t));
  (preview ? [{type:'shield',x:365,y:355},{type:'magnet',x:480,y:180}] : arena.powerups).forEach(item=>powerup(item,t));
  bots.forEach((b,i)=>{
    const a=Math.atan2(p.y-b.y,p.x-b.x);
    ship(b.x,b.y,a,false,t);
    if (preview && i===0) tag(b.x,b.y-38,'AI RIVAL','#ff86ac');
  });
  if (!arena.invulnerable || Math.floor(t*12)%2===0 || preview) {
    ship(p.x,p.y,Math.atan2(p.vy,p.vx || 0),true,t);
  }
  if (!preview && arena.shield) circle(p.x,p.y,36,null,'#ffc66e',2);
  if (!preview && arena.magnetTime > 0) {
    ctx.save();ctx.setLineDash([3,7]);circle(p.x,p.y,170,null,'#b79aff88',1.5);ctx.restore();
  }
  if (!preview && arena.dashTime > 0) glow(p.x,p.y,48,'#baff4855');
  if (preview) {
    tag(p.x,p.y-39,'PLAYER 01','#c2ff62');
    tag(470,232,'CORE','#64e9d3');
    ctx.fillStyle='#9bbdb3';ctx.font='bold 10px "Segoe UI", Arial';ctx.fillText('FIELD / 900 × 480',28,454);
  } else {
    arena.effects.forEach(e=>circle(e.x,e.y,35*(1-e.life/.65)+5,null,'rgba(186,255,72,'+e.life+')',3));
    ctx.fillStyle='#0a1621df';ctx.fillRect(18,H-37,260,24);
    ctx.fillStyle='#d5f5e4';ctx.font='bold 13px "Segoe UI", Arial';
    ctx.fillText('SCORE '+arena.score+'   ·   HP '+arena.health+'   ·   '+Math.ceil(arena.duration-arena.elapsed)+'s',26,H-20);
  }
}
function frame(now) {
  const dt = last ? Math.min((now-last)/1000,.05) : 0;
  last = now;
  if (state === 'playing') {
    const score = arena.score, health = arena.health;
    arena.step(dt,input());
    if (arena.score !== score) beep(800);
    if (arena.health !== health) beep(220);
    if (arena.finished) finish();
  }
  if (page === 'arena') { draw(now/1000); updateHud(); }
  requestAnimationFrame(frame);
}

const achievements = [
  ['First run','Complete your first game.', r => r.length >= 1],
  ['Core collector','Collect 10 cores across your runs.', r => r.reduce((n,x)=>n+x.cores,0) >= 10],
  ['Grid veteran','Finish 10 games.', r => r.length >= 10],
  ['Survivor','Finish a Survival run with health remaining.', r => r.some(x=>x.mode==='survival' && x.won)],
  ['Expert runner','Complete an Expert run with health remaining.', r => r.some(x=>x.level==='expert' && x.won)]
];
function showPage(next) {
  if (state === 'playing') setState('paused');
  if (stopMini) { stopMini(); stopMini = null; }
  page = next;
  $('arenaPage').hidden = next !== 'arena';
  $('secondaryPage').hidden = next === 'arena';
  const titles = {arena:'Game arena', mini:'Mini games', leaderboard:'Leaderboard', achievements:'Achievements'};
  $('crumb').textContent = titles[next];
  document.querySelectorAll('[data-page]').forEach(b => b.classList.toggle('active', b.dataset.page === next));
  if (next === 'arena') return;
  if (next === 'mini') {
    stopMini = mountMiniGames($('secondaryPage'), {
      best: profile.miniBest, beep,
      onResult: () => { profile.miniPlays = (profile.miniPlays || 0) + 1; save(); updateProfile(); }
    });
    return;
  }
  let content = '';
  if (next === 'leaderboard') {
    const ranked = [...profile.results].sort((a,b)=>b.score-a.score).slice(0,20);
    content = '<div class="secondary-title"><div class="eyebrow">PLAYER RECORDS</div><h1>Leaderboard</h1><p>Your highest scores on this device.</p></div><div class="panel">';
    content += ranked.length ? ranked.map((r,i) => '<div class="result-row"><span class="title-icon">#'+(i+1)+'</span><div><b>'+MODES[r.mode].name+'</b><small>'+LEVELS[r.level].name+' · '+r.seconds+' sec · '+r.cores+' cores</small></div><strong>'+r.score.toLocaleString()+'</strong></div>').join('') : '<div class="empty">No scores yet. Play a game to set your first record.</div>';
    content += '</div>';
  } else {
    content = '<div class="secondary-title"><div class="eyebrow">MILESTONES</div><h1>Achievements</h1><p>Unlock milestones as you play.</p></div><div class="panel">';
    content += achievements.map(([name,desc,check]) => {
      const unlocked = check(profile.results);
      return '<div class="achievement-row '+(unlocked?'':'locked')+'"><span class="title-icon purple">'+icon('medal')+'</span><div><b>'+name+'</b><small>'+desc+' · '+(unlocked?'Unlocked':'Locked')+'</small></div></div>';
    }).join('') + '</div>';
  }
  $('secondaryPage').innerHTML = content;
}
document.querySelectorAll('[data-page]').forEach(b => b.onclick = () => showPage(b.dataset.page));
function openDialog(title, body) {
  if (state === 'playing') setState('paused');
  $('dialogTitle').textContent = title; $('dialogBody').innerHTML = body;
  $('dialog').showModal();
}
$('closeDialog').onclick = () => $('dialog').close();
$('helpNav').onclick = () => openDialog('How to play',
  '<div class="help-guide"><h3>1. Move and collect</h3><p>Use WASD, arrow keys or hold the on-screen arrows. Collect cyan cores for 100 points each. Avoid pink rivals. You have three health points.</p>' +
  '<h3>2. Use abilities</h3><p>Press Shift or tap Dash for a burst of speed. Dash recharges in 4.5 seconds. Gold shields absorb one hit. Purple magnets attract nearby cores for 7 seconds.</p>' +
  '<h3>3. Choose a mode</h3><p>Core Rush lasts 90 seconds. Every 3 cores starts a harder wave with faster rivals and up to 6 opponents. Survival rewards time alive. Time Trial lasts 45 seconds. Campaign unlocks five levels as you meet each core goal.</p>' +
  '<h3>4. Try the mini games</h3><p>Pulse Memory repeats light sequences. Target Sprint rewards quick taps. Arrow Rush follows directions using arrows or WASD. Color Match asks for the ink color of a word. Each game includes instructions.</p>' +
  '<h3>5. Listen and track progress</h3><p>Use the music button in the top bar to play or stop music. Choose a track and volume in Settings. Scores, achievements and unlocked levels are saved in this browser.</p>' +
  '<p>Choose a difficulty to change rival behavior. Space starts or pauses the arena when a button is not focused.</p></div>');
$('settingsNav').onclick = () => {
  openDialog('Player settings', '<form id="settingsForm"><label for="nameInput">Player name</label><input type="text" id="nameInput" maxlength="24" required>' +
    '<label for="trackInput">Music track</label><select id="trackInput">'+Object.entries(TRACKS).map(([id,t])=>'<option value="'+id+'">'+t.name+'</option>').join('')+'</select>' +
    '<label for="volumeInput">Music volume <span id="volumeValue"></span></label><input id="volumeInput" type="range" min="0" max="100">' +
    '<button class="primary-button dialog-action" type="submit">Save settings</button></form>');
  $('nameInput').value = profile.name;
  $('trackInput').value = music.track;
  $('volumeInput').value = Math.round(music.volume * 100);
  const showVolume = () => { $('volumeValue').textContent = $('volumeInput').value + '%'; };
  showVolume(); $('volumeInput').oninput = showVolume;
  $('settingsForm').onsubmit = async e => {
    e.preventDefault(); profile.name = $('nameInput').value.trim() || 'Player One';
    profile.musicTrack = $('trackInput').value; profile.musicVolume = Number($('volumeInput').value);
    music.setVolume(profile.musicVolume / 100); await music.changeTrack(profile.musicTrack);
    save(); updateProfile(); $('dialog').close();
  };
};
renderModes(); updateProfile(); requestAnimationFrame(frame);
