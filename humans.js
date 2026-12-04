// رسم البشر من منظور علوي + القائد البطل + ركوب الغزال
const SKINS = ['#ffdbb5', '#eab98c', '#c98f62', '#9a6440', '#6b422b'];
const HAIRC = ['#1b1310', '#4a2f1b', '#8a5a2b', '#d9b45a', '#b8432f', '#d8d8d8'];
const CLOTHES = ['#2d6cdf', '#d63b3b', '#2f9e55', '#8b4fc9', '#e08a1e', '#18a5a5', '#d4548f', '#4a4f5c', '#e8e4d8'];
const PANTS = ['#2b3040', '#5a4330', '#3d5a3a', '#6b6b73', '#7a2e2e'];
const HAIRS = ['قصير', 'طويل', 'ذيل حصان', 'أصلع', 'خوذة', 'عمامة'];
const WEAPONS = {
  sword: { name: 'سيف', dmg: 17, range: 46, cd: 0.55 },
  spear: { name: 'رمح', dmg: 14, range: 66, cd: 0.7 },
  axe: { name: 'فأس', dmg: 26, range: 42, cd: 0.9 },
  bow: { name: 'قوس', dmg: 13, range: 290, cd: 1.1 },
  hammer: { name: 'مطرقة القائد', dmg: 28, range: 54, cd: 1.05 },
  pistol: { name: 'مسدس', dmg: 26, range: 360, cd: 0.28 },
  shotgun: { name: 'شوتغن', dmg: 18, range: 230, cd: 0.75 },
  rifle: { name: 'بندقية', dmg: 22, range: 420, cd: 0.16 }
};
const PLAYER_WEAPONS = ['sword', 'spear', 'axe', 'bow'];
function circle(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function oval(g, x, y, rx, ry, c) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); }
function line(g, x1, y1, x2, y2, w, c) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }

function drawHuman(g, u) {
  if (u.isHero && u.team && u.team.id === 1 && typeof Ancient !== 'undefined' && Ancient.get('naoya_zenin_boss_sheet')) {
    const fr = u.swing > 0 ? 3 : (u.moving ? Math.floor(u.walk * 1.4) % 4 : 0);
    g.save();
    oval(g, u.x + 4, u.y + 8, 24, 18, '#0005');
    g.strokeStyle = '#ffd23f'; g.lineWidth = 3; g.beginPath(); g.arc(u.x, u.y, 29, 0, 7); g.stroke();
    Ancient.draw(g, 'naoya_zenin_boss_sheet', u.x, u.y, { frame: fr, scale: 0.62, rotation: u.angle + 1.57 });
    g.restore();
    if (u.swing > 0) {
      const p = 1 - u.swing / 0.25;
      g.save(); g.strokeStyle = '#ffd23fdd'; g.lineWidth = 6 * (1 - p * 0.4); g.lineCap = 'round';
      g.beginPath(); g.arc(u.x, u.y, 48, u.angle - 0.9, u.angle - 0.9 + 1.8 * p); g.stroke(); g.restore();
    }
    return;
  }
  const L = u.look || { female: false, skin: SKINS[1], hair: 0, hairColor: HAIRC[1], shirt: CLOTHES[0], pants: PANTS[0] }, step = Math.sin(u.walk) * (u.moving ? 8 : 0), p = u.swing > 0 ? 1 - u.swing / 0.25 : -1;
  const sc = u.isHero ? 1.35 : 1;
  g.save(); g.translate(u.x, u.y);
  // إذا كان اللاعب يركب غزالاً مروّضاً
  if (u.mount && u.mount.kind && KINDS[u.mount.kind] && KINDS[u.mount.kind].sheet && typeof IronPack !== 'undefined' && IronPack.get(KINDS[u.mount.kind].sheet)) {
    const fr = u.moving ? Math.floor(u.walk) % 4 : 0;
    IronPack.draw(g, KINDS[u.mount.kind].sheet, 0, 0, { frame: fr, scale: 0.85, rotation: u.angle + 1.57 });
  } else if (u.mount) {
    g.save(); g.rotate(u.angle);
    const ms = Math.sin(u.walk) * (u.moving ? 5 : 0);
    oval(g, 2, 6, 20, 12, '#0004');
    for (const [lx, ly, lp] of [[10, -8, 1], [10, 8, -1], [-10, -8, -1], [-10, 8, 1]]) oval(g, lx + ms * lp, ly, 5, 3, '#4a3526');
    oval(g, 0, 0, 17, 10, '#a8703e');
    oval(g, 19, 0, 8, 6, '#a8703e');
    for (const y of [-1, 1]) { line(g, 16, 4 * y, 10, 15 * y, 2.2, '#e8d7b0'); }
    g.restore();
  }
  g.scale(sc, sc);
  oval(g, 3, 7, 17, 14, '#0000004a');
  if (u.buffT > 0) {
    g.strokeStyle = u.buffType === 'dmg' ? '#ff5533aa' : u.buffType === 'speed' ? '#44ddffaa' : '#ffd23faa';
    g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 27 + Math.sin(Game.time * 8) * 2, 0, 7); g.stroke();
  }
  if (u.team) {
    g.strokeStyle = u.isHero ? '#ffd23f' : u.team.color;
    g.lineWidth = u.isPlayer || u.isHero ? 3 : 1.8;
    g.globalAlpha = u.isPlayer || u.isHero ? 0.92 : 0.65;
    g.beginPath(); g.arc(0, 0, u.isPlayer ? 23 : 20, 0, 7); g.stroke();
    g.globalAlpha = 1;
  }
  g.rotate(u.angle);
  if (!u.mount) {
    line(g, -2, -6, step, -6, 7, L.pants); line(g, -2, 6, -step, 6, 7, L.pants);
    oval(g, step + 3, -6, 5.2, 3.6, '#2a1d14'); oval(g, -step + 3, 6, 5.2, 3.6, '#2a1d14');
  }
  if (u.isHero) oval(g, -8, 0, 8, 14, '#ffd23f88'); // عباءة القائد الذهبية
  if (u.weapon === 'bow') {
    oval(g, -9, -3, 4.5, 6.5, '#6b4222');
    circle(g, -11, -5, 1.5, '#f2e2b8'); circle(g, -11, -1, 1.5, '#f2e2b8');
  }
  oval(g, 0, 0, 9.5, 15.5, L.shirt);
  oval(g, -3, 0, 5.5, 12.5, '#00000028');
  oval(g, 2.5, -2, 4, 9, '#ffffff18');
  line(g, -5, -11, 6, 8, 2.5, '#5a3a1c');
  if (L.female) oval(g, -1, 0, 8, 11, L.shirt);

  const sw = p >= 0 ? (p - 0.5) * 2.2 : 0;
  line(g, 0, -13, 7 - step * 0.5, -14, 5.5, L.shirt); circle(g, 9 - step * 0.5, -14, 3.4, L.skin);
  g.save(); const isGun = u.weapon === 'pistol' || u.weapon === 'shotgun' || u.weapon === 'rifle';
  g.rotate(u.weapon === 'spear' || u.weapon === 'bow' || isGun ? 0 : sw);
  const thrust = u.weapon === 'spear' && p >= 0 ? Math.sin(p * 3.14) * 16 : (isGun && p >= 0 ? -Math.sin(p * 3.14) * 4 : 0);
  line(g, 0, 13, 10 + thrust, 12, 5.5, L.shirt);
  const hx = 12 + thrust, hy = 12;
  if (u.weapon === 'pistol') {
    line(g, hx, hy, hx + 13, hy, 4.5, '#252a33');
    line(g, hx + 2, hy, hx + 12, hy, 2, '#8b96a8');
  }
  if (u.weapon === 'shotgun') {
    line(g, hx - 4, hy, hx + 21, hy, 5.5, '#5a3a1e');
    line(g, hx + 4, hy, hx + 23, hy, 3.8, '#2b303a');
  }
  if (u.weapon === 'rifle') {
    line(g, hx - 5, hy, hx + 26, hy, 4.2, '#22272e');
    line(g, hx + 2, hy, hx + 18, hy, 2.5, '#4b5563');
    line(g, hx + 18, hy, hx + 28, hy, 2.2, '#9aa5b5');
  }
  if (u.weapon === 'sword') {
    line(g, hx, hy, hx + 25, hy + 3, 4.5, '#cfd8e3');
    line(g, hx + 2, hy, hx + 24, hy + 2.8, 2, '#ffffff');
    line(g, hx + 3, hy - 5, hx + 2, hy + 6, 3.2, '#d4af37');
  }
  if (u.weapon === 'spear') {
    line(g, hx - 20, hy, hx + 34, hy, 3.2, '#8a5a2b');
    line(g, hx + 34, hy, hx + 44, hy, 5.5, '#cfd6de');
    line(g, hx + 36, hy, hx + 43, hy, 2, '#ffffff');
  }
  if (u.weapon === 'axe') {
    line(g, hx - 4, hy, hx + 20, hy + 2, 3.6, '#8a5a2b');
    oval(g, hx + 19, hy + 7, 6.5, 8.5, '#aeb8c4');
    oval(g, hx + 21, hy + 8, 3, 6.5, '#eef4fa');
  }
  if (u.weapon === 'hammer') {
    line(g, hx - 6, hy, hx + 24, hy + 2, 4.2, '#6b4423');
    g.fillStyle = '#ffd23f'; g.fillRect(hx + 18, hy - 7, 10, 18);
    g.fillStyle = '#8b96a5'; g.fillRect(hx + 19, hy - 5, 8, 14);
  }
  if (u.weapon === 'bow') {
    g.strokeStyle = '#a06a30'; g.lineWidth = 3.2; g.beginPath(); g.arc(hx - 8, 0, 18, -1.1, 1.1); g.stroke();
    line(g, hx, -16, hx, 16, 1.2, '#eee');
  }
  circle(g, hx, hy, 3.4, L.skin); g.restore();

  const hs = L.hair;
  if (hs === 1) oval(g, -7, 0, 9, 11, L.hairColor);
  if (hs === 2) oval(g, -13, Math.sin(u.walk) * 2, 7, 4, L.hairColor);
  circle(g, 0, -9, 2.6, L.skin); circle(g, 0, 9, 2.6, L.skin);
  circle(g, 1, 0, 9.5, L.skin);
  circle(g, 10.3, 0, 1.8, L.skin);
  circle(g, 7.4, -3.5, 1.35, '#1b1b1b'); circle(g, 7.4, 3.5, 1.35, '#1b1b1b');
  if (hs === 0 || hs === 1 || hs === 2) { oval(g, -2, 0, 8, 9.6, L.hairColor); oval(g, -4, -3, 3, 4, '#ffffff28'); }
  if (hs === 3) circle(g, -1, -2, 3.2, '#ffffff48');
  if (hs === 4) { circle(g, -1, 0, 10.2, '#8f99a8'); line(g, -10, 0, 8, 0, 2.5, u.team ? u.team.color : '#ddd'); circle(g, -3, -4, 3, '#ffffff66'); }
  if (hs === 5) { circle(g, -2, 0, 10.2, '#eee6d2'); line(g, -9, -6, 5, 7, 2, '#c9bfa5'); line(g, -9, 5, 4, -8, 2, '#c9bfa5'); circle(g, 5, 0, 2.2, u.team ? u.team.color : '#c33'); }
  if (u.isHero) {
    circle(g, 0, 0, 5.5, '#ffd23f');
    circle(g, 2, 0, 2.5, '#ff3b3b');
  }
  g.restore();

  if (p >= 0 && !['bow', 'pistol', 'shotgun', 'rifle'].includes(u.weapon)) {
    g.save();
    g.strokeStyle = u.isHero ? '#ffd23fdd' : u.isPlayer ? '#ffe680cc' : '#ffffff99';
    g.lineWidth = (u.isHero ? 6 : 4.5) * (1 - p * 0.4);
    g.lineCap = 'round';
    g.beginPath();
    g.arc(u.x, u.y, WEAPONS[u.weapon].range - 6, u.angle - 0.85, u.angle - 0.85 + 1.7 * p);
    g.stroke();
    g.restore();
  }
}
function randomLook(shirt) {
  const r = a => a[Math.floor(Math.random() * a.length)];
  const female = Math.random() < 0.35;
  return { female, skin: r(SKINS), hair: female ? r([1, 2]) : r([0, 0, 3, 4, 5]), hairColor: r(HAIRC), shirt, pants: r(PANTS) };
}
