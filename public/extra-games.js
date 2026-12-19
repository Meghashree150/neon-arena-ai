const directions = ['↑','→','↓','←'];
const colors = [
  { name:'Cyan', hex:'#64e9d7' }, { name:'Purple', hex:'#ba9fff' },
  { name:'Pink', hex:'#ff87af' }, { name:'Gold', hex:'#ffc66e' }
];
export class ExtraChallenge {
  constructor(kind, random = Math.random) { this.kind = kind; this.random = random; this.round = 0; this.score = 0; this.index = 0; }
  get level() { return Math.min(4, 1 + Math.floor(this.round / 3)); }
  start(now) { this.ends = now + 30000; this.prompt(); }
  prompt() {
    this.index = 0;
    if (this.kind === 'arrows') {
      this.sequence = Array.from({length:this.level}, () => Math.min(3, Math.floor(this.random() * 4)));
    } else {
      this.ink = Math.min(3, Math.floor(this.random() * 4));
      this.word = (this.ink + 1 + Math.min(2, Math.floor(this.random() * 3))) % 4;
    }
  }
  answer(value, now) {
    if (now >= this.ends || this.round >= 12) return 'end';
    const expected = this.kind === 'arrows' ? this.sequence[this.index] : this.ink;
    if (value !== expected) { this.ends -= 1000; this.index = 0; return 'miss'; }
    this.index++;
    if (this.kind === 'arrows' && this.index < this.sequence.length) return 'correct';
    this.score += this.level * 100; this.round++;
    if (this.round >= 12) return 'end';
    this.prompt(); return 'next';
  }
}
export function mountExtraGame(root, kind, { best, onResult, beep }) {
  const arrows = kind === 'arrows';
  root.innerHTML = '<section class="panel mini-panel"><div class="mini-heading"><div><div class="eyebrow muted">MINI GAME</div><h2>' +
    (arrows ? 'Arrow Rush' : 'Color Match') + '</h2></div><span class="count" id="extraBest"></span></div>' +
    '<p id="extraInstructions">' + (arrows
      ? 'Follow the arrow sequence from left to right. Use arrow keys, WASD or the buttons. Each level adds a direction.'
      : 'Choose the ink color of the displayed word. Use keys 1–4 or tap a color button. Ignore the word itself.') +
    ' Clear 12 rounds in 30 seconds. Mistakes cost one second.</p>' +
    '<div class="mini-hud"><strong id="extraLevel"></strong><strong id="extraScore"></strong><strong id="extraTime"></strong></div>' +
    '<div class="extra-prompt" id="extraPrompt">Ready</div><div class="extra-keys" id="extraKeys"></div>' +
    '<p id="extraMessage" role="status" aria-live="polite">Start when you are ready.</p>' +
    '<div class="mini-actions"><button class="primary-button" id="extraStart">Start challenge</button><button class="close-game" id="extraClose" hidden>× Close game</button></div></section>';
  const el = id => root.querySelector('#' + id);
  let game, timer, running = false;
  el('extraBest').textContent = 'BEST ' + (best[kind] || 0).toLocaleString();
  el('extraKeys').innerHTML = colors.map((color,i) =>
    '<button data-answer="'+i+'" disabled>' + (arrows ? directions[i] : (i+1)+' · '+color.name) + '</button>').join('');
  const buttons = [...el('extraKeys').querySelectorAll('button')];
  function render() {
    const remaining = running ? Math.max(0, Math.ceil((game.ends - performance.now()) / 1000)) : 30;
    el('extraLevel').textContent = 'Level ' + (game?.level || 1);
    el('extraScore').textContent = 'Score ' + (game?.score || 0);
    el('extraTime').textContent = remaining + 's';
    if (!running) return;
    const prompt = el('extraPrompt');
    if (arrows) {
      prompt.innerHTML = game.sequence.map((d,i) => '<span class="'+(i < game.index ? 'done' : '')+'">'+directions[d]+'</span>').join('');
      prompt.setAttribute('aria-label', 'Sequence: ' + game.sequence.map(d=>['up','right','down','left'][d]).join(', '));
    } else {
      prompt.textContent = colors[game.word].name.toUpperCase();
      prompt.style.color = colors[game.ink].hex;
      prompt.setAttribute('aria-label', 'Ink color: ' + colors[game.ink].name);
    }
  }
  function finish() {
    if (!running) return;
    running = false; clearInterval(timer); buttons.forEach(b=>b.disabled=true);
    el('extraClose').hidden = true;
    best[kind] = Math.max(best[kind] || 0, game.score);
    el('extraBest').textContent = 'BEST ' + best[kind].toLocaleString();
    el('extraPrompt').textContent = game.round >= 12 ? 'Complete' : 'Time up';
    el('extraPrompt').style.color = ''; el('extraPrompt').removeAttribute('aria-label');
    el('extraMessage').textContent = game.round + ' / 12 rounds · ' + game.score + ' points';
    el('extraTime').textContent = 'Finished'; el('extraStart').disabled = false; el('extraStart').textContent = 'Play again';
    onResult({ game: kind, score: game.score });
  }
  function answer(i) {
    if (!running) return;
    const now = performance.now();
    if (now >= game.ends) { finish(); return; }
    const outcome = game.answer(i, now);
    if (outcome === 'miss') { el('extraMessage').textContent = 'Try again · 1 second penalty'; beep(220); }
    else { el('extraMessage').textContent = 'Correct · '+game.round+' / 12 rounds'; beep(800); }
    if (outcome === 'end' || now >= game.ends) finish(); else render();
  }
  buttons.forEach((b,i) => b.onclick = () => answer(i));
  el('extraStart').onclick = () => {
    if (running) return;
    game = new ExtraChallenge(kind); game.start(performance.now()); running = true;
    buttons.forEach(b=>b.disabled=false); el('extraStart').disabled = true;
    el('extraClose').hidden = false;
    el('extraMessage').textContent = 'Go!'; render();
    timer = setInterval(() => { if (performance.now() >= game.ends) finish(); else render(); }, 100);
  };
  el('extraClose').onclick = () => {
    running = false; game = null; clearInterval(timer); buttons.forEach(b=>b.disabled=true);
    el('extraClose').hidden = true; el('extraStart').disabled = false; el('extraStart').textContent = 'Start challenge';
    el('extraPrompt').textContent = 'Ready'; el('extraPrompt').style.color = ''; el('extraPrompt').removeAttribute('aria-label');
    el('extraMessage').textContent = 'Game closed. Ready when you are.'; render();
  };
  function keydown(e) {
    if (!running || e.repeat) return;
    const map = arrows ? {ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3,w:0,d:1,s:2,a:3} : {'1':0,'2':1,'3':2,'4':3};
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (Object.hasOwn(map,key)) { e.preventDefault(); answer(map[key]); }
  }
  function visibility() {
    if (document.hidden && running) {
      running = false; clearInterval(timer); buttons.forEach(b=>b.disabled=true);
      el('extraClose').hidden = true;
      el('extraStart').disabled = false; el('extraMessage').textContent = 'Challenge stopped. Start again when ready.';
    }
  }
  render(); window.addEventListener('keydown',keydown); document.addEventListener('visibilitychange',visibility);
  return () => { running = false; clearInterval(timer); window.removeEventListener('keydown',keydown); document.removeEventListener('visibilitychange',visibility); };
}
