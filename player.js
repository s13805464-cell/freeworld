const DEFAULT_LOOK = { female: false, skin: SKINS[1], hair: 0, hairColor: HAIRC[1], shirt: CLOTHES[0], pants: PANTS[0] };
const P2_LOOK = { female: false, skin: SKINS[2], hair: 4, hairColor: HAIRC[0], shirt: CLOTHES[1], pants: PANTS[0] };

function createPlayerObj(isP2) {
  return {
    isPlayer: true, isP2: !!isP2, r: 13, max: 100, dustT: 0, mount: null, interior: null,
    x: World.SIZE / 2 + (isP2 ? 45 : 0), y: World.SIZE / 2 + 50, angle: -1.57,
    hp: 100, stamina: 100, tired: false, swing: 0, walk: 0, cool: 0, flash: 0, dead: 0, moving: false,
    wood: 0, stone: 0, food: 0, kills: 0, deaths: 0, gathered: 0, flag: null,
    weapon: 'sword', teamColor: isP2 ? '#ff3b3b' : '#2d8cff',
    look: { ...(isP2 ? P2_LOOK : DEFAULT_LOOK) },
    buffType: null, buffT: 0,
    ammo: 16, maxAmmo: 16, reserveAmmo: 72, reloadT: 0, zPoints: 0, gunLvl: 0, downed: 0, reviveP: 0,
    reset(d) {
      const mhp = Meta.maxHp();
      Object.assign(this, {
        x: World.SIZE / 2 + (this.isP2 ? 45 : 0), y: World.SIZE / 2 + 50,
        angle: -1.57, hp: mhp, max: mhp, stamina: 100, tired: false, swing: 0, walk: 0, cool: 0, flash: 0, dead: 0, moving: false,
        wood: 0, stone: 0, food: 0, kills: 0, deaths: 0, gathered: 0, mount: null, flag: null, interior: null,
        buffType: null, buffT: 0,
        ammo: 16, maxAmmo: 16, reserveAmmo: 72, reloadT: 0, zPoints: 0, gunLvl: 0, downed: 0, reviveP: 0,
        weapon: Game.mode === 'zombie' ? 'pistol' : 'sword',
        teamColor: this.isP2 ? '#ff3b3b' : '#2d8cff',
        look: { ...(this.isP2 ? P2_LOOK : DEFAULT_LOOK) }
      }, d || {});
      if (!this.look) this.look = { ...(this.isP2 ? P2_LOOK : DEFAULT_LOOK) };
      this.max = mhp;
      if (this.hp > this.max) this.hp = this.max;
    },
    weaponsList() {
      return Game.mode === 'zombie' ? ['sword', 'pistol', 'shotgun', 'rifle'] : PLAYER_WEAPONS;
    },
    switchWeapon(keyOrDir) {
      const list = this.weaponsList();
      if (typeof keyOrDir === 'string' && WEAPONS[keyOrDir]) this.weapon = keyOrDir;
      else if (typeof keyOrDir === 'number') {
        const i = list.indexOf(this.weapon);
        this.weapon = list[(i + keyOrDir + list.length) % list.length];
      }
      UI.updateHotbar();
      UI.toast((this.isP2 ? 'اللاعب 2: ' : 'اللاعب 1: ') + WEAPONS[this.weapon].name);
      Sound.play('ui');
    },
    eatFood() {
      if (this.dead > 0 || this.downed > 0) return;
      if (this.food <= 0) { Sound.play('error'); return UI.toast((this.isP2 ? 'اللاعب 2: ' : '') + 'لا يوجد طعام!'); }
      if (this.hp >= this.max) return;
      if (Game.mode !== 'sandbox') this.food--;
      this.hp = Math.min(this.max, this.hp + 35);
      Sound.play('heal');
      Teams.popup(this.x, this.y - 26, '+35 صحة', '#7dff8a');
      UI.updateHotbar();
    },
    aim() {
      const w = WEAPONS[this.weapon], reach = w.range + 50;
      const t = Teams.nearestEnemy(this, reach) || Animals.list.find(a => a.dead <= 0 && !a.tamed && Math.hypot(a.x - this.x, a.y - this.y) < reach) || Build.enemyAt(this, w.range);
      if (t) this.angle = Math.atan2(t.y - this.y, t.x - this.x);
    },
    use() {
      if (typeof Buildings !== 'undefined' && Buildings.interact(this)) return;
      if (this.interior) return;
      if (typeof Cities !== 'undefined' && Cities.interact(this)) return;
      if (typeof Treasures !== 'undefined' && Treasures.interact(this)) return;
      const o = World.near(this.x - 90, this.y - 90, this.x + 90, this.y + 90)
        .map(o => [Math.hypot(o.x - this.x, o.y - this.y) - o.r, o]).filter(a => a[0] < 40).sort((a, b) => a[0] - b[0])[0];
      if (!o) { Sound.play('error'); return UI.toast((this.isP2 ? 'اللاعب 2: ' : '') + 'لا يوجد شيء قريب'); }
      const obj = o[1];
      Sound.play('chop', this); this.swing = 0.25; this.angle = Math.atan2(obj.y - this.y, obj.x - this.x);
      const bonus = Meta.gatherBonus();
      if (obj.type === 'tree') {
        World.treeShakes.set(obj.key, 0.3);
        World.fallTree(obj, this.angle);
        const gain = 3 + bonus; this.wood += gain; this.gathered += gain;
        Teams.popup(obj.x, obj.y, `+${gain} خشب`, '#d9a45b');
      } else {
        World.removed.add(obj.key);
        const gain = 2 + bonus; this.stone += gain; this.gathered += gain;
        Teams.popup(obj.x, obj.y, `+${gain} حجر`, '#cfd8e3');
      }
    },
    updateWith(inp, dt) {
      this.cool -= dt; this.flash -= dt; this.swing = Math.max(0, this.swing - dt); this.moving = false;
      if (this.buffT > 0) this.buffT -= dt;
      if (!this.isP2) {
        if (inp.tapped('pause')) { Game.save(); UI.show('pause'); return; }
        if (inp.tapped('zoomIn')) { Camera.setZoom(Camera.targetZoom * 1.18); Camera2.setZoom(Camera2.targetZoom * 1.18); }
        if (inp.tapped('zoomOut')) { Camera.setZoom(Camera.targetZoom / 1.18); Camera2.setZoom(Camera2.targetZoom / 1.18); }
        if (inp.tapped('build') && !this.interior) Build.toggle();
        if (inp.tapped('shop') && Game.mode === 'zombie') UI.toggleZShop(this);
        if (Build.type) {
          if (inp.tapped('place')) Build.place();
          if (inp.tapped('demolish')) Build.demolish();
          if (inp.tapped('buildPrev')) Build.cycle(-1);
          if (inp.tapped('buildNext')) Build.cycle(1);
          if (inp.tapped('slot1')) Build.selectIndex(0);
          if (inp.tapped('slot2')) Build.selectIndex(1);
          if (inp.tapped('slot3')) Build.selectIndex(2);
          if (inp.tapped('slot4')) Build.selectIndex(3);
          if (inp.tapped('slot5')) Build.selectIndex(4);
        } else {
          const wl = this.weaponsList();
          if (inp.tapped('slot1')) this.switchWeapon(wl[0]);
          if (inp.tapped('slot2')) this.switchWeapon(wl[1]);
          if (inp.tapped('slot3')) this.switchWeapon(wl[2]);
          if (inp.tapped('slot4')) this.switchWeapon(wl[3]);
        }
        if (inp.tapped('team')) {
          const keys = Object.keys(Teams.ORDERS); Teams.order = keys[(keys.indexOf(Teams.order) + 1) % keys.length];
          this.flag = Teams.order === 'defend' ? { x: this.x, y: this.y } : null;
          Teams.units.forEach(u => u.job = null);
          Sound.play('ui'); UI.toast('أمر اللاعب 1: ' + Teams.ORDERS[Teams.order]);
        }
      } else {
        // أوامر وبناء اللاعب 2 المستقل تماماً!
        if (inp.tapped('shop') && Game.mode === 'zombie') UI.toggleZShop(this);
        if (inp.tapped('team')) {
          const keys = Object.keys(Teams.ORDERS); Teams.order2 = keys[(keys.indexOf(Teams.order2) + 1) % keys.length];
          this.flag = Teams.order2 === 'defend' ? { x: this.x, y: this.y } : null;
          Sound.play('ui'); UI.toast('أمر اللاعب 2: ' + Teams.ORDERS[Teams.order2]);
        }
        if (inp.tapped('quickBuild') && !this.interior) {
          if (this.wood >= 4) {
            this.wood -= 4;
            Build.add('wall', this.x + Math.cos(this.angle) * 52, this.y + Math.sin(this.angle) * 52, this.team);
            Sound.play('build', this); UI.toast('اللاعب 2 بنى سوراً!');
          } else { Sound.play('error'); UI.toast('اللاعب 2: الخشب لا يكفي (4)'); }
        }
      }
      if (inp.tapped('nextWeapon')) {
        if (Game.mode === 'zombie' && ['pistol', 'shotgun', 'rifle'].includes(this.weapon) && this.ammo < this.maxAmmo && (this.reserveAmmo || 0) > 0) Zombies.reload(this);
        else this.switchWeapon(1);
      }
      if (inp.tapped('prevWeapon')) this.switchWeapon(-1);
      if (inp.tapped('heal')) this.eatFood();
      if (inp.tapped('tame') && !this.interior) {
        if (this.mount) { this.mount = null; UI.toast('ترجّلت عن المطية'); Sound.play('ui'); }
        else {
          const a = Animals.list.find(a => a.dead <= 0 && KINDS[a.kind].tameable && Math.hypot(a.x - this.x, a.y - this.y) < 62);
          if (a) Animals.tame(a, this); else UI.toast('اقترب من ذئب أو حصان أو جمل لترويضه');
        }
      }
      if (this.downed > 0) return;
      if (this.dead > 0) {
        this.dead -= dt; inp.tapped('attack'); inp.tapped('use');
        if (this.dead <= 0) {
          if (Game.mode === 'survival' && !this.isP2) { Game.endMatch(Teams.list[1]); return; }
          if (Game.mode === 'zombie') return;
          this.dead = 0; this.hp = this.max; this.mount = null; this.interior = null; this.x = this.team.x; this.y = this.team.y + 50;
          (this.isP2 ? Camera2 : Camera).snap(this);
        }
        return;
      }
      const mag = Math.hypot(inp.x, inp.y), moving = mag > 0.1;
      if (this.stamina <= 0) this.tired = true;
      if (this.stamina > 25) this.tired = false;
      const run = inp.held.run && moving && !this.tired;
      this.stamina = Math.max(0, Math.min(100, this.stamina + (run ? -22 : 14) * dt));
      if (Game.mode !== 'zombie') {
        this.hp = Math.min(this.max, this.hp + (Math.hypot(this.x - this.team.x, this.y - this.team.y) < 200 ? 15 : 2) * dt);
      }
      if (moving) {
        const mountMult = this.mount && !this.interior ? (KINDS[this.mount.kind].mountSpeed || 1.75) : 1;
        const buffMult = (this.buffT > 0 && this.buffType === 'speed') ? 1.45 : 1;
        const sp = (run ? 270 : 170) * Meta.speedMult() * mountMult * buffMult * dt;
        const nx = this.x + inp.x * sp, ny = this.y + inp.y * sp;
        if (this.interior) {
          const b = Buildings.byId(this.interior);
          if (b && !Buildings.blockedInterior(b, nx, this.y, this.r)) this.x = nx;
          if (b && !Buildings.blockedInterior(b, this.x, ny, this.r)) this.y = ny;
        } else {
          if (!World.blocked(nx, this.y, this.r, this.team)) this.x = nx;
          if (!World.blocked(this.x, ny, this.r, this.team)) this.y = ny;
        }
        if (!inp.hasAim) this.angle = Math.atan2(inp.y, inp.x);
        const prevW = Math.floor(this.walk / 2.2);
        this.walk += sp * 0.11; this.moving = true;
        if (!this.interior && Math.floor(this.walk / 2.2) !== prevW) World.addFootprint(this.x, this.y, this.angle);
        if (!this.interior && (run || this.mount) && Engine.quality !== 'low') {
          this.dustT -= dt;
          if (this.dustT <= 0 && Teams.fx.length < 180) {
            this.dustT = 0.08;
            Teams.fx.push({ x: this.x, y: this.y + 8, vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20, life: 0.28, r: 3.5, c: '#d8cfa888' });
          }
        }
      }
      if (inp.hasAim) this.angle = inp.aimAngle;
      const tap = inp.tapped('attack');
      if ((tap || inp.held.attack) && this.cool <= 0 && (this.isP2 || !Build.type)) {
        if (!inp.hasAim) this.aim();
        Teams.strike(this);
      }
      if (inp.tapped('use')) this.use();
    },
    update(dt) { this.updateWith(this.isP2 ? Input2 : Input, dt); }
  };
}
const Player = createPlayerObj(false);
const Player2 = createPlayerObj(true);
