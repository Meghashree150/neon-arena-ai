export const MODES = {
  hunt: { name: 'Core Rush', duration: 90, description: 'Clear waves of cores as rivals grow faster and more numerous.', bots: 3 },
  survival: { name: 'Survival', duration: 60, description: 'Stay alive as relentless rivals close in.', bots: 4 },
  sprint: { name: 'Time Trial', duration: 45, description: 'Collect as many energy cores as possible before time expires.', bots: 1 },
  campaign: { name: 'Campaign', duration: 45, description: 'Clear five stages by collecting the target number of cores.', bots: 2 }
};
export const STAGES = [
  { name: 'First light', duration: 45, target: 3, bots: 2, speed: .85 },
  { name: 'Cross current', duration: 45, target: 4, bots: 3, speed: .95 },
  { name: 'Pulse field', duration: 50, target: 5, bots: 3, speed: 1.05 },
  { name: 'Ion chase', duration: 55, target: 6, bots: 4, speed: 1.1 },
  { name: 'Neon frontier', duration: 60, target: 8, bots: 4, speed: 1.2 }
];
export const LEVELS = {
  relaxed: { name: 'Relaxed', speed: 65, reaction: 0.8 },
  adaptive: { name: 'Adaptive', speed: 96, reaction: 0.42 },
  expert: { name: 'Expert', speed: 125, reaction: 0.22 }
};
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export class Arena {
  constructor(mode = 'hunt', level = 'adaptive', random = Math.random, stage = 1) {
    this.mode = mode; this.level = level; this.random = random;
    this.stage = clamp(Math.floor(stage) || 1, 1, STAGES.length);
    this.width = 900; this.height = 480;
    this.reset();
  }
  get duration() { return this.mode === 'campaign' ? STAGES[this.stage - 1].duration : MODES[this.mode].duration; }
  reset() {
    this.elapsed = 0; this.score = 0; this.coresCollected = 0; this.health = 3;
    this.invulnerable = 0; this.finished = false; this.movingTime = 0;
    this.dashCooldown = 0; this.dashTime = 0; this.dashVector = { x: 1, y: 0 };
    this.wave = 1;
    this.shield = false; this.magnetTime = 0; this.powerupsCollected = 0;
    this.powerups = [{ type: 'shield', x: 365, y: 355 }, { type: 'magnet', x: 480, y: 180 }];
    this.powerupTimers = { shield: 0, magnet: 0 };
    this.player = { x: 260, y: 260, vx: 0, vy: 0 };
    const botCount = this.mode === 'campaign' ? STAGES[this.stage - 1].bots : MODES[this.mode].bots;
    this.bots = Array.from({ length: botCount }, (_, i) => ({
      x: 590 + (i % 2) * 130, y: 90 + i * 95, timer: 0, tx: 0, ty: 0, state: 'Patrol'
    }));
    this.cores = [];
    for (let i = 0; i < 6; i++) this.spawnCore();
    this.effects = [];
  }
  spawnCore() {
    let core;
    for (let i = 0; i < 30; i++) {
      core = { x: 55 + this.random() * 790, y: 50 + this.random() * 380 };
      if (distance(core, this.player) > 65 && this.cores.every(c => distance(c, core) > 65)) break;
    }
    this.cores.push(core);
  }
  dash(input = { x: 0, y: 0 }) {
    if (this.finished || this.dashCooldown > 0) return false;
    let x = input.x, y = input.y;
    if (!x && !y) { x = this.player.vx || 0; y = this.player.vy || 0; }
    if (!x && !y) x = 1;
    const length = Math.hypot(x, y);
    this.dashVector = { x: x / length, y: y / length };
    this.dashTime = 0.22; this.dashCooldown = 4.5;
    return true;
  }
  step(dt, input = { x: 0, y: 0 }) {
    if (this.finished) return;
    dt = clamp(dt, 0, 0.05);
    this.elapsed += dt;
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.magnetTime = Math.max(0, this.magnetTime - dt);
    const len = Math.hypot(input.x, input.y) || 1;
    const p = this.player;
    p.vx = input.x / len * 205; p.vy = input.y / len * 205;
    if (this.dashTime > 0) {
      p.vx = this.dashVector.x * 620; p.vy = this.dashVector.y * 620;
      this.dashTime = Math.max(0, this.dashTime - dt);
    }
    if (input.x || input.y) this.movingTime += dt;
    p.x = clamp(p.x + p.vx * dt, 19, this.width - 19);
    p.y = clamp(p.y + p.vy * dt, 19, this.height - 19);
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const item = this.powerups[i];
      if (distance(p, item) < 30) {
        if (item.type === 'shield') this.shield = true;
        if (item.type === 'magnet') this.magnetTime = 7;
        this.powerupsCollected++;
        this.effects.push({ x: item.x, y: item.y, life: 0.65 });
        this.powerups.splice(i, 1); this.powerupTimers[item.type] = 12;
      }
    }
    for (const type of ['shield', 'magnet']) {
      if (this.powerupTimers[type] <= 0) continue;
      this.powerupTimers[type] = Math.max(0, this.powerupTimers[type] - dt);
      if (this.powerupTimers[type] === 0) {
        this.powerups.push({ type, x: 60 + this.random() * 780, y: 55 + this.random() * 370 });
      }
    }
    for (let i = this.cores.length - 1; i >= 0; i--) {
      if (this.magnetTime > 0) {
        const c = this.cores[i], d = distance(p, c);
        if (d > 0 && d < 170) {
          const travel = Math.min(d, 300 * dt);
          c.x += (p.x - c.x) / d * travel; c.y += (p.y - c.y) / d * travel;
        }
      }
      if (distance(p, this.cores[i]) < 27) {
        this.effects.push({ x: this.cores[i].x, y: this.cores[i].y, life: 0.65 });
        this.cores.splice(i, 1); this.coresCollected++; this.score += 100; this.spawnCore();
      }
    }
    if (this.mode === 'hunt') {
      const nextWave = 1 + Math.floor(this.coresCollected / 3);
      if (nextWave > this.wave) {
        this.wave = nextWave;
        const count = Math.min(6, MODES.hunt.bots + this.wave - 1);
        while (this.bots.length < count) {
          const x = p.x < this.width / 2 ? 850 : 50;
          const y = p.y < this.height / 2 ? 430 : 50;
          this.bots.push({ x, y, timer: 0, tx: x, ty: y, state: 'Hunt' });
        }
      }
    }
    const settings = LEVELS[this.level];
    for (let i = 0; i < this.bots.length; i++) {
      const b = this.bots[i]; b.timer -= dt;
      if (b.timer <= 0) {
        b.timer = settings.reaction;
        const distanceToPlayer = distance(b, p);
        if (this.mode === 'sprint' && distanceToPlayer > 220) {
          b.state = 'Patrol'; b.tx = 450 + Math.cos(this.elapsed / 2) * 260; b.ty = 240 + Math.sin(this.elapsed / 2) * 150;
        } else if (distanceToPlayer < 200 || this.mode === 'survival') {
          b.state = 'Intercept';
          const prediction = this.level === 'relaxed' ? 0 : this.level === 'expert' ? 0.85 : 0.48;
          b.tx = clamp(p.x + p.vx * prediction, 20, 880);
          b.ty = clamp(p.y + p.vy * prediction, 20, 460);
        } else {
          b.state = 'Hunt';
          b.tx = p.x; b.ty = p.y;
        }
      }
      const d = Math.hypot(b.tx - b.x, b.ty - b.y) || 1;
      const waveSpeed = this.mode === 'hunt' ? 1 + Math.min((this.wave - 1) * .10, .8) : 1;
      const speed = settings.speed * waveSpeed * (this.mode === 'campaign' ? STAGES[this.stage - 1].speed : 1) * (1 + Math.min(this.elapsed / 180, 0.3));
      b.x = clamp(b.x + (b.tx - b.x) / d * Math.min(d, speed * dt), 18, 882);
      b.y = clamp(b.y + (b.ty - b.y) / d * Math.min(d, speed * dt), 18, 462);
      if (distance(b, p) < 32 && this.invulnerable <= 0) {
        if (this.shield) { this.shield = false; this.invulnerable = 1; }
        else { this.health--; this.invulnerable = 2; }
        this.effects.push({ x: p.x, y: p.y, life: 0.65 });
      }
    }
    if (this.mode === 'survival') this.score = this.coresCollected * 100 + Math.floor(this.elapsed * 10);
    this.effects.forEach(e => e.life -= dt);
    this.effects = this.effects.filter(e => e.life > 0);
    if (this.health <= 0 || this.elapsed >= this.duration ||
      (this.mode === 'campaign' && this.coresCollected >= STAGES[this.stage - 1].target)) this.finished = true;
  }
  result() {
    return { mode: this.mode, level: this.level, stage: this.stage, wave: this.wave, score: this.score, cores: this.coresCollected, powerups: this.powerupsCollected,
      seconds: Math.min(Math.floor(this.elapsed), this.duration), won: this.health > 0 &&
        (this.mode !== 'campaign' || this.coresCollected >= STAGES[this.stage - 1].target) };
  }
}
