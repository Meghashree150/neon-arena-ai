export const MODES = {
  hunt: { name: 'Core Rush', duration: 90, description: 'Collect energy cores while adaptive rivals track your movement.', bots: 3 },
  survival: { name: 'Survival', duration: 60, description: 'Stay alive as relentless rivals close in.', bots: 4 },
  sprint: { name: 'Time Trial', duration: 45, description: 'Collect as many energy cores as possible before time expires.', bots: 1 }
};
export const LEVELS = {
  relaxed: { name: 'Relaxed', speed: 65, reaction: 0.8 },
  adaptive: { name: 'Adaptive', speed: 96, reaction: 0.42 },
  expert: { name: 'Expert', speed: 125, reaction: 0.22 }
};
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export class Arena {
  constructor(mode = 'hunt', level = 'adaptive', random = Math.random) {
    this.mode = mode; this.level = level; this.random = random;
    this.width = 900; this.height = 480;
    this.reset();
  }
  reset() {
    this.elapsed = 0; this.score = 0; this.coresCollected = 0; this.health = 3;
    this.invulnerable = 0; this.finished = false; this.movingTime = 0;
    this.player = { x: 260, y: 260, vx: 0, vy: 0 };
    this.bots = Array.from({ length: MODES[this.mode].bots }, (_, i) => ({
      x: 590 + (i % 2) * 130, y: 125 + i * 85, timer: 0, tx: 0, ty: 0, state: 'Patrol'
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
  step(dt, input = { x: 0, y: 0 }) {
    if (this.finished) return;
    dt = clamp(dt, 0, 0.05);
    this.elapsed += dt;
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    const len = Math.hypot(input.x, input.y) || 1;
    const p = this.player;
    p.vx = input.x / len * 205; p.vy = input.y / len * 205;
    if (input.x || input.y) this.movingTime += dt;
    p.x = clamp(p.x + p.vx * dt, 19, this.width - 19);
    p.y = clamp(p.y + p.vy * dt, 19, this.height - 19);
    for (let i = this.cores.length - 1; i >= 0; i--) {
      if (distance(p, this.cores[i]) < 27) {
        this.effects.push({ x: this.cores[i].x, y: this.cores[i].y, life: 0.65 });
        this.cores.splice(i, 1); this.coresCollected++; this.score += 100; this.spawnCore();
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
      const speed = settings.speed * (1 + Math.min(this.elapsed / 180, 0.3));
      b.x = clamp(b.x + (b.tx - b.x) / d * Math.min(d, speed * dt), 18, 882);
      b.y = clamp(b.y + (b.ty - b.y) / d * Math.min(d, speed * dt), 18, 462);
      if (distance(b, p) < 32 && this.invulnerable <= 0) {
        this.health--; this.invulnerable = 2;
        this.effects.push({ x: p.x, y: p.y, life: 0.65 });
      }
    }
    if (this.mode === 'survival') this.score = this.coresCollected * 100 + Math.floor(this.elapsed * 10);
    this.effects.forEach(e => e.life -= dt);
    this.effects = this.effects.filter(e => e.life > 0);
    if (this.health <= 0 || this.elapsed >= MODES[this.mode].duration) this.finished = true;
  }
  result() {
    return { mode: this.mode, level: this.level, score: this.score, cores: this.coresCollected,
      seconds: Math.min(Math.floor(this.elapsed), MODES[this.mode].duration), won: this.health > 0 };
  }
}
