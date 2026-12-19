import { mountExtraGame } from './extra-games.js';
export class MemoryGame {
  constructor(random = Math.random) { this.random = random; this.round = 0; this.sequence = []; this.index = 0; }
  next() {
    this.round++; this.index = 0;
    this.sequence.push(Math.min(3, Math.floor(this.random() * 4)));
    return [...this.sequence];
  }
  submit(pad) {
    if (pad !== this.sequence[this.index]) return 'wrong';
    this.index++;
    if (this.index < this.sequence.length) return 'correct';
    return this.round >= 8 ? 'won' : 'next';
  }
  get score() { return Math.max(0, this.round - 1) * 100; }
}
export class ReactionGame {
  constructor(random = Math.random) { this.random = random; this.hits = 0; this.combo = 0; this.score = 0; this.target = -1; }
  get level() { return Math.min(10, 1 + Math.floor(this.hits / 5)); }
  start(now) { this.ends = now + 30000; this.spawn(now); }
  spawn(now) {
    this.target = (this.target + 1 + Math.floor(this.random() * 8)) % 9;
    this.expires = now + Math.max(350, 1150 - this.level * 75);
  }
  tick(now) {
    if (now >= this.ends) return false;
    if (now >= this.expires) { this.combo = 0; this.spawn(now); }
    return true;
  }
  hit(cell, now) {
    if (now >= this.ends || now >= this.expires) return false;
    if (cell !== this.target) { this.combo = 0; return false; }
    this.hits++; this.combo++; this.score += this.level * 100 + this.combo * 10; this.spawn(now); return true;
  }
}

export function mountMiniGames(root, { best = {}, onResult = () => {}, beep = () => {} } = {}) {
  let selected = 'memory', running = false, accepting = false, memory, reaction, interval;
  let timers = [], disposed = false, stopExtra = null;
  const later = (fn, delay) => { const id = setTimeout(() => { if (!disposed) fn(); }, delay); timers.push(id); };
  function clear() { timers.forEach(clearTimeout); timers = []; clearInterval(interval); running = accepting = false; }
  root.innerHTML = '<div class="secondary-title"><div class="eyebrow">ARCADE COLLECTION</div><h1>Mini games</h1><p>Four quick challenges with their own levels and records.</p></div>' +
    '<div class="mini-tabs"><button data-mini="memory"><b>Pulse Memory</b><small>Repeat the lights</small></button><button data-mini="reaction"><b>Target Sprint</b><small>Hit moving targets</small></button>' +
    '<button data-mini="arrows"><b>Arrow Rush</b><small>Follow directions</small></button><button data-mini="colors"><b>Color Match</b><small>Match the ink</small></button></div>' +
    '<section class="panel mini-panel" id="standardMini"><div class="mini-heading"><div><div class="eyebrow muted">MINI GAME</div><h2 id="miniTitle"></h2></div><span class="count" id="miniBest"></span></div>' +
    '<p id="miniInstructions"></p><div class="mini-hud"><strong id="miniLevel"></strong><strong id="miniScore"></strong><strong id="miniTime"></strong></div>' +
    '<div id="miniBoard" class="mini-board"></div><p id="miniMessage" role="status" aria-live="polite"></p><div class="mini-actions"><button class="primary-button" id="miniStart">Start challenge</button><button class="close-game" id="miniClose" hidden>× Close game</button></div></section><div id="extraMini" hidden></div>';
  const find = id => root.querySelector('#' + id);
  const message = text => { find('miniMessage').textContent = text; };
  function hud(level, score, time) {
    find('miniLevel').textContent = 'Level ' + level;
    find('miniScore').textContent = 'Score ' + score;
    find('miniTime').textContent = time;
  }
  function cells() { return [...find('miniBoard').querySelectorAll('button')]; }
  function highlight(index) { cells().forEach((b,i) => b.classList.toggle('lit', i === index)); }
  function drawBoard() {
    const n = selected === 'memory' ? 4 : 9;
    find('miniBoard').className = 'mini-board ' + selected;
    find('miniBoard').innerHTML = Array.from({length:n}, (_,i) =>
      '<button data-cell="'+i+'" aria-label="'+(selected === 'memory' ? 'Color pad ' : 'Target cell ')+(i+1)+'">'+(i+1)+'</button>').join('');
    cells().forEach((b,i) => b.onclick = () => choose(i));
  }
  function select(id) {
    clear(); selected = id;
    find('miniClose').hidden = true;
    if (stopExtra) { stopExtra(); stopExtra = null; }
    root.querySelectorAll('[data-mini]').forEach(b => { b.classList.toggle('selected', b.dataset.mini === id); b.setAttribute('aria-pressed', String(b.dataset.mini === id)); });
    const extra = id === 'arrows' || id === 'colors';
    find('standardMini').hidden = extra; find('extraMini').hidden = !extra;
    if (extra) { stopExtra = mountExtraGame(find('extraMini'), id, { best, onResult, beep }); return; }
    find('miniTitle').textContent = id === 'memory' ? 'Pulse Memory' : 'Target Sprint';
    find('miniInstructions').textContent = id === 'memory'
      ? 'Watch the colored pads light up, then repeat their order. Each level adds a light. Clear all 8 levels to win. Use keys 1–4 or tap the pads.'
      : 'Tap the glowing target or press its number on your keyboard. Hit targets quickly to build a combo. Every 5 hits raises the level. You have 30 seconds.';
    find('miniBest').textContent = 'BEST ' + (best[id] || 0).toLocaleString();
    find('miniStart').disabled = false; find('miniStart').textContent = 'Start challenge';
    drawBoard(); hud(1,0,id === 'memory' ? '8 levels' : '30s'); message('Ready when you are.');
  }
  function finish(score, text) {
    if (!running) return;
    clear(); highlight(-1); best[selected] = Math.max(best[selected] || 0, score);
    find('miniClose').hidden = true;
    onResult({ game: selected, score }); find('miniBest').textContent = 'BEST ' + best[selected].toLocaleString();
    find('miniStart').disabled = false; find('miniStart').textContent = 'Play again'; message(text + ' · ' + score + ' points');
  }
  function playback() {
    accepting = false;
    const sequence = memory.next(); hud(memory.round, (memory.round - 1) * 100, '8 levels');
    message('Watch the sequence.');
    sequence.forEach((pad,i) => {
      later(() => { highlight(pad); beep(420 + pad * 110); }, 400 + i * 700);
      later(() => highlight(-1), 850 + i * 700);
    });
    later(() => { accepting = true; message('Your turn. Repeat the sequence.'); }, 1000 + (sequence.length - 1) * 700);
  }
  function choose(i) {
    if (!running) return;
    if (selected === 'memory') {
      if (!accepting) return;
      beep(420 + i * 110); highlight(i); later(() => highlight(-1), 180);
      const outcome = memory.submit(i);
      if (outcome === 'wrong') { finish(memory.score, 'Sequence missed'); }
      else if (outcome === 'won') { finish(800, 'All levels cleared'); }
      else if (outcome === 'next') {
        accepting = false; hud(memory.round, memory.round * 100, '8 levels'); later(playback, 550);
      }
    } else {
      const hit = reaction.hit(i, performance.now());
      if (hit) { beep(850); message('Hit! Combo '+reaction.combo); }
      else message('Miss. Find the glowing target.');
      highlight(reaction.target); hud(reaction.level, reaction.score, Math.max(0,Math.ceil((reaction.ends-performance.now())/1000))+'s');
    }
  }
  find('miniStart').onclick = () => {
    if (running) return;
    clear(); running = true; find('miniStart').disabled = true;
    find('miniClose').hidden = false;
    if (selected === 'memory') { memory = new MemoryGame(); playback(); }
    else {
      reaction = new ReactionGame(); reaction.start(performance.now()); highlight(reaction.target);
      message('Hit the glowing target.');
      interval = setInterval(() => {
        const now = performance.now();
        if (!reaction.tick(now)) { finish(reaction.score, 'Time complete · '+reaction.hits+' hits'); return; }
        highlight(reaction.target); hud(reaction.level,reaction.score,Math.ceil((reaction.ends-now)/1000)+'s');
      }, 70);
    }
  };
  find('miniClose').onclick = () => { select(selected); message('Game closed. Ready when you are.'); };
  root.querySelectorAll('[data-mini]').forEach(b => b.onclick = () => select(b.dataset.mini));
  function keydown(e) {
    if (e.repeat || !running || !/^[1-9]$/.test(e.key)) return;
    const i = Number(e.key) - 1;
    if (i < (selected === 'memory' ? 4 : 9)) { e.preventDefault(); choose(i); }
  }
  function visibility() { if (document.hidden && running) { clear(); highlight(-1); find('miniStart').disabled = false; find('miniClose').hidden = true; message('Challenge stopped. Start again when ready.'); } }
  window.addEventListener('keydown', keydown); document.addEventListener('visibilitychange', visibility);
  select('memory');
  return () => { disposed = true; clear(); if (stopExtra) stopExtra(); window.removeEventListener('keydown', keydown); document.removeEventListener('visibilitychange', visibility); };
}
