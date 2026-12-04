// طور الزومبي المستقل الكامل بمجسمات وخريطة الحزمة الجديدة (6 أنواع زومبي، 4 أسلحة نارية وبيضاء، موجات، ومتجر)
const ZOMBIE_TYPES = {
  walker:  { name: 'سائر', sheet: 'zombie_walker_sheet', hp: 55, speed: 90, size: 0.72, dmg: 11, pts: 15 },
  runner:  { name: 'عدّاء سريع', sheet: 'zombie_runner_sheet', hp: 40, speed: 165, size: 0.7, dmg: 10, pts: 22 },
  crawler: { name: 'زاحف', sheet: 'zombie_crawler_sheet', hp: 35, speed: 115, size: 0.68, dmg: 12, pts: 18 },
  spitter: { name: 'باصق سام', sheet: 'zombie_spitter_sheet', hp: 50, speed: 85, size: 0.72, dmg: 12, pts: 28, spit: true },
  armored: { name: 'مدرّع', sheet: 'zombie_armored_sheet', hp: 135, speed: 78, size: 0.76, dmg: 16, pts: 40 },
  brute:   { name: 'عملاق مدمر', sheet: 'zombie_brute_sheet', hp: 310, speed: 65, size: 1.08, dmg: 26, pts: 90 }
};

const Zombies = {
  list: [], bullets: [], spits: [], drops: [], props: [],
  wave: 1, toSpawn: 0, spawnT: 0, breakT: 0,
  instaKillT: 0, doublePtsT: 0,

  reset() {
    this.list = []; this.bullets = []; this.spits = []; this.drops = []; this.props = [];
    this.wave = 1; this.toSpawn = 0; this.spawnT = 0; this.breakT = 3;
    this.instaKillT = 0; this.doublePtsT = 0;
    const c = World.SIZE / 2;
    const propTypes = ['ruined_stone_house', 'ruined_watchtower', 'dead_tree', 'grave_marker', 'campfire'];
    for (let i = 0; i < 65; i++) {
      const ang = Math.random() * 6.28, dist = 260 + Math.random() * 2050;
      const sprite = propTypes[i % propTypes.length];
      this.props.push({ sprite, x: c + Math.cos(ang) * dist, y: c + Math.sin(ang) * dist, scale: sprite.startsWith('ruined') ? 0.68 : 0.6 });
    }
    this.startWave(1);
  },

  startWave(w) {
    this.wave = w;
    this.toSpawn = 9 + w * 5;
    this.spawnT = 0.5;
    this.breakT = 0;
    UI.toast(`🧟 الموجة ${w} بدأت! (${this.toSpawn} زومبي)`);
    Sound.triggerCombat();
  },

  pickType() {
    const r = Math.random(), w = this.wave;
    if (w >= 3 && r < 0.08 + w * 0.012) return 'brute';
    if (w >= 4 && r < 0.22) return 'armored';
    if (w >= 3 && r < 0.38) return 'spitter';
    if (w >= 2 && r < 0.56) return 'crawler';
    if (w >= 2 && r < 0.78) return 'runner';
    return 'walker';
  },

  spawnOne() {
    const kind = this.pickType(), zt = ZOMBIE_TYPES[kind];
    const c = World.SIZE / 2, ang = Math.random() * Math.PI * 2, dist = 520 + Math.random() * 220;
    const x = Math.max(c - 2200, Math.min(c + 2200, Player.x + Math.cos(ang) * dist));
    const y = Math.max(c - 2200, Math.min(c + 2200, Player.y + Math.sin(ang) * dist));
    const hp = zt.hp + this.wave * 7;
    this.list.push({
      kind, x, y, hp, max: hp, r: kind === 'brute' ? 22 : 14, angle: 0, walk: 0,
      cool: 0, flash: 0, moving: false, interior: null
    });
    this.toSpawn--;
  },

  shoot(u) {
    if (u.reloadT > 0) return;
    if (u.ammo <= 0) { this.reload(u); return; }
    const w = WEAPONS[u.weapon];
    u.ammo--; u.cool = w.cd; u.swing = 0.14;
    Sound.play('gun', u);
    const dmg = w.dmg * (u.gunLvl ? 1 + u.gunLvl * 0.25 : 1) * (u.buffT > 0 && u.buffType === 'dmg' ? 2 : 1);
    const pellets = u.weapon === 'shotgun' ? 5 : 1;
    const spread = u.weapon === 'shotgun' ? 0.26 : 0.04;
    for (let i = 0; i < pellets; i++) {
      this.bullets.push({
        x: u.x + Math.cos(u.angle) * 18, y: u.y + Math.sin(u.angle) * 18,
        a: u.angle + (Math.random() - 0.5) * spread, life: u.weapon === 'shotgun' ? 0.45 : 0.9,
        owner: u, dmg, interior: u.interior || null
      });
    }
    if (u.ammo <= 0 && u.reserveAmmo > 0) this.reload(u);
    UI.updateHotbar();
  },

  reload(u) {
    if (u.reloadT > 0 || u.ammo >= u.maxAmmo || (u.reserveAmmo || 0) <= 0) return;
    u.reloadT = 1.0;
    Sound.play('ui');
    UI.toast((u.isP2 ? 'اللاعب 2: ' : '') + 'إعادة تلقيم السلاح...');
  },

  hurt(z, dmg, by) {
    if (z.hp <= 0) return;
    const realDmg = this.instaKillT > 0 ? 9999 : dmg;
    z.hp -= realDmg; z.flash = 0.12;
    Sound.play('hit', z);
    if (by && by.isPlayer) Teams.popup(z.x, z.y - 18, this.instaKillT > 0 ? 'قتل فوري!' : '-' + Math.round(realDmg), '#ff7878');
    if (z.hp <= 0) {
      const zt = ZOMBIE_TYPES[z.kind];
      const pts = zt.pts * (this.doublePtsT > 0 ? 2 : 1);
      if (by && by.isPlayer) {
        by.kills = (by.kills || 0) + 1;
        by.zPoints = (by.zPoints || 0) + pts;
        if (by.team) by.team.kills++;
        Meta.addStat('kills', 1);
        Meta.addReward(z.kind === 'brute' ? 12 : 2, 5);
      }
      if (Math.random() < (z.kind === 'brute' ? 0.85 : 0.18)) {
        const kinds = ['maxammo', 'instakill', 'doublepts', 'medkit'];
        this.drops.push({ x: z.x, y: z.y, kind: kinds[Math.floor(Math.random() * kinds.length)], life: 20, interior: z.interior || null });
      }
    }
  },

  buy(item, buyer) {
    const p = buyer || Player;
    const pts = p.zPoints || 0;
    if (item === 'ammo') {
      if (pts < 30) { Sound.play('error'); return UI.toast('تحتاج 30 نقطة!'); }
      p.zPoints -= 30; p.reserveAmmo = (p.reserveAmmo || 0) + 30; UI.toast('🔫 +30 طلقة ذخيرة');
    } else if (item === 'heal') {
      if (pts < 40) { Sound.play('error'); return UI.toast('تحتاج 40 نقطة!'); }
      p.zPoints -= 40; p.hp = Math.min(p.max, p.hp + 50); UI.toast('❤️ +50 صحة');
    } else if (item === 'dmg') {
      if (pts < 80) { Sound.play('error'); return UI.toast('تحتاج 80 نقطة!'); }
      p.zPoints -= 80; p.gunLvl = (p.gunLvl || 0) + 1; UI.toast('⚡ ترقية ضرر الأسلحة!');
    } else if (item === 'turret') {
      if (pts < 100) { Sound.play('error'); return UI.toast('تحتاج 100 نقطة!'); }
      p.zPoints -= 100; Build.add('tower', p.x + Math.cos(p.angle) * 45, p.y + Math.sin(p.angle) * 45, p.team);
      UI.toast('🏰 تم وضع برج دفاعي!');
    }
    Sound.play('heal'); UI.updateHotbar();
  },

  update(dt) {
    if (this.instaKillT > 0) this.instaKillT -= dt;
    if (this.doublePtsT > 0) this.doublePtsT -= dt;

    for (const p of (Game.players === 2 ? [Player, Player2] : [Player])) {
      if (p.reloadT > 0) {
        p.reloadT -= dt;
        if (p.reloadT <= 0) {
          p.reloadT = 0;
          const take = Math.min(p.maxAmmo - p.ammo, p.reserveAmmo || 0);
          p.ammo += take; p.reserveAmmo -= take;
          UI.updateHotbar();
        }
      }
      if (Game.players === 2 && p.downed > 0) {
        p.downed -= dt;
        const other = p.isP2 ? Player : Player2;
        if (other.dead <= 0 && !other.downed && Math.hypot(other.x - p.x, other.y - p.y) < 46) {
          p.reviveP = (p.reviveP || 0) + dt;
          if (p.reviveP >= 1.4) { p.downed = 0; p.reviveP = 0; p.hp = 50; UI.toast('💚 تم إنعاش صديقك!'); Sound.play('heal'); }
        }
        if (p.downed <= 0) { p.dead = 999; p.downed = 0; }
      }
    }

    const alivePlayers = (Game.players === 2 ? [Player, Player2] : [Player]).filter(p => p.dead <= 0 && !(p.downed > 0));
    if (alivePlayers.length === 0) { Game.endMatch(Teams.list[1]); return; }

    if (this.breakT > 0) {
      this.breakT -= dt;
      if (this.breakT <= 0) this.startWave(this.wave + 1);
    } else if (this.toSpawn > 0) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) { this.spawnT = Math.max(0.22, 0.85 - this.wave * 0.05); this.spawnOne(); }
    } else if (this.list.length === 0) {
      this.breakT = 8;
      UI.toast(`✅ انتهت الموجة ${this.wave}! استعد للموجة القادمة (8 ث)`);
    }

    const targets = Teams.everyone().filter(u => u.dead <= 0 && !(u.downed > 0));
    for (const z of this.list) {
      z.cool -= dt; z.flash = Math.max(0, z.flash - dt); z.moving = false;
      const zt = ZOMBIE_TYPES[z.kind];
      let best = null, bd = 1e9;
      for (const t of targets) {
        if ((t.interior || null) !== (z.interior || null)) continue;
        const d = Math.hypot(t.x - z.x, t.y - z.y);
        if (d < bd) { bd = d; best = t; }
      }
      if (!best) best = Player;
      const ang = Math.atan2(best.y - z.y, best.x - z.x);
      z.angle = ang;

      if (zt.spit && bd < 260 && bd > 70 && z.cool <= 0) {
        z.cool = 2.2;
        this.spits.push({ x: z.x, y: z.y, a: ang, life: 0.9, dmg: zt.dmg, interior: z.interior || null });
      }
      if (bd > z.r + (best.r || 12) + 4) {
        const nx = z.x + Math.cos(ang) * zt.speed * dt, ny = z.y + Math.sin(ang) * zt.speed * dt;
        const blk = z.interior ? Buildings.blockedInterior(Buildings.byId(z.interior), nx, ny, z.r) : Build.blocks(nx, ny, z.r * 0.7);
        if (!blk) { z.x = nx; z.y = ny; z.moving = true; z.walk += zt.speed * dt * 0.1; }
        else {
          const s = !z.interior && Build.near(z.x, z.y).find(s => s.type !== 'fire' && Math.hypot(s.x - z.x, s.y - z.y) < z.r + s.r + 12);
          if (s && z.cool <= 0) { z.cool = 0.9; Build.hurt(s, zt.dmg, null); }
        }
      } else if (z.cool <= 0) {
        z.cool = 1.0;
        if (best.isPlayer && Game.players === 2 && best.hp - zt.dmg <= 0) {
          const other = best.isP2 ? Player : Player2;
          if (other.dead <= 0 && !(other.downed > 0)) { best.hp = 0; best.downed = 18; UI.toast('🆘 صديقك مصاب! اقترب لإنعاشه!'); continue; }
        }
        Teams.hurt(best, zt.dmg, null);
      }
    }
    this.list = this.list.filter(z => z.hp > 0);

    for (const s of this.spits) {
      s.life -= dt; s.x += Math.cos(s.a) * 280 * dt; s.y += Math.sin(s.a) * 280 * dt;
      const hit = targets.find(t => (t.interior || null) === s.interior && Math.hypot(t.x - s.x, t.y - s.y) < (t.r || 12) + 6);
      if (hit) { Teams.hurt(hit, s.dmg, null); s.life = 0; }
    }
    this.spits = this.spits.filter(s => s.life > 0);

    for (const b of this.bullets) {
      b.life -= dt; b.x += Math.cos(b.a) * 780 * dt; b.y += Math.sin(b.a) * 780 * dt;
      const z = this.list.find(z => (z.interior || null) === b.interior && Math.hypot(z.x - b.x, z.y - b.y) < z.r + 6);
      if (z) { this.hurt(z, b.dmg, b.owner); b.life = 0; continue; }
    }
    this.bullets = this.bullets.filter(b => b.life > 0);

    for (const d of this.drops) {
      d.life -= dt;
      for (const p of (Game.players === 2 ? [Player, Player2] : [Player])) {
        if ((p.interior || null) !== d.interior || p.dead > 0) continue;
        if (Math.hypot(p.x - d.x, p.y - d.y) < 34) {
          d.life = 0; Sound.play('victory');
          if (d.kind === 'maxammo') { [Player, Player2].forEach(pl => { pl.ammo = pl.maxAmmo; pl.reserveAmmo = (pl.reserveAmmo || 0) + 48; }); UI.toast('🔋 ذخيرة كاملة للجميع!'); }
          else if (d.kind === 'instakill') { this.instaKillT = 15; UI.toast('💀 قتل فوري لمدة 15 ثانية!'); }
          else if (d.kind === 'doublepts') { this.doublePtsT = 15; UI.toast('✨ نقاط مضاعفة x2 لمدة 15 ثانية!'); }
          else if (d.kind === 'medkit') { p.hp = Math.min(p.max, p.hp + 45); UI.toast('❤️ حقيبة إسعافات +45 صحة!'); }
          UI.updateHotbar();
        }
      }
    }
    this.drops = this.drops.filter(d => d.life > 0);
  },

  drawMap(g) {
    const c = World.SIZE / 2;
    const wm = typeof IronPack !== 'undefined' && IronPack.get('world_map');
    if (wm) g.drawImage(wm, c - 2400, c - 2400, 4800, 4800);
    for (const pr of this.props) {
      if (typeof IronPack !== 'undefined') IronPack.draw(g, pr.sprite, pr.x, pr.y, { scale: pr.scale });
    }
  },

  draw(g, seen, interiorId) {
    for (const d of this.drops) {
      if ((d.interior || null) !== (interiorId || null) || !seen(d)) continue;
      const spr = d.kind === 'maxammo' ? 'loot_ammo_crate' : d.kind === 'medkit' ? 'loot_medkit' : 'loot_flare';
      if (!(typeof IronPack !== 'undefined' && IronPack.draw(g, spr, d.x, d.y, { scale: 0.55 }))) {
        circle(g, d.x, d.y, 10, '#ffd23f');
      }
    }
    for (const z of this.list) {
      if ((z.interior || null) !== (interiorId || null) || !seen(z)) continue;
      const zt = ZOMBIE_TYPES[z.kind], fr = z.moving ? Math.floor(z.walk) % 4 : 0;
      if (!(typeof IronPack !== 'undefined' && IronPack.draw(g, zt.sheet, z.x, z.y, { frame: fr, scale: zt.size, rotation: z.angle + 1.57 }))) {
        circle(g, z.x, z.y, z.r, '#5c7a52');
      }
      if (z.flash > 0) circle(g, z.x, z.y, 16, '#fff7');
      if (z.hp < z.max) { g.fillStyle = '#000a'; g.fillRect(z.x - 16, z.y - 26, 32, 4); g.fillStyle = '#6fe34b'; g.fillRect(z.x - 15, z.y - 25, 30 * z.hp / z.max, 2); }
    }
    for (const s of this.spits) { if (s.interior === (interiorId || null)) circle(g, s.x, s.y, 5, '#8cff33'); }
    for (const b of this.bullets) {
      if (b.interior !== (interiorId || null)) continue;
      line(g, b.x - Math.cos(b.a) * 14, b.y - Math.sin(b.a) * 14, b.x, b.y, 2.8, '#ffe066');
      circle(g, b.x, b.y, 2.2, '#fff');
    }
  }
};
