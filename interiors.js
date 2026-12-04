// المباني القابلة للدخول باستخدام مجسمات بابل والرمحيون والأطلال + الأثاث الداخلي + دخول الذكاء الاصطناعي
const Buildings = {
  list: [],
  DEFS: {
    house:     { name: 'البيت البابلي المهجور', ext: 'ruin_babylon_house', int: 'interior_babylon_house', w: 480, h: 380, r: 58, scale: 0.72 },
    ziggurat:  { name: 'زقورة بابل المدفونة', ext: 'babylon_ziggurat', int: 'interior_babylon_temple', w: 560, h: 440, r: 74, scale: 0.76 },
    temple:    { name: 'المعبد الأثري المهجور', ext: 'ruin_temple', int: 'interior_babylon_temple', w: 520, h: 420, r: 64, scale: 0.74 },
    longhouse: { name: 'قاعة الرمحيون الطويلة', ext: 'spear_clan_longhouse', int: 'interior_spear_clan_longhouse', w: 500, h: 380, r: 60, scale: 0.75 },
    hut:       { name: 'كوخ الرمحيون', ext: 'spear_clan_hut', int: 'interior_spear_clan_hut', w: 420, h: 340, r: 46, scale: 0.72 },
    barracks:  { name: 'ثكنة الحرس', ext: 'guard_barracks', int: 'interior_guard_barracks', w: 480, h: 380, r: 54, scale: 0.72, iron: true },
    armory:    { name: 'مستودع الأسلحة السري', ext: 'ruined_watchtower', int: 'interior_hidden_armory', w: 460, h: 360, r: 50, scale: 0.72, iron: true },
    tavern:    { name: 'الحانة المهجورة', ext: 'ruined_stone_house', int: 'interior_abandoned_tavern', w: 500, h: 380, r: 56, scale: 0.72, iron: true }
  },
  spawnAll() {
    this.list = [];
    const c = World.SIZE / 2;
    const place = (kind, count, minR, maxR) => {
      for (let i = 0; i < count; i++) {
        for (let k = 0; k < 60; k++) {
          const ang = (i / count) * Math.PI * 2 + Math.random() * 0.6;
          const dist = minR + Math.random() * (maxR - minR);
          const x = c + Math.cos(ang) * dist, y = c + Math.sin(ang) * dist;
          if (!World.blocked(x, y, 54) && !World.bases.some(b => Math.hypot(x - b.x, y - b.y) < 380) &&
              !this.list.some(o => Math.hypot(o.x - x, o.y - y) < 270)) {
            this.list.push(this.create(kind, i, x, y));
            break;
          }
        }
      }
    };
    place('house', 14, 420, 5400);
    place('ziggurat', 10, 650, 5600);
    place('temple', 7, 700, 5200);
    place('longhouse', 6, 480, 4800);
    place('hut', 7, 400, 4500);
    place('barracks', 5, 550, 5000);
    place('armory', 5, 600, 5100);
    place('tavern', 6, 450, 4900);
  },
  create(kind, idx, x, y) {
    const def = this.DEFS[kind] || this.DEFS.house;
    const id = kind + '_' + idx;
    const w = def.w, h = def.h;
    const furniture = [], loot = [];
    if (kind === 'house' || kind === 'hut') {
      furniture.push(
        { type: 'fireplace', x: w / 2, y: 38, w: 64, h: 28 },
        { type: 'bed', x: 64, y: 78, w: 72, h: 46 },
        { type: 'bookshelf', x: w - 70, y: 36, w: 78, h: 26 },
        { type: 'table', x: w / 2, y: h / 2 - 15, w: 74, h: 46 },
        { type: 'chair', x: w / 2 - 52, y: h / 2 - 15, w: 22, h: 22 },
        { type: 'chair', x: w / 2 + 52, y: h / 2 - 15, w: 22, h: 22 },
        { type: 'barrel', x: 52, y: h - 58, w: 28, h: 28 },
        { type: 'barrel', x: 88, y: h - 58, w: 28, h: 28 }
      );
      loot.push({ x: w - 64, y: 88, opened: false, kind: 'crate' }, { x: 58, y: 146, opened: false, kind: 'crate' });
    } else if (kind === 'longhouse') {
      furniture.push(
        { type: 'fireplace', x: w / 2, y: h / 2, w: 58, h: 40 },
        { type: 'table', x: w / 2 - 110, y: h / 2, w: 50, h: 90 },
        { type: 'table', x: w / 2 + 110, y: h / 2, w: 50, h: 90 },
        { type: 'barrel', x: 54, y: 54, w: 28, h: 28 },
        { type: 'barrel', x: w - 54, y: 54, w: 28, h: 28 }
      );
      loot.push({ x: w / 2, y: 58, opened: false, kind: 'crate' }, { x: w - 60, y: h - 60, opened: false, kind: 'crate' });
    } else {
      furniture.push(
        { type: 'altar', x: w / 2, y: 80, w: 96, h: 52 },
        { type: 'brazier', x: w / 2 - 80, y: 80, w: 26, h: 26 },
        { type: 'brazier', x: w / 2 + 80, y: 80, w: 26, h: 26 },
        { type: 'pillar', x: 115, y: 150, w: 34, h: 34 },
        { type: 'pillar', x: w - 115, y: 150, w: 34, h: 34 },
        { type: 'pillar', x: 115, y: h - 125, w: 34, h: 34 },
        { type: 'pillar', x: w - 115, y: h - 125, w: 34, h: 34 },
        { type: 'sarcophagus', x: 60, y: h / 2, w: 38, h: 86 },
        { type: 'sarcophagus', x: w - 60, y: h / 2, w: 38, h: 86 }
      );
      loot.push({ x: w / 2, y: 142, opened: false, kind: 'relic' }, { x: 66, y: 74, opened: false, kind: 'urn' }, { x: w - 66, y: 74, opened: false, kind: 'urn' });
    }
    return { id, kind, name: def.name, ext: def.ext, int: def.int, scale: def.scale, x, y, r: def.r, w, h, doorX: w / 2, doorY: h - 28, furniture, loot };
  },
  byId(id) { return this.list.find(b => b.id === id); },
  nearExterior(u) { return u.interior ? null : this.list.find(b => Math.hypot(b.x - u.x, b.y - u.y) < b.r + 36); },
  nearExit(u) {
    if (!u.interior) return false;
    const b = this.byId(u.interior);
    return b && Math.hypot(u.x - b.doorX, u.y - b.doorY) < 48;
  },
  enter(u, b) {
    if (!b) return;
    u.interior = b.id; u.x = b.doorX; u.y = b.doorY - 36; u.angle = -1.57;
    if (u.isPlayer) {
      (u.isP2 ? Camera2 : Camera).snap(u);
      Sound.play('build', u);
      UI.toast('🏛️ دخلت ' + b.name);
    }
  },
  exit(u) {
    const b = this.byId(u.interior);
    u.interior = null;
    if (b) { u.x = b.x; u.y = b.y + b.r + 22; u.angle = 1.57; }
    if (u.isPlayer) { (u.isP2 ? Camera2 : Camera).snap(u); Sound.play('ui'); }
  },
  interact(p) {
    if (!p.interior) {
      const b = this.nearExterior(p);
      if (b) { this.enter(p, b); return true; }
      return false;
    }
    const b = this.byId(p.interior);
    if (!b) { this.exit(p); return true; }
    const l = b.loot.find(o => !o.opened && Math.hypot(o.x - p.x, o.y - p.y) < 52);
    if (l) {
      l.opened = true;
      const isRelic = l.kind === 'relic';
      const gold = isRelic ? 55 : 22, wood = isRelic ? 10 : 14, stone = isRelic ? 15 : 6;
      p.wood += wood; p.stone += stone; p.food += 2; p.gathered += wood + stone;
      if (Game.mode === 'zombie') {
        p.reserveAmmo = (p.reserveAmmo || 0) + (isRelic ? 40 : 20);
        p.zPoints = (p.zPoints || 0) + (isRelic ? 80 : 35);
        Teams.popup(l.x, l.y - 18, '+ذخيرة ونقاط!', '#5ce8ff');
      } else {
        Meta.addReward(gold, 25);
        Teams.popup(l.x, l.y - 18, `+${gold} ذهب!`, '#ffd23f');
      }
      Sound.play('victory');
      UI.toast(isRelic ? `🏺 كنز أثري! +${gold} ذهب وموارد` : `📦 فتحت صندوق إمدادات!`);
      return true;
    }
    if (this.nearExit(p)) { this.exit(p); return true; }
    return false;
  },
  blockedInterior(b, x, y, rad) {
    if (x < 24 + rad || x > b.w - 24 - rad || y < 24 + rad || y > b.h - 24 - rad) return true;
    for (const f of b.furniture) if (Math.abs(x - f.x) < f.w / 2 + rad - 2 && Math.abs(y - f.y) < f.h / 2 + rad - 2) return true;
    return false;
  },
  drawExterior(g, seen) {
    for (const b of this.list) {
      if (!seen(b)) continue;
      oval(g, b.x + 8, b.y + 10, b.r + 6, b.r, '#0005');
      const drew = (typeof IronPack !== 'undefined' && IronPack.draw(g, b.ext, b.x, b.y, { scale: b.scale })) || (typeof Ancient !== 'undefined' && Ancient.draw(g, b.ext, b.x, b.y, { scale: b.scale }));
      if (!drew) {
        g.save(); g.translate(b.x, b.y);
        g.fillStyle = '#7d5a3c'; g.fillRect(-34, -28, 68, 56);
        g.fillStyle = '#ffd978'; g.fillRect(-14, 28, 28, 4);
        g.restore();
      } else {
        g.fillStyle = '#ffd978aa'; g.fillRect(b.x - 14, b.y + b.r - 8, 28, 4);
      }
    }
  },
  drawInterior(g, b) {
    const intImg = (typeof IronPack !== 'undefined' && IronPack.get(b.int)) || (typeof Ancient !== 'undefined' && Ancient.get(b.int));
    if (intImg) {
      g.drawImage(intImg, 0, 0, b.w, b.h);
    } else {
      g.fillStyle = b.kind === 'ziggurat' || b.kind === 'temple' ? '#3d3020' : '#4a3525';
      g.fillRect(0, 0, b.w, b.h);
    }
    g.strokeStyle = b.kind === 'ziggurat' || b.kind === 'temple' ? '#8c6e42' : '#261a10';
    g.lineWidth = 22; g.strokeRect(11, 11, b.w - 22, b.h - 22);
    g.fillStyle = '#7dff8a66'; g.fillRect(b.doorX - 26, b.doorY - 8, 52, 24);
    g.fillStyle = '#fff'; g.font = 'bold 12px system-ui'; g.textAlign = 'center';
    g.fillText('خروج (E / A)', b.doorX, b.doorY + 8);

    for (const f of b.furniture) {
      g.save(); g.translate(f.x, f.y);
      if (f.type === 'table') { g.fillStyle = '#6e4726'; g.fillRect(-f.w / 2, -f.h / 2, f.w, f.h); g.strokeStyle = '#9c683a'; g.lineWidth = 2; g.strokeRect(-f.w / 2, -f.h / 2, f.w, f.h); }
      if (f.type === 'chair') { g.fillStyle = '#85562e'; g.fillRect(-10, -10, 20, 20); }
      if (f.type === 'bed') { g.fillStyle = '#5c3a1e'; g.fillRect(-36, -23, 72, 46); g.fillStyle = '#c94c4c'; g.fillRect(-32, -19, 46, 38); g.fillStyle = '#e8e4d8'; g.fillRect(16, -17, 16, 34); }
      if (f.type === 'bookshelf') { g.fillStyle = '#4e3118'; g.fillRect(-39, -13, 78, 26); for (let i = -30; i <= 26; i += 10) { g.fillStyle = ['#c33', '#36c', '#3a6', '#ca3'][Math.abs(i) % 4]; g.fillRect(i, -9, 7, 18); } }
      if (f.type === 'fireplace') { g.fillStyle = '#555d68'; g.fillRect(-32, -14, 64, 28); circle(g, 0, 2, 9 + Math.sin(Game.time * 10) * 1.5, '#ff7a1a'); circle(g, 0, 2, 5, '#ffe066'); }
      if (f.type === 'barrel') { circle(g, 0, 0, 14, '#6e4726'); circle(g, 0, 0, 10, '#8f6036'); }
      if (f.type === 'altar') { g.fillStyle = '#9c8354'; g.fillRect(-48, -26, 96, 52); g.fillStyle = '#2d6cdf'; g.fillRect(-20, -12, 40, 24); }
      if (f.type === 'pillar') { circle(g, 0, 0, 17, '#a88c5c'); circle(g, 0, 0, 11, '#c9ad79'); }
      if (f.type === 'brazier') { circle(g, 0, 0, 13, '#444'); circle(g, 0, 0, 8 + Math.sin(Game.time * 11) * 1.5, '#ff8c1a'); circle(g, 0, 0, 4, '#ffe066'); }
      if (f.type === 'sarcophagus') { g.fillStyle = '#85704a'; g.fillRect(-19, -43, 38, 86); g.fillStyle = '#ffd23f88'; g.fillRect(-10, -32, 20, 64); }
      g.restore();
    }
    for (const l of b.loot) {
      if (l.opened) continue;
      circle(g, l.x, l.y, 16 + Math.sin(Game.time * 4) * 2, 'rgba(255,210,63,0.22)');
      g.fillStyle = l.kind === 'relic' ? '#ffd23f' : '#8a5a2b'; g.fillRect(l.x - 12, l.y - 9, 24, 18);
      g.fillStyle = '#fff5'; g.fillRect(l.x - 10, l.y - 2, 20, 4);
    }
  }
};
