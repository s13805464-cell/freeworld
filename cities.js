// المدن المحصّنة في الطور الأساسي: نهب، اختراق الحصون، قتال الحراس، وتجنيد السكان
const Cities = {
  list: [],
  guards: [],
  civilians: [],
  crates: [],
  walls: [],

  spawnAll() {
    this.list = []; this.guards = []; this.civilians = []; this.crates = []; this.walls = [];
    if (Game.mode === 'zombie') return;
    const c = World.SIZE / 2;
    const defs = [
      { name: 'مدينة الحصن الحديدي', dx: 1250, dy: -1150, main: 'stone_citadel' },
      { name: 'مدينة السوق والحدادين', dx: -1250, dy: -1150, main: 'market_hall' },
      { name: 'قلعة الحرس الملكي', dx: 0, dy: 1550, main: 'stone_manor' },
      { name: 'مدينة النهرين', dx: 2600, dy: 1800, main: 'stone_citadel' },
      { name: 'مدينة الواحة', dx: -2600, dy: 1800, main: 'market_hall' }
    ];
    defs.forEach((d, idx) => {
      const cx = c + d.dx, cy = c + d.dy;
      const city = { id: 'city_' + idx, name: d.name, x: cx, y: cy, main: d.main, hostile: false };
      this.list.push(city);

      // أسوار وبوابات وأبراج قابلة للاختراق والتدمير
      const R = 210;
      const wallDefs = [
        { sprite: 'stone_wall_horizontal', x: cx - 105, y: cy - R, r: 34, hp: 220 },
        { sprite: 'stone_wall_horizontal', x: cx + 105, y: cy - R, r: 34, hp: 220 },
        { sprite: 'stone_gatehouse', x: cx, y: cy + R, r: 40, hp: 260 },
        { sprite: 'stone_wall_horizontal', x: cx - 130, y: cy + R, r: 34, hp: 220 },
        { sprite: 'stone_wall_horizontal', x: cx + 130, y: cy + R, r: 34, hp: 220 },
        { sprite: 'stone_wall_vertical', x: cx - R, y: cy - 85, r: 34, hp: 220 },
        { sprite: 'stone_wall_vertical', x: cx - R, y: cy + 85, r: 34, hp: 220 },
        { sprite: 'stone_wall_vertical', x: cx + R, y: cy - 85, r: 34, hp: 220 },
        { sprite: 'stone_wall_vertical', x: cx + R, y: cy + 85, r: 34, hp: 220 },
        { sprite: 'stone_corner_tower', x: cx - R, y: cy - R, r: 34, hp: 300, tower: true },
        { sprite: 'stone_corner_tower', x: cx + R, y: cy - R, r: 34, hp: 300, tower: true },
        { sprite: 'stone_corner_tower', x: cx - R, y: cy + R, r: 34, hp: 300, tower: true },
        { sprite: 'stone_corner_tower', x: cx + R, y: cy + R, r: 34, hp: 300, tower: true }
      ];
      for (const w of wallDefs) this.walls.push({ ...w, city, max: w.hp, flash: 0, cool: 0 });

      // صناديق نهب داخل المدينة
      this.crates.push(
        { x: cx - 80, y: cy + 55, sprite: 'supply_crate', opened: false, city },
        { x: cx + 85, y: cy - 45, sprite: 'weapon_cache', opened: false, city },
        { x: cx + 10, y: cy + 95, sprite: 'cart', opened: false, city }
      );

      // حراس المدينة (نقيب، رمّاحون، رماة)
      const gSpecs = [
        { role: 'captain', sheet: 'city_guard_captain_sheet', hp: 180, dmg: 20, range: 50, ox: 0, oy: 45 },
        { role: 'spearman', sheet: 'city_guard_spearman_sheet', hp: 110, dmg: 14, range: 56, ox: -60, oy: 130 },
        { role: 'spearman', sheet: 'city_guard_spearman_sheet', hp: 110, dmg: 14, range: 56, ox: 60, oy: 130 },
        { role: 'archer', sheet: 'city_guard_archer_sheet', hp: 85, dmg: 12, range: 260, ox: -95, oy: -70 },
        { role: 'archer', sheet: 'city_guard_archer_sheet', hp: 85, dmg: 12, range: 260, ox: 95, oy: -70 }
      ];
      for (const gs of gSpecs) {
        this.guards.push({
          ...gs, city, x: cx + gs.ox, y: cy + gs.oy, hx: cx + gs.ox, hy: cy + gs.oy,
          max: gs.hp, r: 14, angle: 1.57, walk: 0, cool: 0, swing: 0, flash: 0, moving: false
        });
      }

      // سكان مدنيون يمكن قتلهم أو تجنيدهم!
      for (let i = 0; i < 5; i++) {
        const male = i % 2 === 0;
        this.civilians.push({
          city, x: cx + (Math.random() - 0.5) * 180, y: cy + (Math.random() - 0.5) * 180,
          sheet: male ? 'civilian_male_sheet' : 'civilian_female_sheet',
          hp: 45, max: 45, r: 12, angle: Math.random() * 6, walk: 0, t: 0, go: 0, flash: 0, moving: false, recruited: false
        });
      }
    });
  },

  blocks(x, y, rad) {
    for (const w of this.walls) {
      if (w.hp <= 0) continue;
      if (Math.hypot(w.x - x, w.y - y) < w.r + rad - 4) return true;
    }
    return false;
  },

  nearRecruitable(p) {
    return this.civilians.find(c => !c.recruited && c.hp > 0 && Math.hypot(c.x - p.x, c.y - p.y) < 52);
  },

  interact(p) {
    // 1. نهب صناديق المدينة
    const cr = this.crates.find(c => !c.opened && Math.hypot(c.x - p.x, c.y - p.y) < 50);
    if (cr) {
      cr.opened = true;
      cr.city.hostile = true;
      const gold = 25 + Math.floor(Math.random() * 20);
      p.wood += 12; p.stone += 8; p.food += 3; p.gathered += 20;
      Meta.addReward(gold, 25);
      Sound.play('victory');
      Teams.popup(cr.x, cr.y - 18, `نهب! +${gold} ذهب 💰`, '#ffd23f');
      UI.toast(`💰 نهبت إمدادات ${cr.city.name}! انتبه من الحراس!`);
      return true;
    }
    // 2. تجنيد مدني (بـ 15 ذهب أو 2 طعام)
    const civ = this.nearRecruitable(p);
    if (civ) {
      if (Meta.data.gold >= 15 || p.food >= 2) {
        if (Meta.data.gold >= 15) Meta.data.gold -= 15; else p.food -= 2;
        civ.recruited = true;
        const u = {
          team: p.team, slot: Teams.units.length, r: 12, role: 'raider', interior: null,
          look: randomLook(p.team.color), weapon: Math.random() < 0.4 ? 'bow' : 'spear',
          personality: 'normal', x: civ.x, y: civ.y, hp: 100, max: 100, dead: 0, cool: 0, swing: 0, walk: 0, angle: 0, target: null, moving: false, side: 1, flash: 0
        };
        Teams.units.push(u);
        Sound.play('heal');
        Teams.popup(civ.x, civ.y - 18, 'تم التجنيد! ⚔️', '#7dff8a');
        UI.toast('🤝 جنّدت مقاتلاً جديداً من المدينة!');
      } else {
        Sound.play('error');
        UI.toast('تحتاج 15 ذهب أو 2 طعام لتجنيد السكان');
      }
      return true;
    }
    return false;
  },

  hit(u, w) {
    // ضرب أسوار الحصن لاختراقها
    for (const wall of this.walls) {
      if (wall.hp <= 0) continue;
      if (Math.hypot(wall.x - u.x, wall.y - u.y) < w.range + wall.r) {
        wall.hp -= w.dmg; wall.flash = 0.12; wall.city.hostile = true;
        Sound.play('chop', wall);
        Teams.popup(wall.x, wall.y - 18, '-' + Math.round(w.dmg), '#ffd978');
        if (wall.hp <= 0) {
          Camera.shake(6);
          Meta.addStat('buildingsDestroyed', 1);
          UI.toast('💥 اخترقت سور ' + wall.city.name + '!');
        }
        return true;
      }
    }
    // ضرب حراس المدينة
    for (const g of this.guards) {
      if (g.hp <= 0) continue;
      if (Math.hypot(g.x - u.x, g.y - u.y) < w.range + g.r) {
        g.hp -= w.dmg; g.flash = 0.12; g.city.hostile = true;
        Sound.play('hit', g);
        Teams.popup(g.x, g.y - 18, '-' + Math.round(w.dmg), '#ffd978');
        if (g.hp <= 0) {
          if (u.isPlayer) { u.kills = (u.kills || 0) + 1; Meta.addReward(10, 15); }
          Teams.popup(g.x, g.y - 26, '+10 ذهب', '#ffd23f');
        }
        return true;
      }
    }
    // ضرب السكان المدنيين
    for (const c of this.civilians) {
      if (c.hp <= 0 || c.recruited) continue;
      if (Math.hypot(c.x - u.x, c.y - u.y) < w.range + c.r) {
        c.hp -= w.dmg; c.flash = 0.12; c.city.hostile = true;
        Sound.play('hit', c);
        if (c.hp <= 0 && u.isPlayer) { u.food += 1; Meta.addReward(5, 5); Teams.popup(c.x, c.y - 18, '+5 ذهب', '#ffd23f'); }
        return true;
      }
    }
    return false;
  },

  update(dt) {
    if (Game.mode === 'zombie') return;
    const players = Game.players === 2 ? [Player, Player2] : [Player];
    for (const w of this.walls) {
      if (w.hp <= 0) continue;
      w.flash = Math.max(0, w.flash - dt); w.cool -= dt;
      if (w.tower && w.city.hostile && w.cool <= 0) {
        const t = players.find(p => p.dead <= 0 && Math.hypot(p.x - w.x, p.y - w.y) < 280);
        if (t) {
          w.cool = 1.4;
          Teams.arrows.push({ x: w.x, y: w.y, a: Math.atan2(t.y - w.y, t.x - w.x), life: 0.7, team: { id: 99, color: '#ccc' }, owner: w, dmg: 10, fire: false });
          Sound.play('arrow', w);
        }
      }
    }
    for (const g of this.guards) {
      if (g.hp <= 0) continue;
      g.cool -= dt; g.flash = Math.max(0, g.flash - dt); g.swing = Math.max(0, g.swing - dt); g.moving = false;
      const target = g.city.hostile ? players.find(p => p.dead <= 0 && !p.interior && Math.hypot(p.x - g.x, p.y - g.y) < 340) : null;
      if (target) {
        const d = Math.hypot(target.x - g.x, target.y - g.y), a = Math.atan2(target.y - g.y, target.x - g.x);
        g.angle = a;
        if (d > g.range - 8) {
          g.x += Math.cos(a) * 115 * dt; g.y += Math.sin(a) * 115 * dt; g.moving = true; g.walk += 12 * dt;
        } else if (g.cool <= 0) {
          g.cool = g.role === 'archer' ? 1.2 : 0.75; g.swing = 0.25;
          if (g.role === 'archer') {
            Teams.arrows.push({ x: g.x, y: g.y, a, life: 0.7, team: { id: 99, color: '#ccc' }, owner: g, dmg: g.dmg, fire: false });
            Sound.play('arrow', g);
          } else {
            Teams.hurt(target, g.dmg, g);
          }
        }
      } else {
        const dH = Math.hypot(g.hx - g.x, g.hy - g.y);
        if (dH > 12) { const a = Math.atan2(g.hy - g.y, g.hx - g.x); g.x += Math.cos(a) * 80 * dt; g.y += Math.sin(a) * 80 * dt; g.angle = a; g.moving = true; g.walk += 9 * dt; }
      }
    }
    for (const c of this.civilians) {
      if (c.hp <= 0 || c.recruited) continue;
      c.flash = Math.max(0, c.flash - dt); c.t -= dt; c.moving = false;
      if (c.t <= 0) { c.t = 1 + Math.random() * 2; c.go = Math.random() < 0.6 ? 1 : 0; c.angle = Math.random() * 6.28; }
      if (c.go) {
        const nx = c.x + Math.cos(c.angle) * 45 * dt, ny = c.y + Math.sin(c.angle) * 45 * dt;
        if (Math.hypot(nx - c.city.x, ny - c.city.y) < 165) { c.x = nx; c.y = ny; c.moving = true; c.walk += 6 * dt; }
        else c.angle += Math.PI;
      }
    }
  },

  draw(g, seen) {
    if (Game.mode === 'zombie') return;
    for (const c of this.list) {
      if (!seen(c)) continue;
      // أرضية المدينة الحجرية
      g.save();
      g.fillStyle = '#5c585088'; g.beginPath(); g.arc(c.x, c.y, 200, 0, 7); g.fill();
      if (typeof IronPack !== 'undefined' && IronPack.loaded) {
        IronPack.draw(g, c.main, c.x, c.y - 55, { scale: 0.72 });
        IronPack.draw(g, 'blacksmith_house', c.x - 105, c.y - 65, { scale: 0.62 });
        IronPack.draw(g, 'stone_courtyard_house', c.x + 105, c.y - 65, { scale: 0.58 });
        IronPack.draw(g, 'stone_chapel', c.x - 95, c.y + 75, { scale: 0.62 });
        IronPack.draw(g, 'stone_well', c.x, c.y + 35, { scale: 0.55 });
        IronPack.draw(g, 'campfire', c.x + 65, c.y + 70, { scale: 0.55 });
      }
      g.fillStyle = '#ffd978'; g.font = 'bold 14px system-ui'; g.textAlign = 'center';
      g.fillText(c.name + (c.hostile ? ' ⚔️' : ''), c.x, c.y - 165);
      g.restore();
    }
    for (const w of this.walls) {
      if (w.hp <= 0 || !seen(w)) continue;
      if (typeof IronPack !== 'undefined') IronPack.draw(g, w.sprite, w.x, w.y, { scale: 0.56 });
      if (w.flash > 0) circle(g, w.x, w.y, w.r, '#fff6');
      if (w.hp < w.max) { g.fillStyle = '#000a'; g.fillRect(w.x - 18, w.y + 22, 36, 4); g.fillStyle = '#ffd23f'; g.fillRect(w.x - 17, w.y + 23, 34 * w.hp / w.max, 2); }
    }
    for (const cr of this.crates) {
      if (cr.opened || !seen(cr)) continue;
      if (typeof IronPack !== 'undefined') IronPack.draw(g, cr.sprite, cr.x, cr.y, { scale: 0.55 });
    }
    for (const c of this.civilians) {
      if (c.hp <= 0 || c.recruited || !seen(c)) continue;
      const fr = c.moving ? Math.floor(c.walk) % 4 : 0;
      if (!(typeof IronPack !== 'undefined' && IronPack.draw(g, c.sheet, c.x, c.y, { frame: fr, scale: 0.65, rotation: c.angle + 1.57 }))) {
        circle(g, c.x, c.y, 10, '#d8c9a3');
      }
    }
    for (const gd of this.guards) {
      if (gd.hp <= 0 || !seen(gd)) continue;
      const fr = gd.swing > 0 ? 3 : (gd.moving ? Math.floor(gd.walk) % 4 : 0);
      if (!(typeof IronPack !== 'undefined' && IronPack.draw(g, gd.sheet, gd.x, gd.y, { frame: fr, scale: 0.72, rotation: gd.angle + 1.57 }))) {
        circle(g, gd.x, gd.y, 12, '#aab');
      }
      if (gd.hp < gd.max) { g.fillStyle = '#000a'; g.fillRect(gd.x - 15, gd.y - 26, 30, 4); g.fillStyle = '#ff9d1e'; g.fillRect(gd.x - 14, gd.y - 25, 28 * gd.hp / gd.max, 2); }
    }
  }
};
