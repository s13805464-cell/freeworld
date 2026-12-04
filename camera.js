// كاميرا علوية ناعمة تدعم لاعباً واحداً أو شاشتين منقسمتين (Split-Screen)
function makeCamera() {
  return {
    x: 0, y: 0, zoom: 1, targetZoom: 1, shakeAmt: 0, shakeX: 0, shakeY: 0, shakeEnabled: true,
    follow(t, dt, inp) {
      const k = 1 - Math.exp(-8.5 * dt);
      let tx = t.x, ty = t.y;
      if (inp && inp.hasAim && UI.screen === 'play' && t.dead <= 0) {
        tx += Math.cos(inp.aimAngle) * 30;
        ty += Math.sin(inp.aimAngle) * 30;
      }
      this.x += (tx - this.x) * k;
      this.y += (ty - this.y) * k;
      this.zoom += (this.targetZoom - this.zoom) * (1 - Math.exp(-10 * dt));
      if (this.shakeAmt > 0.1) {
        this.shakeAmt *= Math.exp(-14 * dt);
        this.shakeX = (Math.random() - 0.5) * 2 * this.shakeAmt;
        this.shakeY = (Math.random() - 0.5) * 2 * this.shakeAmt;
      } else { this.shakeAmt = 0; this.shakeX = 0; this.shakeY = 0; }
    },
    snap(t) { this.x = t.x; this.y = t.y; this.shakeAmt = 0; this.shakeX = 0; this.shakeY = 0; },
    setZoom(z) { this.targetZoom = Math.max(0.5, Math.min(2, z)); },
    shake(amt) { if (this.shakeEnabled) this.shakeAmt = Math.min(18, Math.max(this.shakeAmt, amt)); },
    apply(ctx, vw, vh, ox) {
      const w = vw || Engine.w, h = vh || Engine.h, x0 = ox || 0;
      ctx.translate(x0 + w / 2 + this.shakeX, h / 2 + this.shakeY);
      ctx.scale(this.zoom, this.zoom);
      ctx.translate(-this.x, -this.y);
    },
    bounds(vw, vh) {
      const w = vw || Engine.w, h = vh || Engine.h;
      const hw = w / 2 / this.zoom, hh = h / 2 / this.zoom;
      return { l: this.x - hw, t: this.y - hh, r: this.x + hw, b: this.y + hh };
    }
  };
}
const Camera = makeCamera();
const Camera2 = makeCamera();
