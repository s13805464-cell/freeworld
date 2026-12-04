// نظام الذكاء الاصطناعي الاستراتيجي والتكتيكي المتقدم + القادة المستقلون + الاقتصاد والبناء ودخول المباني
const Teams = {
  list: [], units: [], arrows: [], fx: [], shockwaves: [], popups: [], feed: [],
  SIZE: 12, GOAL_KILLS: 50, order: 'follow', order2: 'follow', waveT: 40,
  ORDERS: {
    follow: 'اتبعني',
    shield: 'تشكيل الدرع',
    pincer: 'تشكيل الكماشة',
    defend: 'دافعوا عن الراية',
    gather: 'اجمعوا الموارد',
    attack: 'هجوم شامل',
    chaos: 'هجوم فوضوي على الكل'
  },
  setup(color, scores) {
    const c = World.SIZE / 2;
    const allCols = ['#2d8cff', '#ff3b3b', '#b45cff', '#ff9d1e', '#2ecc71', '#00d2d3', '#ff5ea8', '#feca57', '#a29bfe', '#95a5a6'];
    const others = allCols.filter(x => x !== color);
    const names = {
      '#2d8cff': 'الأزرق', '#ff3b3b': 'بابل (الأحمر)', '#b45cff': 'البنفسجي',
      '#ff9d1e': 'البرتقالي', '#2ecc71': 'الأخضر', '#00d2d3': 'الفيروزي',
      '#ff5ea8': 'الوردي', '#feca57': 'الذهبي', '#a29bfe': 'النيلي', '#95a5a6': 'الحراس الملكيون'
    };
    let pos;
    if (Game.mode === 'survival' || Game.mode === 'zombie') {
      pos = [[0, 0], [0, -1400]];
    } else {
      pos = [[0, 0]];
      for (let i = 0; i < 9; i++) {
        const ang = (i / 9) * Math.PI * 2 - Math.PI / 2;
        const rad = i % 2 === 0 ? 2200 : 3700;
        pos.push([Math.round(Math.cos(ang) * rad), Math.round(Math.sin(ang) * rad)]);
      }
    }
    this.list = pos.map((p, i) => {
      const col = i ? others[i - 1] : color;
      return {
        id: i, color: col, isGuards: col === '#95a5a6',
        name: i ? (Game.mode === 'zombie' ? 'جحافل الزومبي' : Game.mode === 'survival' ? 'الغزاة' : names[col]) : 'فريقك',
        x: c + p[0], y: c + p[1], kills: (scores && scores[i]) || 0,
        wood: 45, stone: 30, food: 6,
        aiOrder: 'expand', aiT: 6 + i * 2, moraleT: 0, hero: null, buildT: 5 + i
      };
    });
    World.bases = this.list;
    this.popups = []; this.feed = []; this.shockwaves = [];
    this.waveT = 35;
  },
  spawnAll() {
    this.units = []; this.arrows = []; this.fx = [];
    if (Game.mode === 'zombie') {
      const t = this.list[0];
      for (let i = 0; i < 6; i++) {
        const u = { team: t, slot: i, r: 12, role: 'raider', look: randomLook(t.color), weapon: ['sword', 'spear', 'axe', 'bow'][i % 4], personality: 'normal', interior: null };
        this.revive(u); this.units.push(u);
      }
      return;
    }
    if (Game.mode === 'survival') {
      const t = this.list[0];
      for (let i = 0; i < 8; i++) {
        const role = i < 2 ? 'gatherer' : i < 5 ? 'guardian' : 'raider';
        const u = { team: t, slot: i, r: 12, role, look: randomLook(t.color), weapon: ['sword', 'sword', 'spear', 'axe', 'bow'][i % 5], personality: ['normal', 'flanker', 'berserk'][i % 3], interior: null };
        this.revive(u); this.units.push(u);
      }
      this.spawnWave(1);
      return;
    }
    for (const t of this.list) {
      const count = this.SIZE - (t.id ? (Game.players === 2 && Game.p2Mode === 'pvp' && t.id === 1 ? 1 : 0) : (Game.players === 2 && Game.p2Mode === 'coop' ? 2 : 1));
      for (let i = 0; i < count; i++) {
        const isHero = t.id > 0 && i === 0;
        // توزيع ذكي للأدوار: حراس القاعدة، جامعو الموارد، المهاجمون، والمستكشفون
        const role = isHero ? 'commander' : (i <= 2 ? 'gatherer' : i <= 5 ? 'guardian' : i <= 8 ? 'raider' : 'scout');
        const u = {
          team: t, slot: i, r: isHero ? 16 : 12, isHero, role, interior: null,
          look: isHero ? { female: false, skin: SKINS[1], hair: 4, hairColor: HAIRC[0], shirt: t.color, pants: PANTS[0] } : randomLook(t.color),
          weapon: isHero ? 'hammer' : (role === 'gatherer' ? 'axe' : ['sword', 'sword', 'spear', 'axe', 'bow'][i % 5]),
          personality: ['normal', 'flanker', 'berserk'][i % 3]
        };
        if (isHero) t.hero = u;
        this.revive(u); this.units.push(u);
      }
    }
  },
  spawnWave(wave) {
    Game.wave = wave;
    const foeTeam = this.list[1];
    const count = 4 + wave * 2;
    UI.toast(`⚠️ الموجة ${wave} تقترب! (${count} مقاتل وذئاب)`);
    Sound.triggerCombat();
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2, dist = 950 + Math.random() * 250;
      const x = Player.team.x + Math.cos(ang) * dist, y = Player.team.y + Math.sin(ang) * dist;
      const isHero = wave % 3 === 0 && i === 0;
      const u = {
        team: foeTeam, slot: i, r: isHero ? 16 : 12, isHero, role: 'raider', interior: null,
        look: randomLook(foeTeam.color), weapon: isHero ? 'hammer' : ['sword', 'axe', 'spear', 'bow'][i % 4],
        personality: 'berserk', x, y, hp: isHero ? 260 : 90 + wave * 8, max: isHero ? 260 : 90 + wave * 8,
        dead: 0, cool: 0.5, swing: 0, walk: 0, angle: 0, target: Player, moving: false, side: i % 2 ? 1 : -1, flash: 0, job: null, goalT: 0, stun: 0, noRevive: true, retreating: false, shelterT: 0
      };
      this.units.push(u);
    }
    for (let w = 0; w < Math.min(5, 1 + Math.floor(wave / 2)); w++) {
      const ang = Math.random() * Math.PI * 2;
      Animals.spawnDireWolf(Player.team.x + Math.cos(ang) * 900, Player.team.y + Math.sin(ang) * 900);
    }
  },
  revive(u) {
    const t = u.team;
    let x = t.x, y = t.y;
    for (let k = 0; k < 40; k++) { const px = t.x + (Math.random() - 0.5) * 300, py = t.y + (Math.random() - 0.5) * 300; if (!World.blocked(px, py, 14, t)) { x = px; y = py; break; } }
    const maxHp = u.isHero ? 280 : 100;
    Object.assign(u, {
      x, y, hp: maxHp, max: maxHp, dead: 0, cool: Math.random(), swing: 0, walk: 0, angle: Math.random() * 7,
      target: null, moving: false, side: Math.random() < 0.5 ? 1 : -1, flash: 0, interior: null,
      job: null, goalT: 0, stun: 0, retreating: false, shelterT: 0, defender: !u.isHero && u.role === 'guardian'
    });
  },
  popup(x, y, text, color) {
    if (this.popups.length > 40) this.popups.shift();
    this.popups.push({ x, y, text, color: color || '#fff', life: 0.9, vy: -34 });
  },
  addFeed(text, color) {
    this.feed.unshift({ text, color: color || '#fff', life: 5 });
    if (this.feed.length > 4) this.feed.pop();
  },
  everyone() { return Game.players === 2 ? this.units.concat(Player, Player2) : this.units.concat(Player); },
  nearestEnemy(u, range) {
    let best = null, bd = range;
    for (const o of this.everyone()) {
      if (o.team === u.team || o.dead > 0 || (o.interior || null) !== (u.interior || null)) continue;
      // أولوية للأعداء الجرحى أو القريبين من القاعدة
      let score = Math.hypot(o.x - u.x, o.y - u.y);
      if (o.hp < 40) score *= 0.72;
      if (o.isHero) score *= 0.88;
      if (score < bd) { bd = score; best = o; }
    }
    if (Game.mode === 'zombie' && u.team && u.team.id === 0 && typeof Zombies !== 'undefined') {
      for (const z of Zombies.list) {
        if ((z.interior || null) !== (u.interior || null) || z.hp <= 0) continue;
        let d = Math.hypot(z.x - u.x, z.y - u.y);
        if (z.kind === 'spitter' || z.kind === 'runner') d *= 0.72;
        if (d < bd) { bd = d; best = z; }
      }
    }
    return best;
  },
  alertAllies(victim, attacker) {
    if (!attacker || !victim.team) return;
    for (const u of this.units) {
      if (u.team === victim.team && u.dead <= 0 && !u.target && (u.interior || null) === (victim.interior || null)) {
        if (Math.hypot(u.x - victim.x, u.y - victim.y) < 320) u.target = attacker;
      }
    }
  },
  strike(u) {
    const w = WEAPONS[u.weapon]; u.swing = 0.25; u.cool = w.cd;
    Sound.play(u.weapon === 'bow' ? 'arrow' : 'swing', u);
    const dmgMult = (u.isPlayer ? Meta.dmgMult() * (u.buffT > 0 && u.buffType === 'dmg' ? 2 : 1) : (u.team && u.team.moraleT > 0 ? 0.75 : 1));
    if (['pistol', 'shotgun', 'rifle'].includes(u.weapon)) { Zombies.shoot(u); return; }
    if (u.weapon === 'bow') {
      const rain = Sky.weather === 'rain';
      this.arrows.push({ x: u.x, y: u.y, a: u.angle + (Math.random() - 0.5) * 0.06, life: rain ? 0.52 : 0.75, team: u.team, owner: u, dmg: w.dmg * dmgMult, fire: false, interior: u.interior || null });
      return;
    }
    if (u.weapon === 'hammer') {
      this.shockwaves.push({ x: u.x, y: u.y, r: 10, maxR: 85, life: 0.35, color: u.team.color, interior: u.interior || null });
      Sound.play('stun', u);
      for (const o of this.everyone()) {
        if (o.team === u.team || o.dead > 0 || (o.interior || null) !== (u.interior || null)) continue;
        if (Math.hypot(o.x - u.x, o.y - u.y) < 82) { this.hurt(o, w.dmg * dmgMult, u); if (!o.isPlayer) o.stun = 1.1; }
      }
    } else {
      for (const o of this.everyone()) {
        if (o.team === u.team || o.dead > 0 || (o.interior || null) !== (u.interior || null)) continue;
        const d = Math.hypot(o.x - u.x, o.y - u.y);
        let a = Math.atan2(o.y - u.y, o.x - u.x) - u.angle; a = Math.atan2(Math.sin(a), Math.cos(a));
        if (d < w.range + o.r && Math.abs(a) < 1.1) this.hurt(o, w.dmg * dmgMult, u);
      }
    }
    if (!u.interior) {
      for (const s of Build.near(u.x, u.y)) {
        if (s.team === u.team) continue;
        let a = Math.atan2(s.y - u.y, s.x - u.x) - u.angle; a = Math.atan2(Math.sin(a), Math.cos(a));
        if (Math.hypot(s.x - u.x, s.y - u.y) < w.range + s.r && Math.abs(a) < 1) { Build.hurt(s, w.dmg * dmgMult, u); break; }
      }
      if (u.isPlayer) {
        Animals.hit(u, { ...w, dmg: w.dmg * dmgMult });
        if (typeof Cities !== 'undefined') Cities.hit(u, { ...w, dmg: w.dmg * dmgMult });
      }
      if (Game.mode === 'zombie' && u.team && u.team.id === 0) {
        for (const z of Zombies.list) {
          if ((z.interior || null) !== (u.interior || null)) continue;
          const d = Math.hypot(z.x - u.x, z.y - u.y);
          let a = Math.atan2(z.y - u.y, z.x - u.x) - u.angle; a = Math.atan2(Math.sin(a), Math.cos(a));
          if (d < w.range + z.r && Math.abs(a) < 1.1) Zombies.hurt(z, w.dmg * dmgMult, u);
        }
      }
    }
  },
  hurt(o, dmg, by) {
    if (o.dead > 0) return;
    if (o.isPlayer) { dmg *= (o.buffT > 0 && o.buffType === 'shield' ? 0.3 : 0.6); Sound.triggerCombat(); }
    else if (by && by.isPlayer) Sound.triggerCombat();
    const finalDmg = dmg * (0.85 + Math.random() * 0.3);
    o.hp -= finalDmg; o.flash = 0.12;
    if (by && by.look && !o.isPlayer && by.team !== o.team) {
      o.target = by;
      this.alertAllies(o, by);
    }
    Sound.play('hit', o);
    if (o.isPlayer) Camera.shake(5); else if (by && by.isPlayer) Camera.shake(2.5);
    if ((by && by.isPlayer) || o.isPlayer) this.popup(o.x, o.y - 20, '-' + Math.round(finalDmg), o.isPlayer ? '#ff5c5c' : '#ffd978');
    const a = by ? Math.atan2(o.y - by.y, o.x - by.x) : 0, nx = o.x + Math.cos(a) * 7, ny = o.y + Math.sin(a) * 7;
    if (!o.interior && !World.blocked(nx, ny, 9, o.team)) { o.x = nx; o.y = ny; }
    const count = Engine.quality === 'low' ? 2 : 5;
    for (let i = 0; i < count && this.fx.length < 180; i++) this.fx.push({ x: o.x, y: o.y, vx: Math.cos(a + Math.random() - 0.5) * 100, vy: Math.sin(a + Math.random() - 0.5) * 100, life: 0.35, c: '#c8222a', interior: o.interior || null });
    if (o.hp <= 0) {
      o.hp = 0; Sound.play('die', o); o.dead = o.isPlayer ? 4 : 8 + Math.random() * 4;
      if (by && by.team) {
        by.team.kills++;
        if (by.isPlayer) {
          Player.kills = (Player.kills || 0) + 1;
          Meta.addStat('kills', 1);
          Meta.addReward(o.isHero ? 25 : 4, o.isHero ? 40 : 8);
        }
        this.addFeed(`${by.isPlayer ? 'أنت' : by.team.name} ⚔️ ${o.isHero ? 'قائد ' + o.team.name : (o.isPlayer ? 'أنت' : o.team.name)}`, by.team.color);
        if (o.isHero && o.team) {
          o.team.moraleT = 15;
          if (by.isPlayer) {
            Player.wood += 15; Player.stone += 10; Player.food += 3;
            Meta.addStat('heroesSlain', 1);
            UI.toast('👑 هزمت قائد ' + o.team.name + '! (+25 ذهب، +15 خشب، +10 حجر، +3 طعام)');
          }
        }
        if (Game.mode === 'conquest' && !Game.endless && by.team.kills >= this.GOAL_KILLS) Game.endMatch(by.team);
      }
      if (o.isPlayer) { Player.deaths = (Player.deaths || 0) + 1; UI.toast('سقطت! ستعود إلى قاعدتك بعد لحظات'); }
    }
  },

  // حركة ذكية داخل المباني تتجنب الأثاث
  walkInterior(u, b, ang, speed, dt) {
    const s = speed * dt;
    for (const off of [0, 0.55, -0.55, 1.15, -1.15, 1.8, -1.8]) {
      const a = ang + off * u.side, nx = u.x + Math.cos(a) * s, ny = u.y + Math.sin(a) * s;
      if (!Buildings.blockedInterior(b, nx, ny, u.r * 0.85)) {
        u.x = nx; u.y = ny; u.angle = a; u.moving = true; u.walk += s * 0.11;
        return true;
      }
    }
    u.side *= -1;
    return false;
  },

  // ذكاء اصطناعي متكامل داخل المباني
  aiInterior(u, dt) {
    const b = Buildings.byId(u.interior);
    if (!b) { u.interior = null; return; }
    const t = u.target;
    if (t && t.dead <= 0 && t.interior === b.id) {
      const d = Math.hypot(t.x - u.x, t.y - u.y), a = Math.atan2(t.y - u.y, t.x - u.x);
      const w = WEAPONS[u.weapon];
      if (d > w.range - 6) this.walkInterior(u, b, a, 130, dt);
      else { u.angle = a; if (u.cool <= 0) this.strike(u); }
      return;
    }
    // البحث عن صندوق غير مفتوح داخل المبنى وجمعه للفريق!
    const loot = b.loot.find(l => !l.opened);
    if (loot) {
      const d = Math.hypot(loot.x - u.x, loot.y - u.y), a = Math.atan2(loot.y - u.y, loot.x - u.x);
      if (d > 30) this.walkInterior(u, b, a, 125, dt);
      else {
        loot.opened = true;
        u.team.wood += 10; u.team.stone += 8; u.team.food += 2;
        if (u.team.id === 0) { Player.wood += 8; Player.stone += 5; UI.toast('📦 جندي من فريقك جمع غنيمة من ' + b.name); }
      }
      return;
    }
    // إذا كان يحتمي من المطر أو الليل، ينتظر قليلاً ثم يخرج، أو يخرج فوراً إذا تبِع اللاعب
    u.shelterT = (u.shelterT || 0) - dt;
    const playerInside = (Player.interior === b.id) || (Game.players === 2 && Player2.interior === b.id);
    if ((u.team.id === 0 && !playerInside && this.order === 'follow') || u.shelterT <= 0) {
      const dDoor = Math.hypot(b.doorX - u.x, b.doorY - u.y);
      if (dDoor > 34) this.walkInterior(u, b, Math.atan2(b.doorY - u.y, b.doorX - u.x), 120, dt);
      else Buildings.exit(u);
    }
  },

  ai(u, dt) {
    u.moving = false; u.cool -= dt; u.swing = Math.max(0, u.swing - dt); u.flash -= dt;
    if (u.stun > 0) { u.stun -= dt; return; }
    if (u.dead > 0) {
      if (u.noRevive) return;
      u.dead -= dt; if (u.dead <= 0) this.revive(u); return;
    }

    u.goalT -= dt;
    if (u.goalT <= 0) {
      u.goalT = 0.25 + Math.random() * 0.25;
      const isChaos = (u.team.id === 0 && this.order === 'chaos') || (u.team.id > 0 && u.team.aiOrder === 'chaos');
      const maxSearch = isChaos ? 780 : 540;
      const t = u.target;
      if (!t || t.dead > 0 || t.hp <= 0 || Math.hypot(t.x - u.x, t.y - u.y) > maxSearch) u.target = null;
      const n = this.nearestEnemy(u, isChaos ? 720 : (u.personality === 'berserk' ? 520 : 440));
      if (n && (!u.target || Math.hypot(n.x - u.x, n.y - u.y) < Math.hypot(u.target.x - u.x, u.target.y - u.y) - 55)) u.target = n;
      // انسحاب تكتيكي عند انخفاض الصحة للعلاج عند القاعدة أو أقرب نار
      if (!u.isHero && u.hp < u.max * 0.28 && !isChaos) u.retreating = true;
      else if (u.hp > u.max * 0.78) u.retreating = false;
    }

    if (u.interior) { this.aiInterior(u, dt); return; }

    // الانسحاب التكتيكي للشفاء
    if (u.retreating) {
      const fire = Build.near(u.x, u.y).find(s => s.team === u.team && s.type === 'fire');
      const gx = fire ? fire.x : u.team.x, gy = fire ? fire.y : u.team.y;
      const d = Math.hypot(gx - u.x, gy - u.y);
      if (d > 48) walk(u, Nav.dir(u, 'ret' + u.team.id, gx, gy), 162, dt);
      else u.hp = Math.min(u.max, u.hp + 12 * dt);
      return;
    }

    const t = u.target, w = WEAPONS[u.weapon];
    if (t && !(t.dead > 0) && t.hp > 0) {
      // إذا هرب الهدف داخل مبنى: يطارده الجندي ويدخل المبنى!
      if (t.interior && typeof Buildings !== 'undefined') {
        const tb = Buildings.byId(t.interior);
        if (tb) {
          const dB = Math.hypot(tb.x - u.x, tb.y - u.y);
          if (dB > tb.r + 28) walk(u, Nav.dir(u, 'bld' + tb.id, tb.x, tb.y), 148, dt);
          else { Buildings.enter(u, tb); u.shelterT = 10; }
          return;
        }
      }
      const d = Math.hypot(t.x - u.x, t.y - u.y), a = Math.atan2(t.y - u.y, t.x - u.x);
      const bow = u.weapon === 'bow';
      const effRange = bow && Sky.weather === 'rain' ? w.range * 0.7 : w.range;
      const flank = (u.team.id === 0 && this.order === 'pincer') || u.personality === 'flanker' ? (u.slot % 2 ? 0.45 : -0.45) : 0;
      if (bow && d < 120) walk(u, a + Math.PI, 115, dt);
      else if (d > (bow ? effRange - 30 : w.range - 6)) walk(u, a + (d > 110 ? flank : 0), u.hp < 35 ? 115 : 148, dt);
      else if (!bow) walk(u, a + 1.57 * u.side, 42, dt);
      if (d < effRange + t.r) { u.angle = a; if (u.cool <= 0) this.strike(u); }
      return;
    }

    if (u.hp < u.max) u.hp = Math.min(u.max, u.hp + 4.5 * dt);

    // جامعو الموارد المستقلون في كل فريق (أو فريقك عند أمر gather)
    if (Game.mode !== 'zombie' && ((u.team.id === 0 && this.order === 'gather') || (u.team.id > 0 && u.role === 'gatherer' && u.team.aiOrder !== 'chaos'))) {
      return this.gather(u, dt);
    }

    // دخول المباني للاستكشاف أو الاحتماء من المطر/الليل
    if (typeof Buildings !== 'undefined' && u.role !== 'guardian') {
      const nb = Buildings.nearExterior(u);
      if (nb) {
        const hasLoot = nb.loot.some(l => !l.opened);
        const playerIn = (u.team.id === 0) && (Player.interior === nb.id || (Game.players === 2 && Player2.interior === nb.id));
        const weatherShelter = (Sky.weather === 'rain' || Sky.night() > 0.6) && Math.random() < 0.02;
        if (playerIn || (hasLoot && (u.role === 'scout' || Math.random() < 0.04)) || weatherShelter) {
          Buildings.enter(u, nb);
          u.shelterT = 8 + Math.random() * 8;
          return;
        }
      }
    }

    let gx, gy, key, stop = 70;
    const a = u.slot * 2.4, ring = 60 + (u.slot % 4) * 28;
    const pLeader = (Game.players === 2 && Game.p2Mode === 'coop' && u.team.id === 0 && u.slot % 2 === 1) ? Player2 : Player;
    const pOrder = (pLeader === Player2) ? this.order2 : this.order;
    if (u.team.id === 0 && pOrder === 'follow' && pLeader.dead <= 0) { gx = pLeader.x; gy = pLeader.y; key = pLeader === Player2 ? 'p2' : 'player'; stop = ring; }
    else if (u.team.id === 0 && pOrder === 'shield' && pLeader.dead <= 0) {
      const isBow = u.weapon === 'bow';
      const offsetAngle = pLeader.angle + (isBow ? Math.PI : 0) + ((u.slot % 5) - 2) * 0.34;
      const dist = isBow ? 55 : 78;
      gx = pLeader.x + Math.cos(offsetAngle) * dist; gy = pLeader.y + Math.sin(offsetAngle) * dist;
      key = 'player'; stop = 18;
    }
    else if (u.team.id === 0 && pOrder === 'pincer' && pLeader.dead <= 0) {
      const foes = this.list.filter(x => x !== u.team);
      const e = foes[0] || u.team;
      const ang = Math.atan2(e.y - Player.y, e.x - Player.x) + (u.slot % 2 ? 0.55 : -0.55);
      gx = e.x - Math.cos(ang) * 180; gy = e.y - Math.sin(ang) * 180; key = 'b' + e.id; stop = 45;
    }
    else if (u.team.id === 0 && pOrder === 'defend') { const f = pLeader.flag || u.team; gx = f.x; gy = f.y; key = 'flag'; stop = ring + 20; }
    else if (u.team.id > 0 && u.team.aiOrder === 'defend') {
      gx = u.team.x + Math.cos(a) * 175; gy = u.team.y + Math.sin(a) * 175; key = 'b' + u.team.id; stop = 35;
    }
    else if (u.team.id > 0 && u.team.aiOrder === 'follow' && u.team.hero && u.team.hero.dead <= 0 && !u.isHero) {
      gx = u.team.hero.x; gy = u.team.hero.y; key = 'h' + u.team.id; stop = 55;
    }
    else if (u.team.id > 0 && u.role === 'scout' && typeof Buildings !== 'undefined' && Buildings.list.length) {
      const bld = Buildings.list[(u.slot + u.team.id) % Buildings.list.length];
      gx = bld.x; gy = bld.y; key = 'bld' + bld.id; stop = 40;
    }
    else if (u.team.id > 0 && u.defender && u.team.aiOrder !== 'chaos') {
      gx = u.team.x + Math.cos(a) * 165; gy = u.team.y + Math.sin(a) * 165; key = 'b' + u.team.id; stop = 30;
    }
    else {
      const foes = this.list.filter(x => x !== u.team);
      const isChaos = u.team.aiOrder === 'chaos';
      const e = isChaos
        ? foes[(u.slot + Math.floor(Game.time / 12)) % foes.length]
        : foes.slice().sort((a, b) => (Math.hypot(a.x - u.team.x, a.y - u.team.y) - a.kills * 25) - (Math.hypot(b.x - u.team.x, b.y - u.team.y) - b.kills * 25))[0];
      gx = e.x; gy = e.y; key = 'b' + e.id;
    }
    const d = Math.hypot(gx - u.x, gy - u.y);
    if (d > stop) {
      const ok = walk(u, Nav.dir(u, key, gx, gy), d > 200 ? 152 : 108, dt);
      if (!ok || u.detour > 0.25) {
        const s = Build.enemyAt(u, 45);
        if (s) { u.angle = Math.atan2(s.y - u.y, s.x - u.x); u.moving = false; if (u.cool <= 0) { if (['pistol', 'shotgun', 'rifle'].includes(u.weapon)) { Zombies.shoot(u); return; }
    if (u.weapon === 'bow') { u.cool = 1.1; u.swing = 0.25; Build.hurt(s, 7, u); } else this.strike(u); } }
      } else u.detour = 0;
    }
  },

  gather(u, dt) {
    let o = u.job;
    const anchorX = u.team.id === 0 ? Player.x : u.team.x;
    const anchorY = u.team.id === 0 ? Player.y : u.team.y;
    if (!o || World.removed.has(o.key)) {
      u.work = 0;
      const taken = new Set(this.units.map(v => v.job && v.job.key));
      o = u.job = World.near(anchorX - 520, anchorY - 520, anchorX + 520, anchorY + 520).filter(o => !taken.has(o.key))
        .sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y))[0] || null;
      u.jobT = 0;
      if (!o) { if (Math.hypot(anchorX - u.x, anchorY - u.y) > 130) walk(u, Math.atan2(anchorY - u.y, anchorX - u.x), 110, dt); return; }
    }
    const d = Math.hypot(o.x - u.x, o.y - u.y), a = Math.atan2(o.y - u.y, o.x - u.x);
    u.jobT += dt; if (u.jobT > 14) { u.job = null; return; }
    if (d > o.r + 26) walk(u, a, 128, dt);
    else {
      u.angle = a; u.work += dt;
      if (u.cool <= 0) { u.cool = 0.7; u.swing = 0.25; Sound.play('chop', u); }
      if (u.work > 2.6) {
        World.removed.add(o.key); u.job = null;
        if (o.type === 'tree') { u.team.wood += 4; if (u.team.id === 0) Player.wood += 3; }
        else { u.team.stone += 3; if (u.team.id === 0) Player.stone += 2; }
      }
    }
  },

  // إدارة الاستراتيجية والبناء التلقائي للفرق المعادية
  aiStrategy(t, dt) {
    if (t.id === 0) return;
    t.aiT -= dt; t.buildT -= dt;
    if (t.aiT <= 0) {
      t.aiT = 14 + Math.random() * 10;
      const threatNearBase = this.everyone().some(o => o.team !== t && o.dead <= 0 && Math.hypot(o.x - t.x, o.y - t.y) < 320);
      const myBlds = Build.list.filter(s => s.team === t).length;
      if (threatNearBase) t.aiOrder = 'defend';
      else if (myBlds < 16 || t.wood < 18) t.aiOrder = 'expand';
      else {
        const modes = ['attack', 'follow', 'chaos'];
        t.aiOrder = modes[Math.floor(Math.random() * modes.length)];
      }
    }
    // البناء الاستراتيجي للذكاء الاصطناعي من موارده المجمعة
    if (t.buildT <= 0) {
      t.buildT = 7 + Math.random() * 5;
      const myBlds = Build.list.filter(s => s.team === t);
      if (myBlds.length < 48) {
        const woundedCount = this.units.filter(u => u.team === t && u.dead <= 0 && u.hp < 65).length;
        if (woundedCount >= 2 && !myBlds.some(s => s.type === 'fire') && t.wood >= 5 && t.stone >= 2) {
          t.wood -= 5; t.stone -= 2; Build.add('fire', t.x + 65, t.y + 65, t);
        } else if (t.wood >= 12 && t.stone >= 8 && myBlds.filter(s => s.type === 'tower').length < 4) {
          const ang = Math.random() * Math.PI * 2, bx = t.x + Math.cos(ang) * 200, by = t.y + Math.sin(ang) * 200;
          if (World.terrain(bx, by) !== 'water' && !Build.near(bx, by).some(s => Math.hypot(s.x - bx, s.y - by) < 50)) {
            t.wood -= 12; t.stone -= 8; Build.add('tower', bx, by, t);
          }
        } else if (t.stone >= 5 || t.wood >= 4) {
          const ang = Math.random() * Math.PI * 2, bx = t.x + Math.cos(ang) * 245, by = t.y + Math.sin(ang) * 245;
          if (World.terrain(bx, by) !== 'water' && !Build.near(bx, by).some(s => Math.hypot(s.x - bx, s.y - by) < 38)) {
            if (t.stone >= 5) { t.stone -= 5; Build.add('rock', bx, by, t); }
            else { t.wood -= 4; Build.add('wall', bx, by, t); }
          }
        }
      }
    }
  },

  update(dt) {
    for (const t of this.list) {
      if (t.moraleT > 0) t.moraleT -= dt;
      this.aiStrategy(t, dt);
    }

    if (Game.mode === 'survival') {
      this.waveT -= dt;
      if (this.waveT <= 0) { this.waveT = 45; this.spawnWave((Game.wave || 1) + 1); }
    }
    for (const u of this.units) this.ai(u, dt);
    this.units = this.units.filter(u => !(u.noRevive && u.dead > 0));
    const all = this.everyone().filter(u => u.dead <= 0);
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j];
      if ((a.interior || null) !== (b.interior || null)) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      if (Math.abs(dx) > 24 || Math.abs(dy) > 24) continue;
      const d = Math.hypot(dx, dy) || 1; if (d >= 24) continue;
      const px = dx / d * (24 - d) * 0.25, py = dy / d * (24 - d) * 0.25;
      if (!a.interior && !World.blocked(a.x - px, a.y - py, 8, a.team)) { a.x -= px; a.y -= py; }
      if (!b.interior && !World.blocked(b.x + px, b.y + py, 8, b.team)) { b.x += px; b.y += py; }
    }
    for (const r of this.arrows) {
      r.life -= dt; r.x += Math.cos(r.a) * 480 * dt; r.y += Math.sin(r.a) * 480 * dt;
      if (!r.fire && !r.interior && Sky.weather !== 'rain') {
        const nearFire = this.list.some(t => Math.hypot(t.x - r.x, t.y - r.y) < 34) ||
          Build.near(r.x, r.y).some(s => s.type === 'fire' && Math.hypot(s.x - r.x, s.y - r.y) < 34);
        if (nearFire) r.fire = true;
      }
      if (r.fire && Math.random() < 0.5 && this.fx.length < 180) {
        this.fx.push({ x: r.x, y: r.y, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, life: 0.22, r: 3, c: '#ff7a1a', interior: r.interior });
      }
      const hit = this.everyone().find(o => (o.interior || null) === (r.interior || null) && o.team !== r.team && o.dead <= 0 && Math.hypot(o.x - r.x, o.y - r.y) < o.r + 4);
      if (hit) { this.hurt(hit, r.dmg + (r.fire ? 8 : 0), r.owner); r.life = 0; }
      else if (Game.mode === 'zombie' && r.team && r.team.id === 0 && typeof Zombies !== 'undefined') { const zh = Zombies.list.find(z => (z.interior || null) === (r.interior || null) && Math.hypot(z.x - r.x, z.y - r.y) < z.r + 6); if (zh) { Zombies.hurt(zh, r.dmg + (r.fire ? 8 : 0), r.owner); r.life = 0; } }
      else if (!r.interior && r.owner.isPlayer && Animals.hitAt(r.x, r.y, r.dmg + (r.fire ? 8 : 0))) r.life = 0;
      else if (!r.interior) {
        const s = Build.near(r.x, r.y).find(s => s.team !== r.team && s.type !== 'fire' && s !== r.owner && Math.hypot(s.x - r.x, s.y - r.y) < s.r);
        if (s) { Build.hurt(s, r.dmg * (r.fire && s.type !== 'rock' ? 1.5 : 0.5), r.owner); r.life = 0; }
      }
    }
    this.arrows = this.arrows.filter(r => r.life > 0);
    for (const sw of this.shockwaves) { sw.life -= dt; sw.r += 210 * dt; }
    this.shockwaves = this.shockwaves.filter(sw => sw.life > 0);
    for (const p of this.fx) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.fx = this.fx.filter(p => p.life > 0);
    for (const p of this.popups) { p.life -= dt; p.y += p.vy * dt; }
    this.popups = this.popups.filter(p => p.life > 0);
    for (const f of this.feed) f.life -= dt;
    this.feed = this.feed.filter(f => f.life > 0);
  },
  drawUnit(g, u) {
    if (u.dead > 0) { g.globalAlpha = Math.min(0.7, u.dead / 5); oval(g, u.x, u.y, 18, 11, '#7a1d1d'); oval(g, u.x, u.y, 12, 7, u.team.color); circle(g, u.x + 13, u.y, 6, (u.look || DEFAULT_LOOK).skin); g.globalAlpha = 1; return; }
    drawHuman(g, u);
    if (u.flash > 0) circle(g, u.x, u.y, 15, '#fff8');
    if (u.stun > 0) { g.strokeStyle = '#ffd23f'; g.lineWidth = 2; g.beginPath(); g.arc(u.x, u.y - 24, 6, 0, Math.PI * 2); g.stroke(); }
    if (u.hp < u.max) { g.fillStyle = '#000a'; g.fillRect(u.x - 16, u.y - 30, 32, 5); g.fillStyle = u.isHero ? '#ffd23f' : u.team.color; g.fillRect(u.x - 15, u.y - 29, 30 * u.hp / u.max, 3); }
  },
  drawBases(g) {
    for (const t of this.list) {
      if (Game.mode === 'survival' && t.id > 0) continue;
      g.globalAlpha = 0.18; circle(g, t.x, t.y, 190, t.color); g.globalAlpha = 1;
      for (const [dx, dy] of [[-120, -90], [110, -100], [0, 125]]) {
        const x = t.x + dx, y = t.y + dy; oval(g, x + 6, y + 8, 36, 30, '#0004');
        [['#d8c9a3', -1.57], ['#c4b289', 0], ['#a9976f', 1.57], ['#bba982', 3.14]].forEach(([c, a]) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 34, a - 0.8, a + 0.8); g.fill(); });
        circle(g, x, y, 6, t.color);
      }
      circle(g, t.x, t.y, 14, '#555'); circle(g, t.x, t.y, 8, '#ff8c1a'); circle(g, t.x, t.y, 4 + Math.sin(Game.time * 9) * 1.5, '#ffe066');
      if (typeof Ancient !== 'undefined' && Ancient.loaded) {
        if (t.id === 0) {
          Ancient.draw(g, 'spear_clan_training_yard', t.x - 135, t.y - 95, { scale: 0.65 });
          Ancient.draw(g, 'spear_clan_granary', t.x + 130, t.y - 95, { scale: 0.65 });
          Ancient.draw(g, 'spear_clan_watchtower', t.x - 135, t.y + 105, { scale: 0.68 });
          Ancient.draw(g, 'icon_spear_clan', t.x + 56, t.y - 50, { scale: 0.35 });
        } else if (t.id === 1) {
          Ancient.draw(g, 'babylon_palace', t.x, t.y - 125, { scale: 0.68 });
          Ancient.draw(g, 'babylon_ishtar_gate', t.x, t.y + 150, { scale: 0.65 });
          Ancient.draw(g, 'babylon_market_stall', t.x + 135, t.y - 15, { scale: 0.65 });
          Ancient.draw(g, 'icon_babylon', t.x + 56, t.y - 50, { scale: 0.35 });
        } else if (t.isGuards && typeof IronPack !== 'undefined' && IronPack.loaded) {
          IronPack.draw(g, 'stone_citadel', t.x, t.y - 115, { scale: 0.65 });
          IronPack.draw(g, 'guard_barracks', t.x + 130, t.y + 55, { scale: 0.62 });
        } else if (t.id % 2 === 0) {
          Ancient.draw(g, 'babylon_temple', t.x, t.y - 115, { scale: 0.68 });
          Ancient.draw(g, 'babylon_courtyard_house', t.x + 135, t.y + 65, { scale: 0.6 });
        } else {
          Ancient.draw(g, 'spear_clan_longhouse', t.x, t.y - 115, { scale: 0.68 });
          Ancient.draw(g, 'babylon_wall_segment', t.x - 140, t.y + 20, { scale: 0.6 });
        }
      }
      line(g, t.x + 40, t.y, t.x + 40, t.y - 60, 4, '#5a3a1c'); g.fillStyle = t.color; g.fillRect(t.x + 42, t.y - 60, 34, 20);
    }
  },
  drawFx(g) {
    for (const sw of this.shockwaves) {
      g.strokeStyle = sw.color; g.globalAlpha = sw.life * 2.5; g.lineWidth = 4;
      g.beginPath(); g.arc(sw.x, sw.y, sw.r, 0, 7); g.stroke(); g.globalAlpha = 1;
    }
    for (const r of this.arrows) {
      line(g, r.x - Math.cos(r.a) * 18, r.y - Math.sin(r.a) * 18, r.x, r.y, r.fire ? 3.5 : 2.5, r.fire ? '#ff7a1a' : '#f5e6c0');
      circle(g, r.x, r.y, r.fire ? 3.5 : 2, r.fire ? '#ffe066' : '#fff');
    }
    for (const p of this.fx) circle(g, p.x, p.y, p.r || 2.5, p.c);
    g.save();
    g.font = 'bold 13px system-ui, sans-serif'; g.textAlign = 'center';
    for (const p of this.popups) {
      g.globalAlpha = Math.min(1, p.life * 1.6);
      g.fillStyle = '#000b'; g.fillText(p.text, p.x + 1, p.y + 1);
      g.fillStyle = p.color; g.fillText(p.text, p.x, p.y);
    }
    g.restore();
  }
};
