// البناء الحر: ضع المبنى أمامك في أي مكان مع معاينة شبحية وتأثير المطر ومهارة البناء
const BUILDS = {
  wall:  { name: 'سور خشب', icon: '🪵', wood: 4, stone: 0, hp: 160, r: 20 },
  rock:  { name: 'سور حجر', icon: '🧱', wood: 0, stone: 5, hp: 340, r: 20 },
  gate:  { name: 'بوابة', icon: '🚪', wood: 6, stone: 0, hp: 200, r: 22 },
  tower: { name: 'برج رماة', icon: '🏹', wood: 12, stone: 8, hp: 300, r: 26 },
  fire:  { name: 'نار علاج', icon: '🔥', wood: 5, stone: 2, hp: 80, r: 14 }
};
const Build = {
  list: [], cells: new Map(), type: null,
  cost(b) {
    if (Game.mode === 'sandbox') return { wood: 0, stone: 0 };
    const m = Meta.costMult();
    return { wood: Math.ceil(b.wood * m), stone: Math.ceil(b.stone * m) };
  },
  reset(saved) {
    this.list = []; this.cells.clear(); this.cancel();
    if (saved) saved.forEach(s => this.add(s.type, s.x, s.y, Teams.list[s.team], s.hp));
    else if (Game.mode !== 'survival') this.enemyForts();
  },
  enemyForts() {
    for (const t of Teams.list.slice(1)) {
      for (let i = 0; i < 24; i++) {
        if (i % 6 < 2) continue;
        const a = i / 24 * Math.PI * 2, x = t.x + Math.cos(a) * 250, y = t.y + Math.sin(a) * 250;
        if (World.terrain(x, y) !== 'water') this.add(i % 6 < 4 ? 'wall' : 'rock', x, y, t);
      }
      this.add('tower', t.x - 90, t.y + 40, t);
    }
  },
  key(x, y) { return Math.floor(x / 100) + ',' + Math.floor(y / 100); },
  add(type, x, y, team, hp) {
    const s = { type, x, y, team, r: BUILDS[type].r, max: BUILDS[type].hp, hp: hp || BUILDS[type].hp, cool: 0, flash: 0 };
    this.list.push(s);
    const k = this.key(x, y); if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(s);
    return s;
  },
  remove(s) {
    this.list = this.list.filter(o => o !== s);
    const c = this.cells.get(this.key(s.x, s.y)); if (c) { const idx = c.indexOf(s); if (idx >= 0) c.splice(idx, 1); }
  },
  near(x, y) {
    const out = [], i = Math.floor(x / 100), j = Math.floor(y / 100);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) { const c = this.cells.get(a + ',' + b); if (c) out.push(...c); }
    return out;
  },
  blocks(x, y, rad, team) {
    return this.near(x, y).some(s => !(s.type === 'gate' && s.team === team) && s.type !== 'fire' && Math.hypot(s.x - x, s.y - y) < s.r + rad - 2);
  },
  enemyAt(u, reach) {
    let best = null, bd = 1e9;
    for (const s of this.near(u.x, u.y)) { const d = Math.hypot(s.x - u.x, s.y - u.y) - s.r; if (s.team !== u.team && d < reach && d < bd) { bd = d; best = s; } }
    return best;
  },
  hurt(s, dmg, by) {
    if (s.hp <= 0) return;
    s.hp -= dmg; s.flash = 0.1; Sound.play('chop', s);
    for (let i = 0; i < 4 && Teams.fx.length < 180; i++) Teams.fx.push({ x: s.x, y: s.y, vx: Math.random() * 130 - 65, vy: Math.random() * 130 - 65, life: 0.35, c: s.type === 'rock' ? '#b0b8c4' : '#a06a30' });
    if (s.hp <= 0) {
      if (Math.hypot(s.x - Player.x, s.y - Player.y) < 350) Camera.shake(6);
      if (by && by.isPlayer && s.team !== Player.team) Meta.addStat('buildingsDestroyed', 1);
      this.remove(s);
    }
  },
  spot() { return { x: Player.x + Math.cos(Player.angle) * 58, y: Player.y + Math.sin(Player.angle) * 58 }; },
  problem() {
    if (!this.type) return null;
    const b = BUILDS[this.type], c = this.cost(b), p = this.spot();
    if (Player.wood < c.wood || Player.stone < c.stone) return 'الموارد لا تكفي';
    if (World.terrain(p.x, p.y) === 'water') return 'لا يمكن البناء على الماء';
    if (this.near(p.x, p.y).some(s => Math.hypot(s.x - p.x, s.y - p.y) < (s.r + b.r) * 0.75)) return 'المكان مشغول';
    if (World.near(p.x - 80, p.y - 80, p.x + 80, p.y + 80).some(o => Math.hypot(o.x - p.x, o.y - p.y) < o.r + b.r - 6)) return 'أزل الشجرة أو الصخرة أولاً';
    if (Teams.units.some(u => u.team !== Player.team && u.dead <= 0 && Math.hypot(u.x - p.x, u.y - p.y) < b.r + 8)) return 'يوجد عدو هنا';
    if (this.list.filter(s => s.team === Player.team).length >= 150) return 'بلغت الحد الأعلى 150';
    return null;
  },
  place() {
    if (!this.type || Player.dead > 0) return;
    const err = this.problem(); if (err) { Sound.play('error'); return UI.toast(err); }
    const b = BUILDS[this.type], c = this.cost(b), p = this.spot();
    Player.wood -= c.wood; Player.stone -= c.stone; this.add(this.type, p.x, p.y, Player.team);
    Meta.addStat('buildingsBuilt', 1);
    for (const u of Teams.units) {
      const d = Math.hypot(u.x - p.x, u.y - p.y), need = b.r + 14; if (u.team !== Player.team || d >= need) continue;
      const start = d ? Math.atan2(u.y - p.y, u.x - p.x) : 0;
      for (let k = 0; k < 12; k++) { const a = start + k * 0.52, x = p.x + Math.cos(a) * need, y = p.y + Math.sin(a) * need; if (!World.blocked(x, y, 9, u.team)) { u.x = x; u.y = y; break; } }
    }
    Sound.play('build', p); UI.mapT = 0;
  },
  demolish() {
    const p = this.spot(), s = this.near(p.x, p.y).filter(s => s.team === Player.team && Math.hypot(s.x - p.x, s.y - p.y) < 55)
      .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    if (!s) { Sound.play('error'); return UI.toast('لا يوجد مبنى لك أمامك'); }
    const b = BUILDS[s.type]; Player.wood += b.wood >> 1; Player.stone += b.stone >> 1; this.remove(s); Sound.play('chop', p);
    UI.toast('تم الهدم (استرجاع 50%)');
  },
  select(type) { this.type = type; document.querySelectorAll('#buildbar [data-t]').forEach(b => b.classList.toggle('sel', b.dataset.t === type)); },
  selectIndex(idx) { const keys = Object.keys(BUILDS); if (idx >= 0 && idx < keys.length) this.select(keys[idx]); },
  cycle(dir) { const keys = Object.keys(BUILDS); this.select(keys[(keys.indexOf(this.type) + dir + keys.length) % keys.length]); },
  toggle() {
    const bar = UI.$('buildbar');
    if (bar.classList.contains('hidden')) { bar.classList.remove('hidden'); UI.$('hotbar').classList.add('hidden'); this.select('wall'); }
    else this.cancel();
  },
  cancel() {
    this.type = null;
    const bar = UI.$('buildbar'); if (bar) bar.classList.add('hidden');
    const hb = UI.$('hotbar'); if (hb) hb.classList.remove('hidden');
  },
  init() {
    const row = UI.$('buildtypes');
    Object.keys(BUILDS).forEach((k, idx) => {
      const b = BUILDS[k], el = document.createElement('button'); el.dataset.t = k;
      el.innerHTML = `${b.icon} ${b.name}<small>${b.wood ? 'خشب ' + b.wood : ''} ${b.stone ? 'حجر ' + b.stone : ''}</small>`;
      el.onclick = () => this.select(k); row.appendChild(el);
    });
    UI.$('btnBuild').onclick = () => this.toggle();
    UI.$('btnPlace').onclick = () => this.place();
    UI.$('btnDemolish').onclick = () => this.demolish();
    UI.$('btnCloseBuild').onclick = () => this.cancel();
  },
  update(dt) {
    const rain = Sky.weather === 'rain';
    const range = rain ? 210 : 300;
    for (const s of [...this.list]) {
      s.flash -= dt; s.cool -= dt;
      if (s.type === 'tower' && s.cool <= 0) {
        s.cool = 0.4; const t = Teams.nearestEnemy(s, range);
        if (t) { s.cool = 1.2; Teams.arrows.push({ x: s.x, y: s.y, a: Math.atan2(t.y - s.y, t.x - s.x), life: rain ? 0.52 : 0.7, team: s.team, owner: s, dmg: 11, fire: false }); Sound.play('arrow', s); }
      }
      if (s.type === 'fire') {
        if (rain && Math.hypot(s.x - s.team.x, s.y - s.team.y) > 220) {
          s.hp -= 5.5 * dt;
          if (s.hp <= 0) { this.remove(s); if (s.team === Player.team) UI.toast('🌧️ المطر أطفأ نار العلاج المكشوفة!'); continue; }
        }
        for (const u of Teams.everyone()) if (u.team === s.team && u.dead <= 0 && Math.hypot(u.x - s.x, u.y - s.y) < 100) u.hp = Math.min(u.max || 100, u.hp + 6 * dt);
      }
    }
  },
  drawOne(g, s) {
    const { x, y } = s;
    if (s.type !== 'fire') oval(g, x + 5, y + 7, s.r + 3, s.r + 1, '#00000048');
    if (s.type === 'wall') {
      if (!(typeof Ancient !== 'undefined' && Ancient.draw(g, s.team && s.team.id === 1 ? 'babylon_wall_segment' : 'spear_clan_palisade', x, y, { scale: 0.45 }))) {
        for (const [dx, dy] of [[-9, -9], [9, -9], [-9, 9], [9, 9], [0, 0]]) { circle(g, x + dx, y + dy, 10, '#6b4423'); circle(g, x + dx, y + dy, 6.5, '#b98450'); circle(g, x + dx, y + dy, 2.5, '#8a5a2b'); }
      }
    }
    if (s.type === 'rock') { g.fillStyle = '#5a626e'; g.fillRect(x - 19, y - 19, 38, 38); for (let i = 0; i < 4; i++) { g.fillStyle = i % 3 ? '#9aa3af' : '#bec6d0'; g.fillRect(x - 17 + (i % 2) * 18, y - 17 + (i >> 1) * 18, 16, 16); } }
    if (s.type === 'gate') { g.fillStyle = '#7a4e26'; g.fillRect(x - 21, y - 21, 42, 42); for (let i = -14; i <= 14; i += 14) line(g, x + i, y - 19, x + i, y + 19, 9, '#a8713c'); line(g, x - 20, y, x + 20, y, 5, '#3b3b40'); }
    if (s.type === 'tower') {
      if (!(typeof Ancient !== 'undefined' && Ancient.draw(g, 'spear_clan_watchtower', x, y, { scale: 0.56 }))) {
        circle(g, x, y, 27, '#6b4423'); circle(g, x, y, 22, '#c89a62'); for (let i = 0; i < 8; i++) circle(g, x + Math.cos(i * 0.785) * 25, y + Math.sin(i * 0.785) * 25, 5, '#8a5a2b'); circle(g, x, y, 9, '#f1c27d'); circle(g, x - 2, y, 7, '#3b2a20');
      }
    }
    if (s.type === 'fire') {
      for (let i = 0; i < 7; i++) circle(g, x + Math.cos(i * 0.9) * 13, y + Math.sin(i * 0.9) * 13, 4.5, '#666');
      const f = Math.sin(Game.time * 11 + x) * 2;
      circle(g, x, y, 13 + f, 'rgba(255,122,26,0.28)');
      circle(g, x, y, 9 + f, '#ff7a1a'); circle(g, x, y, 5 + f * 0.5, '#ffe066');
    }
    if (s.team) { g.fillStyle = s.team.color; g.fillRect(x - 5, y - s.r - 3, 10, 7); }
    if (s.flash > 0) circle(g, x, y, s.r, '#fff6');
    if (s.hp < s.max) { g.fillStyle = '#000a'; g.fillRect(x - 18, y + s.r, 36, 5); g.fillStyle = '#ffd23f'; g.fillRect(x - 17, y + s.r + 1, 34 * s.hp / s.max, 3); }
  },
  draw(g, seen) {
    this.list.filter(seen).forEach(s => this.drawOne(g, s));
    if (this.type && Player.dead <= 0) {
      const p = this.spot(), err = this.problem(), r = BUILDS[this.type].r;
      g.save();
      g.globalAlpha = 0.55;
      this.drawOne(g, { type: this.type, x: p.x, y: p.y, r, hp: 1, max: 1, flash: 0, team: Player.team });
      g.globalAlpha = 0.85; g.strokeStyle = err ? '#ff3b3b' : '#3dff6e'; g.lineWidth = 2.5; g.setLineDash([5, 4]);
      g.beginPath(); g.arc(p.x, p.y, r + 6, 0, Math.PI * 2); g.stroke();
      g.restore();
    }
  }
};
