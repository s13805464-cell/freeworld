// شاشة اختيار الشخصية والألوان (تدعم اختيار شخصية اللاعب 1 وشخصية اللاعب 2)
const Creator = {
  d: null, d2: null, activeP: 1,
  TEAM: ['#2d8cff', '#ff3b3b', '#b45cff', '#ff9d1e', '#2ecc71', '#00d2d3', '#ff5ea8', '#feca57', '#a29bfe', '#95a5a6'],
  PRESETS: [
    ['محارب', { female: false, hair: 4, shirt: '#4a4f5c' }, 'sword'], ['محاربة', { female: true, hair: 2, shirt: '#d63b3b' }, 'sword'],
    ['رامية', { female: true, hair: 1, shirt: '#2f9e55' }, 'bow'], ['حطّاب', { female: false, hair: 0, shirt: '#e08a1e' }, 'axe'],
    ['فارس الرمح', { female: false, hair: 5, shirt: '#e8e4d8' }, 'spear']
  ],
  open() {
    this.activeP = 1;
    this.d = Store.get('fw_char') || { look: { ...DEFAULT_LOOK }, weapon: 'sword', teamColor: '#2d8cff' };
    this.d2 = Store.get('fw_char2') || { look: { ...P2_LOOK }, weapon: 'axe', teamColor: '#ff3b3b' };
    if (!this.d.look) this.d.look = { ...DEFAULT_LOOK };
    if (!this.d2.look) this.d2.look = { ...P2_LOOK };
    UI.show('creator'); this.render();
  },
  row(title, items, isOn, pick, color) {
    const box = document.createElement('div'); box.className = 'opt'; box.innerHTML = '<span>' + title + '</span>';
    items.forEach((v, i) => {
      const b = document.createElement('button');
      if (color) { b.className = 'sw'; b.style.background = v; } else b.textContent = v;
      if (isOn(v, i)) b.classList.add('sel');
      b.onclick = () => { Sound.play('ui'); pick(v, i); this.render(); };
      box.appendChild(b);
    });
    UI.$('options').appendChild(box);
  },
  render() {
    const pSwitch = UI.$('pCreatorSwitch');
    if (pSwitch) {
      pSwitch.classList.toggle('hidden', Game.players !== 2);
      pSwitch.querySelectorAll('[data-cp]').forEach(b => b.classList.toggle('sel', +b.dataset.cp === this.activeP));
    }
    const d = this.activeP === 2 && Game.players === 2 ? this.d2 : this.d;
    const L = d.look, keys = PLAYER_WEAPONS; UI.$('options').innerHTML = '';
    this.row('جاهزة', this.PRESETS.map(p => p[0]), () => false, (v, i) => { Object.assign(L, this.PRESETS[i][1]); d.weapon = this.PRESETS[i][2]; });
    this.row('الجنس', ['رجل', 'امرأة'], (v, i) => L.female === !!i, (v, i) => L.female = !!i);
    this.row('البشرة', SKINS, v => L.skin === v, v => L.skin = v, true);
    this.row('الرأس', HAIRS, (v, i) => L.hair === i, (v, i) => L.hair = i);
    this.row('لون الشعر', HAIRC, v => L.hairColor === v, v => L.hairColor = v, true);
    this.row('القميص', CLOTHES, v => L.shirt === v, v => L.shirt = v, true);
    this.row('البنطال', PANTS, v => L.pants === v, v => L.pants = v, true);
    this.row('السلاح', keys.map(k => WEAPONS[k].name), (v, i) => d.weapon === keys[i], (v, i) => d.weapon = keys[i]);
    if (this.activeP === 1 || Game.p2Mode === 'pvp') {
      this.row('لون الفريق', this.TEAM, v => d.teamColor === v, v => d.teamColor = v, true);
    }
    const g = UI.$('preview').getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 260, 260); g.scale(3.4, 3.4);
    drawHuman(g, { x: 38, y: 38, angle: 0.9, walk: 0, swing: 0, moving: false, look: L, weapon: d.weapon, team: { color: d.teamColor }, isPlayer: true });
  },
  init() {
    const pick = a => a[Math.floor(Math.random() * a.length)];
    document.querySelectorAll('[data-cp]').forEach(b => b.addEventListener('click', () => {
      Sound.play('ui'); this.activeP = +b.dataset.cp; this.render();
    }));
    UI.$('btnRandom').onclick = () => {
      Sound.play('ui');
      const cur = this.activeP === 2 && Game.players === 2 ? this.d2 : this.d;
      cur.look = randomLook(pick(CLOTHES)); cur.weapon = pick(PLAYER_WEAPONS); this.render();
    };
    UI.$('btnCancel').onclick = () => { Sound.play('ui'); UI.show('menu'); };
    UI.$('btnStart').onclick = () => {
      Sound.play('ui');
      const start = () => {
        Store.set('fw_char', this.d);
        Store.set('fw_char2', this.d2);
        Game.newWorld(JSON.parse(JSON.stringify(this.d)), JSON.parse(JSON.stringify(this.d2)));
      };
      if (Store.get('fw_save')) UI.confirm('ستبدأ لعبة جديدة وتستبدل اللعبة المحفوظة. هل تريد المتابعة؟', start);
      else start();
    };
  }
};
