// ===================== Armas dibujadas a mano (cada una se dibuja apuntando a la derecha) =====================
const WEAPON_ART = {
  sword: {
    w: 420, h: 90, cy: 45,
    draw(g, acc) {
      // grip
      g.beginPath(); roundRectPath(g, 24, 36, 72, 18, 6); strokeFill(g, '#4a2f1c');
      g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2;
      for (let x = 30; x < 94; x += 10) { g.beginPath(); g.moveTo(x, 37); g.lineTo(x + 7, 53); g.stroke(); }
      // pommel
      g.beginPath(); g.arc(18, 45, 12, 0, TAU); strokeFill(g, GOLD(g, 33, 57));
      // blade
      g.beginPath(); g.moveTo(106, 31); g.lineTo(378, 33); g.lineTo(416, 45); g.lineTo(378, 57); g.lineTo(106, 59); g.closePath();
      strokeFill(g, STEEL(g, 31, 59));
      g.beginPath(); g.moveTo(112, 45); g.lineTo(392, 45); g.strokeStyle = 'rgba(120,135,150,0.8)'; g.lineWidth = 3; g.stroke();
      g.beginPath(); g.moveTo(112, 41); g.lineTo(380, 41.5); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2; g.stroke();
      // guard
      g.beginPath(); roundRectPath(g, 92, 10, 18, 70, 7); strokeFill(g, GOLD(g, 10, 80));
      g.beginPath(); g.arc(101, 45, 7, 0, TAU); strokeFill(g, acc, 2);
    },
  },
  katana: {
    w: 450, h: 70, cy: 37,
    draw(g, acc) {
      g.beginPath(); roundRectPath(g, 8, 28, 112, 18, 7); strokeFill(g, '#1d1d24');
      g.fillStyle = '#f2f2f2';
      for (let x = 16; x < 112; x += 17) { g.beginPath(); g.moveTo(x, 37); g.lineTo(x + 6, 31); g.lineTo(x + 12, 37); g.lineTo(x + 6, 43); g.closePath(); g.fill(); }
      g.beginPath(); g.moveTo(132, 30); g.quadraticCurveTo(300, 30, 440, 16); g.lineTo(447, 22); g.quadraticCurveTo(310, 46, 132, 44); g.closePath();
      strokeFill(g, STEEL(g, 18, 46));
      g.beginPath(); g.moveTo(140, 40); g.quadraticCurveTo(290, 40, 430, 25); g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 2.5; g.stroke();
      g.beginPath(); g.ellipse(126, 37, 9, 22, 0, 0, TAU); strokeFill(g, GOLD(g, 15, 59));
      g.beginPath(); g.ellipse(126, 37, 4, 12, 0, 0, TAU); g.fillStyle = acc; g.fill();
    },
  },
  staff: {
    w: 480, h: 120, cy: 60,
    draw(g, acc) {
      g.beginPath(); roundRectPath(g, 18, 54, 372, 12, 6); strokeFill(g, grad(g, 0, 54, 0, 66, [[0, '#b3302c'], [0.5, '#7d1717'], [1, '#4a0b0b']]));
      [[14, 32], [196, 12], [350, 28]].forEach(([x, w]) => { g.beginPath(); roundRectPath(g, x, 50, w, 20, 5); strokeFill(g, GOLD(g, 50, 70), 2.5); });
      // head ring
      g.beginPath(); g.arc(428, 60, 36, Math.PI * 0.62, Math.PI * 1.38); g.lineWidth = 15; g.strokeStyle = OUT; g.lineCap = 'round'; g.stroke();
      g.beginPath(); g.arc(428, 60, 36, Math.PI * 0.62, Math.PI * 1.38); g.lineWidth = 10; g.strokeStyle = '#f2c14e'; g.stroke();
      g.beginPath(); g.arc(428, 60, 36, Math.PI * 0.75, Math.PI * 1.05); g.lineWidth = 3; g.strokeStyle = '#fff1b0'; g.stroke();
      // tips of the crescent
      g.lineCap = 'butt';
      [[-1], [1]].forEach(([s]) => { g.beginPath(); g.moveTo(410, 60 + s * 30); g.lineTo(458, 60 + s * 46); g.lineTo(440, 60 + s * 26); g.closePath(); strokeFill(g, GOLD(g, 20, 100), 2.5); });
      // orb
      g.beginPath(); g.arc(428, 60, 22, 0, TAU);
      const og = g.createRadialGradient(420, 52, 2, 428, 60, 24); og.addColorStop(0, '#ffffff'); og.addColorStop(0.3, lighten(acc, 0.35)); og.addColorStop(1, darken(acc, 0.35));
      strokeFill(g, og, 3);
      g.beginPath(); g.ellipse(420, 51, 7, 4, -0.6, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.85)'; g.fill();
    },
  },
  hammer: {
    w: 380, h: 150, cy: 75,
    draw(g, acc) {
      g.beginPath(); roundRectPath(g, 8, 67, 300, 16, 7); strokeFill(g, WOOD(g, 67, 83));
      g.beginPath(); roundRectPath(g, 8, 64, 80, 22, 8); strokeFill(g, '#3a2414');
      g.strokeStyle = 'rgba(255,255,255,0.2)'; g.lineWidth = 2;
      for (let x = 14; x < 86; x += 9) { g.beginPath(); g.moveTo(x, 65); g.lineTo(x + 6, 85); g.stroke(); }
      g.beginPath(); roundRectPath(g, 262, 16, 112, 118, 14); strokeFill(g, STEEL(g, 16, 134), 4);
      [[276, 10], [348, 10]].forEach(([x, w]) => { g.beginPath(); roundRectPath(g, x, 14, w, 122, 3); strokeFill(g, GOLD(g, 14, 136), 2.5); });
      g.beginPath(); g.arc(318, 75, 17, 0, TAU); strokeFill(g, acc, 3);
      g.beginPath(); g.arc(313, 70, 5, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fill();
    },
  },
  spear: {
    w: 500, h: 70, cy: 35,
    draw(g, acc) {
      g.beginPath(); roundRectPath(g, 0, 30, 392, 10, 5); strokeFill(g, WOOD(g, 30, 40), 2.5);
      g.beginPath(); roundRectPath(g, 0, 27, 20, 16, 4); strokeFill(g, GOLD(g, 27, 43), 2);
      // tassel
      g.fillStyle = acc; g.strokeStyle = OUT; g.lineWidth = 2;
      g.beginPath(); g.moveTo(388, 30); g.lineTo(340, 14); g.lineTo(352, 35); g.lineTo(340, 56); g.lineTo(388, 40); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); roundRectPath(g, 384, 26, 18, 18, 4); strokeFill(g, GOLD(g, 26, 44), 2);
      g.beginPath(); g.moveTo(400, 35); g.quadraticCurveTo(430, 12, 497, 35); g.quadraticCurveTo(430, 58, 400, 35); g.closePath();
      strokeFill(g, STEEL(g, 14, 56));
      g.beginPath(); g.moveTo(404, 35); g.lineTo(488, 35); g.strokeStyle = 'rgba(110,125,140,0.9)'; g.lineWidth = 2; g.stroke();
    },
  },
  scythe: {
    w: 430, h: 230, cy: 190,
    draw(g, acc) {
      g.beginPath(); roundRectPath(g, 0, 184, 400, 12, 6); strokeFill(g, grad(g, 0, 184, 0, 196, [[0, '#4a4f5a'], [1, '#1e2128']]), 2.5);
      g.beginPath(); roundRectPath(g, 140, 181, 14, 18, 4); strokeFill(g, GOLD(g, 181, 199), 2);
      g.beginPath(); g.moveTo(392, 184); g.bezierCurveTo(400, 90, 330, 20, 200, 8); g.bezierCurveTo(300, 50, 352, 110, 360, 186); g.closePath();
      strokeFill(g, grad(g, 200, 8, 392, 184, [[0, '#f5f8fb'], [0.5, '#aeb8c4'], [1, '#5c6672']]), 3);
      g.beginPath(); g.moveTo(206, 12); g.bezierCurveTo(305, 50, 352, 110, 362, 180); g.strokeStyle = rgba(acc, 0.9); g.lineWidth = 3; g.stroke();
      g.beginPath(); roundRectPath(g, 382, 176, 30, 28, 6); strokeFill(g, GOLD(g, 176, 204), 2.5);
    },
  },
  axe: {
    w: 370, h: 180, cy: 90,
    draw(g, acc) {
      g.beginPath(); roundRectPath(g, 0, 83, 350, 14, 6); strokeFill(g, WOOD(g, 83, 97), 2.5);
      g.beginPath(); g.moveTo(262, 80); g.quadraticCurveTo(250, 40, 236, 10); g.quadraticCurveTo(320, 18, 360, 60); g.lineTo(312, 82); g.closePath(); strokeFill(g, STEEL(g, 10, 82));
      g.beginPath(); g.moveTo(262, 100); g.quadraticCurveTo(250, 140, 236, 170); g.quadraticCurveTo(320, 162, 360, 120); g.lineTo(312, 98); g.closePath(); strokeFill(g, STEEL(g, 98, 170));
      g.beginPath(); roundRectPath(g, 286, 74, 40, 32, 7); strokeFill(g, GOLD(g, 74, 106), 2.5);
      g.beginPath(); g.arc(306, 90, 7, 0, TAU); g.fillStyle = acc; g.fill();
    },
  },
  dagger: {
    w: 250, h: 60, cy: 30,
    draw(g, acc) {
      g.beginPath(); roundRectPath(g, 8, 22, 64, 16, 6); strokeFill(g, '#2b2f38');
      g.strokeStyle = rgba(acc, 0.9); g.lineWidth = 3;
      for (let x = 16; x < 70; x += 12) { g.beginPath(); g.moveTo(x, 23); g.lineTo(x + 6, 37); g.stroke(); }
      g.beginPath(); g.moveTo(80, 20); g.lineTo(200, 22); g.lineTo(246, 30); g.lineTo(200, 38); g.lineTo(80, 40); g.closePath(); strokeFill(g, STEEL(g, 20, 40));
      g.beginPath(); g.moveTo(86, 27); g.lineTo(210, 28); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2; g.stroke();
      g.beginPath(); roundRectPath(g, 70, 8, 12, 44, 5); strokeFill(g, GOLD(g, 8, 52), 2.5);
    },
  },
  trident: {
    w: 480, h: 120, cy: 60,
    draw(g, acc) {
      g.beginPath(); roundRectPath(g, 0, 55, 372, 10, 5); strokeFill(g, grad(g, 0, 55, 0, 65, [[0, '#3f6ea8'], [1, '#1d3557']]), 2.5);
      const G = GOLD(g, 10, 110);
      g.beginPath(); roundRectPath(g, 362, 22, 14, 76, 6); strokeFill(g, G, 2.5);
      g.beginPath(); g.moveTo(372, 55); g.lineTo(450, 54); g.lineTo(476, 60); g.lineTo(450, 66); g.lineTo(372, 65); g.closePath(); strokeFill(g, G, 2.5);
      [-1, 1].forEach((s) => {
        g.beginPath(); g.moveTo(372, 60 + s * 30); g.quadraticCurveTo(410, 60 + s * 34, 446, 60 + s * 30); g.lineTo(456, 60 + s * 24); g.lineTo(432, 60 + s * 22); g.quadraticCurveTo(404, 60 + s * 22, 372, 60 + s * 20); g.closePath(); strokeFill(g, G, 2.5);
      });
      g.beginPath(); g.arc(369, 60, 7, 0, TAU); g.fillStyle = acc; g.fill();
    },
  },
  wand: {
    w: 250, h: 90, cy: 45,
    draw(g, acc) {
      g.beginPath(); roundRectPath(g, 0, 40, 196, 10, 5); strokeFill(g, grad(g, 0, 40, 0, 50, [[0, '#5b3c8f'], [1, '#2d1b4d']]), 2.5);
      g.beginPath(); roundRectPath(g, 0, 37, 34, 16, 5); strokeFill(g, GOLD(g, 37, 53), 2);
      const cx = 218, cy = 45, R = 26, r = 11;
      g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? r : R; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
      g.closePath();
      const sg = g.createRadialGradient(cx - 4, cy - 6, 2, cx, cy, R); sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.4, lighten(acc, 0.4)); sg.addColorStop(1, acc);
      strokeFill(g, sg, 3);
    },
  },
  bow: {
    w: 270, h: 270, cy: 135,
    draw(g, acc) {
      // string
      g.beginPath(); g.moveTo(170, 14); g.lineTo(120, 135); g.lineTo(170, 256); g.strokeStyle = '#f2f2f2'; g.lineWidth = 3; g.stroke();
      // limbs
      g.beginPath(); g.moveTo(170, 14); g.quadraticCurveTo(250, 70, 214, 135); g.quadraticCurveTo(250, 200, 170, 256);
      g.lineCap = 'round'; g.strokeStyle = OUT; g.lineWidth = 16; g.stroke();
      g.strokeStyle = '#8a5a2b'; g.lineWidth = 10; g.stroke();
      g.beginPath(); g.moveTo(208, 112); g.lineTo(208, 158); g.strokeStyle = acc; g.lineWidth = 12; g.stroke();
      // arrow
      g.beginPath(); g.moveTo(112, 135); g.lineTo(250, 135); g.strokeStyle = OUT; g.lineWidth = 7; g.stroke(); g.strokeStyle = '#d8c39a'; g.lineWidth = 4; g.stroke();
      g.beginPath(); g.moveTo(268, 135); g.lineTo(244, 124); g.lineTo(244, 146); g.closePath(); strokeFill(g, STEEL(g, 124, 146), 2);
      g.fillStyle = acc; g.beginPath(); g.moveTo(112, 135); g.lineTo(128, 122); g.lineTo(144, 122); g.lineTo(130, 135); g.lineTo(144, 148); g.lineTo(128, 148); g.closePath(); g.fill();
      g.lineCap = 'butt';
    },
  },
  shield: {
    w: 210, h: 210, cy: 105,
    draw(g, acc) {
      const cx = 134, cy = 105;
      g.beginPath(); g.arc(cx, cy, 72, 0, TAU); strokeFill(g, STEEL(g, 33, 177), 4);
      g.beginPath(); g.arc(cx, cy, 58, 0, TAU); strokeFill(g, grad(g, 0, 47, 0, 163, [[0, lighten(acc, 0.25)], [1, darken(acc, 0.3)]]), 3);
      g.beginPath(); g.arc(cx, cy, 18, 0, TAU); strokeFill(g, GOLD(g, 87, 123), 3);
      g.beginPath(); g.arc(cx - 20, cy - 26, 14, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fill();
    },
  },
  // ---------- armas legendarias (inspiradas en las hojas de referencia) ----------
  phoenix: {
    w: 500, h: 170, cy: 85,
    draw(g, acc) {
      // lenguas de fuego que salen del filo
      for (let i = 0; i < 7; i++) {
        const x = 150 + i * 44, hh = 30 + (i % 3) * 14;
        g.beginPath(); g.moveTo(x - 18, 70); g.quadraticCurveTo(x - 20, 70 - hh * 0.6, x + 8, 70 - hh); g.quadraticCurveTo(x + 2, 70 - hh * 0.45, x + 22, 70); g.closePath();
        strokeFill(g, grad(g, 0, 70 - hh, 0, 70, [[0, '#fff3a0'], [0.5, '#ff9a1f'], [1, '#e2381c']]), 3);
      }
      g.beginPath(); g.moveTo(128, 66); g.lineTo(420, 64); g.quadraticCurveTo(470, 70, 496, 85); g.quadraticCurveTo(470, 100, 420, 106); g.lineTo(128, 104); g.closePath();
      strokeFill(g, grad(g, 0, 64, 0, 106, [[0, '#fffbe6'], [0.3, '#ffd24a'], [0.7, '#ff7a1a'], [1, '#b8320f']]), 4);
      g.beginPath(); g.moveTo(134, 76); g.lineTo(440, 74); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3.5; g.stroke();
      // guarda curva dorada (ala de fénix)
      g.beginPath(); g.moveTo(120, 60); g.quadraticCurveTo(150, 20, 110, 6); g.quadraticCurveTo(128, 30, 100, 56); g.lineTo(100, 114); g.quadraticCurveTo(128, 140, 110, 164); g.quadraticCurveTo(150, 150, 120, 110); g.closePath();
      strokeFill(g, GOLD(g, 6, 164), 3.5);
      g.beginPath(); g.ellipse(112, 85, 13, 26, 0, 0, TAU); strokeFill(g, GOLD(g, 59, 111), 3);
      g.beginPath(); g.ellipse(112, 85, 7, 13, 0, 0, TAU); strokeFill(g, '#ff2e3a', 2.5);
      g.beginPath(); roundRectPath(g, 22, 76, 82, 18, 6); strokeFill(g, '#3a1408');
      g.strokeStyle = 'rgba(255,190,90,0.55)'; g.lineWidth = 2.5; for (let x = 28; x < 100; x += 10) { g.beginPath(); g.moveTo(x, 77); g.lineTo(x + 7, 93); g.stroke(); }
      g.beginPath(); g.moveTo(4, 85); g.quadraticCurveTo(14, 62, 26, 85); g.quadraticCurveTo(14, 108, 4, 85); g.closePath(); strokeFill(g, grad(g, 0, 62, 0, 108, [[0, '#ffd24a'], [1, '#e2381c']]), 3);
    },
  },
  glacial: {
    w: 500, h: 150, cy: 75,
    draw(g, acc) {
      const ICE = grad(g, 0, 50, 0, 100, [[0, '#ffffff'], [0.3, '#bdf0ff'], [0.65, '#45bdf5'], [1, '#1b6fb3']]);
      g.beginPath(); g.moveTo(128, 58); g.lineTo(440, 54); g.lineTo(498, 75); g.lineTo(440, 96); g.lineTo(128, 92); g.closePath(); strokeFill(g, ICE, 4);
      g.beginPath(); g.moveTo(134, 75); g.lineTo(480, 75); g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 3; g.stroke();
      // copos tallados en la hoja
      for (const x of [210, 300, 390]) for (let k = 0; k < 3; k++) { const an = k * Math.PI / 3; g.beginPath(); g.moveTo(x - Math.cos(an) * 11, 75 - Math.sin(an) * 11); g.lineTo(x + Math.cos(an) * 11, 75 + Math.sin(an) * 11); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2.5; g.stroke(); }
      // guarda de estrella de hielo que brilla
      g.save(); g.shadowColor = '#7fe3ff'; g.shadowBlur = 20; starPath(g, 112, 75, 46, 14, 4, 0); g.fillStyle = '#c9f3ff'; g.fill(); g.restore();
      starPath(g, 112, 75, 46, 14, 4, 0); strokeFill(g, ICE, 3.5);
      starPath(g, 112, 75, 26, 8, 4, Math.PI / 4); strokeFill(g, '#ffffff', 2.5);
      g.beginPath(); roundRectPath(g, 24, 67, 80, 16, 6); strokeFill(g, '#1d3a57');
      g.strokeStyle = 'rgba(190,240,255,0.6)'; g.lineWidth = 2; for (let x = 30; x < 100; x += 10) { g.beginPath(); g.moveTo(x, 68); g.lineTo(x + 7, 82); g.stroke(); }
      g.beginPath(); g.moveTo(2, 75); g.lineTo(16, 60); g.lineTo(30, 75); g.lineTo(16, 90); g.closePath(); strokeFill(g, ICE, 3);
    },
  },
  feather: {
    w: 500, h: 150, cy: 75,
    draw(g, acc) {
      // pluma gigante
      g.beginPath(); g.moveTo(120, 75); g.quadraticCurveTo(200, 18, 380, 30); g.quadraticCurveTo(470, 40, 498, 72); g.quadraticCurveTo(470, 108, 380, 118); g.quadraticCurveTo(200, 130, 120, 75); g.closePath();
      strokeFill(g, grad(g, 0, 20, 0, 130, [[0, '#ffffff'], [0.45, '#e4e9f2'], [1, '#9aa6ba']]), 4);
      g.save(); g.beginPath(); g.moveTo(120, 75); g.quadraticCurveTo(200, 18, 380, 30); g.quadraticCurveTo(470, 40, 498, 72); g.quadraticCurveTo(470, 108, 380, 118); g.quadraticCurveTo(200, 130, 120, 75); g.closePath(); g.clip();
      g.strokeStyle = 'rgba(90,105,130,0.5)'; g.lineWidth = 2;
      for (let i = 0; i < 14; i++) { const x = 140 + i * 26; g.beginPath(); g.moveTo(x, 74); g.quadraticCurveTo(x + 22, 50, x + 44, 24); g.stroke(); g.beginPath(); g.moveTo(x, 76); g.quadraticCurveTo(x + 22, 100, x + 44, 126); g.stroke(); }
      g.restore();
      g.beginPath(); g.moveTo(120, 75); g.lineTo(492, 73); g.lineWidth = 5; g.strokeStyle = OUT; g.stroke(); g.lineWidth = 2.5; g.strokeStyle = '#ffffff'; g.stroke();
      g.beginPath(); roundRectPath(g, 96, 58, 26, 34, 8); strokeFill(g, GOLD(g, 58, 92), 3);
      g.beginPath(); g.arc(109, 75, 7, 0, TAU); strokeFill(g, acc, 2);
      g.beginPath(); roundRectPath(g, 24, 67, 74, 16, 6); strokeFill(g, '#5b6474');
      g.beginPath(); g.arc(17, 75, 11, 0, TAU); strokeFill(g, GOLD(g, 64, 86));
    },
  },
  voidblade: {
    w: 500, h: 160, cy: 80,
    draw(g, acc) {
      // hoja curva oscura con filo violeta
      g.save(); g.shadowColor = '#a855f7'; g.shadowBlur = 22;
      g.beginPath(); g.moveTo(128, 66); g.quadraticCurveTo(330, 50, 498, 20); g.quadraticCurveTo(420, 92, 128, 100); g.closePath(); g.fillStyle = '#7c3aed'; g.fill(); g.restore();
      g.beginPath(); g.moveTo(128, 66); g.quadraticCurveTo(330, 50, 498, 20); g.quadraticCurveTo(420, 92, 128, 100); g.closePath();
      strokeFill(g, grad(g, 0, 20, 0, 100, [[0, '#e9d5ff'], [0.25, '#a855f7'], [0.6, '#2e1065'], [1, '#0f0a1f']]), 4);
      g.beginPath(); g.moveTo(140, 70); g.quadraticCurveTo(330, 56, 480, 30); g.strokeStyle = 'rgba(243,232,255,0.95)'; g.lineWidth = 3; g.stroke();
      // runas
      g.fillStyle = '#d8b4fe'; for (const [x, y] of [[220, 82], [290, 76], [360, 66]]) { g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x + 6, y); g.lineTo(x, y + 7); g.lineTo(x - 6, y); g.closePath(); g.fill(); }
      // guarda de cuernos
      g.beginPath(); g.moveTo(116, 62); g.quadraticCurveTo(100, 30, 128, 12); g.quadraticCurveTo(112, 40, 126, 64); g.lineTo(126, 98); g.quadraticCurveTo(112, 124, 128, 150); g.quadraticCurveTo(98, 132, 116, 100); g.closePath();
      strokeFill(g, grad(g, 0, 12, 0, 150, [[0, '#4c1d95'], [0.5, '#1e1033'], [1, '#4c1d95']]), 3.5);
      g.beginPath(); g.arc(118, 81, 10, 0, TAU); strokeFill(g, '#c084fc', 2.5);
      g.beginPath(); roundRectPath(g, 26, 73, 86, 16, 6); strokeFill(g, '#160b26');
      g.strokeStyle = 'rgba(192,132,252,0.55)'; g.lineWidth = 2; for (let x = 32; x < 108; x += 10) { g.beginPath(); g.moveTo(x, 74); g.lineTo(x + 7, 88); g.stroke(); }
      g.beginPath(); g.arc(18, 81, 12, 0, TAU); strokeFill(g, '#3b0764');
    },
  },
  sunblade: {
    w: 490, h: 170, cy: 85,
    draw(g, acc) {
      g.beginPath(); g.moveTo(130, 68); g.lineTo(430, 70); g.lineTo(488, 85); g.lineTo(430, 100); g.lineTo(130, 102); g.closePath(); strokeFill(g, STEEL(g, 68, 102), 4);
      g.beginPath(); g.moveTo(140, 79); g.lineTo(440, 80); g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 3; g.stroke();
      g.beginPath(); g.moveTo(140, 92); g.lineTo(430, 92); g.strokeStyle = 'rgba(120,135,150,0.6)'; g.lineWidth = 3; g.stroke();
      // sol con rayos
      for (let i = 0; i < 8; i++) { const an = i * TAU / 8 + Math.PI / 8; g.beginPath(); g.moveTo(116 + Math.cos(an - 0.25) * 26, 85 + Math.sin(an - 0.25) * 26); g.lineTo(116 + Math.cos(an) * (i % 2 ? 58 : 76), 85 + Math.sin(an) * (i % 2 ? 58 : 76)); g.lineTo(116 + Math.cos(an + 0.25) * 26, 85 + Math.sin(an + 0.25) * 26); g.closePath(); strokeFill(g, grad(g, 0, 9, 0, 161, [[0, '#ffe27a'], [1, '#e0700f']]), 3); }
      g.beginPath(); g.arc(116, 85, 30, 0, TAU); strokeFill(g, GOLD(g, 55, 115), 3.5);
      g.beginPath(); g.arc(116, 85, 14, 0, TAU); strokeFill(g, '#22c55e', 3);
      g.beginPath(); g.arc(111, 80, 4, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fill();
      g.beginPath(); roundRectPath(g, 24, 77, 66, 16, 6); strokeFill(g, '#3b2416');
      g.beginPath(); g.arc(17, 85, 11, 0, TAU); strokeFill(g, GOLD(g, 74, 96));
    },
  },
  starblade: {
    w: 490, h: 150, cy: 75,
    draw(g, acc) {
      g.beginPath(); g.moveTo(124, 58); g.lineTo(430, 60); g.lineTo(488, 75); g.lineTo(430, 90); g.lineTo(124, 92); g.closePath();
      strokeFill(g, grad(g, 124, 0, 488, 0, [[0, '#ff5fa2'], [0.25, '#ffb84d'], [0.5, '#7cf0c4'], [0.75, '#5cc8ff'], [1, '#c4a8ff']]), 4);
      g.beginPath(); g.moveTo(130, 68); g.lineTo(450, 69); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 4; g.stroke();
      g.save(); g.shadowColor = '#ffffff'; g.shadowBlur = 24; starPath(g, 112, 75, 56, 16, 8, 0); g.fillStyle = '#ffffff'; g.fill(); g.restore();
      starPath(g, 112, 75, 56, 16, 8, 0); strokeFill(g, grad(g, 0, 19, 0, 131, [[0, '#fff7c2'], [1, '#ffd24a']]), 3);
      g.beginPath(); g.arc(112, 75, 11, 0, TAU); strokeFill(g, '#ff4d6d', 2.5);
      g.beginPath(); roundRectPath(g, 24, 67, 70, 16, 6); strokeFill(g, '#1f2a44');
      g.beginPath(); g.arc(17, 75, 11, 0, TAU); strokeFill(g, '#5cc8ff');
    },
  },
  demonblade: {
    w: 500, h: 160, cy: 80,
    draw(g, acc) {
      // hoja dentada roja
      g.beginPath(); g.moveTo(128, 62);
      for (let i = 0; i < 6; i++) { const x = 160 + i * 50; g.lineTo(x, 58 - (i % 2 ? 4 : 0)); g.lineTo(x + 14, 40 + i * 1.5); g.lineTo(x + 26, 60); }
      g.lineTo(440, 62); g.lineTo(498, 80); g.lineTo(440, 98); g.lineTo(128, 98); g.closePath();
      strokeFill(g, grad(g, 0, 40, 0, 98, [[0, '#ff8a80'], [0.35, '#dc2626'], [0.75, '#7f1d1d'], [1, '#3b0a0a']]), 4);
      g.beginPath(); g.moveTo(136, 74); g.lineTo(460, 76); g.strokeStyle = 'rgba(255,200,190,0.85)'; g.lineWidth = 3; g.stroke();
      g.beginPath(); g.moveTo(140, 88); g.lineTo(430, 88); g.strokeStyle = '#ffb347'; g.lineWidth = 2.5; g.setLineDash([16, 10]); g.stroke(); g.setLineDash([]);
      // guarda de cuernos negros
      g.beginPath(); g.moveTo(124, 60); g.quadraticCurveTo(150, 22, 128, 4); g.quadraticCurveTo(110, 30, 102, 60); g.lineTo(102, 100); g.quadraticCurveTo(110, 130, 128, 156); g.quadraticCurveTo(150, 138, 124, 100); g.closePath();
      strokeFill(g, grad(g, 0, 4, 0, 156, [[0, '#4b5563'], [0.5, '#111827'], [1, '#4b5563']]), 3.5);
      g.beginPath(); g.arc(113, 80, 11, 0, TAU); strokeFill(g, '#ef4444', 2.5);
      g.beginPath(); g.arc(110, 77, 3.5, 0, TAU); g.fillStyle = '#fecaca'; g.fill();
      g.beginPath(); roundRectPath(g, 24, 72, 80, 16, 6); strokeFill(g, '#1a0606');
      g.strokeStyle = 'rgba(239,68,68,0.6)'; g.lineWidth = 2; for (let x = 30; x < 100; x += 10) { g.beginPath(); g.moveTo(x, 73); g.lineTo(x + 7, 87); g.stroke(); }
      g.beginPath(); g.moveTo(2, 80); g.lineTo(18, 64); g.lineTo(28, 80); g.lineTo(18, 96); g.closePath(); strokeFill(g, '#991b1b', 3);
    },
  },
  angelblade: {
    w: 490, h: 200, cy: 100,
    draw(g, acc) {
      // alas de plumas como guarda (se abren hacia atrás, arriba y abajo)
      for (const k of [-1, 1]) for (let i = 0; i < 4; i++) {
        const t = 0.5 + i * 0.3, a = k > 0 ? Math.PI - t : t - Math.PI, L = 70 + i * 6;
        g.save(); g.translate(122 + Math.cos(a) * L * 0.5, 100 + Math.sin(a) * L * 0.5); g.rotate(a);
        g.beginPath(); g.moveTo(-L / 2, 0); g.quadraticCurveTo(0, -18, L / 2 + 8, 0); g.quadraticCurveTo(0, 18, -L / 2, 0); g.closePath();
        strokeFill(g, grad(g, -L / 2, 0, L / 2, 0, [[0, '#c3cedd'], [1, '#ffffff']]), 3);
        g.beginPath(); g.moveTo(-L / 2 + 4, 0); g.lineTo(L / 2, 0); g.strokeStyle = 'rgba(120,135,160,0.6)'; g.lineWidth = 2; g.stroke();
        g.restore();
      }
      g.beginPath(); g.moveTo(124, 86); g.lineTo(426, 88); g.lineTo(488, 100); g.lineTo(426, 112); g.lineTo(124, 114); g.closePath(); strokeFill(g, STEEL(g, 86, 114), 4);
      g.beginPath(); g.moveTo(132, 96); g.lineTo(440, 97); g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 3; g.stroke();
      g.beginPath(); g.arc(118, 100, 15, 0, TAU); strokeFill(g, GOLD(g, 85, 115), 3);
      g.beginPath(); g.arc(118, 100, 7, 0, TAU); strokeFill(g, '#7dd3fc', 2);
      g.beginPath(); roundRectPath(g, 30, 92, 76, 16, 6); strokeFill(g, '#f1f5f9');
      g.strokeStyle = '#f2c14e'; g.lineWidth = 2.5; for (let x = 36; x < 102; x += 10) { g.beginPath(); g.moveTo(x, 93); g.lineTo(x + 7, 107); g.stroke(); }
      g.beginPath(); g.arc(22, 100, 11, 0, TAU); strokeFill(g, GOLD(g, 89, 111));
    },
  },
  roseblade: {
    w: 490, h: 140, cy: 70,
    draw(g, acc) {
      g.beginPath(); g.moveTo(124, 58); g.lineTo(436, 60); g.lineTo(488, 70); g.lineTo(436, 80); g.lineTo(124, 82); g.closePath(); strokeFill(g, grad(g, 0, 58, 0, 82, [[0, '#ecfdf5'], [0.5, '#86c9a0'], [1, '#2f6b48']]), 3.5);
      // enredadera con espinas
      g.beginPath(); g.moveTo(128, 70); for (let x = 128; x <= 420; x += 4) g.lineTo(x, 70 + Math.sin((x - 128) / 22) * 12);
      g.lineWidth = 7; g.strokeStyle = OUT; g.stroke(); g.lineWidth = 4; g.strokeStyle = '#15803d'; g.stroke();
      g.fillStyle = '#14532d'; for (let x = 150; x < 420; x += 44) { const y = 70 + Math.sin((x - 128) / 22) * 12; g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x, y - 12); g.lineTo(x + 4, y); g.closePath(); g.fill(); }
      for (const [x, k] of [[200, 1], [300, -1], [380, 1]]) { const y = 70 + Math.sin((x - 128) / 22) * 12; g.beginPath(); g.ellipse(x + 8, y + k * 12, 12, 6, k * 0.6, 0, TAU); strokeFill(g, '#22c55e', 2); }
      // rosa en la guarda
      g.beginPath(); g.arc(112, 70, 26, 0, TAU); strokeFill(g, grad(g, 0, 44, 0, 96, [[0, '#fb7185'], [1, '#9f1239']]), 3.5);
      g.strokeStyle = 'rgba(80,0,20,0.6)'; g.lineWidth = 2.5; for (const r of [17, 10]) { g.beginPath(); g.arc(112, 70, r, 0.3, Math.PI * 1.7); g.stroke(); }
      g.beginPath(); g.arc(112, 70, 4, 0, TAU); g.fillStyle = '#fff1f2'; g.fill();
      g.beginPath(); roundRectPath(g, 24, 62, 66, 16, 6); strokeFill(g, '#3f2a1d');
      g.beginPath(); g.ellipse(14, 70, 12, 8, 0, 0, TAU); strokeFill(g, '#16a34a', 2.5);
    },
  },
  magmaslab: {
    w: 500, h: 180, cy: 90,
    draw(g, acc) {
      // cuchilla enorme de roca con grietas de lava
      g.beginPath(); g.moveTo(124, 46); g.lineTo(420, 34); g.quadraticCurveTo(500, 38, 496, 90); g.lineTo(470, 132); g.lineTo(124, 132); g.closePath();
      strokeFill(g, grad(g, 0, 34, 0, 132, [[0, '#6b7280'], [0.4, '#374151'], [1, '#111827']]), 4.5);
      g.save(); g.beginPath(); g.moveTo(124, 46); g.lineTo(420, 34); g.quadraticCurveTo(500, 38, 496, 90); g.lineTo(470, 132); g.lineTo(124, 132); g.closePath(); g.clip();
      g.shadowColor = '#ff6a00'; g.shadowBlur = 16; g.lineCap = 'round'; g.lineJoin = 'round';
      const crack = (pts, w) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = w; g.strokeStyle = '#ff7a1a'; g.stroke(); g.lineWidth = w * 0.4; g.strokeStyle = '#ffe066'; g.stroke(); };
      crack([[140, 100], [200, 84], [240, 98], [300, 74], [350, 92], [420, 62], [470, 70]], 8);
      crack([[240, 98], [262, 122]], 5); crack([[350, 92], [372, 124]], 5); crack([[300, 74], [312, 50]], 5);
      g.restore();
      g.beginPath(); g.moveTo(132, 52); g.lineTo(416, 41); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; g.stroke();
      g.beginPath(); roundRectPath(g, 98, 30, 30, 112, 8); strokeFill(g, grad(g, 0, 30, 0, 142, [[0, '#ff9a3c'], [0.5, '#7c2d12'], [1, '#ff9a3c']]), 3.5);
      g.beginPath(); g.arc(113, 86, 9, 0, TAU); strokeFill(g, '#ffd24a', 2.5);
      g.beginPath(); roundRectPath(g, 20, 78, 82, 20, 6); strokeFill(g, '#1f1309');
      g.strokeStyle = 'rgba(255,122,26,0.6)'; g.lineWidth = 2.5; for (let x = 26; x < 98; x += 10) { g.beginPath(); g.moveTo(x, 79); g.lineTo(x + 7, 97); g.stroke(); }
      g.beginPath(); g.arc(14, 88, 13, 0, TAU); strokeFill(g, '#7c2d12');
    },
  },
  moonblade: {
    w: 470, h: 170, cy: 85,
    draw(g, acc) {
      // cimitarra en media luna
      g.beginPath(); g.moveTo(124, 72); g.quadraticCurveTo(300, 84, 400, 44); g.quadraticCurveTo(440, 24, 436, 6); g.quadraticCurveTo(476, 62, 404, 100); g.quadraticCurveTo(300, 132, 124, 100); g.closePath();
      strokeFill(g, grad(g, 0, 4, 0, 132, [[0, '#ffffff'], [0.4, '#dbe7f5'], [0.8, '#8ea4c2'], [1, '#55688a']]), 4);
      g.beginPath(); g.moveTo(134, 90); g.quadraticCurveTo(300, 108, 420, 60); g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 3; g.stroke();
      g.beginPath(); g.arc(250, 96, 9, 0, TAU); g.fillStyle = '#bae6fd'; g.fill(); g.lineWidth = 2; g.strokeStyle = OUT; g.stroke();
      g.beginPath(); g.arc(254, 93, 6, 0, TAU); g.fillStyle = '#dbe7f5'; g.fill();
      g.beginPath(); g.moveTo(112, 52); g.quadraticCurveTo(130, 86, 112, 120); g.lineTo(100, 114); g.quadraticCurveTo(112, 86, 100, 58); g.closePath(); strokeFill(g, grad(g, 0, 52, 0, 120, [[0, '#c7d2fe'], [1, '#4338ca']]), 3);
      g.beginPath(); roundRectPath(g, 24, 78, 80, 16, 6); strokeFill(g, '#1e1b4b');
      g.strokeStyle = 'rgba(199,210,254,0.6)'; g.lineWidth = 2; for (let x = 30; x < 100; x += 10) { g.beginPath(); g.moveTo(x, 79); g.lineTo(x + 7, 93); g.stroke(); }
      g.beginPath(); g.arc(16, 86, 11, 0.6, Math.PI * 2 - 0.6); g.lineTo(20, 86); g.closePath(); strokeFill(g, '#e0e7ff', 2.5);
    },
  },
  wingstaff: {
    w: 520, h: 190, cy: 95,
    draw(g, acc) {
      g.beginPath(); roundRectPath(g, 14, 89, 390, 12, 6); strokeFill(g, grad(g, 0, 89, 0, 101, [[0, '#3f6b8c'], [1, '#14304a']]));
      [[12, 28], [204, 12], [372, 26]].forEach(([x, w]) => { g.beginPath(); roundRectPath(g, x, 85, w, 20, 5); strokeFill(g, GOLD(g, 85, 105), 2.5); });
      // alas de cristal
      for (const k of [-1, 1]) {
        g.beginPath(); g.moveTo(420, 95 + k * 8); g.lineTo(392, 95 + k * 70); g.lineTo(430, 95 + k * 46); g.lineTo(436, 95 + k * 86); g.lineTo(458, 95 + k * 40); g.lineTo(470, 95 + k * 70); g.lineTo(470, 95 + k * 10); g.closePath();
        strokeFill(g, grad(g, 0, 95 + k * 86, 0, 95, [[0, '#e0f7ff'], [1, '#7dd3fc']]), 3);
      }
      g.save(); g.shadowColor = acc; g.shadowBlur = 24; g.beginPath(); g.arc(476, 95, 24, 0, TAU); g.fillStyle = acc; g.fill(); g.restore();
      g.beginPath(); g.arc(476, 95, 24, 0, TAU);
      const og = g.createRadialGradient(468, 87, 2, 476, 95, 26); og.addColorStop(0, '#ffffff'); og.addColorStop(0.35, lighten(acc, 0.35)); og.addColorStop(1, darken(acc, 0.35));
      strokeFill(g, og, 3.5);
      g.beginPath(); g.ellipse(468, 86, 7, 4, -0.6, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.85)'; g.fill();
    },
  },
  // ---------- armas nuevas dibujadas a mano (mismo estilo que el bastón) ----------
  flamesword: {
    w: 460, h: 120, cy: 60,
    draw(g, acc) {
      // llamas detrás de la hoja
      g.beginPath(); g.moveTo(118, 44);
      for (let i = 0; i <= 10; i++) { const x = 130 + i * 30, a = i % 2 ? 18 : 4; g.quadraticCurveTo(x - 10, 44 - a - 16, x + 4, 40 - a); }
      g.lineTo(452, 60);
      for (let i = 10; i >= 0; i--) { const x = 130 + i * 30, a = i % 2 ? 18 : 4; g.quadraticCurveTo(x + 10, 76 + a + 16, x - 4, 80 + a); }
      g.closePath(); strokeFill(g, grad(g, 0, 10, 0, 110, [[0, '#ffe066'], [0.35, '#ff8a1f'], [0.7, '#e0311c'], [1, '#ffe066']]), 3.5);
      // hoja al rojo vivo
      g.beginPath(); g.moveTo(118, 47); g.lineTo(390, 49); g.lineTo(436, 60); g.lineTo(390, 71); g.lineTo(118, 73); g.closePath();
      strokeFill(g, grad(g, 0, 47, 0, 73, [[0, '#fff6d6'], [0.4, '#ffc24a'], [1, '#c2410c']]));
      g.beginPath(); g.moveTo(124, 55); g.lineTo(392, 56); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3; g.stroke();
      // mango y guardia
      g.beginPath(); roundRectPath(g, 26, 51, 78, 18, 6); strokeFill(g, '#2a1610');
      g.strokeStyle = 'rgba(255,170,90,0.45)'; g.lineWidth = 2; for (let x = 32; x < 100; x += 10) { g.beginPath(); g.moveTo(x, 52); g.lineTo(x + 7, 68); g.stroke(); }
      g.beginPath(); g.arc(18, 60, 13, 0, TAU); strokeFill(g, grad(g, 0, 47, 0, 73, [[0, '#ffb36b'], [1, '#9a2a0c']]));
      g.beginPath(); g.moveTo(100, 22); g.quadraticCurveTo(122, 40, 110, 60); g.quadraticCurveTo(122, 80, 100, 98); g.lineTo(92, 92); g.quadraticCurveTo(104, 60, 92, 28); g.closePath(); strokeFill(g, GOLD(g, 22, 98));
      g.beginPath(); g.arc(106, 60, 8, 0, TAU); strokeFill(g, '#ff3b1f', 2.5);
    },
  },
  icesword: {
    w: 460, h: 110, cy: 55,
    draw(g, acc) {
      const ICE = grad(g, 0, 28, 0, 82, [[0, '#ffffff'], [0.3, '#c9f3ff'], [0.7, '#6fd3ff'], [1, '#2f86c9']]);
      // hoja de cristal facetada
      g.beginPath(); g.moveTo(112, 40); g.lineTo(250, 34); g.lineTo(380, 38); g.lineTo(452, 55); g.lineTo(380, 72); g.lineTo(250, 76); g.lineTo(112, 70); g.closePath(); strokeFill(g, ICE, 3.5);
      g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(118, 55); g.lineTo(440, 55); g.stroke();
      g.strokeStyle = 'rgba(47,134,201,0.55)'; g.lineWidth = 2;
      [[160, 41, 205, 55], [250, 35, 300, 55], [340, 37, 390, 55], [205, 55, 160, 69], [300, 55, 250, 75], [390, 55, 340, 73]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); });
      // cristales en la guardia
      [[-1], [1]].forEach(([k]) => { g.beginPath(); g.moveTo(96, 55); g.lineTo(84, 55 + k * 44); g.lineTo(112, 55 + k * 18); g.closePath(); strokeFill(g, ICE, 3); });
      g.beginPath(); roundRectPath(g, 92, 36, 22, 38, 6); strokeFill(g, grad(g, 0, 36, 0, 74, [[0, '#e8f7ff'], [1, '#5aa6d6']]));
      g.beginPath(); g.moveTo(103, 46); g.lineTo(110, 55); g.lineTo(103, 64); g.lineTo(96, 55); g.closePath(); strokeFill(g, acc, 2);
      g.beginPath(); roundRectPath(g, 24, 47, 72, 16, 6); strokeFill(g, '#24435e');
      g.strokeStyle = 'rgba(190,240,255,0.5)'; g.lineWidth = 2; for (let x = 30; x < 92; x += 10) { g.beginPath(); g.moveTo(x, 48); g.lineTo(x + 7, 62); g.stroke(); }
      g.beginPath(); g.moveTo(4, 55); g.lineTo(18, 40); g.lineTo(30, 55); g.lineTo(18, 70); g.closePath(); strokeFill(g, ICE, 3);
    },
  },
  thundersword: {
    w: 460, h: 120, cy: 60,
    draw(g, acc) {
      // hoja en forma de rayo
      g.beginPath(); g.moveTo(112, 46); g.lineTo(220, 40); g.lineTo(204, 30); g.lineTo(330, 36); g.lineTo(316, 26); g.lineTo(456, 58);
      g.lineTo(326, 72); g.lineTo(340, 86); g.lineTo(214, 76); g.lineTo(228, 88); g.lineTo(112, 74); g.closePath();
      strokeFill(g, grad(g, 0, 26, 0, 90, [[0, '#ffffff'], [0.35, '#fff27a'], [0.75, '#ffc21a'], [1, '#d97706']]), 3.5);
      g.beginPath(); g.moveTo(120, 58); g.lineTo(225, 55); g.lineTo(215, 62); g.lineTo(335, 57); g.lineTo(325, 63); g.lineTo(430, 58); g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 3; g.stroke();
      g.beginPath(); roundRectPath(g, 92, 30, 20, 60, 7); strokeFill(g, grad(g, 0, 30, 0, 90, [[0, '#8b9bb4'], [1, '#2b3346']]));
      g.beginPath(); g.arc(102, 60, 8, 0, TAU); strokeFill(g, '#7dd3fc', 2.5);
      g.beginPath(); roundRectPath(g, 24, 52, 70, 16, 6); strokeFill(g, '#1f2433');
      g.strokeStyle = 'rgba(255,230,120,0.55)'; g.lineWidth = 2; for (let x = 30; x < 90; x += 10) { g.beginPath(); g.moveTo(x, 53); g.lineTo(x + 7, 67); g.stroke(); }
      g.beginPath(); g.arc(17, 60, 12, 0, TAU); strokeFill(g, GOLD(g, 48, 72));
    },
  },
  greatsword: {
    w: 470, h: 130, cy: 65,
    draw(g, acc) {
      g.beginPath(); g.moveTo(124, 34); g.lineTo(400, 38); g.lineTo(466, 65); g.lineTo(400, 92); g.lineTo(124, 96); g.closePath(); strokeFill(g, STEEL(g, 34, 96), 4);
      g.beginPath(); roundRectPath(g, 140, 58, 250, 14, 6); g.fillStyle = 'rgba(110,125,140,0.55)'; g.fill();
      g.beginPath(); g.moveTo(140, 48); g.lineTo(400, 50); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3; g.stroke();
      g.beginPath(); g.moveTo(104, 8); g.lineTo(126, 20); g.lineTo(126, 110); g.lineTo(104, 122); g.lineTo(96, 112); g.lineTo(108, 65); g.lineTo(96, 18); g.closePath(); strokeFill(g, grad(g, 0, 8, 0, 122, [[0, '#5b6474'], [0.5, '#c0c8d4'], [1, '#3b4250']]), 3.5);
      g.beginPath(); g.arc(114, 65, 10, 0, TAU); strokeFill(g, acc, 2.5);
      g.beginPath(); roundRectPath(g, 18, 55, 82, 20, 6); strokeFill(g, '#3b2416');
      g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 2.5; for (let x = 24; x < 96; x += 11) { g.beginPath(); g.moveTo(x, 56); g.lineTo(x + 8, 74); g.stroke(); }
      g.beginPath(); g.moveTo(2, 65); g.lineTo(14, 50); g.lineTo(26, 65); g.lineTo(14, 80); g.closePath(); strokeFill(g, GOLD(g, 50, 80));
    },
  },
  energysword: {
    w: 460, h: 90, cy: 45,
    draw(g, acc) {
      // hoja de energía del color del peleador
      g.save(); g.shadowColor = acc; g.shadowBlur = 22;
      g.beginPath(); roundRectPath(g, 120, 31, 330, 28, 14); g.fillStyle = acc; g.fill(); g.restore();
      g.beginPath(); roundRectPath(g, 120, 31, 330, 28, 14); g.fillStyle = rgba(lighten(acc, 0.35), 0.95); g.fill();
      g.beginPath(); roundRectPath(g, 124, 38, 320, 14, 7); g.fillStyle = '#ffffff'; g.fill();
      // empuñadura metálica
      g.beginPath(); roundRectPath(g, 12, 32, 112, 26, 7); strokeFill(g, grad(g, 0, 32, 0, 58, [[0, '#f2f5f9'], [0.5, '#9aa6b5'], [1, '#4d5766']]));
      [[30, 10], [52, 10], [74, 10]].forEach(([x, w]) => { g.beginPath(); roundRectPath(g, x, 30, w, 30, 3); strokeFill(g, '#20242e', 2); });
      g.beginPath(); roundRectPath(g, 104, 28, 18, 34, 5); strokeFill(g, '#2b313d');
      g.beginPath(); g.arc(96, 45, 5, 0, TAU); g.fillStyle = acc; g.fill();
    },
  },
  kunai: {
    w: 300, h: 80, cy: 40,
    draw(g, acc) {
      g.beginPath(); g.arc(22, 40, 17, 0, TAU); g.lineWidth = 11; g.strokeStyle = OUT; g.stroke(); g.lineWidth = 6; g.strokeStyle = '#8b93a1'; g.stroke();
      g.beginPath(); roundRectPath(g, 38, 33, 92, 14, 5); strokeFill(g, '#20242e');
      g.fillStyle = acc; for (let x = 46; x < 126; x += 16) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x + 6, 34); g.lineTo(x + 12, 40); g.lineTo(x + 6, 46); g.closePath(); g.fill(); }
      g.beginPath(); g.moveTo(128, 40); g.lineTo(160, 16); g.lineTo(296, 40); g.lineTo(160, 64); g.closePath(); strokeFill(g, grad(g, 0, 16, 0, 64, [[0, '#e5e9ef'], [0.5, '#8a94a3'], [1, '#3e4552']]), 3.5);
      g.beginPath(); g.moveTo(140, 40); g.lineTo(285, 40); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2.5; g.stroke();
    },
  },
  battleaxe: {
    w: 400, h: 200, cy: 100,
    draw(g, acc) {
      g.beginPath(); roundRectPath(g, 6, 92, 360, 16, 7); strokeFill(g, WOOD(g, 92, 108));
      g.beginPath(); roundRectPath(g, 6, 89, 70, 22, 8); strokeFill(g, '#3a2414');
      // dos hojas en media luna
      [[-1], [1]].forEach(([k]) => {
        g.beginPath(); g.moveTo(292, 100 + k * 12); g.lineTo(262, 100 + k * 84); g.quadraticCurveTo(318, 100 + k * 112, 374, 100 + k * 84); g.lineTo(344, 100 + k * 12); g.closePath();
        strokeFill(g, STEEL(g, k < 0 ? 4 : 100, k < 0 ? 100 : 196), 4);
        g.beginPath(); g.moveTo(272, 100 + k * 82); g.quadraticCurveTo(318, 100 + k * 104, 364, 100 + k * 82); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3; g.stroke();
      });
      g.beginPath(); roundRectPath(g, 296, 78, 46, 44, 8); strokeFill(g, GOLD(g, 78, 122), 3);
      g.beginPath(); g.arc(319, 100, 10, 0, TAU); strokeFill(g, acc, 2.5);
      g.beginPath(); g.moveTo(366, 100); g.lineTo(396, 100); g.lineWidth = 10; g.strokeStyle = OUT; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#d7dee7'; g.stroke();
    },
  },
  mace: {
    w: 380, h: 170, cy: 85,
    draw(g, acc) {
      g.beginPath(); roundRectPath(g, 6, 77, 270, 16, 7); strokeFill(g, grad(g, 0, 77, 0, 93, [[0, '#7a8494'], [1, '#2d333d']]));
      g.beginPath(); roundRectPath(g, 6, 74, 74, 22, 8); strokeFill(g, '#4a1f1f');
      g.strokeStyle = 'rgba(255,255,255,0.2)'; g.lineWidth = 2; for (let x = 12; x < 78; x += 9) { g.beginPath(); g.moveTo(x, 75); g.lineTo(x + 6, 95); g.stroke(); }
      for (let i = 0; i < 10; i++) { // púas
        const an = i * TAU / 10, x = 312, y = 85;
        g.beginPath(); g.moveTo(x + Math.cos(an - 0.22) * 44, y + Math.sin(an - 0.22) * 44); g.lineTo(x + Math.cos(an) * 76, y + Math.sin(an) * 76); g.lineTo(x + Math.cos(an + 0.22) * 44, y + Math.sin(an + 0.22) * 44); g.closePath();
        strokeFill(g, STEEL(g, y - 76, y + 76), 3);
      }
      g.beginPath(); g.arc(312, 85, 50, 0, TAU);
      const bg = g.createRadialGradient(296, 68, 6, 312, 85, 52); bg.addColorStop(0, '#f3f5f8'); bg.addColorStop(0.5, '#9aa4b2'); bg.addColorStop(1, '#4b5361');
      strokeFill(g, bg, 4);
      g.beginPath(); g.arc(312, 85, 16, 0, TAU); strokeFill(g, acc, 3);
      g.beginPath(); g.arc(306, 79, 5, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fill();
    },
  },
  rapier: {
    w: 470, h: 90, cy: 45,
    draw(g, acc) {
      g.beginPath(); g.moveTo(116, 40); g.lineTo(440, 43); g.lineTo(468, 45); g.lineTo(440, 47); g.lineTo(116, 50); g.closePath(); strokeFill(g, STEEL(g, 40, 50), 2.5);
      // guarda de canasta
      g.beginPath(); g.arc(104, 45, 34, -Math.PI * 0.55, Math.PI * 0.55); g.lineWidth = 12; g.strokeStyle = OUT; g.stroke(); g.lineWidth = 7; g.strokeStyle = '#f2c14e'; g.stroke();
      g.beginPath(); g.moveTo(96, 45); g.quadraticCurveTo(60, 10, 26, 34); g.lineWidth = 9; g.strokeStyle = OUT; g.stroke(); g.lineWidth = 4.5; g.strokeStyle = '#f2c14e'; g.stroke();
      g.beginPath(); g.ellipse(112, 45, 8, 22, 0, 0, TAU); strokeFill(g, GOLD(g, 23, 67), 2.5);
      g.beginPath(); roundRectPath(g, 30, 38, 72, 14, 5); strokeFill(g, '#5a1d2a');
      g.beginPath(); g.arc(22, 45, 11, 0, TAU); strokeFill(g, GOLD(g, 34, 56));
      g.beginPath(); g.arc(22, 45, 5, 0, TAU); g.fillStyle = acc; g.fill();
    },
  },
  crystalstaff: {
    w: 500, h: 140, cy: 70,
    draw(g, acc) {
      g.beginPath(); roundRectPath(g, 14, 64, 380, 12, 6); strokeFill(g, grad(g, 0, 64, 0, 76, [[0, '#6b4aa8'], [1, '#2b1650']]));
      [[12, 30], [200, 12], [356, 26]].forEach(([x, w]) => { g.beginPath(); roundRectPath(g, x, 60, w, 20, 5); strokeFill(g, grad(g, 0, 60, 0, 80, [[0, '#e9ecf3'], [1, '#7d8798']]), 2.5); });
      // garras que sostienen el cristal
      [[-1], [1]].forEach(([k]) => { g.beginPath(); g.moveTo(380, 70 + k * 6); g.quadraticCurveTo(412, 70 + k * 52, 452, 70 + k * 30); g.lineWidth = 12; g.strokeStyle = OUT; g.lineCap = 'round'; g.stroke(); g.lineWidth = 7; g.strokeStyle = '#c9cfdb'; g.stroke(); });
      // cristal flotante
      g.save(); g.shadowColor = acc; g.shadowBlur = 24;
      g.beginPath(); g.moveTo(430, 70); g.lineTo(456, 28); g.lineTo(492, 70); g.lineTo(456, 112); g.closePath(); g.fillStyle = acc; g.fill(); g.restore();
      g.beginPath(); g.moveTo(430, 70); g.lineTo(456, 28); g.lineTo(492, 70); g.lineTo(456, 112); g.closePath();
      strokeFill(g, grad(g, 430, 28, 492, 112, [[0, '#ffffff'], [0.35, lighten(acc, 0.4)], [1, darken(acc, 0.35)]]), 3.5);
      g.beginPath(); g.moveTo(456, 28); g.lineTo(462, 70); g.lineTo(456, 112); g.moveTo(430, 70); g.lineTo(492, 70); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2; g.stroke();
    },
  },
  rainbowsword: {
    w: 450, h: 100, cy: 50,
    draw(g, acc) {
      g.beginPath(); g.moveTo(110, 33); g.lineTo(390, 35); g.lineTo(446, 50); g.lineTo(390, 65); g.lineTo(110, 67); g.closePath();
      strokeFill(g, grad(g, 110, 0, 446, 0, [[0, '#ff4d6d'], [0.2, '#ff9f1c'], [0.4, '#ffe14d'], [0.6, '#4ade80'], [0.8, '#38bdf8'], [1, '#a78bfa']]), 3.5);
      g.beginPath(); g.moveTo(116, 44); g.lineTo(400, 45); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 4; g.stroke();
      g.beginPath(); g.moveTo(116, 58); g.lineTo(390, 58); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 4; g.stroke();
      // guardia de estrella
      starPath(g, 102, 50, 34, 15, 5, 0); strokeFill(g, GOLD(g, 16, 84), 3);
      g.beginPath(); g.arc(102, 50, 8, 0, TAU); strokeFill(g, acc, 2);
      g.beginPath(); roundRectPath(g, 24, 42, 66, 16, 6); strokeFill(g, '#ffffff');
      g.strokeStyle = '#ff9fd0'; g.lineWidth = 3; for (let x = 30; x < 88; x += 10) { g.beginPath(); g.moveTo(x, 43); g.lineTo(x + 7, 57); g.stroke(); }
      g.beginPath(); g.arc(17, 50, 12, 0, TAU); strokeFill(g, '#ff9fd0');
    },
  },
};
