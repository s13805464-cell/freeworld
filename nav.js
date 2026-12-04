// خرائط تدفق: تجعل الجنود يلتفون حول البحيرات للوصول إلى هدفهم + آثار أقدام
const Nav = {
  CELL: 60, N: 90, ox: 0, oy: 0, solid: null, fields: new Map(),
  build() {
    this.ox = this.oy = World.SIZE / 2 - this.CELL * this.N / 2;
    this.solid = new Uint8Array(this.N * this.N); this.fields.clear();
    for (let j = 0; j < this.N; j++) for (let i = 0; i < this.N; i++)
      this.solid[j * this.N + i] = World.terrain(this.ox + (i + 0.5) * this.CELL, this.oy + (j + 0.5) * this.CELL) === 'water' ? 1 : 0;
  },
  index(x, y) {
    const i = Math.floor((x - this.ox) / this.CELL), j = Math.floor((y - this.oy) / this.CELL);
    return i < 0 || j < 0 || i >= this.N || j >= this.N ? -1 : j * this.N + i;
  },
  field(name, x, y) {
    const t = this.index(x, y); let f = this.fields.get(name);
    if (f && f.t === t) return f;
    const N = this.N, d = new Int32Array(N * N).fill(1e9), q = new Int32Array(N * N);
    let head = 0, tail = 0;
    if (t >= 0) { d[t] = 0; q[tail++] = t; }
    while (head < tail) {
      const c = q[head++], i = c % N;
      for (const n of [i > 0 ? c - 1 : -1, i < N - 1 ? c + 1 : -1, c - N, c + N])
        if (n >= 0 && n < N * N && !this.solid[n] && d[n] > d[c] + 1) { d[n] = d[c] + 1; q[tail++] = n; }
    }
    f = { t, d }; this.fields.set(name, f); return f;
  },
  dir(u, name, x, y) {
    const direct = Math.atan2(y - u.y, x - u.x), c = this.index(u.x, u.y);
    if (c < 0 || Math.hypot(x - u.x, y - u.y) < 150) return direct;
    const f = this.field(name, x, y), N = this.N, ci = c % N, cj = (c / N) | 0;
    let best = f.d[c], bi = -1, bj = -1;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const i = ci + a, j = cj + b;
      if (i < 0 || j < 0 || i >= N || j >= N) continue;
      if (a && b && (this.solid[cj * N + i] || this.solid[j * N + ci])) continue;
      const v = f.d[j * N + i] + (a && b ? -0.1 : 0);
      if (v < best) { best = v; bi = i; bj = j; }
    }
    if (bi < 0) return direct;
    return Math.atan2(this.oy + (bj + 0.5) * this.CELL - u.y, this.ox + (bi + 0.5) * this.CELL - u.x);
  }
};
function walk(u, angle, speed, dt) {
  const s = speed * dt;
  for (const off of [0, 0.6, -0.6, 1.25, -1.25, 2, -2]) {
    const a = angle + off * u.side, nx = u.x + Math.cos(a) * s, ny = u.y + Math.sin(a) * s;
    if (!World.blocked(nx, ny, u.r * 0.8, u.team)) {
      const prevW = Math.floor(u.walk / 2.2);
      u.x = nx; u.y = ny; u.angle = a; u.moving = true; u.walk += s * 0.11;
      if (Math.floor(u.walk / 2.2) !== prevW && Math.abs(u.x - Player.x) < 700 && Math.abs(u.y - Player.y) < 700) {
        World.addFootprint(u.x, u.y, a);
      }
      if (off) { u.detour = (u.detour || 0) + dt; if (u.detour > 1.5) { u.side *= -1; u.detour = 0; } }
      return true;
    }
  }
  u.side *= -1; return false;
}
