// The scenes: a painted backdrop, the props standing in it from back to front, and the open floor between them.
import { shuffler, type Pen } from './pen.ts';
import type { PropName } from './props.ts';
import type { Feel } from './sounds.ts';
export type Spot = [name: PropName, x: number, y: number, variant?: number, flip?: 1];
export interface Place { id: string; name: string; sky: string; ground: string; feel: Feel; back: (p: Pen) => void; spots: Spot[]; floor: [x0: number, x1: number, y0: number, y1: number][] }
export const WIDE = 1800, HIGH = 1240;
const wall = (p: Pen, x: number, y: number, w: number, h: number, col: string, pat: 'stripe' | 'tile' | 'plank' | 'dot' | 'brick', mark: string) => {
  p.r(x, y, w, h, 0, col); p.clip(`M${x} ${y}h${w}v${h}h${-w}Z`, () => {
    if (pat === 'stripe') for (let i = x + 14; i < x + w; i += 44) p.r(i, y, 16, h, 0, mark);
    if (pat === 'tile') { for (let i = x; i < x + w; i += 40) p.l(`M${i} ${y}v${h}`, mark, 2.4); for (let j = y; j < y + h; j += 40) p.l(`M${x} ${j}h${w}`, mark, 2.4); }
    if (pat === 'plank') for (let i = x; i < x + w; i += 34) p.l(`M${i} ${y}v${h}`, mark, 2.4);
    if (pat === 'dot') for (let j = 0; j < h / 34; j++) for (let i = 0; i < w / 44; i++) p.o(x + 20 + i * 44 + (j % 2) * 22, y + 18 + j * 34, 4.5, 4.5, mark);
    if (pat === 'brick') for (let j = 0; j < h / 26; j++) { p.l(`M${x} ${y + j * 26}h${w}`, mark, 2.4); for (let i = 0; i < w / 60 + 1; i++) p.l(`M${x + i * 60 + (j % 2) * 30} ${y + j * 26}v26`, mark, 2.4); }
  });
};
const floor = (p: Pen, x: number, y: number, w: number, h: number, col: string, line: string) => { p.r(x, y, w, h, 0, col); for (let i = x + 40; i < x + w; i += 90) p.l(`M${i} ${y}l${(i - x - w / 2) * .06} ${h}`, line, 2.4); p.r(x, y, w, 7, 0, 'rgba(74,32,56,.2)'); };
const cloud = (p: Pen, x: number, y: number, s: number, col: string) => p.o(x - 46 * s, y, 40 * s, 22 * s, col).o(x, y - 16 * s, 46 * s, 34 * s, col).o(x + 48 * s, y, 42 * s, 22 * s, col).r(x - 84 * s, y - 2 * s, 172 * s, 24 * s, 12 * s, col);
const wave = (y: number, amp: number, len: number, off = 0) => { let d = `M-20 ${y}`; for (let x = -20 + off; x < WIDE + len; x += len) d += `q${len / 2} ${-amp} ${len} 0`; return d; };

export const PLACES: Place[] = [
  {
    id: 'bath', name: 'The bathhouse', sky: '#274f78', ground: '#4b3a3a', feel: 'wood',
    back(p) {
      const c = p.c, g = c.createLinearGradient(0, 0, 0, HIGH); g.addColorStop(0, '#274f78'); g.addColorStop(1, '#7a6a9a'); c.fillStyle = g; c.fillRect(0, 0, WIDE, HIGH);
      p.r(0, 1200, WIDE, 40, 0, '#4b3a3a').r(44, 70, 1712, 1140, 0, '#6d3f2c');
      wall(p, 60, 100, 520, 276, '#f0c987', 'plank', '#dcae68'); wall(p, 596, 100, 600, 276, '#9fc4a8', 'dot', '#c4dcc0'); wall(p, 1212, 100, 528, 276, '#e9a79a', 'stripe', '#f2bdb0');
      floor(p, 60, 376, 520, 52, '#b9793f', '#9a5f33'); floor(p, 596, 376, 600, 52, '#d8c07a', '#b99d58'); floor(p, 1212, 376, 528, 52, '#b9793f', '#9a5f33');
      wall(p, 60, 446, 680, 302, '#7fc4c0', 'tile', '#a5dad4'); p.r(60, 640, 680, 18, 0, '#f0785a').r(60, 662, 680, 6, 0, '#fff3e2'); wall(p, 756, 446, 480, 302, '#c98a4b', 'plank', '#a86d36'); wall(p, 1252, 446, 488, 302, '#8f86bd', 'stripe', '#9d95c9');
      floor(p, 60, 748, 680, 54, '#d9ece6', '#a5cdc8'); floor(p, 756, 748, 480, 54, '#a8673a', '#7d4727'); floor(p, 1252, 748, 488, 54, '#d9ece6', '#a5cdc8');
      wall(p, 60, 820, 500, 316, '#a8655a', 'brick', '#8c4f4a'); wall(p, 576, 820, 620, 316, '#f2d9a6', 'dot', '#e6c17c'); wall(p, 1212, 820, 528, 316, '#2f6f73', 'brick', '#275d62');
      floor(p, 60, 1136, 500, 64, '#7a6a72', '#62545e'); floor(p, 576, 1136, 620, 64, '#c98a4b', '#9a5f33'); floor(p, 1212, 1136, 528, 64, '#8fa39a', '#74887f');
      for (const y of [428, 802]) p.r(44, y, 1712, 18, 0, '#8c5234').r(44, y, 1712, 5, 0, '#b9793f');
      // pipes in the boiler room and up through the house
      p.l('M250 900V850H60M330 900V838H520V1136', '#5c3a44', 20).l('M250 900V850H60M330 900V838H520V1136', '#c98042', 13).l('M250 896V846H62M330 896V834H516', '#f2b98a', 3);
      // lintel beams, a roof and its eaves
      for (const [x, y, w] of [[60, 100, 520], [596, 100, 600], [1212, 100, 528], [60, 446, 680], [756, 446, 480], [1252, 446, 488], [60, 820, 500], [576, 820, 620], [1212, 820, 528]]) p.r(x, y, w, 12, 0, 'rgba(74,32,56,.28)').r(x, y, 10, 276, 0, 'rgba(74,32,56,.12)');
      p.p('M0 100Q60 80 90 14H1710Q1740 80 1800 100Z', '#b4483c'); for (let i = 0; i < 58; i++) p.l(`M${100 + i * 28} 18l${(i - 29) * 1.7} 74`, '#96382f', 4); p.r(80, 6, 1640, 16, 8, '#d9674f').r(-4, 92, 1808, 14, 7, '#d9674f');
    },
    spots: [
      ['window', 190, 214, 0], ['line', 420, 140, 0], ['fern', 1130, 112, 1], ['fern', 660, 112, 5], ['frame', 700, 262, 0], ['window', 900, 210, 1], ['frame', 1090, 270, 1], ['lantern', 1476, 112, 2], ['rack', 1650, 226, 1],
      ['chest', 134, 396], ['hamper', 270, 404, 1], ['towels', 336, 388, 2], ['robes', 392, 396, 1], ['hamper', 466, 414, 3], ['cat', 540, 398, 3],
      ['lamp', 634, 392, 0], ['cushion', 740, 398, 4], ['tea', 890, 404, 0], ['capy', 1050, 402, 0, 1], ['cushion', 820, 424, 2], ['plant', 1150, 398, 3], ['books', 700, 424, 1],
      ['shelf', 1306, 392, 0], ['shelf', 1484, 392, 1], ['pots', 1602, 398, 2], ['box', 1690, 402, 1], ['box', 1668, 420, 4], ['stool', 1406, 416, 3], ['books', 1540, 422, 3],
      ['rack', 150, 572, 0], ['frame', 640, 540, 2], ['window', 470, 552, 4], ['rack', 1130, 560, 4], ['lantern', 830, 458, 0], ['frame', 1310, 540, 1], ['lantern', 1500, 458, 5],
      ['basin', 122, 764], ['plant', 214, 766, 0], ['soak', 380, 706], ['tub', 380, 776], ['stool', 556, 784, 0], ['bucket', 610, 790, 0], ['screen', 670, 770, 0], ['frog', 268, 792], ['rug', 440, 800, 2],
      ['stove', 822, 768], ['tiers', 1064, 772], ['capy', 1010, 710, 1], ['bucket', 896, 788, 0], ['cat', 1160, 710, 1], ['towels', 948, 792, 1],
      ['locker', 1306, 764, 0], ['locker', 1390, 764, 1], ['locker', 1474, 764, 2], ['bench', 1400, 796, 0], ['robes', 1564, 766, 4], ['clock', 1636, 764], ['hamper', 1688, 788, 5], ['cat', 1560, 794, 2],
      ['frame', 760, 930, 0], ['lantern', 1000, 832, 2], ['window', 1100, 952, 1], ['lantern', 1330, 832, 1], ['lantern', 1640, 832, 0], ['rack', 1470, 960, 2],
      ['barrel', 114, 1152], ['boiler', 290, 1156], ['crate', 440, 1160, 5], ['sack', 512, 1168, 2], ['barrel', 168, 1174], ['bucket', 390, 1186, 0], ['chest', 480, 1192],
      ['plant', 632, 1154, 3], ['counter', 800, 1152, 4], ['lamp', 962, 1150, 2], ['chair', 1050, 1160, 4], ['pots', 1152, 1158, 4], ['rug', 880, 1192, 0], ['cat', 938, 1186, 0], ['books', 690, 1186, 2],
      ['bush', 1290, 1156, 0], ['rock', 1684, 1158, 0], ['toro', 1396, 1156], ['tub', 1540, 1172], ['bush', 1700, 1190, 2], ['frog', 1420, 1190], ['bucket', 1264, 1188, 1], ['tuft', 1340, 1192, 0], ['stool', 1130, 1190, 5],
    ],
    floor: [[90, 550, 396, 424], [620, 1170, 398, 424], [1240, 1710, 398, 424], [90, 710, 766, 798], [780, 1210, 768, 798], [1280, 1710, 768, 798], [90, 540, 1154, 1194], [600, 1170, 1154, 1194], [1240, 1710, 1154, 1194]],
  },
  {
    id: 'market', name: 'The lantern market', sky: '#1f1d47', ground: '#51405f', feel: 'stone',
    back(p) {
      const c = p.c, g = c.createLinearGradient(0, 0, 0, 420); g.addColorStop(0, '#1f1d47'); g.addColorStop(1, '#8a4a86'); c.fillStyle = g; c.fillRect(0, 0, WIDE, HIGH);
      const r = shuffler(3); for (let i = 0; i < 120; i++) p.o(r() * WIDE, r() * 260, .8 + r() * 1.6, .8 + r() * 1.6, '#ffe9c4');
      p.o(1390, 120, 62, 62, '#ffeec2').o(1372, 104, 12, 10, '#f3d9a0').o(1410, 140, 16, 12, '#f3d9a0');
      p.p('M0 330Q200 170 420 290T820 240T1240 300T1800 220V520H0Z', '#4d3873').p('M0 400Q300 270 620 370T1200 350T1800 340V560H0Z', '#3b2d62');
      // the houses behind the upper street
      for (let i = 0, x = -20; x < WIDE; i++) { const w = 120 + r() * 90, h = 150 + r() * 110, y = 480 - h, col = ['#5a3f78', '#6b4680', '#4c3a70', '#75507f'][i % 4]; p.r(x, y, w, h, 0, col).p(`M${x - 14} ${y + 4}Q${x + 8} ${y - 12} ${x + 22} ${y - 38}H${x + w - 22}Q${x + w - 8} ${y - 12} ${x + w + 14} ${y + 4}Z`, '#33265a'); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (r() < .72) { const wx = x + 18 + a * (w - 36) / 3, wy = y + 26 + b * 50; p.r(wx, wy, 24, 30, 2, r() < .75 ? '#ffcf7a' : '#3b2d62').l(`M${wx + 12} ${wy}v30M${wx} ${wy + 15}h24`, col, 3); } x += w + 6; }
      // upper street, wall, canal, lower street
      const pave = (y: number, h: number, a: string, b: string) => { p.r(0, y, WIDE, h, 0, a); for (let j = 0; j < h / 22; j++) for (let i = -1; i < 26; i++) p.r(i * 74 + (j % 2) * 37 + 3, y + j * 22 + 3, 68, 16, 7, (i * 7 + j * 3) % 5 ? b : '#8a6f92'); };
      pave(480, 110, '#5d4870', '#755c86'); p.r(0, 586, WIDE, 16, 0, '#9c82a4').r(0, 602, WIDE, 96, 0, '#4b3a66'); for (let j = 0; j < 4; j++) for (let i = -1; i < 32; i++) p.l(`M${i * 60 + (j % 2) * 30} ${602 + j * 24}v24M${i * 60} ${626 + j * 24}h60`, '#3d2f58', 2.4);
      p.r(0, 690, WIDE, 116, 0, '#28527d'); for (let i = 0; i < 46; i++) { const x = r() * WIDE, y = 702 + r() * 94, w = 26 + r() * 70; p.l(`M${x} ${y}q${w / 4}-5 ${w / 2} 0t${w / 2} 0`, r() < .3 ? '#ffcf7a' : '#4a80ab', 3); }
      p.r(0, 800, WIDE, 18, 0, '#9c82a4'); pave(818, HIGH - 818, '#51405f', '#665274');
      // a humpback bridge joins the two streets
      p.p('M770 602H1030L1078 830H722Z', '#8c5234'); for (let i = 0; i < 9; i++) { const y = 612 + i * 24, e = i * 5.2; p.l(`M${772 - e} ${y}H${1028 + e}`, '#6d3f2c', 3); } p.l('M764 596L712 834M1036 596L1088 834', '#d94b3f', 13).l('M764 566L712 800M1036 566L1088 800', '#d94b3f', 9); for (const [x, y] of [[764, 580], [738, 690], [712, 806], [1036, 580], [1062, 690], [1088, 806]]) p.r(x - 8, y - 22, 16, 52, 3, '#b4382f').o(x, y - 24, 10, 7, '#f2b632');
      p.l(wave(110, -60, 300), '#2b1a3a', 3);
    },
    spots: [
      ...[70, 220, 370, 520, 670, 820, 970, 1120, 1270, 1420, 1570, 1720].map((x, i): Spot => ['lantern', x, i % 2 ? 136 : 138, i]),
      ['tree', 60, 512, 1], ['stall', 260, 520, 0], ['stall', 560, 520, 2], ['stall', 1190, 520, 3], ['tree', 1420, 516, 1], ['cart', 1620, 530, 0], ['tree', 1770, 526, 0],
      ['toro', 752, 540], ['toro', 1040, 540], ['sign', 420, 548, 1], ['box', 430, 578, 2], ['crate', 120, 572, 0], ['cat', 206, 574, 0], ['bench', 640, 574, 0], ['capy', 880, 560, 2], ['bucket', 730, 580, 0], ['pots', 1346, 566, 0], ['sack', 1290, 576, 3], ['chest', 1090, 580], ['crate', 1500, 580, 2], ['frog', 960, 582], ['bike', 1690, 584, 4], ['hamper', 330, 584, 2], ['stool', 1420, 584, 3],
      ['rowboat', 220, 780, 0], ['rowboat', 560, 792, 4], ['rowboat', 1330, 784, 2], ['rowboat', 1640, 794, 1], ['buoy', 1180, 780], ['cat', 1620, 752, 1],
      ['shade', 330, 980, 4], ['stall', 130, 1010, 1], ['cart', 600, 1000, 1], ['stall', 1180, 1006, 0], ['shade', 1430, 990, 2], ['stall', 1640, 1012, 2],
      ['tea', 340, 1040, 1], ['stool', 250, 1066, 1], ['stool', 440, 1066, 5], ['capy', 470, 1012, 1, 1], ['fern', 24, 850, 2], ['sign', 760, 960, 0], ['bush', 880, 916, 0], ['toro', 990, 920], ['screen', 860, 1040, 1], ['robes', 984, 1030, 2], ['fishtub', 1000, 1090, 0], ['cushion', 1390, 1050, 3], ['tea', 1470, 1070, 2], ['cushion', 1550, 1096, 0],
      ['crate', 60, 1100, 1], ['crate', 150, 1120, 3], ['barrel', 230, 1130], ['sack', 600, 1080, 0], ['chest', 690, 1110], ['cat', 760, 1100, 3], ['clock', 1310, 1090], ['bike', 560, 1190, 1], ['rug', 850, 1160, 3], ['pots', 830, 1150, 3], ['books', 910, 1160, 4], ['hamper', 1130, 1130, 0], ['locker', 1050, 1190, 1], ['lamp', 1220, 1170, 3], ['chair', 1310, 1200, 1], ['rug', 1590, 1200, 5], ['pots', 1560, 1190, 1], ['chest', 1690, 1190], ['plant', 1760, 1150, 1], ['plant', 40, 1210, 0], ['frog', 440, 1200], ['bucket', 350, 1180, 2], ['bench', 300, 1216, 1], ['box', 700, 1216, 4], ['capy', 1450, 1210, 0], ['box', 1180, 1220, 0], ['crate', 960, 1222, 2],
    ],
    floor: [[60, 1740, 548, 584], [40, 1760, 1040, 1225]],
  },
  {
    id: 'beach', name: 'The slow beach', sky: '#8fd6e0', ground: '#f0cf92', feel: 'sand',
    back(p) {
      const c = p.c, g = c.createLinearGradient(0, 0, 0, 380); g.addColorStop(0, '#8fd6e0'); g.addColorStop(1, '#fbe3c0'); c.fillStyle = g; c.fillRect(0, 0, WIDE, HIGH);
      p.o(330, 130, 54, 54, '#fff0b8'); cloud(p, 640, 110, 1.1, '#fffaf0'); cloud(p, 1130, 70, .8, '#fffaf0'); cloud(p, 1660, 150, 1.2, '#fffaf0'); cloud(p, 90, 220, .8, '#fffaf0');
      p.p('M1240 350Q1330 250 1450 270T1700 240T1800 230V360H1240Z', '#7fa996').p('M1240 352Q1420 290 1560 310T1800 280V360H1240Z', '#5f8f7c');
      // lighthouse
      p.p('M1494 286L1506 120H1554L1566 286Z', '#fff3e2').p('M1498 236L1502 184H1558L1562 236Z', '#e2574a').p('M1505 140L1506 120H1554L1555 140Z', '#e2574a').r(1496, 108, 68, 12, 3, '#4a2038').r(1510, 74, 40, 36, 3, '#ffe08a').p('M1502 76Q1530 40 1558 76Z', '#e2574a');
      p.r(0, 340, WIDE, 190, 0, '#2f8fae').r(0, 400, WIDE, 130, 0, '#3fa7bb').r(0, 455, WIDE, 90, 0, '#63c2c6');
      const r = shuffler(9); for (let i = 0; i < 70; i++) { const x = r() * WIDE, y = 352 + r() * 160, w = 24 + r() * 60; p.l(`M${x} ${y}q${w / 4}-6 ${w / 2} 0t${w / 2} 0`, 'rgba(255,255,255,.5)', 3); }
      p.p('M1010 344L1060 270V344ZM1068 344V256L1126 344Z', '#fffaf0').p('M1000 350H1134L1116 372H1018Z', '#d94b3f');
      p.p(wave(536, 34, 210) + `V${HIGH}H-20Z`, '#fffaf0').p(wave(550, 34, 210) + `V${HIGH}H-20Z`, '#dfb673').p(wave(586, 26, 260, -60) + `V${HIGH}H-20Z`, '#f0cf92').p('M-20 860Q300 800 700 850T1300 830T1820 860V1260H-20Z', '#f6dba6').p('M-20 1090Q400 1040 900 1080T1820 1060V1260H-20Z', '#eec88a');
      for (let i = 0; i < 420; i++) p.o(r() * WIDE, 620 + r() * 620, 1 + r() * 2, .8 + r() * 1.4, r() < .5 ? 'rgba(150,96,50,.35)' : 'rgba(255,255,255,.6)'); for (let i = 0; i < 34; i++) { const x = r() * WIDE, y = 640 + r() * 580, w = 40 + r() * 70; p.l(`M${x} ${y}q${w / 2} 10 ${w} 0`, 'rgba(176,120,60,.28)', 3); }
      // the pier
      for (let i = 0; i < 8; i++) p.r(20 + i * 62, 440, 13, 190, 2, '#7a5a4a'); p.r(-10, 424, 510, 26, 3, '#c98a4b').l('M-10 437H500', '#9a5f33', 2.4); for (let i = 0; i < 6; i++) p.r(6 + i * 92, 376, 9, 50, 2, '#9a5f33'); p.r(-10, 372, 490, 9, 4, '#e9b27c');
    },
    spots: [
      ['gull', 60, 374], ['hut', 210, 430, 1], ['barrel', 330, 432], ['pot', 400, 432, 0], ['gull', 466, 374, 0, 1], ['chest', 104, 442], ['bucket', 450, 436, 1],
      ['buoy', 700, 470], ['rowboat', 900, 500, 0], ['buoy', 1240, 440], ['rock', 1420, 500, 0], ['rowboat', 1660, 506, 1], ['gull', 1424, 434],
      ['palm', 60, 720], ['hut', 620, 740, 0], ['hut', 800, 734, 2], ['hut', 980, 738, 4], ['hut', 1160, 734, 3], ['palm', 1360, 730, 0, 1], ['guard', 1560, 760], ['rock', 1720, 720, 1],
      ['board', 716, 760, 1], ['board', 1074, 762, 0], ['towels', 890, 752, 1], ['bench', 1270, 780, 1], ['cat', 1270, 732, 1], ['lounger', 300, 760, 0], ['shade', 190, 790, 2], ['cooler', 420, 790, 0], ['crate', 520, 780, 1], ['buoy', 1460, 790], ['pot', 1660, 800, 1], ['tuft', 1770, 780, 0], ['tuft', 130, 800, 1], ['hamper', 700, 800, 1], ['bike', 930, 830, 3], ['ball', 1120, 820],
      ['towel', 330, 900, 4], ['frog', 290, 890], ['shade', 560, 930, 0], ['lounger', 640, 960, 3], ['capy', 480, 950, 2], ['castle', 860, 950], ['bucket', 966, 960, 2], ['cart', 1180, 960, 1], ['sign', 1330, 950, 0], ['shade', 1510, 960, 5], ['towel', 1560, 980, 1], ['capy', 1610, 966, 0, 1], ['cooler', 1420, 1000, 1], ['rock', 70, 960, 0], ['tuft', 160, 966, 2], ['drift', 250, 1010], ['gull', 230, 984], ['chair', 1720, 960, 1],
      ['tuft', 1090, 1010, 0], ['hamper', 430, 1040, 0], ['ball', 760, 1030], ['chest', 1010, 1070], ['towel', 1240, 1070, 2], ['cat', 1280, 1060, 3], ['books', 1190, 1060, 2], ['pots', 1350, 1090, 1], ['rock', 1540, 1110, 1], ['crate', 1700, 1080, 0],
      ['palm', 1770, 1200, 0, 1], ['shade', 180, 1170, 3], ['lounger', 270, 1190, 2], ['castle', 520, 1180], ['bucket', 610, 1200, 0], ['rowboat', 790, 1190, 5], ['board', 940, 1200, 2], ['cooler', 1060, 1210, 4], ['drift', 1200, 1206], ['tuft', 1300, 1220, 1], ['capy', 1400, 1210, 1], ['pot', 1500, 1220, 0], ['tuft', 1640, 1216, 2], ['tuft', 40, 1224, 0], ['stool', 400, 1220, 4],
    ],
    floor: [[40, 1740, 650, 1225]],
  },
];
