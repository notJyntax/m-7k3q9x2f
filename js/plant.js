// 함께 키우는 데이지 (Dashboard 의 Uptime 카드). 그림·도구·반응만 맡고, 저장은 app.js 가 한다 (onCare).
// 터미널 창 안의 도트 화분. 도구(물뿌리개·해·스포이트)가 커서/손가락을 따라다니고, 화분 위에서 누르고 있으면 칸이 찬다.
// 식물은 움직이지 않는다. 반응은 +10 글자(누가 했는지 색), 잎이 잠깐 생기 있게, 끝나면 [ OK ] 줄.
// 막대는 반반: 왼쪽 5칸 = 0(나), 오른쪽 5칸 = 1(상대). 한 사람은 자기 몫(5칸)까지만 채운다.
import { h } from './util.js';

const S = 4, W = 48, H = 36, PX = 24, HALF = 5;
const KINDS = ['water', 'light', 'feed'];
const NAME = { water: 'moisture', light: 'light', feed: 'nutrients' };
const NAME_IC = { water: 'drop', light: 'sun', feed: 'flask' };   // 수치 이름 앞 작은 아이콘
const TOOL_KIND = { water: 'water', sun: 'light', feed: 'feed' };
const DONE_WORD = { water: 'watered', light: 'sunlight', feed: 'nutrients' };
const CHAT_WORD = { water: 'Watered', light: 'Gave sunlight', feed: 'Gave nutrients' };
const HINT0 = '# pick a tool: 1 water · 2 sun · 3 feed';
const HINTS = { water: '# hold the can over the pot to sprinkle', sun: '# hold the sun above the plant', feed: '# hold the dropper over the soil' };
const CAN = ['.....HHHH.......', '....H....H......', '.BBBBBBBBB....SS', 'HBLLBBBBBB...SS.', 'HBLBBBBBBBSSSS..', 'HBBBBBBBBBS.....', '.BBBBBBBBB......', '.DDDDDDDDD......', '..DDDDDDD.......'];
const SUN = ['.....Y.....', '..Y.....Y..', '....YYY....', '...YLLYY...', 'Y.YYLYYYY.Y', '...YYYYY...', '....YYY....', '..Y.....Y..', '.....Y.....'];
const DROPPER = ['..RRR..', '..RRR..', '...R...', '..WWW..', '..WLW..', '..WLW..', '..WLW..', '..WWW..', '...W...'];
// 데이지(둥근 꽃잎 8장 — 물방울 모양, 꽃잎 사이 틈). W 흰 꽃잎 · w 꽃잎 안쪽 크림 · Y 노란 가운데 · h 하이라이트 · d 그늘
const DAISY = ['......W......', '.W...WWW...W.', '..WW.WWW.WW..', '..WW..W..WW..', '....W.w.W....', '.WW..hYY..WW.', 'WWWWwYYYwWWWW', '.WW..YYd..WW.', '....W.w.W....', '..WW..W..WW..', '..WW.WWW.WW..', '.W...WWW...W.', '......W......'];
const DCOL = { W: '#ffffff', w: '#efe7d6', Y: '#f5c542', h: '#ffe7a3', d: '#d9a12b' };
// 꽃 5종 (025): 꽃이 피었을 때의 머리 그림. 새싹·잎은 모두 같은 초록이라 꽃이 피기 전에는 무슨 꽃인지 알 수 없다 (봉오리 색만 살짝)
const FCOL = { ...DCOL, R: '#e5484d', r: '#a8323a', V: '#8e6bd8', v: '#c3a9f0', O: '#e08a2c', B: '#6b4425', b: '#4a2d18', C: '#3aa76d', c: '#25744a', K: '#f08bb4', k: '#c95a86', G: '#2fa36f' };
const HEAD = {
  daisy: DAISY,
  tulip: ['.R..R.R..', 'RR.RRR.RR', 'RRRRRRRRR', 'RrRRRRRrR', 'RRrRRRrRR', '.RRRRRRR.', '..RRRRR..', '...RRR...'],
  lavender: ['...v...v...', '..vVv.vVv..', '...V...V...', '..VvV.VvV.v', '...V...V.vV', '..VvV.VvV.V', '...V...V..G', '....G..G.G.', '.....GGG...'],
  sunflower: ['....Y.Y.Y....', '..YYYYYYYYY..', '.YYOOOOOOOYY.', 'YYOBBBBBBBOYY', '.YOBbBBBbBOY.', 'YYOBBBBBBBOYY', '.YOBBbBbBBOY.', 'YYOBBBBBBBOYY', '.YYOOOOOOOYY.', '..YYYYYYYYY..', '....Y.Y.Y....'],
};
// 선인장은 줄기 대신 몸통 전체 (맨 아래 줄이 화분 위)
const CACTUS = ['....KKK...', '...KkKkK..', '....KKK...', '....CCC...', '...CCcCC..', 'CC.CCcCC..', 'CC.CCcCC.C', '.CCCCcCCCC', '...CCcCC..', '...CCcCC..', '...CCcCC..', '...CCcCC..'];
const BUD = { daisy: ['WWW', 'WwW'], sunflower: ['YYY', 'YOY'], tulip: ['RRR', 'RrR'], lavender: ['vVv', '.V.'], cactus: ['KKK', 'KkK'] };
const KIND_NAME = (k) => k || 'daisy';
// 그림 위에 한 줄씩 타자로 찍히는 로그(A안). 상태에 맞는 줄을 돌아가며 보여 준다. 26자 이내.
function ambientLines(M) {
  const L = [];
  if (M.fetching) return ['> fetch seed://??????'];
  if (M.stage >= 4 && M.n) return [`> ${KIND_NAME(M.kind)} #${M.n} bloom stable`, '> plant a new seed?', `> uptime ${M.age}d, stage 4/4`];
  if (M.wilting) L.push('> warn: soil dry 2d', '> wilt detected, need care');
  const both = KINDS.every((k) => M.mine[k] >= HALF) && KINDS.every((k) => M.theirs[k] >= HALF);
  if (both) L.push('> sync ok: 0+1 done', '> growth job queued');
  else if (KINDS.every((k) => M.mine[k] >= HALF)) L.push('> waiting for 1...');
  else if (KINDS.every((k) => M.theirs[k] >= HALF)) L.push('> 1 done, waiting for 0');
  L.push(M.stage >= 4 ? '> bloom stable' : `> root depth +0.${2 + (M.age % 7)}mm`, '> photosynth ok', `> chlorophyll ${90 + (M.age % 9)}%`, `> uptime ${M.age}d, stage ${M.stage}/4`);
  return L;
}
const fetchPct = (M) => { const a = M.consentAt || 0, b = M.seedAt || 0; return b > a ? Math.max(0, Math.min(99, Math.floor((Date.now() - a) / (b - a) * 100))) : 0; };
const leftText = (ms) => { const m = Math.max(0, Math.ceil(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m left` : `${m}m left`; };
const reduceMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const lsNum = (k) => { try { return Number(localStorage.getItem(k)) || 0; } catch { return 0; } };
const lsPut = (k, v) => { try { localStorage.setItem(k, String(v)); } catch { /* 없음 */ } };
// 꽃이 필 때 둘레에서만 깜박이는 도트 별 (꽃은 움직이지 않는다). [x, y, 색 키]
const SPARKS = [[8, 7, 'warn'], [39, 5, 'w'], [6, 19, 'w'], [42, 16, 'warn'], [14, 3, 'ac'], [34, 22, 'warn']];
// 꽃이 핀 동안(새 식물 Yes 를 기다리는 동안) 꽃 둘레에 계속 있는 작은 별 4개: 3초에 한 번쯤 천천히 밝아졌다 어두워진다 (움직임 줄이기면 멈춤). [x, y, 노랑 y / 흰 w, 밝기]
const CALM = [[10, 8, 'y', 0.8], [37, 6, 'w', 0.6], [8, 20, 'w', 0.45], [40, 17, 'y', 0.7]];
// 씨앗 봉투 (씨앗 가져오는 중)
const PACK = ['..KKKKK..', '.KPPPPPK.', '.KPYYYPK.', '.KPYGYPK.', '.KPYYYPK.', '.KPPPPPK.', '.KPPPPPK.', '..KKKKK..'];
const hm = (ts) => { const d = new Date(ts); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

export function createGarden({ onCare, onYes, onRefresh, icon }) {
  const ic = (n) => (icon ? icon(n) : null);
  const cv = h('canvas', { class: 'pl-cv', role: 'img', 'aria-label': 'Daisy' });
  cv.width = W * S; cv.height = H * S;
  const cx = cv.getContext('2d'); cx.imageSmoothingEnabled = false;
  const scene = h('div', { class: 'pl-scene' }, cv);
  const cells = {}, vals = {};
  const stat = (k) => { cells[k] = h('div', { class: 'pl-cells' }); vals[k] = h('em', { text: '0%' }); return h('div', { class: 'pl-stat' }, h('span', { class: 'pl-k', title: NAME[k] }, ic(NAME_IC[k]), h('span', { class: 'nm', text: NAME[k] })), cells[k], vals[k]); };
  const meta = h('div', { class: 'pl-meta' }), today = h('div', { class: 'pl-today' }), log = h('div', { class: 'pl-log' }), hint = h('div', { class: 'pl-hint', text: HINT0 });
  // 꽃이 핀 뒤: 그림 안 도트 상자 "새로운 식물을 키울까요?" (둘 다 Yes 해야 씨앗을 가져온다), 접으면 오른쪽 위 작은 칩
  const ask = h('div', { class: 'pl-ask', role: 'dialog', 'aria-label': '새로운 식물을 키울까요?' }), chip = h('button', { type: 'button', class: 'pl-new' });
  const ops = Object.keys(HINTS).map((t, i) => h('button', { type: 'button', class: 'op', 'aria-pressed': 'false', 'data-tool': t, on: { click: () => pick(t) } }, h('kbd', { text: String(i + 1) }), t));
  const who = [0, 1].map((u) => h('span', { class: 'pl-who u' + u }, h('i'), u ? 'partner' : 'me'));
  // 접기: 이 기기에서만 기억 (접으면 제목 줄에 단계·나이만)
  const FOLD = 'svcmon.plant.fold';
  let folded = false; try { folded = localStorage.getItem(FOLD) === '1'; } catch { /* 없음 */ }
  const sum = h('span', { class: 'pl-sum' }), chev = h('span', { class: 'pl-chev' });
  const setFold = (v) => { folded = v; el.classList.toggle('folded', v); hd.setAttribute('aria-expanded', String(!v)); hd.title = v ? 'Show uptime' : 'Hide uptime'; chev.replaceChildren(icon ? icon(v ? 'chevD' : 'chevU') : (v ? '+' : '−')); try { localStorage.setItem(FOLD, v ? '1' : '0'); } catch { /* 없음 */ } };
  const hd = h('button', { type: 'button', class: 'pl-hd', on: { click: () => setFold(!folded) } }, chev, h('h3', { class: 'h-ic' }, icon ? icon('leaf') : null, 'Uptime'), h('span', { class: 'sp' }), sum, ...who);
  const ps = h('span', { class: 'ps', text: '~/daisy $' });
  const el = h('div', { class: 'pl' },
    hd,
    h('div', { class: 'pl-term' },
      h('div', { class: 'pl-tt' }, h('b', { class: 'r' }), h('b', { class: 'y' }), h('b', { class: 'g' }), h('span', { text: 'garden@prod-api-02: ~/daisy' })),
      h('div', { class: 'pl-in' },
        h('div', { class: 'pl-body' }, scene, h('div', { class: 'pl-stats' }, ...KINDS.map(stat), meta, today)),
        h('div', { class: 'pl-cmd', role: 'toolbar', 'aria-label': 'Care' }, ps, ...ops, h('span', { class: 'caret' })),
        hint),
      log));
  scene.append(ask, chip);
  setFold(folded);

  let M = { stage: 0, age: 0, n: 1, wilting: false, fetching: false, yes: { me: null, them: null }, mine: { water: 0, light: 0, feed: 0 }, theirs: { water: 0, light: 0, feed: 0 }, log: [], canWrite: false };
  const phase = () => (M.fetching ? 'fetch' : M.stage >= 4 ? 'ask' : 'grow');
  const amb = { i: 0, n: 0, hold: 0, gap: 20 };   // 타자 로그 상태
  const st = { tool: null, down: false, ptr: null, pend: { water: 0, light: 0, feed: 0 }, drops: [], pops: [], glow: 0, rays: 0, wet: 0, ok: null, q: [], cele: 0, tick: 0 };
  let T = null, Tt = 0;   // 색은 터미널 창 안(항상 어두움)에서 읽는다
  const tok = () => { const cs = getComputedStyle(cv), g = (n, f) => cs.getPropertyValue(n).trim() || f; return { sky: g('--pl-sky', '') || g('--bg', '#0b0d10'), ol: g('--pl-ol', ''), bg: g('--bg', '#0b0d10'), l2: g('--line2', '#2c323c'), ln: g('--line', '#232830'), ok: g('--ok', '#3ecf8e'), warn: g('--warn', '#f5b84d'), ac: g('--accent', '#5b9dff'), crit: g('--crit', '#ff6b6b'), tx: g('--text', '#e6e8ec') }; };
  const P = (x, y, c, a = 1) => { cx.globalAlpha = a; cx.fillStyle = c; cx.fillRect(Math.round(x) * S, Math.round(y) * S, S, S); cx.globalAlpha = 1; };
  const R = (x, y, w, hh, c, a = 1) => { cx.globalAlpha = a; cx.fillStyle = c; cx.fillRect(Math.round(x) * S, Math.round(y) * S, w * S, hh * S); cx.globalAlpha = 1; };
  const spr2 = (map, pal, x, y, hx, hy) => map.forEach((row, r) => [...row].forEach((k, c) => { if (k === '.' || !pal[k]) return; cx.fillStyle = pal[k]; cx.fillRect(Math.round(x + (c - hx) * 2), Math.round(y + (r - hy) * 2), 2, 2); }));
  const mine = (k) => Math.min(HALF, M.mine[k] + st.pend[k]);
  const plantTop = () => (29 - [0, 3, 6, 8, 10][M.stage] - (M.stage === 4 ? 10 : 0)) * S;

  // 디자인 D: 화분 = 진행 막대(함께 키운 날만큼 참), 줄기 + 짧은 선 잎, 꽃 = 둥근 데이지. 밝은 테마에서는 흰 부분 둘레에 옅은 테두리
  function sprite(map, col, x0, y0, wilt) {
    const at = (r, c) => map[r] && map[r][c] && map[r][c] !== '.';
    if (T.ol) map.forEach((row, r) => [...row].forEach((k, c) => { if (k === '.') return; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dc, dr]) => { if (!at(r + dr, c + dc)) P(x0 + c + dc, y0 + r + dr, T.ol); }); }));
    map.forEach((row, r) => [...row].forEach((k, c) => { if (k === '.') return; let cl = col[k]; if (wilt && (k === 'W' || k === 'w')) cl = '#d6d0c2'; P(x0 + c, y0 + r, cl); }));
  }
  function plant() {
    if (M.fetching) {   // 빈 화분(진행 막대 = 씨앗 가져오는 정도) + 위에 씨앗 봉투
      R(PX - 8, 30, 16, 4, T.l2); R(PX - 7, 31, 14, 2, T.bg); R(PX - 7, 31, Math.round(14 * fetchPct(M) / 100), 2, T.ok);
      sprite(PACK, { K: '#6b7482', P: '#d9c49a', Y: '#8e96a3', G: T.ok }, PX - 4, 9, false);
      const pct = fetchPct(M), SEG = 16;   // 그림 한가운데: 진행 막대 + 몇 % · 도착 시각
      for (let i = 0; i < SEG; i++) R(8 + i * 2, 20, 1, 1, i < Math.round(pct / 100 * SEG) ? T.ok : T.l2);
      cx.font = '500 10px "JetBrains Mono", ui-monospace, monospace'; cx.textBaseline = 'top'; cx.textAlign = 'center';
      cx.fillStyle = T.tx; cx.fillText('fetch seed://??????', PX * S, 6 * S);
      cx.fillStyle = T.ok; cx.fillText(`${pct}% · ETA ${hm(M.seedAt)}`, PX * S, 23 * S);
      cx.textAlign = 'left';
      return;
    }
    const wilt = M.wilting, base = 29;
    const leaf = wilt ? '#9aa36e' : st.glow > 0 ? '#5fe3a6' : T.ok, stem = wilt ? '#7c8462' : st.glow > 0 ? '#36b87e' : '#2a9f6c';
    R(PX - 8, 30, 16, 4, T.l2); R(PX - 7, 31, 14, 2, T.bg); R(PX - 7, 31, Math.max(0, Math.round(14 * Math.min(1, M.age / 14))), 2, wilt ? T.warn : T.ok);   // 진행 막대 화분
    if (st.wet > 0) R(PX - 7, 31, 14, 2, '#8fd0ff', 0.25);
    if (M.stage === 0) { P(PX, base, leaf); return; }
    if (M.stage === 4 && M.kind === 'cactus') { sprite(CACTUS, FCOL, PX - 5, base - CACTUS.length + 1, wilt); return; }
    const hgt = [0, 3, 6, 8, 10][M.stage], dr = wilt ? 1 : 0;
    for (let i = 0; i < hgt; i++) P(PX, base - i, stem);
    const top = base - hgt + 1;
    if (M.stage >= 2) { R(PX - 3, base - 2 + dr, 2, 1, leaf); R(PX + 2, base - 4 + dr, 2, 1, leaf); }
    if (M.stage >= 3) R(PX - 3, base - 6 + dr, 2, 1, leaf);
    if (M.stage === 1 || M.stage === 2) { P(PX - 1, top - 1 + dr, leaf); P(PX + 1, top - 1 + dr, leaf); }
    if (M.stage === 3) sprite(BUD[KIND_NAME(M.kind)] || BUD.daisy, { ...FCOL, W: '#efe8da', w: '#e2d8c4' }, PX - 1, top - 2 + dr, wilt);
    if (M.stage === 4) { const hd = HEAD[KIND_NAME(M.kind)] || DAISY; sprite(hd, FCOL, PX - Math.floor(hd[0].length / 2), top - hd.length + 1 + dr, wilt); }
  }
  function draw() {
    if (!cv.isConnected) return;
    if (!T || performance.now() - Tt > 1000) { T = tok(); Tt = performance.now(); }
    R(0, 0, W, H, T.sky);   // 그림 바탕: --pl-sky (테마마다), 없으면 --bg
    for (let y = 2; y < 27; y += 4) for (let x = 2; x < W; x += 4) P(x, y, T.l2, 0.5);
    R(0, 35, W, 1, T.ln);
    if (st.rays > 0 && st.ptr) { const tx = PX * S + 2, ty = plantTop(); for (let i = 1; i < 9; i++) { const t = i / 9; cx.globalAlpha = 0.5 * st.rays; cx.fillStyle = T.warn; cx.fillRect(Math.round(st.ptr.x + (tx - st.ptr.x) * t + (i % 2 ? -3 : 3)), Math.round(st.ptr.y + (ty - st.ptr.y) * t), 2, 2); } cx.globalAlpha = 1; }
    plant();
    if (st.cele <= 0 && M.stage >= 4 && !M.fetching) {
      const still = reduceMotion(), dark = document.documentElement.dataset.theme === 'ops-dark';
      CALM.forEach(([x, y, c, a], i) => { const k = still ? 1 : Math.floor((st.tick + i * 17) / 30) % 2 ? 0.55 : 1, col = c === 'y' ? (dark ? '#f5c542' : '#d9a12b') : (dark ? '#ffffff' : '#9aa4b2');
        [[0, -1], [-1, 0], [0, 0], [1, 0], [0, 1]].forEach(([dx, dy]) => P(x + dx, y + dy, col, a * k)); });
    }
    if (st.cele > 0) { const still = reduceMotion(); SPARKS.forEach(([x, y, c], i) => { if (!still && (st.tick + i * 5) % 14 >= 9) return; const col = c === 'w' ? '#ffffff' : c === 'ac' ? T.ac : T.warn; P(x, y - 2, col); P(x, y - 1, col); P(x - 2, y, col); P(x - 1, y, col); P(x, y, '#ffffff'); P(x + 1, y, col); P(x + 2, y, col); P(x, y + 1, col); P(x, y + 2, col); }); }
    st.drops.forEach((d) => { cx.fillStyle = d.c || '#8fd0ff'; cx.fillRect(Math.round(d.x), Math.round(d.y), 2, d.c ? 2 : 3); });
    cx.font = '500 10px "JetBrains Mono", ui-monospace, monospace'; cx.textBaseline = 'top';
    st.pops.forEach((t) => { cx.globalAlpha = t.a; cx.fillStyle = T.ac; cx.fillText(t.s, Math.round(t.x), Math.round(t.y)); cx.globalAlpha = 1; });
    if (!st.ok && amb.s) { const txt = amb.s.slice(0, Math.floor(amb.n)); cx.globalAlpha = 0.8; cx.fillStyle = T.bg; cx.fillRect(4, 4, cx.measureText(amb.s).width + 8, 14); cx.globalAlpha = 1; cx.fillStyle = T.tx; cx.fillText(txt + (amb.n < amb.s.length || st.tick % 16 < 8 ? '_' : ''), 8, 7); }
    if (st.ok) { const L = st.ok, txt = L.s.slice(0, Math.floor(L.n)); cx.globalAlpha = 0.85; cx.fillStyle = T.bg; cx.fillRect(4, 4, cx.measureText(L.s).width + 8, 14); cx.globalAlpha = 1; const okp = L.s.startsWith('[ OK ]') ? 6 : 0; cx.fillStyle = T.ok; cx.fillText(txt.slice(0, okp), 8, 7); cx.fillStyle = T.tx; cx.fillText(txt.slice(okp), 8 + cx.measureText(txt.slice(0, okp)).width, 7); }
    if (st.ptr && M.canWrite && st.tool) {   // 손가락·커서 자리에 지금 든 도구
      if (st.tool === 'water') spr2(CAN, { H: '#3b6fd1', B: T.ac, L: '#a9c8ff', D: '#3b6fd1', S: T.ac }, st.ptr.x, st.ptr.y + (st.down ? 2 : 0), 15, 2);
      if (st.tool === 'sun') spr2(SUN, { Y: T.warn, L: '#fff3c4' }, st.ptr.x, st.ptr.y, 5, 4);
      if (st.tool === 'feed') spr2(DROPPER, { R: st.down ? '#d65a5a' : T.crit, W: '#cfe3f0', L: T.ok }, st.ptr.x, st.ptr.y, 3, st.down ? 7 : 8);
    }
  }
  // 막대·글자 (반반: 왼쪽 = 0 나, 오른쪽 = 1 상대)
  function paint() {
    for (const k of KINDS) {
      const a = mine(k), b = Math.min(HALF, M.theirs[k]);
      cells[k].replaceChildren(...Array.from({ length: HALF }, (_, i) => h('s', { class: i < a ? 'u0' : '' })), h('i'), ...Array.from({ length: HALF }, (_, i) => h('s', { class: i >= HALF - b ? 'u1' : '' })));
      vals[k].textContent = Math.round((a + b) * 10) + '%';
    }
    const doneMe = KINDS.every((k) => mine(k) >= HALF), doneThem = KINDS.every((k) => M.theirs[k] >= HALF);
    who[0].classList.toggle('on', doneMe); who[1].classList.toggle('on', doneThem);
    const TH = M.th || [0, 2, 5, 9, 14], next = TH.find((n) => n > M.age), prev = next ? TH[TH.indexOf(next) - 1] : TH[4];
    const pct = next ? (M.age - prev) / (next - prev) : 1, SEG = 10, fill = Math.round(pct * SEG);
    const ph = phase();
    el.classList.toggle('fetching', ph === 'fetch');
    ps.textContent = `~/${M.secret ? '???' : KIND_NAME(M.kind)} $`;
    const hidden = lsNum(ASKHIDE) === M.n, asking = ph === 'ask' && !hidden && st.cele <= 0;
    el.classList.toggle('asking', asking); el.classList.toggle('bloomed', ph === 'ask');
    if (ph !== 'grow' && st.tool) pick(st.tool);   // 꽃이 핀 뒤·씨앗을 기다리는 동안은 도구를 내려놓는다
    paintAsk(asking, ph === 'ask' && hidden && st.cele <= 0);
    if (ph === 'fetch') {
      const pct = fetchPct(M), SEGF = 10;
      meta.replaceChildren(
        h('div', { class: 'pl-m1' }, ic('clock'), 'seed ', h('b', { text: `fetching… ${pct}%` })),
        h('div', { class: 'pl-next' }, h('span', { class: 'lb' }, ic('arrowOut'), 'ETA ' + hm(M.seedAt)),
          h('span', { class: 'pl-nbar' }, ...Array.from({ length: SEGF }, (_, i) => h('s', { class: i < Math.round(pct / 10) ? 'on' : '' }))),
          h('span', { class: 'lf', text: leftText(M.seedAt - Date.now()) })));
    } else meta.replaceChildren(
      h('div', { class: 'pl-m1' }, ic('clock'), ...['uptime ', h('b', { text: M.age + 'd' }), ' · stage ', h('b', { text: M.stage + '/4' }), M.wilting ? h('span', { class: 'pl-wilt', text: ' · wilting' }) : ''].filter((x) => x !== '')),
      h('div', { class: 'pl-next' }, h('span', { class: 'lb' }, ic('arrowOut'), next ? `next ${M.stage + 1}/4` : 'bloom'),
        h('span', { class: 'pl-nbar' }, ...Array.from({ length: SEG }, (_, i) => h('s', { class: i < fill ? 'on' : '' }))),
        h('span', { class: 'lf', text: next ? (M.secret ? '' : `${next - M.age}d left`) : 'done' })));
    // 오늘: 사람마다 한 줄. 다 했으면 done, 아니면 남은 것(water·light·feed)을 배지로
    const row = (u, done, left) => h('div', { class: 'pl-tr' }, h('span', { class: `k u${u}${done ? ' on' : ''}`, text: u ? 'partner' : 'me' }),
      done ? h('span', { class: 'badge ok', text: 'done' }) : [h('span', { class: 'nd', text: 'needs' }), ...left.map((k) => h('span', { class: 'badge warn', text: k }))]);
    today.replaceChildren(h('span', { class: 'lb' }, ic('calendar'), doneMe && doneThem ? 'today · all 100% → growing' : 'today' ),
      row(0, doneMe, KINDS.filter((k) => mine(k) < HALF)), row(1, doneThem, KINDS.filter((k) => M.theirs[k] < HALF)));
    sum.textContent = M.fetching ? 'fetching seed…' : `stage ${M.stage}/4 · ${M.age}d${M.wilting ? ' · wilting' : ''}`;
    // 돌본 기록: 게임 채팅창처럼 (고딕, 최신이 맨 아래, me 파랑 · partner 노랑 태그, 둘 다 다 채우면 초록 시스템 줄)
    const rows = M.log.slice(0, 6).reverse().map((l) => h('div', { class: 'pc-ln' }, h('span', { class: 't', text: hm(l.ts) }), h('b', { class: 'u' + l.who, text: l.who ? 'partner' : 'me' }), h('span', { class: 'm', text: CHAT_WORD[l.k] || l.k }), h('span', { class: 'g', text: `+${l.n * 10}%` })));
    if (doneMe && doneThem) rows.push(h('div', { class: 'pc-ln sys', text: 'Both done today · growing' }));
    log.replaceChildren(...(rows.length ? rows : [h('div', { class: 'pl-empty', text: 'No care yet today' })]));
  }
  const ASKHIDE = 'svcmon.plant.askHide', BLOOMSEEN = 'svcmon.plant.bloomSeen', SEEDSEEN = 'svcmon.plant.seedSeen';
  // 새 식물 상자: 누가 Yes 했는지 (0 me 파랑 / 1 partner 노랑), 내 버튼은 Yes·Not yet 또는 Waiting…·Undo
  function paintAsk(show, chipOn) {
    ask.hidden = !show; chip.hidden = !chipOn;
    const me = !!M.yes?.me, them = !!M.yes?.them;
    if (chipOn) chip.replaceChildren('new seed?', them ? h('span', { class: 'y', text: ' · 1 yes' }) : '');
    if (!show) return;
    const pb = (label, cls, fn, dis) => h('button', { type: 'button', class: 'px' + (cls ? ' ' + cls : ''), disabled: !!dis, on: { click: fn } }, label);
    // 누가 Yes 했는지: 작은 네모(누르면 채워짐) + 이름 (0 me 파랑 / 1 partner 노랑)
    const who = (u, name, on, extra) => h('span', { class: `u${u}${on ? ' on' : ''}` }, h('i'), name + (on ? ' · yes' : extra || ''));
    ask.replaceChildren(
      h('div', { class: 'at', text: '새로운 식물을 키울까요?' }),
      h('div', { class: 'aw' }, who(0, 'me', me), who(1, 'partner', them, me ? ' · waiting' : '')),
      M.canWrite ? h('div', { class: 'ab' }, me ? [pb('Waiting…', '', null, true), pb('Undo', 't', () => onYes?.(M.n, false))]
        : [pb('Yes', '', () => { lsPut(ASKHIDE, 0); onYes?.(M.n, true); }), pb('Not yet', 't', () => { lsPut(ASKHIDE, M.n); paint(); })]) : null);
  }
  chip.addEventListener('click', () => { lsPut(ASKHIDE, 0); paint(); });
  // 처음 보는 꽃이면 축하(별 3초 + 로그 세 줄), 처음 보는 새 씨앗이면 [ OK ] 한 줄. 기기마다 한 번
  function moments() {
    if (M.stage >= 4 && !M.fetching && lsNum(BLOOMSEEN) < M.n) {
      lsPut(BLOOMSEEN, M.n); st.cele = 70;
      st.q = [`[ OK ] ${KIND_NAME(M.kind)} #${M.n} bloomed`, `[ OK ] ${M.age}d together 0+1`, '> plant a new seed?'];   // 그림 폭(26자) 안에
    } else if (!M.fetching && M.n > 1 && M.stage < 4 && lsNum(SEEDSEEN) < M.n) { lsPut(SEEDSEEN, M.n); st.q = [`[ OK ] seed planted #${M.n}`]; }
    if (!st.ok && st.q.length) st.ok = { s: st.q.shift(), n: reduceMotion() ? 99 : 0, life: 46 };
  }
  // 도구는 처음엔 아무것도 안 든 상태. 버튼(또는 1·2·3)을 누르면 들고, 같은 버튼을 다시 누르면 내려놓는다
  const pick = (t) => { st.tool = st.tool === t ? null : t; ops.forEach((o) => { const on = o.dataset.tool === st.tool; o.classList.toggle('on', on); o.setAttribute('aria-pressed', String(on)); }); hint.textContent = st.tool ? HINTS[st.tool] : HINT0; el.classList.toggle('tool', !!st.tool); };
  const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * cv.width, y: (e.clientY - r.top) / r.height * cv.height }; };
  const overPot = () => st.ptr && Math.abs(st.ptr.x - PX * S) < 34 && st.ptr.y < 30 * S;
  scene.addEventListener('pointerdown', (e) => { if (!M.canWrite || !st.tool || phase() !== 'grow' || e.target !== cv) return; e.preventDefault(); try { scene.setPointerCapture(e.pointerId); } catch { /* 없음 */ } st.ptr = pos(e); st.down = true; });
  scene.addEventListener('pointermove', (e) => { st.ptr = pos(e); });
  const up = () => {
    if (!st.down) return; st.down = false;
    const k = TOOL_KIND[st.tool], n = st.pend[k];
    if (n > 0) { st.ok = { s: `[ OK ] ${NAME[k]} ${Math.round((mine(k) + Math.min(HALF, M.theirs[k])) * 10)}%`, n: 0, life: 50 }; onCare(k, n); }
  };
  scene.addEventListener('pointerup', up); scene.addEventListener('pointercancel', up);
  scene.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !st.down) st.ptr = null; });
  const onKey = (e) => { if (!el.isConnected || phase() !== 'grow' || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return; const t = { 1: 'water', 2: 'sun', 3: 'feed' }[e.key]; if (t) pick(t); };
  document.addEventListener('keydown', onKey);
  const add = (k) => { if (mine(k) >= HALF) return; st.pend[k]++; st.glow = 16; st.pops.push({ s: '+10', x: (PX + 9) * S + Math.random() * 6, y: 29 * S, a: 1 }); paint(); };
  const timer = setInterval(() => {
    if (!cv.isConnected) return;
    st.tick++;
    const k = TOOL_KIND[st.tool];
    if (st.down && st.ptr) {
      if (st.tool === 'water') { for (let i = 0; i < 4; i++) st.drops.push({ x: st.ptr.x + 2, y: st.ptr.y + 2, vx: Math.random() * 3.4 - 1.7, v: 0.5 + Math.random() }); st.wet = 40; if (overPot() && st.tick % 3 === 0) add(k); }
      if (st.tool === 'feed') { if (st.tick % 3 === 0) st.drops.push({ x: st.ptr.x, y: st.ptr.y + 2, vx: 0, v: 1, c: T?.ok }); if (overPot() && st.tick % 6 === 0) add(k); }
    }
    if (st.tool === 'sun' && st.down && overPot() && st.ptr.y < plantTop()) { st.rays = Math.min(1, st.rays + 0.2); if (st.tick % 4 === 0) add(k); } else st.rays = Math.max(0, st.rays - 0.1);
    st.drops.forEach((d) => { d.y += d.v; d.v += 0.6; d.x += d.vx || 0; }); st.drops = st.drops.filter((d) => d.y < 30 * S);
    st.pops.forEach((t) => { t.y -= 1.4; t.a -= 0.04; }); st.pops = st.pops.filter((t) => t.a > 0);
    if (st.glow > 0) st.glow--; if (st.wet > 0) st.wet--;
    if (st.cele > 0 && --st.cele === 0) paint();   // 축하가 끝나면 새 식물 상자
    if (M.fetching && st.tick % 100 === 0) { if (Date.now() >= M.seedAt) onRefresh?.(); else paint(); }   // 씨앗: 5초마다 % · 남은 시간, 도착하면 다시 그린다
    if (st.ok) { st.ok.n += 1.5; if (--st.ok.life <= 0) { st.ok = null; if (st.q.length) st.ok = { s: st.q.shift(), n: reduceMotion() ? 99 : 0, life: 46 }; } }
    else if (amb.gap > 0) { if (--amb.gap === 0) { const L = ambientLines(M); amb.s = L[amb.i++ % L.length]; amb.n = 0; amb.hold = 70; } }
    else if (amb.s && amb.n < amb.s.length) amb.n += 0.5;
    else if (amb.s && --amb.hold <= 0) { amb.s = null; amb.gap = 30; }
    draw();
  }, 50);
  return {
    el,
    // 저장된 상태가 바뀌면 다시 그린다. 보내는 중인 칸(pend)은 저장값에 들어가면 지운다
    update(model) {
      for (const k of KINDS) if (model.mine[k] !== M.mine[k]) st.pend[k] = Math.max(0, st.pend[k] - Math.max(0, model.mine[k] - M.mine[k]));
      if (!st.down) for (const k of KINDS) if (model.mine[k] + st.pend[k] > HALF) st.pend[k] = Math.max(0, HALF - model.mine[k]);
      M = model; el.classList.toggle('ro', !M.canWrite); moments(); paint(); draw();
    },
    sent(k) { st.pend[k] = 0; },
    destroy() { clearInterval(timer); document.removeEventListener('keydown', onKey); },
  };
}

// 다 키운 화분(Garden 선반)용 작은 도트 그림: 데이지 + 줄기 + 화분. i 로 화분 색이 돌아가며 바뀐다. 식물은 움직이지 않는다
const POT_COL = [['#c9774a', '#b3623a'], ['#e8dcc6', '#d3c5a8'], ['#8d9bb0', '#76849a'], ['#9ccdb8', '#82b8a2'], ['#e8a0b4', '#d58a9f']];
export function potSvg(i, px = 4, growing = false, kind = 'daisy') {
  const [a, b] = POT_COL[i % POT_COL.length], NS = 'http://www.w3.org/2000/svg', g = [];
  const r = (x, y, w, hh, c) => g.push(`<rect x="${x}" y="${y}" width="${w}" height="${hh}" fill="${c}"/>`);
  if (growing) { r(7, 15, 1, 3, '#2fa36f'); r(5, 14, 2, 1, '#2fa36f'); r(8, 13, 2, 1, '#2fa36f'); }
  else {
    if (kind === 'cactus') CACTUS.forEach((row, y) => [...row].forEach((k, x) => { if (FCOL[k]) r(x + 2, y + 6, 1, 1, FCOL[k]); }));
    else {
      const hd = HEAD[kind] || DAISY, x0 = Math.floor((15 - hd[0].length) / 2), y0 = 13 - hd.length;
      hd.forEach((row, y) => [...row].forEach((k, x) => { if (FCOL[k]) r(x + x0, y + y0, 1, 1, FCOL[k]); }));
      for (let k = 0; k < 5; k++) r(7, 13 + k, 1, 1, '#2fa36f');
      r(5, 15, 2, 1, '#2fa36f'); r(8, 16, 2, 1, '#2fa36f');
    }
  }
  r(3, 18, 9, 2, a); r(3, 19, 9, 1, b); r(4, 20, 7, 2, a); r(5, 22, 5, 1, b);
  const t = document.createElement('template');
  t.innerHTML = `<svg xmlns="${NS}" viewBox="0 0 15 23" width="${15 * px}" height="${23 * px}" shape-rendering="crispEdges" aria-hidden="true">${g.join('')}</svg>`;   // 고정 문자열만 사용
  return t.content.firstChild;
}
