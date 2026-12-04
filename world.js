// عالم ضخم مع آثار أقدام، تموجات ماء، تمايل وسقوط الأشجار، وضباب الحرب (Fog of War)
const Fog = {
  CELL: 120, N: 120, ox: 0, oy: 0, grid: null,
  reset(saved) {
    this.ox = this.oy = World.SIZE / 2 - (this.CELL * this.N) / 2;
    this.grid = new Uint8Array(this.N * this.N);
    if (saved && saved.length === this.grid.length) {
      for (let i = 0; i < saved.length; i++) this.grid[i] = saved[i] ? 1 : 0;
    }
  },
  export() {
    if (!this.grid) return [];
    const out = [];
    for (let i = 0; i < this.grid.length; i++) out.push(this.grid[i] ? 1 : 0);
    return out;
  },
  state(x, y) {
    if (!this.grid) return 2;
    const i = Math.floor((x - this.ox) / this.CELL), j = Math.floor((y - this.oy) / this.CELL);
    if (i < 0 || j < 0 || i >= this.N || j >= this.N) return 1;
    return this.grid[j * this.N + i];
  },
  reveal(x, y, rad) {
    if (!this.grid) return;
    const r = Math.ceil(rad / this.CELL);
    const ci = Math.floor((x - this.ox) / this.CELL), cj = Math.floor((y - this.oy) / this.CELL);
    for (let j = cj - r; j <= cj + r; j++) {
      if (j < 0 || j >= this.N) continue;
      for (let i = ci - r; i <= ci + r; i++) {
        if (i < 0 || i >= this.N) continue;
        const wx = this.ox + (i + 0.5) * this.CELL, wy = this.oy + (j + 0.5) * this.CELL;
        if (Math.hypot(wx - x, wy - y) <= rad) this.grid[j * this.N + i] = 2;
      }
    }
  },
  update() {
    if (!this.grid) return;
    for (let i = 0; i < this.grid.length; i++) if (this.grid[i] === 2) this.grid[i] = 1;
    const fogMult = Sky.weather === 'fog' && Sky.night() > 0.3 ? 0.65 : 1;
    this.reveal(Player.x, Player.y, 320 * fogMult);
    if (Game.players === 2) this.reveal(Player2.x, Player2.y, 320 * fogMult);
    if (Player.team) this.reveal(Player.team.x, Player.team.y, 380);
    for (const u of Teams.units) if (u.team === Player.team && u.dead <= 0) this.reveal(u.x, u.y, 190 * fogMult);
    for (const s of Build.list) if (s.team === Player.team) this.reveal(s.x, s.y, s.type === 'tower' ? 440 : 170);
  },
  draw(ctx, b) {
    if (!this.grid || Game.mode === 'sandbox') return;
    const C = this.CELL;
    const i0 = Math.max(0, Math.floor((b.l - this.ox) / C)), i1 = Math.min(this.N - 1, Math.floor((b.r - this.ox) / C));
    const j0 = Math.max(0, Math.floor((b.t - this.oy) / C)), j1 = Math.min(this.N - 1, Math.floor((b.b - this.oy) / C));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const st = this.grid[j * this.N + i];
      if (st === 2) continue;
      ctx.fillStyle = st === 0 ? 'rgba(6,12,10,0.92)' : 'rgba(6,12,10,0.42)';
      ctx.fillRect(this.ox + i * C, this.oy + j * C, C + 1, C + 1);
    }
  }
};

const World = {
  SIZE: 48000, CELL: 40, CHUNK: 400, seed: 1, bases: [], sprites: {}, chunks: new Map(), objs: new Map(), removed: new Set(),
  footprints: [], ripples: [], fallingTrees: [], treeShakes: new Map(),
  reset(seed, removed) {
    this.seed = seed; this.removed = new Set(removed || []);
    this.chunks.clear(); this.objs.clear();
    this.footprints = []; this.ripples = []; this.fallingTrees = []; this.treeShakes.clear();
  },
  hash(x, y, k) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(this.seed + (k || 0) * 1013, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  },
  noise(x, y, k) {
    const xi = Math.floor(x), yi = Math.floor(y), s = t => t * t * (3 - 2 * t);
    const u = s(x - xi), v = s(y - yi);
    const a = this.hash(xi, yi, k), b = this.hash(xi + 1, yi, k), c = this.hash(xi, yi + 1, k), d = this.hash(xi + 1, yi + 1, k);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  },
  terrain(x, y) {
    if (x < 0 || y < 0 || x > this.SIZE || y > this.SIZE) return 'water';
    if (this.bases.some(b => Math.abs(x - b.x) < 330 && Math.abs(y - b.y) < 330 && Math.hypot(x - b.x, y - b.y) < 330)) return 'grass';
    const h = this.noise(x / 700, y / 700, 1) * 0.75 + this.noise(x / 220, y / 220, 2) * 0.25;
    const m = this.noise(x / 1100, y / 1100, 3);
    if (h < 0.3) return 'water';
    if (h < 0.34) return 'sand';
    if (m < 0.32) return 'desert';
    if (m > 0.62) return 'forest';
    return 'grass';
  },
  COLORS: { water: '#2a77ab', sand: '#e6d29a', desert: '#d9b36c', forest: '#3b7841', grass: '#67a84d' },
  addFootprint(x, y, a) {
    if (Engine.quality === 'low' || this.footprints.length > 220) return;
    const t = this.terrain(x, y);
    if (t === 'sand' || t === 'desert') {
      this.footprints.push({ x, y, a, life: 4.5, max: 4.5, c: '#8f6d3b' });
    } else if (t === 'grass' || t === 'forest') {
      if (Math.random() < 0.45) this.footprints.push({ x, y, a, life: 2.5, max: 2.5, c: '#234a26' });
    }
    if (Math.random() < 0.3 && (this.terrain(x + 28, y) === 'water' || this.terrain(x - 28, y) === 'water' || this.terrain(x, y + 28) === 'water' || this.terrain(x, y - 28) === 'water')) {
      this.ripples.push({ x, y, r: 4, maxR: 26, life: 0.9 });
    }
  },
  fallTree(o, angle) {
    this.removed.add(o.key);
    const fx = o.x + Math.cos(angle) * 55, fy = o.y + Math.sin(angle) * 55;
    this.fallingTrees.push({ x: o.x, y: o.y, a: angle, p: 0, life: 12, fx, fy, hit: false });
  },
  updateEffects(dt) {
    for (const f of this.footprints) f.life -= dt;
    this.footprints = this.footprints.filter(f => f.life > 0);
    for (const r of this.ripples) { r.life -= dt; r.r += 24 * dt; }
    this.ripples = this.ripples.filter(r => r.life > 0);
    for (const [k, v] of this.treeShakes) { if (v - dt <= 0) this.treeShakes.delete(k); else this.treeShakes.set(k, v - dt); }
    for (const ft of this.fallingTrees) {
      ft.life -= dt;
      if (ft.p < 1) {
        ft.p = Math.min(1, ft.p + dt * 2.4);
        if (ft.p >= 1 && !ft.hit) {
          ft.hit = true;
          Camera.shake(4);
          Sound.play('hit', { x: ft.fx, y: ft.fy });
          for (const u of Teams.everyone()) {
            if (u.dead <= 0 && !u.isPlayer && Math.hypot(u.x - ft.fx, u.y - ft.fy) < 42) Teams.hurt(u, 35, Player);
          }
          for (const a of Animals.list) {
            if (a.dead <= 0 && Math.hypot(a.x - ft.fx, a.y - ft.fy) < 42) Animals.hitOne(a, 35);
          }
        }
      }
    }
    this.fallingTrees = this.fallingTrees.filter(ft => ft.life > 0);
  },
  chunk(cx, cy) {
    const key = cx + ',' + cy;
    let c = this.chunks.get(key);
    if (c) return c;
    const C = this.CHUNK, T = 10;
    c = document.createElement('canvas'); c.width = c.height = C / 2;
    const g = c.getContext('2d'); g.scale(0.5, 0.5);
    for (let i = 0; i < C; i += T) for (let j = 0; j < C; j += T) {
      const x = cx * C + i, y = cy * C + j;
      const wx = (this.noise(x / 45, y / 45, 11) - 0.5) * 30, wy = (this.noise(x / 45, y / 45, 12) - 0.5) * 30;
      const ter = this.terrain(x + 5 + wx, y + 5 + wy);
      g.fillStyle = this.COLORS[ter]; g.fillRect(i, j, T + 1, T + 1);
      if (ter === 'water') {
        const edge = this.terrain(x + 25, y) !== 'water' || this.terrain(x - 25, y) !== 'water' || this.terrain(x, y + 25) !== 'water' || this.terrain(x, y - 25) !== 'water';
        if (edge) { g.fillStyle = 'rgba(130,220,245,0.28)'; g.fillRect(i, j, T + 1, T + 1); }
      }
      const sh = this.noise(x / 90, y / 90, 13) - 0.5;
      g.fillStyle = sh > 0 ? `rgba(255,255,210,${sh * 0.24})` : `rgba(0,30,20,${-sh * 0.24})`;
      g.fillRect(i, j, T + 1, T + 1);
    }
    for (let n = 0; n < 85; n++) {
      const i = 8 + this.hash(cx * 100 + n, cy, 14) * (C - 16), j = 8 + this.hash(cx, cy * 100 + n, 15) * (C - 16), r = this.hash(cx + n, cy - n, 16);
      const t = this.terrain(cx * C + i, cy * C + j);
      if (t === 'grass' || t === 'forest') {
        if (r < 0.22 && t === 'grass') {
          const col = ['#fff', '#ffd93d', '#ff7eb0', '#b69cff'][n % 4];
          for (let k = 0; k < 5; k++) circle(g, i + Math.cos(k * 1.256) * 3.5, j + Math.sin(k * 1.256) * 3.5, 2.4, col);
          circle(g, i, j, 2, '#f5a300');
        } else for (const d of [-4, 0, 4]) line(g, i, j + 4, i + d, j - 4 - (d ? 0 : 3), 1.8, r < 0.6 ? '#2b6631' : '#8fd068');
      } else if (t !== 'water') oval(g, i, j, 2 + r * 3, 2 + r * 2, '#9c855a99');
      else if (r < 0.32) line(g, i - 8, j, i + 8, j, 2, '#ffffff38');
    }
    this.chunks.set(key, c);
    if (this.chunks.size > 90) this.chunks.delete(this.chunks.keys().next().value);
    return c;
  },
  sprite(type, v) {
    const key = type + v; if (this.sprites[key]) return this.sprites[key];
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.scale(1.28, 1.28);
    if (type === 'tree') {
      oval(g, 58, 61, 34, 31, '#00000048');
      circle(g, 50, 52, 8, '#5a3a1e');
      const cols = [['#1b522b', '#2d753f', '#58ab5f'], ['#275c23', '#438631', '#7ec14d'], ['#824318', '#b86822', '#e8a241']][v];
      for (let k = 0; k < 8; k++) circle(g, 50 + Math.cos(k * 0.785) * 17, 50 + Math.sin(k * 0.785) * 17, 16, cols[0]);
      for (let k = 0; k < 6; k++) circle(g, 46 + Math.cos(k * 1.05) * 12, 45 + Math.sin(k * 1.05) * 12, 12.5, cols[1]);
      for (const [x, y] of [[38, 35], [52, 30], [34, 50], [48, 46], [61, 41]]) circle(g, x, y, 5.5, cols[2]);
      circle(g, 42, 34, 3, '#ffffff22');
    } else {
      oval(g, 57, 58, 25, 20, '#00000048');
      const p = (pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x, y)); g.fill(); };
      p([[28, 52], [35, 34], [55, 28], [72, 42], [70, 62], [50, 70], [33, 66]], '#6b737f');
      p([[35, 34], [55, 28], [60, 44], [42, 52], [28, 52]], '#b4bec9');
      p([[60, 44], [72, 42], [70, 62], [52, 58]], '#89929e');
      p([[37, 36], [49, 32], [47, 39], [36, 43]], '#ffffff33');
    }
    return this.sprites[key] = c;
  },
  object(i, j) {
    const key = i + ',' + j;
    if (this.removed.has(key)) return null;
    if (this.objs.has(key)) return this.objs.get(key);
    const S = 90, x = i * S + 20 + this.hash(i, j, 4) * 50, y = j * S + 20 + this.hash(i, j, 5) * 50;
    const t = this.terrain(x, y), r = this.hash(i, j, 6);
    let o = null;
    if (t !== 'water' && !this.bases.some(b => Math.hypot(x - b.x, y - b.y) < 260)) {
      if (t === 'forest' && r < 0.55) o = { key, x, y, type: 'tree', r: 14, size: 30 };
      else if (t === 'grass' && r < 0.09) o = { key, x, y, type: 'tree', r: 14, size: 28 };
      else if (t === 'desert' && r < 0.07) o = { key, x, y, type: 'rock', r: 18, size: 20 };
      else if (r > 0.97) o = { key, x, y, type: 'rock', r: 16, size: 18 };
    }
    if (this.objs.size > 6000) this.objs.clear();
    this.objs.set(key, o);
    return o;
  },
  near(l, t, r, b) {
    const out = [];
    for (let i = Math.floor(l / 90); i <= Math.floor(r / 90); i++)
      for (let j = Math.floor(t / 90); j <= Math.floor(b / 90); j++) { const o = this.object(i, j); if (o) out.push(o); }
    return out;
  },
  blocked(x, y, rad, team) {
    if (Game.mode === 'zombie') { const c = this.SIZE / 2; if (Math.abs(x - c) > 2350 || Math.abs(y - c) > 2350) return true; return Build.blocks(x, y, rad, team); }
    if (this.terrain(x, y) === 'water' || Build.blocks(x, y, rad, team) || (typeof Cities !== 'undefined' && Cities.blocks(x, y, rad))) return true;
    if (this.fallingTrees.some(ft => ft.p >= 0.8 && Math.hypot(ft.fx - x, ft.fy - y) < 22 + rad)) return true;
    return this.near(x - 100, y - 100, x + 100, y + 100).some(o => Math.hypot(o.x - x, o.y - y) < o.r + rad);
  },
  drawGround(ctx, b) {
    const C = this.CHUNK;
    for (let i = Math.floor(b.l / C); i <= Math.floor(b.r / C); i++)
      for (let j = Math.floor(b.t / C); j <= Math.floor(b.b / C); j++) ctx.drawImage(this.chunk(i, j), i * C, j * C, C + 1, C + 1);
    for (const r of this.ripples) {
      ctx.strokeStyle = `rgba(180,235,255,${r.life * 0.55})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 7); ctx.stroke();
    }
    for (const f of this.footprints) {
      ctx.save();
      ctx.globalAlpha = (f.life / f.max) * 0.45;
      ctx.translate(f.x, f.y); ctx.rotate(f.a);
      oval(ctx, 0, -3, 3.2, 1.8, f.c); oval(ctx, 2, 3, 3.2, 1.8, f.c);
      ctx.restore();
    }
    for (const ft of this.fallingTrees) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, ft.life / 2);
      ctx.translate(ft.x, ft.y); ctx.rotate(ft.a);
      const len = 56 * ft.p;
      line(ctx, 0, 0, len, 0, 10, '#5a3a1e');
      if (ft.p > 0.3) circle(ctx, len + 10, 0, 18 * ft.p, '#2d753f');
      ctx.restore();
    }
  },
  drawObject(ctx, o) {
    if (Game.mode === 'zombie') return;
    const tree = o.type === 'tree', v = tree ? (this.hash(o.x, o.y, 8) < 0.08 ? 2 : this.terrain(o.x, o.y) === 'forest' ? 0 : 1) : 0;
    const s = o.size * (tree ? 2.9 : 3.4);
    ctx.save();
    ctx.translate(o.x, o.y);
    if (tree) {
      const wind = Math.sin(Game.time * 1.8 + o.x * 0.02 + o.y * 0.01) * (Sky.weather === 'rain' ? 0.065 : 0.03);
      const sh = this.treeShakes.get(o.key) || 0;
      const shake = sh > 0 ? Math.sin(Game.time * 55) * 0.12 : 0;
      ctx.rotate(wind + shake);
      if (Math.hypot(o.x - Player.x, o.y - Player.y) < 45) ctx.globalAlpha = 0.45;
    }
    ctx.drawImage(this.sprite(o.type, v), -s / 2, -s / 2, s, s);
    ctx.restore();
  }
};
