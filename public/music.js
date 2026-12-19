export const TRACKS = {
  pulse: { name: 'Pulse Circuit', bpm: 112, root: 48, scale: [0,3,5,7,10], wave: 'triangle', chords: [0,5,3,7] },
  aurora: { name: 'Aurora Drift', bpm: 82, root: 50, scale: [0,2,5,7,9], wave: 'sine', chords: [0,7,5,2] },
  rush: { name: 'Arcade Rush', bpm: 138, root: 45, scale: [0,3,5,7,10], wave: 'square', chords: [0,3,5,7] }
};
const frequency = midi => 440 * Math.pow(2, (midi - 69) / 12);

export class ArcadeMusic {
  constructor() { this.track = 'pulse'; this.volume = .35; this.enabled = false; this.step = 0; }
  async play(track = this.track, volume = this.volume) {
    this.track = TRACKS[track] ? track : 'pulse'; this.volume = Math.max(0, Math.min(1, volume));
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return false;
      if (!this.ctx) {
        this.ctx = new Context(); this.master = this.ctx.createGain();
        this.master.connect(this.ctx.destination);
      }
      await this.ctx.resume();
      this.enabled = true; this.master.gain.setTargetAtTime(this.volume * .32, this.ctx.currentTime, .05);
      if (!this.timer) { this.next = this.ctx.currentTime + .08; this.step = 0; this.schedule(); this.timer = setInterval(() => this.schedule(), 90); }
      return true;
    } catch { this.enabled = false; return false; }
  }
  note(midi, at, duration, wave, level) {
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = wave; osc.frequency.value = frequency(midi);
    gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(level, at + .018);
    gain.gain.exponentialRampToValueAtTime(.001, at + duration);
    osc.connect(gain); gain.connect(this.master); osc.start(at); osc.stop(at + duration + .02);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
  }
  schedule() {
    if (!this.enabled || !this.ctx) return;
    const track = TRACKS[this.track], beat = 60 / track.bpm, tick = beat / 2;
    if (this.next < this.ctx.currentTime) this.next = this.ctx.currentTime + .04;
    while (this.next < this.ctx.currentTime + .22) {
      const step = this.step % 32, chord = track.chords[Math.floor(step / 8)];
      if (step % 2 === 0) this.note(track.root + chord - 12, this.next, beat * .72, 'sine', .45);
      const motif = [0,2,1,3,2,4,1,2];
      if (step % 8 !== 5 || this.track === 'rush') {
        const tone = track.scale[motif[step % 8]] + chord;
        this.note(track.root + 12 + tone, this.next, tick * .8, track.wave, this.track === 'rush' ? .10 : .18);
      }
      if (step % 8 === 0) {
        this.note(track.root + chord + 7, this.next, beat * 2.8, 'sine', .12);
      }
      this.next += tick; this.step++;
    }
  }
  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.enabled ? this.volume * .32 : 0, this.ctx.currentTime, .05);
  }
  stop() {
    this.enabled = false; clearInterval(this.timer); this.timer = null;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(0, this.ctx.currentTime, .04);
  }
  async changeTrack(track) {
    if (!TRACKS[track]) return;
    const active = this.enabled; this.stop(); this.track = track;
    if (active) await this.play(track, this.volume);
  }
}
