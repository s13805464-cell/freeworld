// الكنوز، ينابيع الشفاء السحرية، وعروق الذهب المصنوعة بالكامل بـ Canvas
const Treasures = {
  list: [],
  spawnAll() {
    this.list = [];
    const c = World.SIZE / 2;
    const place = (kind, count, minR, maxR) => {
      for (let i = 0; i < count; i++) {
        for (let k = 0; k < 60; k++) {
          const ang = Math.random() * Math.PI * 2;
          const dist = minR + Math.random() * (maxR - minR);
          const x = c + Math.cos(ang) * dist, y = c + Math.sin(ang) * dist;
          if (!World.blocked(x, y, 22) && !World.bases.some(b => Math.hypot(x - b.x, y - b.y) < 320)) {
            this.list.push({ kind, x, y, r: kind === 'spring' ? 28 : 16, opened: false, phase: Math.random() * 6 });
            break;
          }
        }
      }
    };
    place('chest', 36, 450, 5600);
    place('spring', 16, 500, 5400);
    place('gold', 45, 420, 5800);
  },
  interact(p) {
    const item = this.list.find(t => !t.opened && t.kind !== 'spring' && Math.hypot(t.x - p.x, t.y - p.y) < 52);
    if (!item) return false;
    item.opened = true;
    if (item.kind === 'chest') {
      const gold = 35 + Math.floor(Math.random() * 26);
      const wood = 10 + Math.floor(Math.random() * 10);
      const stone = 8 + Math.floor(Math.random() * 8);
      p.wood += wood; p.stone += stone; p.food += 2; p.gathered += wood + stone;
      Meta.addReward(gold, 30);
      const buffs = [
        ['dmg', '⚔️ غضب المحارب (ضرر مضاعف 20ث)!'],
        ['speed', '⚡ سرعة البرق (20ث)!'],
        ['shield', '🛡️ درع الحماية (20ث)!']
      ];
      const pick = buffs[Math.floor(Math.random() * buffs.length)];
      p.buffType = pick[0]; p.buffT = 20;
      Sound.play('victory');
      Teams.popup(item.x, item.y - 20, `+${gold} ذهب! 💎`, '#ffd23f');
      UI.toast(`💎 كنز! +${gold} ذهب و+${wood} خشب و${pick[1]}`);
    } else if (item.kind === 'gold') {
      const gold = 14 + Math.floor(Math.random() * 8);
      Meta.addReward(gold, 15);
      Sound.play('chop', p);
      p.swing = 0.25;
      Teams.popup(item.x, item.y - 16, `+${gold} ذهب 🪙`, '#ffd23f');
      UI.toast(`🪙 استخرجت ${gold} ذهب!`);
    }
    return true;
  },
  update(dt) {
    for (const t of this.list) {
      t.phase += dt;
      if (t.kind === 'spring') {
        for (const p of (Game.players === 2 ? [Player, Player2] : [Player])) {
          if (p.dead <= 0 && Math.hypot(p.x - t.x, p.y - t.y) < 58) {
            p.hp = Math.min(p.max, p.hp + 18 * dt);
            p.stamina = Math.min(100, p.stamina + 30 * dt);
            if (Math.random() < 0.25 && Teams.fx.length < 180) {
              Teams.fx.push({ x: t.x + (Math.random() - 0.5) * 36, y: t.y + (Math.random() - 0.5) * 36, vx: 0, vy: -28, life: 0.45, r: 2.5, c: '#5ce8ff' });
            }
          }
        }
      }
    }
  },
  draw(g, seen) {
    for (const t of this.list) {
      if (!seen(t) || t.opened) continue;
      if (t.kind === 'chest') {
        const glow = 18 + Math.sin(t.phase * 4) * 3;
        circle(g, t.x, t.y, glow, 'rgba(255,210,63,0.22)');
        oval(g, t.x + 3, t.y + 5, 16, 12, '#0005');
        g.fillStyle = '#7a4a1e'; g.fillRect(t.x - 14, t.y - 10, 28, 20);
        g.fillStyle = '#ffd23f'; g.fillRect(t.x - 14, t.y - 2, 28, 4);
        g.fillStyle = '#d4af37'; g.fillRect(t.x - 4, t.y - 4, 8, 8);
      } else if (t.kind === 'gold') {
        oval(g, t.x + 3, t.y + 5, 17, 13, '#0004');
        circle(g, t.x, t.y, 14, '#6e7682');
        circle(g, t.x - 4, t.y - 3, 5, '#ffd23f');
        circle(g, t.x + 5, t.y + 2, 4, '#ffe885');
        circle(g, t.x + 1, t.y - 5, 3, '#fff');
      } else if (t.kind === 'spring') {
        const pulse = Math.sin(t.phase * 3) * 3;
        circle(g, t.x, t.y, 30 + pulse, 'rgba(76,210,255,0.22)');
        circle(g, t.x, t.y, 22, '#2d9fd9');
        circle(g, t.x, t.y, 15 + pulse * 0.4, '#70e4ff');
        circle(g, t.x - 4, t.y - 4, 6, '#ffffff88');
      }
    }
  }
};
