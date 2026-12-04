// نظام التحكم باللمس المتعدد للهواتف المحمولة (عصا تحكم عائمة + أزرار لمس كاملة بدون أزرار حاسوب)
const Input2 = {
  x: 0, y: 0, aimAngle: -1.57, hasAim: false, held: {}, taps: {},
  tapped() { return false; },
  reset() {}
};

const Input = {
  mode: 'touch',
  x: 0, y: 0, aimAngle: -1.57, hasAim: false, swap: false, stick: null,
  held: {}, taps: {},

  init(canvas) {
    canvas.addEventListener('pointerdown', e => {
      const onSide = this.swap ? e.clientX > innerWidth / 2 : e.clientX < innerWidth / 2;
      if (this.stick || !onSide || UI.screen !== 'play') return;
      this.stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    });
    canvas.addEventListener('pointermove', e => {
      if (this.stick && e.pointerId === this.stick.id) {
        this.stick.x = e.clientX;
        this.stick.y = e.clientY;
      }
    });
    const end = e => { if (this.stick && e.pointerId === this.stick.id) this.stick = null; };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => canvas.addEventListener(n, end));
    addEventListener('blur', () => this.reset());
    document.addEventListener('contextmenu', e => e.preventDefault());
  },

  button(id, name) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      e.stopPropagation();
      this.held[name] = true;
      this.taps[name] = true;
      el.classList.add('on');
    });
    const up = () => {
      this.held[name] = false;
      el.classList.remove('on');
    };
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => el.addEventListener(n, up));
  },

  setMode() { this.mode = 'touch'; },
  tapped(name) { const t = this.taps[name]; this.taps[name] = false; return !!t; },
  reset() {
    this.stick = null; this.held = {}; this.taps = {}; this.x = 0; this.y = 0;
    document.querySelectorAll('.on').forEach(b => b.classList.remove('on'));
  },

  update() {
    if (this.stick) {
      let x = (this.stick.x - this.stick.ox) / 52;
      let y = (this.stick.y - this.stick.oy) / 52;
      const len = Math.hypot(x, y);
      if (len > 1) { x /= len; y /= len; }
      this.x = x; this.y = y;
      if (len > 0.15) this.aimAngle = Math.atan2(y, x);
    } else {
      this.x = 0; this.y = 0;
    }
    this.hasAim = false;
  },

  draw(ctx) {
    const s = this.stick;
    if (!s || UI.screen !== 'play') return;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.strokeStyle = 'rgba(255,217,120,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(s.ox, s.oy, 54, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,217,120,0.65)';
    ctx.beginPath(); ctx.arc(s.ox + this.x * 50, s.oy + this.y * 50, 24, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
};
