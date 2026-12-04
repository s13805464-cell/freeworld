// محرك العالم الحر - النواة (رخصة MIT)
const Engine = {
  canvas: null, ctx: null, w: 0, h: 0, dpr: 1, fps: 60, quality: 'high',
  init(id) {
    this.canvas = document.getElementById(id);
    this.ctx = this.canvas.getContext('2d');
    addEventListener('resize', () => this.resize());
    this.resize();
  },
  resize() {
    const maxDpr = this.quality === 'low' ? 1 : this.quality === 'medium' ? 1.5 : 2;
    this.dpr = Math.min(devicePixelRatio || 1, maxDpr);
    this.w = innerWidth; this.h = innerHeight;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
  },
  start(update, render) {
    const STEP = 1 / 60;
    let last = performance.now(), acc = 0;
    const frame = now => {
      const dt = Math.min((now - last) / 1000, 0.25);
      last = now; acc += dt;
      if (dt > 0) this.fps += (1 / dt - this.fps) * 0.05;
      while (acc >= STEP) { update(STEP); acc -= STEP; }
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      render(this.ctx);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
};
addEventListener('error', e => {
  const box = document.getElementById('error');
  if (box) {
    box.textContent = 'ERROR: ' + e.message + ' @ ' + String(e.filename).split('/').pop() + ':' + e.lineno;
    box.classList.remove('hidden');
  }
});
