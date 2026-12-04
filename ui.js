const UI = {
  $: id => document.getElementById(id),
  screen: 'menu', from: 'menu', timer: 0, mapT: 0, modalCb: null, showScore: false,
  settings: { size: 1, swap: false, quality: 'high', volume: 0.7, sound: true, shake: true, fps: false },

  show(name) {
    this.screen = name; Input.reset(); this.showScore = false;
    ['menu', 'pause', 'settings', 'help', 'creator', 'victory', 'skills', 'achievements'].forEach(s => this.$(s).classList.toggle('hidden', s !== name));
    this.$('hud').classList.toggle('hidden', name !== 'play');
    this.$('scoreboard').classList.add('hidden');
    if (this.$('zshop')) this.$('zshop').classList.add('hidden');
    if (name === 'menu') {
      this.$('btnContinue').classList.toggle('hidden', !Store.get('fw_save'));
      this.$('menuMeta').textContent = `🪙 الذهب: ${Meta.data.gold} · ⭐ الخبرة: ${Meta.data.xp} · 🏆 أعلى نتيجة: ${Meta.data.highScore || 0}`;
    }
    if (name === 'skills') this.renderSkills();
    if (name === 'achievements') this.renderAchievements();
    Sound.syncNature();
  },

  toast(msg) {
    this.$('toast').textContent = msg;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.$('toast').textContent = '', 2200);
  },

  confirm(msg, onYes) {
    this.$('modalMsg').textContent = msg;
    this.modalCb = onYes;
    this.$('modal').classList.remove('hidden');
  },

  closeModal() {
    this.$('modal').classList.add('hidden');
    this.modalCb = null;
  },

  shopBuyer: null,
  toggleZShop(buyer) {
    this.shopBuyer = buyer || Player;
    const z = this.$('zshop');
    if (z) {
      z.classList.toggle('hidden');
      if (!z.classList.contains('hidden')) this.$('zshopPts').textContent = 'نقاطك: $' + (this.shopBuyer.zPoints || 0);
    }
  },

  showVictory(winner, score, gold, xp) {
    const isWin = winner && winner.id === 0;
    this.$('vicTitle').textContent = isWin ? '🏆 انتصار ساحق!' : 'انتهت المعركة';
    this.$('vicSub').textContent = Game.mode === 'survival'
      ? `صمدت حتى الموجة ${Game.wave}!`
      : Game.mode === 'zombie'
        ? `وصلت للموجة ${Zombies.wave} في طور الزومبي!`
        : (isWin ? `فريقك حقق ${winner.kills} نقطة نصر!` : `فاز فريق ${winner.name} بتحقيق ${winner.kills} نقطة!`);
    const mins = Math.floor(Game.time / 60), secs = Math.floor(Game.time % 60);
    this.$('vicStats').innerHTML = `
      <div>⏱ الوقت: <b>${mins}:${secs < 10 ? '0' : ''}${secs}</b> · 🏅 النتيجة: <b>${score}</b> (الأفضل: <b>${Meta.data.highScore}</b>)</div>
      <div>⚔️ قتلاك: <b>${Player.kills || 0}</b> · 💀 سقوطك: <b>${Player.deaths || 0}</b> · 🪵 موارد: <b>${Player.gathered || 0}</b></div>
      <div>🎁 المكافأة: <b>+${gold} ذهب</b> · <b>+${xp} XP</b></div>`;
    this.show('victory');
  },

  renderSkills() {
    this.$('skillsGold').textContent = `🪙 رصيدك: ${Meta.data.gold} ذهب · ⭐ الخبرة: ${Meta.data.xp}`;
    const box = this.$('skillsList'); box.innerHTML = '';
    for (const id in Meta.SKILLS) {
      const s = Meta.SKILLS[id], lvl = Meta.data.skills[id] || 0, cost = Meta.skillCost(id);
      const card = document.createElement('div'); card.className = 'skill-card';
      card.innerHTML = `<div><b>${s.name}</b> <small>(مستوى ${lvl}/${s.max})</small><p>${s.desc}</p></div>`;
      const btn = document.createElement('button');
      btn.textContent = lvl >= s.max ? 'مكتمل ✔' : `ترقية (${cost} 🪙)`;
      btn.disabled = lvl >= s.max;
      btn.onclick = () => { if (Meta.upgrade(id)) this.renderSkills(); };
      card.appendChild(btn); box.appendChild(card);
    }
  },

  renderAchievements() {
    const box = this.$('achList'); box.innerHTML = '';
    for (const a of Meta.ACHIEVEMENTS) {
      const done = !!Meta.data.achievements[a.id];
      const cur = Math.min(a.target, Meta.data.stats[a.stat] || 0);
      const card = document.createElement('div'); card.className = 'ach-card' + (done ? ' done' : '');
      card.innerHTML = `<div><b>${done ? '🏅' : '🔒'} ${a.name}</b><p>${a.desc}</p></div><div class="ach-prog">${done ? 'مكتمل (+' + a.reward + ' 🪙)' : `${cur} / ${a.target}`}</div>`;
      box.appendChild(card);
    }
  },

  apply() {
    const s = this.settings;
    this.$('hud').style.setProperty('--s', s.size || 1);
    this.$('hud').classList.toggle('swap', !!s.swap);
    Input.swap = !!s.swap;
    Engine.quality = s.quality || 'high';
    Engine.resize();
    Camera.shakeEnabled = s.shake !== false;
    Sound.setEnabled(s.sound !== false);
    Sound.setVolume(s.volume !== undefined ? s.volume : 0.7);

    this.$('setSize').value = s.size || 1;
    this.$('setSwap').checked = !!s.swap;
    this.$('setQuality').value = s.quality;
    this.$('setVol').value = s.volume;
    this.$('setSound').checked = s.sound;
    this.$('setShake').checked = s.shake;
    this.$('setFps').checked = s.fps;

    document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('sel', b.dataset.mode === Game.mode));
    this.updateHotbar();
  },

  updateHints() {},
  updateGamepadStatus() {},

  updateHotbar() {
    const icons = { sword: '⚔️', spear: '🔱', axe: '🪓', bow: '🏹', pistol: '🔫', shotgun: '💥', rifle: '🎯' };
    const wl = Player.weaponsList();
    document.querySelectorAll('#hotbar [data-w]').forEach((b, i) => {
      const k = wl[i]; b.dataset.w = k;
      b.classList.toggle('sel', Player.weapon === k);
      const sub = ['pistol', 'shotgun', 'rifle'].includes(k) ? `${Player.ammo}/${Player.reserveAmmo}` : WEAPONS[k].name;
      b.innerHTML = `${icons[k]}<span>${sub}</span>`;
    });
    const hb = this.$('btnMobileHeal');
    if (hb) hb.innerHTML = `🍖<span>${Player.food}</span>`;
    const rb = this.$('btnMobileReload');
    if (rb) rb.classList.toggle('hidden', Game.mode !== 'zombie');
  },

  init() {
    Object.assign(this.settings, Store.get('fw_settings'));
    const on = (id, f) => { const el = this.$(id); if (el) el.addEventListener('click', () => { Sound.play('ui'); f(); }); };
    on('btnNew', () => Creator.open());
    on('btnContinue', () => Game.load());
    on('btnSkills', () => this.show('skills'));
    on('btnSkillsBack', () => this.show('menu'));
    on('btnAch', () => this.show('achievements'));
    on('btnAchBack', () => this.show('menu'));
    on('btnHelp', () => this.show('help'));
    on('btnHelpBack', () => this.show('menu'));
    document.querySelectorAll('.openSettings').forEach(b => b.addEventListener('click', () => { Sound.play('ui'); this.from = this.screen; this.show('settings'); }));
    on('btnBack', () => this.show(this.from));
    on('btnPause', () => { Game.save(); this.show('pause'); });
    on('btnResume', () => this.show('play'));
    on('btnSave', () => this.$('btnSave').textContent = Game.save() ? 'تم الحفظ ✔' : 'تعذر الحفظ');
    on('btnQuit', () => { Game.save(); this.show('menu'); });
    on('btnZoomIn', () => Camera.setZoom(Camera.targetZoom * 1.2));
    on('btnZoomOut', () => Camera.setZoom(Camera.targetZoom / 1.2));
    on('btnScore', () => {
      this.showScore = !this.showScore;
      this.$('scoreboard').classList.toggle('hidden', !this.showScore);
      if (this.$('sbTitle')) this.$('sbTitle').textContent = Game.mode === 'conquest' && !Game.endless ? `لوحة النتائج (الهدف: ${Teams.GOAL_KILLS} نقطة)` : 'لوحة النتائج';
    });
    on('btnCloseScore', () => { this.showScore = false; this.$('scoreboard').classList.add('hidden'); });
    this.$('scoreboard').addEventListener('click', e => { if (e.target === this.$('scoreboard')) { this.showScore = false; this.$('scoreboard').classList.add('hidden'); } });
    on('btnExitApp', () => {
      Game.save();
      const capApp = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
      if (capApp && capApp.exitApp) capApp.exitApp();
      else if (navigator.app && navigator.app.exitApp) navigator.app.exitApp();
      else { try { window.close(); } catch (e) {} this.toast('تم الحفظ ✔ يمكنك إغلاق التطبيق الآن'); }
    });
    document.addEventListener('backbutton', e => {
      e.preventDefault();
      if (this.showScore) { this.showScore = false; this.$('scoreboard').classList.add('hidden'); }
      else if (this.$('zshop') && !this.$('zshop').classList.contains('hidden')) this.toggleZShop();
      else if (Build.type) Build.cancel();
      else if (this.screen === 'play') { Game.save(); this.show('pause'); }
      else if (this.screen === 'pause') this.show('play');
      else if (this.screen === 'settings') this.show(this.from);
      else if (['help', 'creator', 'skills', 'achievements'].includes(this.screen)) this.show('menu');
    });
    on('btnFull', () => { const d = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (d.requestFullscreen) d.requestFullscreen().then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); }).catch(() => {}); });

    on('modalYes', () => { const cb = this.modalCb; this.closeModal(); if (cb) cb(); });
    on('modalNo', () => this.closeModal());
    on('vicEndless', () => { Game.endless = true; this.show('play'); UI.toast('استمر في اللعب الحر!'); });
    on('vicNew', () => Creator.open());
    on('vicSkills', () => this.show('skills'));
    on('vicMenu', () => this.show('menu'));

    document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => {
      Sound.play('ui'); Game.mode = b.dataset.mode;
      document.querySelectorAll('[data-mode]').forEach(x => x.classList.toggle('sel', x.dataset.mode === Game.mode));
    }));

    document.querySelectorAll('#hotbar [data-w]').forEach(b => b.addEventListener('click', () => Player.switchWeapon(b.dataset.w)));
    on('btnZShop', () => this.toggleZShop(Player));

    // ربط أزرار اللمس المتعدد للهاتف
    Input.button('btnAttack', 'attack');
    Input.button('btnRun', 'run');
    Input.button('btnUse', 'use');
    Input.button('btnTeam', 'team');
    Input.button('btnMobileHeal', 'heal');
    Input.button('btnMobileTame', 'tame');
    Input.button('btnMobileReload', 'nextWeapon');

    const saveSettings = () => {
      Object.assign(this.settings, {
        size: +this.$('setSize').value, swap: this.$('setSwap').checked,
        quality: this.$('setQuality').value, volume: +this.$('setVol').value,
        sound: this.$('setSound').checked, shake: this.$('setShake').checked, fps: this.$('setFps').checked
      });
      Store.set('fw_settings', this.settings); this.apply();
    };
    ['setSize', 'setSwap', 'setQuality', 'setVol', 'setSound', 'setShake', 'setFps'].forEach(i => {
      this.$(i).addEventListener('input', saveSettings);
      this.$(i).addEventListener('change', saveSettings);
    });
    this.apply();
  },

  hud(dt) {
    this.$('hp').style.width = Math.max(0, 100 * Player.hp / (Player.max || 100)) + '%';
    this.$('stamina').style.width = Math.max(0, Player.stamina) + '%';

    const shopBtn = this.$('btnZShop');
    if (shopBtn) shopBtn.classList.toggle('hidden', Game.mode !== 'zombie');

    const tameBtn = this.$('btnMobileTame');
    const nearA = !Player.mount && Animals.list.find(a => a.dead <= 0 && KINDS[a.kind].tameable && Math.hypot(a.x - Player.x, a.y - Player.y) < 62);
    if (tameBtn) {
      tameBtn.classList.toggle('hidden', !nearA && !Player.mount);
      tameBtn.innerHTML = Player.mount ? '⬇️<span>ترجّل</span>' : '🦌<span>ترويض</span>';
    }

    const useBtn = this.$('btnUse');
    const extB = Buildings.nearExterior(Player), exitB = Buildings.nearExit(Player), civ = Cities.nearRecruitable(Player);
    if (useBtn) {
      useBtn.innerHTML = extB ? '🏛️<span>دخول</span>' : exitB ? '🚪<span>خروج</span>' : civ ? '🤝<span>تجنيد</span>' : '✋<span>تفاعل</span>';
    }

    if (this.showScore) {
      this.$('sbBody').innerHTML = Teams.list.map(t => {
        const alive = Teams.units.filter(u => u.team === t && u.dead <= 0).length + (t.id === 0 && Player.dead <= 0 ? 1 : 0);
        const blds = Build.list.filter(s => s.team === t).length;
        return `<tr><td><span style="color:${t.color}">●</span> ${t.name}</td><td>${t.kills}${Game.mode === 'conquest' && !Game.endless ? ' / ' + Teams.GOAL_KILLS : ''}</td><td>${alive}</td><td>${blds}</td></tr>`;
      }).join('');
    }

    this.mapT -= dt; if (this.mapT > 0) return; this.mapT = 0.25;
    this.$('score').innerHTML = Teams.list.slice().sort((a, b) => b.kills - a.kills).slice(0, 5).map(t => `<b style="color:${t.color}">● ${t.name}: ${t.kills}</b>`).join('<br>');
    const modeInfo = Game.mode === 'zombie' ? ` · 🧟 موجة ${Zombies.wave} · $${Player.zPoints || 0}` : Game.mode === 'survival' ? ` · موجة ${Game.wave}` : '';
    this.$('info').textContent = `🪵 ${Player.wood} · 🪨 ${Player.stone} · 🍖 ${Player.food} · ${Sky.label()}${modeInfo}` + (this.settings.fps ? ` · FPS ${Math.round(Engine.fps)}` : '');
    this.$('feed').innerHTML = Teams.feed.map(f => `<div style="border-right:3px solid ${f.color};opacity:${Math.min(1, f.life)}">${f.text}</div>`).join('');

    const g = this.$('minimap').getContext('2d');
    for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) {
      const wx = Player.x + (i - 16) * 100, wy = Player.y + (j - 16) * 100;
      const fst = Game.mode === 'sandbox' ? 2 : Fog.state(wx, wy);
      g.fillStyle = fst === 0 ? '#070f0c' : World.COLORS[World.terrain(wx, wy)];
      g.fillRect(i * 4, j * 4, 4, 4);
      if (fst === 1) { g.fillStyle = 'rgba(6,12,10,0.45)'; g.fillRect(i * 4, j * 4, 4, 4); }
    }
    for (const ct of Cities.list) {
      if (Game.mode !== 'sandbox' && Fog.state(ct.x, ct.y) === 0) continue;
      const x = 64 + (ct.x - Player.x) / 25, y = 64 + (ct.y - Player.y) / 25;
      if (x > 0 && y > 0 && x < 128 && y < 128) { g.fillStyle = '#d4af37'; g.fillRect(x - 4, y - 4, 8, 8); }
    }
    for (const bld of Buildings.list) {
      if (Game.mode !== 'sandbox' && Fog.state(bld.x, bld.y) === 0) continue;
      const x = 64 + (bld.x - Player.x) / 25, y = 64 + (bld.y - Player.y) / 25;
      if (x > 0 && y > 0 && x < 128 && y < 128) { g.fillStyle = bld.kind === 'ziggurat' ? '#ffd23f' : '#c98a4b'; g.fillRect(x - 3, y - 3, 6, 6); }
    }
    for (const s of Build.list) {
      if (Game.mode !== 'sandbox' && Fog.state(s.x, s.y) === 0) continue;
      const x = 64 + (s.x - Player.x) / 25, y = 64 + (s.y - Player.y) / 25;
      if (x > 0 && y > 0 && x < 128 && y < 128) { g.fillStyle = s.team.color; g.fillRect(x - 1, y - 1, 2, 2); }
    }
    for (const u of Teams.units) if (u.dead <= 0) {
      if (u.team !== Player.team && Game.mode !== 'sandbox' && Fog.state(u.x, u.y) < 2) continue;
      const x = 64 + (u.x - Player.x) / 25, y = 64 + (u.y - Player.y) / 25;
      if (x > 0 && y > 0 && x < 128 && y < 128) circle(g, x, y, u.isHero ? 3.5 : 2, u.isHero ? '#ffd23f' : u.team.color);
    }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 4, 0, 7); g.fill();
  }
};
