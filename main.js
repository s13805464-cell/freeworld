const Store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
};
const Game = {
  autosave: 0, time: 0, endless: false, mode: 'conquest', wave: 1,
  players: 1, p2Mode: 'coop',
  build(seed, removed, data, scores, builds, fogData, data2) {
    World.bases = []; World.reset(seed, removed); Player.reset(data);
    Teams.setup(Player.teamColor, scores); World.chunks.clear(); World.objs.clear();
    Player.team = Teams.list[0];
    const t2 = (this.p2Mode === 'pvp' && this.mode !== 'zombie' && Teams.list[1]) ? Teams.list[1] : Teams.list[0];
    Player2.reset({
      x: t2.x + 55, y: t2.y + 50, teamColor: t2.color,
      wood: data ? data.wood : 40, stone: data ? data.stone : 20, food: data ? data.food : 2,
      ...(data2 || {})
    });
    if ((this.p2Mode === 'coop' || this.mode === 'zombie') && Player2.look) Player2.look.shirt = t2.color;
    Player2.team = t2;
    Build.reset(builds); Nav.build(); Teams.spawnAll(); Animals.spawnAll();
    Treasures.spawnAll(); Buildings.spawnAll(); Cities.spawnAll();
    if (this.mode === 'zombie') Zombies.reset(); else Zombies.list = [];
    Fog.reset(fogData);
  },
  newWorld(char, char2) {
    this.time = 0; this.endless = false; this.wave = 1; Teams.order = 'follow'; Teams.order2 = 'follow';
    const startRes = this.mode === 'sandbox' ? { wood: 9999, stone: 9999, food: 99 } : { wood: 40, stone: 20, food: 2 };
    const p2Base = char2 ? { ...startRes, kills: 0, deaths: 0, gathered: 0, ...char2 } : null;
    this.build(1 + Math.floor(Math.random() * 1e6), [], { ...startRes, kills: 0, deaths: 0, gathered: 0, ...char }, null, null, null, p2Base);
    this.begin(); this.save();
  },
  load() {
    const d = Store.get('fw_save'); if (!d) return Creator.open();
    this.mode = d.mode || 'conquest'; this.wave = d.wave || 1;
    this.players = d.players || 1; this.p2Mode = d.p2Mode || 'coop';
    Teams.order = d.order || 'follow'; Teams.order2 = d.order2 || 'follow';
    this.time = d.time || 0; this.endless = !!d.endless;
    this.build(d.seed, d.removed, d.player, d.scores, d.builds, d.fog, d.player2); this.begin();
  },
  begin() {
    Camera.snap(Player);
    if (this.players === 2) Camera2.snap(Player2);
    Fog.update(); UI.mapT = 0; UI.updateHotbar(); UI.updateHints(); UI.show('play');
  },
  save() {
    const { x, y, hp, stamina, wood, stone, food, kills, deaths, gathered, flag, weapon, teamColor, look, dead } = Player;
    const p2 = this.players === 2 ? {
      x: Player2.x, y: Player2.y, hp: Player2.hp, stamina: Player2.stamina,
      wood: Player2.wood, stone: Player2.stone, food: Player2.food, kills: Player2.kills,
      deaths: Player2.deaths, weapon: Player2.weapon, teamColor: Player2.teamColor, look: Player2.look, dead: Player2.dead
    } : null;
    return Store.set('fw_save', {
      seed: World.seed, removed: [...World.removed], order: Teams.order, order2: Teams.order2,
      time: this.time, endless: this.endless,
      mode: this.mode, wave: this.wave, players: this.players, p2Mode: this.p2Mode, fog: Fog.export(),
      builds: Build.list.map(s => ({ type: s.type, x: s.x, y: s.y, hp: s.hp, team: s.team.id })),
      scores: Teams.list.map(t => t.kills),
      player: { x, y, hp, stamina, wood, stone, food, kills, deaths, gathered, flag, weapon, teamColor, look, dead },
      player2: p2
    });
  },
  endMatch(winner) {
    Sound.play('victory');
    const wWave = this.mode === 'zombie' ? Zombies.wave : this.wave;
    const score = (Player.kills || 0) * 10 + (Player.gathered || 0) + ((this.mode === 'survival' || this.mode === 'zombie') ? wWave * 50 : 0);
    if (score > (Meta.data.highScore || 0)) Meta.data.highScore = score;
    const bonusGold = winner && winner.id === 0 ? 60 : 25;
    const bonusXp = winner && winner.id === 0 ? 100 : 40;
    Meta.addReward(bonusGold, bonusXp);
    this.save();
    UI.showVictory(winner, score, bonusGold, bonusXp);
  },
  update(dt) {
    Input.update(dt);
    if (UI.screen !== 'play') {
      if (Input.tapped('pause')) {
        if (UI.screen === 'pause') UI.show('play');
        else if (UI.screen === 'settings') UI.show(UI.from);
        else if (['help', 'skills', 'achievements'].includes(UI.screen)) UI.show('menu');
      }
      return;
    }
    this.time += dt;
    Player.update(dt);
    if (this.players === 2) Player2.update(dt);
    Teams.update(dt); Animals.update(dt); Build.update(dt); Treasures.update(dt); Cities.update(dt);
    if (this.mode === 'zombie') Zombies.update(dt);
    World.updateEffects(dt); Sky.update(dt); Fog.update();
    Sound.update(dt, Sky.night());
    Camera.follow(Player, dt, Input);
    if (this.players === 2) Camera2.follow(Player2, dt, Input2);
    UI.hud(dt);
    this.autosave += dt;
    if (this.autosave > 12) { this.autosave = 0; this.save(); }
  },
  renderView(ctx, cam, vw, vh, ox, viewPlayer) {
    const vp = viewPlayer || Player;
    const b = cam.bounds(vw, vh);
    const seen = o => o.x > b.l - 90 && o.x < b.r + 90 && o.y > b.t - 90 && o.y < b.b + 90;
    ctx.save();
    ctx.beginPath(); ctx.rect(ox, 0, vw, vh); ctx.clip();
    if (vp.interior) {
      const bld = Buildings.byId(vp.interior);
      if (bld) {
        ctx.fillStyle = '#070b0a'; ctx.fillRect(ox, 0, vw, vh);
        ctx.save(); cam.apply(ctx, vw, vh, ox);
        Buildings.drawInterior(ctx, bld);
        Teams.units.filter(u => u.interior === bld.id).forEach(u => Teams.drawUnit(ctx, u));
        if (Player.interior === bld.id) Teams.drawUnit(ctx, Player);
        if (this.players === 2 && Player2.interior === bld.id) Teams.drawUnit(ctx, Player2);
        if (this.mode === 'zombie') Zombies.draw(ctx, () => true, bld.id);
        Teams.drawFx(ctx);
        ctx.restore();
        ctx.restore();
        return;
      }
    }
    ctx.save(); cam.apply(ctx, vw, vh, ox);
    World.drawGround(ctx, b);
    if (this.mode === 'zombie') Zombies.drawMap(ctx);
    Teams.drawBases(ctx);
    Cities.draw(ctx, seen);
    Build.draw(ctx, seen);
    Buildings.drawExterior(ctx, seen);
    Treasures.draw(ctx, seen);
    if (Player.flag) { const f = Player.flag; line(ctx, f.x, f.y, f.x, f.y - 32, 4, '#5a3a1c'); ctx.fillStyle = Player.team.color; ctx.fillRect(f.x + 2, f.y - 32, 22, 14); }
    Animals.list.filter(seen).forEach(a => Animals.draw(ctx, a));
    Teams.units.filter(u => !u.interior && seen(u)).sort((a, b) => (b.dead > 0) - (a.dead > 0)).forEach(u => Teams.drawUnit(ctx, u));
    if (!Player.interior) Teams.drawUnit(ctx, Player);
    if (this.players === 2 && !Player2.interior) Teams.drawUnit(ctx, Player2);
    if (this.mode === 'zombie') Zombies.draw(ctx, seen, null);
    Teams.drawFx(ctx);
    World.near(b.l - 50, b.t - 50, b.r + 50, b.b + 50).forEach(o => World.drawObject(ctx, o));
    Animals.drawFlies(ctx);
    if (this.players === 1 || this.p2Mode === 'coop' || this.mode === 'zombie') Fog.draw(ctx, b);
    ctx.restore();
    Sky.draw(ctx, cam, vw, vh, ox);
    ctx.restore();
  },
  render(ctx) {
    if (this.players === 2 && UI.screen === 'play') {
      const hw = Math.floor(Engine.w / 2);
      this.renderView(ctx, Camera, hw, Engine.h, 0, Player);
      this.renderView(ctx, Camera2, Engine.w - hw, Engine.h, hw, Player2);
      ctx.fillStyle = '#ffd978'; ctx.fillRect(hw - 2, 0, 4, Engine.h);
      if (Player.dead > 0 || Player.downed > 0) {
        ctx.fillStyle = '#50000077'; ctx.fillRect(0, 0, hw - 2, Engine.h);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(Player.downed > 0 ? 'اللاعب 1 مصاب! اقترب لإنعاشه' : 'اللاعب 1: عودة خلال ' + Math.ceil(Player.dead) + ' ث', hw / 2, Engine.h / 2);
      }
      if (Player2.dead > 0 || Player2.downed > 0) {
        ctx.fillStyle = '#50000077'; ctx.fillRect(hw + 2, 0, Engine.w - hw - 2, Engine.h);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(Player2.downed > 0 ? 'اللاعب 2 مصاب! اقترب لإنعاشه' : 'اللاعب 2: عودة خلال ' + Math.ceil(Player2.dead) + ' ث', hw + (Engine.w - hw) / 2, Engine.h / 2);
      }
      Input.draw(ctx);
      return;
    }
    this.renderView(ctx, Camera, Engine.w, Engine.h, 0, Player);
    if (Player.dead > 0 && UI.screen === 'play') {
      ctx.fillStyle = '#50000077'; ctx.fillRect(0, 0, Engine.w, Engine.h);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 26px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(this.mode === 'survival' || this.mode === 'zombie' ? 'انتهت رحلتك!' : 'تم إسقاطك! العودة خلال ' + Math.ceil(Player.dead) + ' ث', Engine.w / 2, Engine.h / 2);
    }
    if (UI.screen === 'play') Input.draw(ctx);
  }
};
Meta.load();
Engine.init('game'); Input.init(Engine.canvas); Game.build(2026, []); Camera.snap(Player); Fog.update(); UI.init(); Creator.init(); Build.init(); UI.show('menu');
document.addEventListener('visibilitychange', () => { if (document.hidden && UI.screen === 'play') { Game.save(); UI.show('pause'); } });
UI.$('btnResume').addEventListener('click', () => UI.$('btnSave').textContent = 'حفظ');
Engine.start(dt => Game.update(dt), ctx => Game.render(ctx));
