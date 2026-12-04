// الليل والنهار + الطقس الديناميكي المؤثر على اللعب + دعم الشاشة المنقسمة
const Sky = {
  DAY: 360, c: document.createElement('canvas'),
  weather: 'clear', weatherT: 65, drops: [],
  phase() { return (Game.time % this.DAY) / this.DAY; },
  night() { const p = this.phase(); if (p < 0.5) return 0; if (p < 0.6) return (p - 0.5) * 10; if (p < 0.9) return 1; return (1 - p) * 10; },
  twilight() {
    const p = this.phase();
    if (p >= 0.45 && p < 0.55) return 1 - Math.abs(p - 0.5) * 20;
    if (p >= 0.88 && p < 0.98) return 1 - Math.abs(p - 0.93) * 20;
    return 0;
  },
  weatherLabel() { return this.weather === 'rain' ? '🌧️ مطر' : this.weather === 'fog' ? '🌫️ ضباب' : ''; },
  label() {
    const n = this.night();
    const base = n > 0.5 ? '🌙 ليل' : n > 0 ? '🌅 غروب/فجر' : '☀️ نهار';
    const w = this.weatherLabel();
    return w ? `${base} · ${w}` : base;
  },
  update(dt) {
    this.weatherT -= dt;
    if (this.weatherT <= 0) {
      this.weatherT = 55 + Math.random() * 45;
      const r = Math.random();
      this.weather = r < 0.55 ? 'clear' : r < 0.8 ? 'rain' : 'fog';
      if (this.weather === 'rain') UI.toast('🌧️ بدأ المطر! (مدى الرماة أقل والنار المكشوفة تنطفئ)');
      else if (this.weather === 'fog') UI.toast('🌫️ ضباب كثيف! (احذر الكمائن)');
    }
    if (this.weather === 'rain' && Engine.quality !== 'low') {
      const target = Engine.quality === 'high' ? 85 : 45;
      while (this.drops.length < target) this.drops.push({ x: Math.random() * Engine.w, y: Math.random() * Engine.h, l: 12 + Math.random() * 10 });
      for (const d of this.drops) {
        d.x -= 160 * dt; d.y += 560 * dt;
        if (d.y > Engine.h) { d.y = -20; d.x = Math.random() * (Engine.w + 140); }
      }
    } else this.drops = [];
  },
  draw(ctx, cam, vw, vh, ox) {
    const C = cam || Camera, W = vw || Engine.w, H = vh || Engine.h, X0 = ox || 0;
    if (this.weather === 'rain') {
      ctx.fillStyle = 'rgba(15,35,60,0.16)'; ctx.fillRect(X0, 0, W, H);
      ctx.strokeStyle = 'rgba(180,220,255,0.42)'; ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (const d of this.drops) { if (d.x >= X0 && d.x <= X0 + W) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 5, d.y + d.l); } }
      ctx.stroke();
    }
    if (this.weather === 'fog') {
      ctx.fillStyle = `rgba(180,205,200,${this.night() > 0.3 ? 0.28 : 0.18})`;
      ctx.fillRect(X0, 0, W, H);
    }
    const tw = this.twilight();
    if (tw > 0.02 && Engine.quality !== 'low') {
      ctx.fillStyle = `rgba(255,120,40,${0.16 * tw})`; ctx.fillRect(X0, 0, W, H);
    }
    const n = this.night(); if (n <= 0) return;
    const S = Engine.quality === 'high' ? 0.3 : 0.25, w = Math.ceil(W * S), h = Math.ceil(H * S), c = this.c;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const g = c.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h);
    const fogDark = this.weather === 'fog' ? 0.85 : 0.74;
    g.fillStyle = `rgba(6,12,42,${fogDark * n})`; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out';
    const flicker = 1 + Math.sin(Game.time * 9) * 0.04;
    const light = (x, y, r) => {
      const sx = ((x - C.x) * C.zoom + W / 2) * S, sy = ((y - C.y) * C.zoom + H / 2) * S, R = r * flicker * C.zoom * S;
      if (sx < -R || sy < -R || sx > w + R || sy > h + R) return;
      const gr = g.createRadialGradient(sx, sy, 0, sx, sy, R); gr.addColorStop(0, '#000f'); gr.addColorStop(0.55, '#0008'); gr.addColorStop(1, '#0000');
      g.fillStyle = gr; g.fillRect(sx - R, sy - R, R * 2, R * 2);
    };
    light(Player.x, Player.y, this.weather === 'fog' ? 140 : 185);
    if (Game.players === 2) light(Player2.x, Player2.y, this.weather === 'fog' ? 140 : 185);
    for (const t of Teams.list) light(t.x, t.y, 310);
    for (const s of Build.list) if (s.type === 'fire') light(s.x, s.y, 220); else if (s.type === 'tower') light(s.x, s.y, 130);
    for (const r of Teams.arrows) if (r.fire) light(r.x, r.y, 90);
    ctx.drawImage(c, X0, 0, W, H);
  }
};
