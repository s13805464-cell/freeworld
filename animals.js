// الحيوانات: غزلان وأرانب وخراف وثعالب وذئاب وفراشات + ترويض الذئاب وركوب الغزلان
const KINDS = {
  deer: { hp: 40, speed: 150, size: 1.2, body: '#a8703e', flee: 170, tameable: true },
  rabbit: { hp: 10, speed: 140, size: 0.55, body: '#e9e4da', flee: 120 },
  sheep: { hp: 35, speed: 70, size: 1, body: '#f4f1e8', flee: 90 },
  fox: { hp: 25, speed: 135, size: 0.8, body: '#e2701f', flee: 130 },
  wolf: { hp: 55, speed: 130, size: 1.1, body: '#7b8089', hunt: 260, tameable: true },
  lion: { hp: 80, speed: 155, size: 1.15, body: '#d49a3a', hunt: 290, sheet: 'animal_lion_sheet' },
  camel: { hp: 65, speed: 120, size: 1.15, body: '#cfa86e', flee: 120, tameable: true, mountSpeed: 1.72, sheet: 'animal_camel_sheet' },
  horse: { hp: 60, speed: 170, size: 1.15, body: '#7a4b2a', flee: 150, tameable: true, mountSpeed: 1.95, sheet: 'animal_horse_sheet' }
};
const Animals = {
  list: [], flies: [],
  spawnAll() {
    const types = Game.mode === 'zombie' ? { wolf: 8 } : { deer: 38, rabbit: 42, sheep: 26, fox: 18, wolf: 22, lion: 16, camel: 20, horse: 22 };
    this.list = [];
    for (const k in types) for (let i = 0; i < types[k]; i++) { const a = { kind: k }; this.place(a); this.list.push(a); }
    this.flies = Array.from({ length: 16 }, (_, i) => ({ x: Player.x + Math.random() * 600 - 300, y: Player.y + Math.random() * 400 - 200, p: i, c: ['#ffd23f', '#ff7ab6', '#7ad7ff', '#fff'][i % 4] }));
  },
  place(a) {
    const c = World.SIZE / 2;
    for (let i = 0; i < 80; i++) {
      a.x = c + (Math.random() - 0.5) * 11500; a.y = c + (Math.random() - 0.5) * 11500;
      if (!World.blocked(a.x, a.y, 20) && !World.bases.some(b => Math.hypot(a.x - b.x, a.y - b.y) < 400)) break;
    }
    Object.assign(a, { hp: KINDS[a.kind].hp, max: KINDS[a.kind].hp, angle: Math.random() * 7, walk: 0, t: 0, dead: 0, r: 11, side: 1, moving: false, cool: 0, go: 0, flash: 0, tamed: false, team: null });
  },
  spawnDireWolf(x, y) {
    const a = { kind: 'wolf', x, y, hp: 85, max: 85, angle: Math.random() * 7, walk: 0, t: 0, dead: 0, r: 12, side: 1, moving: false, cool: 0, go: 0, flash: 0, tamed: false, team: null };
    this.list.push(a);
  },
  nearTameable() {
    return this.list.find(a => a.dead <= 0 && KINDS[a.kind].tameable && Math.hypot(a.x - Player.x, a.y - Player.y) < 62);
  },
  tame(a, by) {
    const p = by || Player;
    if (a.tamed && (a.kind === 'deer' || a.kind === 'camel' || a.kind === 'horse')) {
      if (p.mount === a) { p.mount = null; UI.toast('ترجّلت عن الغزال'); }
      else { p.mount = a; UI.toast('ركبت الغزال! سرعة مضاعفة 🦌'); }
      Sound.play('ui');
      return;
    }
    if (a.tamed) return UI.toast('هذا الذئب مروّض بالفعل ويتبعك');
    if (p.food < 1) { Sound.play('error'); return UI.toast('تحتاج 1 طعام للترويض'); }
    p.food--;
    a.tamed = true;
    a.team = p.team;
    a.hp = a.max = KINDS[a.kind].hp + 25;
    Sound.play('heal');
    Meta.addStat('tamed', 1);
    Teams.popup(a.x, a.y - 24, 'تم الترويض! ♥', '#7dff8a');
    if (a.kind === 'deer' || a.kind === 'camel' || a.kind === 'horse') { p.mount = a; UI.toast('روّضت ' + (a.kind === 'horse' ? 'الحصان 🐎' : a.kind === 'camel' ? 'الجمل 🐪' : 'الغزال 🦌') + ' وركبته!'); }
    else UI.toast('روّضت ذئباً! سيقاتل بجانبك 🐺');
  },
  hitOne(a, dmg) {
    if (a.tamed) return;
    a.hp -= dmg; a.t = 0; a.flash = 0.12;
    if (Teams.popup) Teams.popup(a.x, a.y - 16, '-' + Math.round(dmg), '#ffd23f');
    if (a.hp <= 0) {
      a.dead = 25; Player.food++; Player.hp = Math.min(Meta.maxHp(), Player.hp + 12);
      if (a.kind === 'wolf') Meta.addStat('wolves', 1);
      UI.toast('+1 طعام (+12 صحة)');
      if (Teams.popup) Teams.popup(Player.x, Player.y - 28, '+1 طعام', '#7dff8a');
    }
  },
  hit(u, w) {
    for (const a of this.list) {
      if (a.dead > 0 || a.tamed) continue;
      const d = Math.hypot(a.x - u.x, a.y - u.y);
      let g = Math.atan2(a.y - u.y, a.x - u.x) - u.angle; g = Math.atan2(Math.sin(g), Math.cos(g));
      if (d < w.range + 14 && Math.abs(g) < 1.1) this.hitOne(a, w.dmg);
    }
  },
  hitAt(x, y, dmg) { const a = this.list.find(a => a.dead <= 0 && !a.tamed && Math.hypot(a.x - x, a.y - y) < 15); if (a) this.hitOne(a, dmg); return !!a; },
  update(dt) {
    const people = Teams.everyone().filter(u => u.dead <= 0);
    for (const a of this.list) {
      if (a.dead > 0) { a.dead -= dt; if (a.dead <= 0) this.place(a); continue; }
      const rider = Player.mount === a ? Player : (Game.players === 2 && Player2.mount === a ? Player2 : null);
      if (rider) { a.x = rider.x; a.y = rider.y; a.angle = rider.angle; continue; }
      if (!a.tamed && (Math.abs(a.x - Player.x) > 1200 || Math.abs(a.y - Player.y) > 1200)) continue;
      const k = KINDS[a.kind]; a.t -= dt; a.cool -= dt; a.flash = Math.max(0, (a.flash || 0) - dt); a.moving = false;

      if (a.tamed) {
        if (a.kind === 'wolf') {
          let foe = null, bd = 320;
          for (const p of people) {
            if (p.team === (a.team || Player.team)) continue;
            const d = Math.hypot(p.x - a.x, p.y - a.y);
            if (d < bd) { bd = d; foe = p; }
          }
          if (foe) {
            const to = Math.atan2(foe.y - a.y, foe.x - a.x);
            if (bd > 28) walk(a, to, 175, dt);
            else { a.angle = to; if (a.cool <= 0) { a.cool = 0.9; Teams.hurt(foe, 14, Player); } }
          } else {
            const dp = Math.hypot(Player.x - a.x, Player.y - a.y);
            if (dp > 85) walk(a, Math.atan2(Player.y - a.y, Player.x - a.x), 170, dt);
          }
        } else {
          const dp = Math.hypot(Player.x - a.x, Player.y - a.y);
          if (dp > 95) walk(a, Math.atan2(Player.y - a.y, Player.x - a.x), 155, dt);
        }
        continue;
      }

      if (a.t <= 0) {
        a.t = 0.4 + Math.random(); let n = null, nd = k.hunt || k.flee;
        for (const p of people) { const d = Math.hypot(p.x - a.x, p.y - a.y); if (d < nd) { nd = d; n = p; } }
        a.prey = n;
        if (!n) { a.go = Math.random() < 0.45 ? 0.3 : 0; if (a.go) a.angle = Math.random() * 7; }
      }
      const p = a.prey;
      if (p && p.dead <= 0) {
        const to = Math.atan2(p.y - a.y, p.x - a.x), d = Math.hypot(p.x - a.x, p.y - a.y);
        if (k.hunt) { if (d > 28) walk(a, to, k.speed, dt); else { a.angle = to; if (a.cool <= 0) { a.cool = 1.2; Teams.hurt(p, 8, null); } } }
        else walk(a, to + Math.PI, k.speed, dt);
      } else if (a.go) walk(a, a.angle, k.speed * a.go, dt);
    }
    for (const f of this.flies) {
      f.p += dt; f.x += Math.cos(f.p * 1.3) * 25 * dt; f.y += Math.sin(f.p * 1.9) * 25 * dt;
      if (Math.abs(f.x - Player.x) > 500) f.x = Player.x - (f.x - Player.x) * 0.9;
      if (Math.abs(f.y - Player.y) > 350) f.y = Player.y - (f.y - Player.y) * 0.9;
    }
  },
  draw(g, a) {
    if (Player.mount === a || (Game.players === 2 && Player2.mount === a)) return;
    const k = KINDS[a.kind], s = Math.sin(a.walk) * (a.moving ? 4 : 0);
    g.save(); g.translate(a.x, a.y); g.scale(k.size, k.size);
    if (a.dead > 0) { if (a.dead > 22) oval(g, 0, 0, 14, 8, '#7a1d1d88'); g.restore(); return; }
    if (k.sheet && typeof IronPack !== 'undefined' && IronPack.get(k.sheet)) {
      const fr = a.moving ? Math.floor(a.walk) % 4 : 0;
      oval(g, 2, 6, 18, 12, '#0004');
      if (a.tamed) { g.strokeStyle = '#7dff8a'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.stroke(); }
      IronPack.draw(g, k.sheet, 0, 0, { frame: fr, scale: 0.72, rotation: a.angle + 1.57 });
      if (a.flash > 0) circle(g, 0, 0, 14, '#ffffff77');
      g.restore();
      if (a.hp < a.max && a.dead <= 0) { g.fillStyle = '#000a'; g.fillRect(a.x - 14, a.y - 24, 28, 4); g.fillStyle = a.tamed ? '#7dff8a' : '#e5534b'; g.fillRect(a.x - 13, a.y - 23, 26 * a.hp / a.max, 2); }
      return;
    }
    oval(g, 2, 6, 17, 11, '#00000038');
    if (a.tamed) { g.strokeStyle = '#7dff8a'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 18, 0, 7); g.stroke(); }
    g.rotate(a.angle);
    for (const [x, y, p] of [[9, -8, 1], [9, 8, -1], [-9, -8, -1], [-9, 8, 1]]) oval(g, x + s * p, y, 4, 2.5, '#4a3526');
    if (a.kind === 'sheep') for (const [x, y] of [[-9, 0], [-3, -6], [-3, 6], [4, -5], [4, 5], [0, 0], [8, 0]]) circle(g, x, y, 7, k.body);
    else { oval(g, 0, 0, 14, 8.5, k.body); oval(g, -2, -2, 9, 3, '#ffffff38'); }
    if (a.tamed) line(g, 10, -5, 10, 5, 3, Player.team ? Player.team.color : '#2d8cff');
    const head = a.kind === 'sheep' ? '#3d332c' : k.body;
    if (a.kind === 'fox' || a.kind === 'wolf') { oval(g, -19, s * 0.6, 9, 4, k.body); circle(g, -26, s * 0.6, 2.5, '#fff'); }
    else circle(g, -14, 0, 3.5, '#fff');
    if (a.kind === 'rabbit') { oval(g, 8, -4, 9, 2.6, k.body); oval(g, 8, 4, 9, 2.6, k.body); }
    else { oval(g, 14, -6, 4, 2.5, head); oval(g, 14, 6, 4, 2.5, head); }
    oval(g, 16, 0, 7, 5.5, head); circle(g, 22, 0, 1.8, '#221');
    circle(g, 18, -2.5, 1, a.kind === 'wolf' && !a.tamed ? '#ff4' : '#111'); circle(g, 18, 2.5, 1, a.kind === 'wolf' && !a.tamed ? '#ff4' : '#111');
    if (a.kind === 'deer') { for (const y of [-1, 1]) { line(g, 13, 4 * y, 7, 14 * y, 2, '#e8d7b0'); line(g, 10, 9 * y, 15, 13 * y, 2, '#e8d7b0'); } circle(g, -4, -2, 1.5, '#fff8'); circle(g, 2, 3, 1.5, '#fff8'); }
    if (a.flash > 0) circle(g, 0, 0, 14, '#ffffff77');
    g.restore();
    if (a.hp < a.max && a.dead <= 0) { g.fillStyle = '#000a'; g.fillRect(a.x - 14, a.y - 22, 28, 4); g.fillStyle = a.tamed ? '#7dff8a' : '#e5534b'; g.fillRect(a.x - 13, a.y - 21, 26 * a.hp / a.max, 2); }
  },
  drawFlies(g) { for (const f of this.flies) { const w = 1 + Math.abs(Math.sin(f.p * 14)) * 3; oval(g, f.x - w / 2, f.y, w, 3, f.c); oval(g, f.x + w / 2, f.y, w, 3, f.c); line(g, f.x, f.y - 3, f.x, f.y + 3, 1, '#222'); } }
};
