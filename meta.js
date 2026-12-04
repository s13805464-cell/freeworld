// نظام التقدم الدائم (XP والذهب وشجرة المهارات) والإنجازات
const Meta = {
  data: {
    gold: 0, xp: 0, highScore: 0,
    skills: { speed: 0, dmg: 0, buildCost: 0, vitality: 0 },
    stats: { wolves: 0, kills: 0, buildingsDestroyed: 0, buildingsBuilt: 0, heroesSlain: 0, tamed: 0 },
    achievements: {}
  },
  SKILLS: {
    speed: { name: 'الرشاقة والسرعة', desc: '+8% سرعة حركة لكل مستوى', max: 5, base: 30 },
    dmg: { name: 'قوة القتال', desc: '+12% ضرر أسلحة لكل مستوى', max: 5, base: 35 },
    buildCost: { name: 'هندسة البناء', desc: '-10% تكلفة البناء لكل مستوى', max: 5, base: 30 },
    vitality: { name: 'الحيوية والحقيبة', desc: '+15 صحة قصوى ومكافأة جمع', max: 5, base: 40 }
  },
  ACHIEVEMENTS: [
    { id: 'wolf_hunter', name: 'صياد الذئاب', desc: 'اصطد 10 ذئاب', stat: 'wolves', target: 10, reward: 50 },
    { id: 'first_blood', name: 'مقاتل شرس', desc: 'اهزم 10 أعداء', stat: 'kills', target: 10, reward: 30 },
    { id: 'castle_breaker', name: 'فاتح القلاع', desc: 'دمّر 15 مبنى معادٍ', stat: 'buildingsDestroyed', target: 15, reward: 60 },
    { id: 'tamer', name: 'سيد الوحوش', desc: 'روّض ذئباً أو غزالاً', stat: 'tamed', target: 1, reward: 40 },
    { id: 'builder', name: 'المعماري', desc: 'ابنِ 15 مبنى', stat: 'buildingsBuilt', target: 15, reward: 40 },
    { id: 'hero_slayer', name: 'قاتل القادة', desc: 'اهزم قائد فريق معادٍ', stat: 'heroesSlain', target: 1, reward: 100 }
  ],
  load() {
    const d = Store.get('fw_meta');
    if (d) {
      this.data = Object.assign({}, this.data, d);
      this.data.skills = Object.assign({ speed: 0, dmg: 0, buildCost: 0, vitality: 0 }, d.skills);
      this.data.stats = Object.assign({ wolves: 0, kills: 0, buildingsDestroyed: 0, buildingsBuilt: 0, heroesSlain: 0, tamed: 0 }, d.stats);
      this.data.achievements = Object.assign({}, d.achievements);
    }
  },
  save() { Store.set('fw_meta', this.data); },
  skillCost(id) { return this.SKILLS[id].base * (this.data.skills[id] + 1); },
  upgrade(id) {
    const s = this.SKILLS[id], lvl = this.data.skills[id];
    if (lvl >= s.max) { Sound.play('error'); return false; }
    const cost = this.skillCost(id);
    if (this.data.gold < cost) { Sound.play('error'); UI.toast('الذهب لا يكفي!'); return false; }
    this.data.gold -= cost;
    this.data.skills[id]++;
    this.save();
    Sound.play('heal');
    return true;
  },
  addReward(gold, xp) {
    this.data.gold += gold;
    this.data.xp += xp;
    this.save();
  },
  addStat(key, amt) {
    this.data.stats[key] = (this.data.stats[key] || 0) + amt;
    this.checkAchievements();
    this.save();
  },
  checkAchievements() {
    for (const a of this.ACHIEVEMENTS) {
      if (!this.data.achievements[a.id] && (this.data.stats[a.stat] || 0) >= a.target) {
        this.data.achievements[a.id] = true;
        this.data.gold += a.reward;
        Sound.play('victory');
        if (typeof UI !== 'undefined' && UI.toast) UI.toast(`🏅 إنجاز جديد: ${a.name} (+${a.reward} ذهب)`);
      }
    }
  },
  speedMult() { return 1 + (this.data.skills.speed || 0) * 0.08; },
  dmgMult() { return 1 + (this.data.skills.dmg || 0) * 0.12; },
  costMult() { return 1 - (this.data.skills.buildCost || 0) * 0.10; },
  maxHp() { return 100 + (this.data.skills.vitality || 0) * 15; },
  gatherBonus() { return Math.floor((this.data.skills.vitality || 0) / 2); }
};
