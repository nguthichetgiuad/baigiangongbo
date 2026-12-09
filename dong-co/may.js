/* =====================================================================
   BỘ MÁY BÀI GIẢNG TƯƠNG TÁC · dùng chung cho mọi bài trong thư viện
   Dữ liệu đầu vào (do trạm đóng gói sinh ra):
     window.BAI  nội dung bài: slides, loi (lời đọc), giong (file giọng)
     window.GV   giáo viên: ten, xh, anh
     window.LOP  lớp: ma, ten, hs [{ten, goi}], loi + giong cho câu gọi tên
     window.CFG  cấu hình: sheet (địa chỉ Google Apps Script), truong
   ===================================================================== */
(() => {
'use strict';
const BAI = window.BAI || { slides: [], loi: {}, giong: {} };
const GV = Object.assign({ ten: '', xh: 'cô', anh: '' }, window.GV || {});
const LOP = Object.assign({ ma: 'mau', ten: '', hs: [], loi: {}, giong: {} }, window.LOP || {});
const CFG = Object.assign({ sheet: '', truong: '' }, window.CFG || {});
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const MINUS = '−';
const fmt = n => String(Math.round(n * 1000) / 1000).replace('.', ',').replace('-', MINUS);
const kn = n => (n < 0 ? 'm' : '') + String(Math.abs(Math.round(n * 1000) / 1000)).replace('.', '_');
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

/* ---------- Công thức: $...$ -> KaTeX ---------- */
function texPrep(s) {
  return s.replace(/(\d),(?=\d)/g, '$1{,}').replace(/·/g, '\\cdot ').replace(/−/g, '-').replace(/′/g, "'");
}
function tex(s, display) {
  try { return window.katex.renderToString(texPrep(s), { throwOnError: false, strict: 'ignore', displayMode: !!display }); }
  catch (e) { return s; }
}
/* $$...$$: công thức riêng dòng (dựng trước, để không ghép nhầm cặp $), $...$: công thức trong dòng */
const tx = s => String(s == null ? '' : s).replace(/(?:<br\s*\/?>\s*)?\$\$([^$]+)\$\$(?:\s*<br\s*\/?>)?/g, (_, m) => tex(m, true)).replace(/\$([^$]+)\$/g, (_, m) => tex(m));
const fmtTex = n => String(Math.round(n * 1000) / 1000).replace('.', '{,}');
function coefTex(a) {
  if (a === 1) return '';
  if (a === -1) return '-';
  if (Math.abs(a) === 0.5) return (a < 0 ? '-' : '') + '\\frac{1}{2}';
  return fmtTex(a);
}
const fillA = (tpl, a) => tpl.replace(/\{a\}/g, coefTex(a)).replace(/\{so\}/g, fmtTex(a));

/* ---------- Biểu thức (để vẽ đồ thị, tính giá trị) ---------- */
const FUNCS = { sin: Math.sin, cos: Math.cos, tan: Math.tan, sqrt: Math.sqrt, abs: Math.abs, exp: Math.exp, ln: Math.log, log: Math.log10 };
function compile(src) {
  const s = String(src).replace(/\s+/g, '').replace(/−/g, '-');
  let i = 0;
  const pk = () => s[i];
  function primary() {
    if (pk() === '(') { i++; const v = add(); i++; return v; }
    if (/[0-9.]/.test(pk())) { const j = i; while (/[0-9.]/.test(s[i])) i++; const n = parseFloat(s.slice(j, i)); return () => n; }
    const m = /^[a-zA-Z_]+/.exec(s.slice(i));
    if (m) {
      i += m[0].length; const name = m[0];
      if (pk() === '(' && FUNCS[name]) { i++; const a = add(); i++; const F = FUNCS[name]; return v => F(a(v)); }
      if (name === 'pi') return () => Math.PI;
      if (name === 'e') return () => Math.E;
      return v => v[name];
    }
    throw new Error('Biểu thức không hợp lệ: ' + src);
  }
  function power() { const b = primary(); if (pk() === '^') { i++; const e = unary(); return v => Math.pow(b(v), e(v)); } return b; }
  function unary() { if (pk() === '-') { i++; const a = unary(); return v => -a(v); } if (pk() === '+') { i++; return unary(); } return power(); }
  function mul() { let a = unary(); while (pk() === '*' || pk() === '/') { const op = s[i++], b = unary(), a0 = a; a = op === '*' ? v => a0(v) * b(v) : v => a0(v) / b(v); } return a; }
  function add() { let a = mul(); while (pk() === '+' || pk() === '-') { const op = s[i++], b = mul(), a0 = a; a = op === '+' ? v => a0(v) + b(v) : v => a0(v) - b(v); } return a; }
  return add();
}
const fx = (src, extra = {}) => { const f = compile(src); return x => f(Object.assign({ x }, extra)); };

/* ---------- Cài đặt của người dùng trên máy này ---------- */
const settings = Object.assign({ voiceOn: true, autoRead: true, sfx: true, rate: 1, ttsVoice: '', phuDe: false, hsRieng: [], lopRieng: '', truongRieng: '' }, store.get('xhl.caidat', {}));
const save = () => store.set('xhl.caidat', settings);
/* Danh sách lớp, tên lớp, tên trường giáo viên tự nhập trong Cài đặt (dùng chung cho mọi bài trên máy này).
   Nếu khác danh sách đóng gói sẵn thì dùng danh sách tự nhập; lời gọi tên khi đó đọc bằng giọng trình duyệt. */
const parseHS = txt => String(txt || '').split(/\r?\n/).map(l => {
  const c = l.replace(/^\s*\d+\s*[.)\-:]?\s*/, '').split(/\t|;|,/).map(x => x.trim());
  const ten = (c[0] || '').replace(/\s+/g, ' ');
  if (!ten || /^(stt|họ và tên|họ tên|ho ten)$/i.test(ten)) return null;
  return { ten, goi: c[1] || ten.split(' ').pop() };
}).filter(Boolean);
if (Array.isArray(settings.hsRieng) && settings.hsRieng.length) {
  const giong = settings.hsRieng.length === LOP.hs.length && settings.hsRieng.every((h, i) => h.ten === LOP.hs[i].ten && h.goi === LOP.hs[i].goi);
  if (!giong) {
    LOP.hs = settings.hsRieng; LOP.giong = {}; LOP.loi = {}; LOP.ma = 'rieng-' + (settings.lopRieng || 'lop');
    LOP.hs.forEach((h, i) => { LOP.loi['hs.goi.' + i] = `Mời em ${h.ten} trả lời câu hỏi.`; LOP.loi['hs.sai.' + i] = `${h.goi} ơi, chưa đúng rồi.`; LOP.loi['hs.dung.' + i] = `Chính xác! ${h.goi} được cộng một điểm.`; });
  }
}
if (settings.lopRieng) LOP.ten = settings.lopRieng;
if (settings.truongRieng) CFG.truong = settings.truongRieng;

/* ---------- Khung trang ---------- */
document.title = (BAI.tieu_de_ngan || BAI.so_bai || 'Bài giảng') + (GV.ten ? ' · ' + GV.ten : '');
document.body.insertAdjacentHTML('afterbegin', `
<div id="viewport"><div id="stage">
  <canvas id="ink"></canvas>
  <div id="hud"><div id="resp" hidden><span>Đang trả lời: <span class="who"></span> · <span class="pts"></span></span><button id="resp-plus" title="Cộng 1 điểm">+1</button><button id="resp-x" title="Bỏ chọn">✕</button></div><button id="timer" hidden title="Bấm để tắt"></button><button id="tc-chip" hidden title="Bấm để giữ slide này / chạy tiếp"></button></div>
  <div id="caption" hidden></div>
  <div id="tutor" title="Chạm để nghe lại · Kéo để di chuyển · Bấm đúp để thu nhỏ"><div class="face" id="tutor-face"><img id="tutor-img" alt="" hidden><svg id="tutor-svg" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#E2EBF8"/><path d="M14 100c2-20 17-30 36-30s34 10 36 30z" fill="#1B57B0"/><path d="M42 66h16v10a8 8 0 0 1-16 0z" fill="#E9B98F"/><circle cx="50" cy="45" r="19" fill="#F1C9A5"/><path d="M30 47c-2-18 9-28 21-28 13 0 23 9 20 28-3-9-10-14-21-15-9 0-16 5-20 15z" fill="#2B2B33"/><circle cx="43" cy="47" r="1.8" fill="#2B2B33"/><circle cx="57" cy="47" r="1.8" fill="#2B2B33"/><path d="M44 55q6 4 12 0" stroke="#B8372A" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg></div><div class="tname" id="tutor-name"></div></div>
  <div id="picker" hidden><div class="panel"><div class="ptitle">Gọi học sinh trả lời</div><div class="reel" id="reel"><div class="reel-track" id="reel-track"></div><div class="reel-mark"></div></div><div id="pick-info"></div><div class="row" style="justify-content:center"><button class="btn" id="pick-spin">Quay</button><button class="btn ghost" id="pick-reset">Gọi lại từ đầu</button><button class="btn ghost" id="pick-close">Đóng</button></div></div></div>
</div></div>
<div id="notes" hidden></div>
<nav id="bar" aria-label="Điều khiển bài giảng">
  <button class="tb" id="b-prev" title="Slide trước (←)">‹ Trước</button><span id="count"></span><button class="tb" id="b-next" title="Slide sau (→, Space)">Sau ›</button>
  <span class="sep"></span>
  <button class="tb primary" id="b-call" title="Gọi học sinh (G)">Gọi học sinh</button>
  <button class="tb" id="b-listen" title="Nghe giảng slide này (L)">Nghe giảng</button>
  <button class="tb" id="b-voice">Giọng đọc</button>
  <button class="tb" id="b-auto">Tự đọc slide</button>
  <button class="tb" id="b-play" title="Tự chạy cả bài: giảng, chờ học sinh làm, tự sang slide (P)">▶ Tự chạy</button>
  <div class="pop-wrap"><button class="tb" id="b-timer">Đếm giờ</button><div class="pop" id="timer-menu" hidden><button class="tb" data-sec="30">30 giây</button><button class="tb" data-sec="60">1 phút</button><button class="tb" data-sec="120">2 phút</button><button class="tb" data-sec="180">3 phút</button><button class="tb" data-sec="300">5 phút</button><button class="tb" data-sec="0">Tắt</button></div></div>
  <button class="tb" id="b-pen" aria-pressed="false" title="Bút vẽ (B)">Bút vẽ</button>
  <button class="tb" id="b-clear" title="Xóa nét vẽ (C)">Xóa nét</button>
  <button class="tb" id="b-notes" aria-pressed="false" title="Ghi chú giáo viên (N)">Ghi chú GV</button>
  <button class="tb" id="b-settings">Cài đặt</button>
  <button class="tb" id="b-full" title="Toàn màn hình (F)">Toàn màn hình</button>
</nav>
<div id="settings" class="modal" hidden role="dialog" aria-labelledby="set-title"><div class="sheet">
  <div class="sheet-head"><h3 id="set-title">Cài đặt</h3><button class="tb primary" id="set-close">Đóng</button></div>
  <div class="sheet-body">
    <label class="chk2"><input type="checkbox" id="set-voice-on"> Bật giọng đọc</label>
    <label class="chk2"><input type="checkbox" id="set-auto"> Tự đọc lời giảng khi chuyển slide</label>
    <label class="chk2"><input type="checkbox" id="set-sfx"> Âm báo khi trả lời đúng/sai</label>
    <label class="chk2"><input type="checkbox" id="set-cap"> Hiện phụ đề lời giảng</label>
    <label class="fld">Tên trường (hiện trên bìa)<input type="text" id="set-truong" style="font:15px var(--f-ui);padding:7px 9px;border:1px solid var(--line);border-radius:6px"></label>
    <label class="fld">Tên lớp<input type="text" id="set-lop" placeholder="9A2" style="font:15px var(--f-ui);padding:7px 9px;border:1px solid var(--line);border-radius:6px"></label>
    <label class="fld">Danh sách học sinh (để gọi tên)<textarea id="set-hs" rows="8" spellcheck="false" placeholder="Mỗi dòng một em, theo thứ tự sổ điểm danh. Dán từ Excel được.&#10;Muốn gọi bằng tên khác: Trần Thị Bích Ngọc, Bích Ngọc" style="font:14px var(--f-ui);padding:7px 9px;border:1px solid var(--line);border-radius:6px;resize:vertical"></textarea></label>
    <p class="muted" style="margin:0">Danh sách lưu trên máy này, dùng chung cho mọi bài giảng. Nếu gói bài đã có giọng gọi tên của thầy cô thì giữ nguyên danh sách đó để gọi tên bằng giọng thầy cô.</p>
    <label class="fld">Tốc độ đọc <input type="range" id="set-rate" min="0.8" max="1.25" step="0.05"></label>
    <label class="fld">Giọng trình duyệt dự phòng (khi thiếu file giọng)<select id="set-tts"></select></label>
    <p class="muted" id="set-info"></p>
    <button class="tb" id="set-score-reset">Xóa điểm cộng của lớp trên máy này</button>
  </div></div></div>`);
const stage = $('#stage'), vp = $('#viewport');

/* ---------- Âm thanh dùng chung ---------- */
let _ac = null;
const getAC = () => {
  if (!_ac) { try { _ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { _ac = null; } }
  if (_ac && _ac.state === 'suspended') { try { _ac.resume(); } catch (e) {} }
  return _ac;
};
['pointerdown', 'keydown'].forEach(t => document.addEventListener(t, () => getAC(), { capture: true, passive: true }));
/* Nhạc mở màn tổng hợp bằng Web Audio — mỗi bản (a, dich, t0) phát vào nút dich từ thời điểm t0, trả về độ dài (giây) */
const NHAC = (() => {
  const F = n => 440 * Math.pow(2, (n - 69) / 12);                    // số MIDI -> Hz
  function nhieu(a, giay) { const b = a.createBuffer(1, Math.floor(a.sampleRate * giay), a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  function env(g, t, vol, at, dur, rel) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + at); g.gain.setValueAtTime(vol, t + Math.max(at, dur - rel)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  // Kèn đồng: 2 sóng răng cưa lệch nhẹ, lọc thấp mở nhanh rồi khép dần
  function ken(a, d, n, t, dur, vol = .16) {
    const g = a.createGain(), lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.5;
    lp.frequency.setValueAtTime(500, t); lp.frequency.exponentialRampToValueAtTime(3800, t + .06); lp.frequency.exponentialRampToValueAtTime(1800, t + dur);
    lp.connect(g); g.connect(d); env(g, t, vol, .025, dur, .12);
    [-6, 6].forEach(ct => { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = F(n); o.detune.value = ct; o.connect(lp); o.start(t); o.stop(t + dur + .05); });
  }
  // Mộc cầm: sin + bồi âm 4x, 10x tắt nhanh
  function moc(a, d, n, t, vol = .3, dur = .5) {
    [[1, 1, dur], [4, .25, .08], [10, .06, .03]].forEach(([k, v, du]) => {
      const o = a.createOscillator(), g = a.createGain(); o.frequency.value = F(n) * k; o.connect(g); g.connect(d);
      g.gain.setValueAtTime(vol * v, t); g.gain.exponentialRampToValueAtTime(.0001, t + du); o.start(t); o.stop(t + du + .02);
    });
  }
  // Chuông lấp lánh: sin + bồi âm không hòa âm
  function chuong(a, d, n, t, vol = .12, dur = 1.2) {
    [[1, 1], [2.76, .35], [5.4, .12]].forEach(([k, v]) => {
      const o = a.createOscillator(), g = a.createGain(); o.frequency.value = F(n) * k; o.connect(g); g.connect(d);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol * v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur / Math.sqrt(k)); o.start(t); o.stop(t + dur + .02);
    });
  }
  function bass(a, d, n, t, dur, vol = .28) { const o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; o.frequency.value = F(n); o.connect(g); g.connect(d); env(g, t, vol, .01, dur, .08); o.start(t); o.stop(t + dur + .02); }
  function trong(a, d, t, vol = .9) { const o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(45, t + .14); o.connect(g); g.connect(d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .3); o.start(t); o.stop(t + .32); }
  function nhieuLoc(a, d, t, loai, f, q, vol, du, nb) { const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); s.buffer = nb; fl.type = loai; fl.frequency.value = f; fl.Q.value = q; s.connect(fl); fl.connect(g); g.connect(d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + du); s.start(t); s.stop(t + du + .02); }
  const voNhip = (a, d, t, nb) => [0, .011, .022].forEach((x, i) => nhieuLoc(a, d, t + x, 'bandpass', 1300, 1.2, i === 2 ? .5 : .35, i === 2 ? .13 : .02, nb));
  const hat = (a, d, t, nb, v = .12) => nhieuLoc(a, d, t, 'highpass', 8000, .7, v, .045, nb);
  const xoe = (a, d, t, nb, v = .35, du = 2.2) => nhieuLoc(a, d, t, 'highpass', 5200, .5, v, du, nb);   // chũm chọe
  function vut(a, d, t, du, nb) {                                       // tiếng "vút" dâng lên
    const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); s.buffer = nb; fl.type = 'bandpass'; fl.Q.value = 2.5;
    fl.frequency.setValueAtTime(400, t); fl.frequency.exponentialRampToValueAtTime(6000, t + du); s.connect(fl); fl.connect(g); g.connect(d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + du * .9); g.gain.exponentialRampToValueAtTime(.0001, t + du + .05); s.start(t); s.stop(t + du + .1);
  }
  return {
    /* 1. Kèn chào: "ta-ta-ta-TAAA", nhịp kèn dâng, rồi hợp âm lớn + chũm chọe */
    ken(a, d, t0) {
      const nb = nhieu(a, 2.5), b = .16;
      [[67, 0, b * .8], [67, b, b * .8], [67, 2 * b, b * .8], [72, 3 * b, b * 3.5]].forEach(([n, x, du]) => { ken(a, d, n, t0 + x, du); ken(a, d, n - 5, t0 + x, du, .1); });
      trong(a, d, t0 + 3 * b);
      const t1 = t0 + 7 * b;
      [[72, 0], [76, b * .5], [79, b], [84, b * 1.5]].forEach(([n, x]) => ken(a, d, n, t1 + x, .3, .13));
      const t2 = t1 + 2.2 * b;
      [60, 64, 67, 72, 76, 79].forEach(n => ken(a, d, n, t2, 2.2, .09)); bass(a, d, 48, t2, 2.0, .3);
      trong(a, d, t2); xoe(a, d, t2, nb);
      [84, 88, 91, 96].forEach((n, i) => chuong(a, d, n, t2 + .25 + i * .07, .06, 1));
      return t2 + 2.3 - t0;
    },
    /* 2. Nhạc vui: 2 ô nhịp mộc cầm + trống nhảy + vỗ nhịp, kết bằng hợp âm */
    vui(a, d, t0) {
      const nb = nhieu(a, 2.5), b = 60 / 132;
      const giai = [[72, 0], [76, .5], [79, 1], [76, 1.5], [81, 2], [79, 2.5], [76, 3], [79, 3.5],
                    [77, 4], [81, 4.5], [84, 5], [81, 5.5], [79, 6], [83, 6.5], [86, 7]];
      giai.forEach(([n, x]) => { moc(a, d, n, t0 + x * b, .3); moc(a, d, n - 12, t0 + x * b, .12); });
      [[48, 0], [55, 1], [57, 2], [55, 3], [53, 4], [57, 5], [55, 6], [43, 7]].forEach(([n, x]) => bass(a, d, n, t0 + x * b, b * .85));
      for (let k = 0; k < 8; k++) { trong(a, d, t0 + k * b, .7); hat(a, d, t0 + (k + .5) * b, nb); if (k % 2) voNhip(a, d, t0 + k * b, nb); }
      const t2 = t0 + 8 * b;
      [72, 76, 79, 84].forEach(n => moc(a, d, n, t2, .25, 1.2)); [60, 64, 67].forEach(n => ken(a, d, n, t2, 1.4, .07));
      bass(a, d, 48, t2, 1.3); trong(a, d, t2); xoe(a, d, t2, nb, .25, 1.6);
      return 8 * b + 1.6;
    },
    /* 3. Lấp lánh + "ta-da!": chuỗi chuông dâng kèm tiếng vút, rồi hai hợp âm ta–da */
    taDa(a, d, t0) {
      const nb = nhieu(a, 2.5), ds = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96, 98];
      let t = t0; ds.forEach((n, i) => { chuong(a, d, n, t, .1, .9); t += .09 * Math.pow(.96, i); });
      vut(a, d, t0 + .1, 1.0, nb);
      const t1 = t0 + 1.25;
      [67, 71, 74, 79].forEach(n => ken(a, d, n, t1, .2, .1)); trong(a, d, t1, .6); hat(a, d, t1, nb, .2);
      const t2 = t1 + .28;
      [60, 64, 67, 72, 76, 79].forEach(n => ken(a, d, n, t2, 2.4, .09)); bass(a, d, 48, t2, 2.2, .3);
      trong(a, d, t2); xoe(a, d, t2, nb, .3, 2.4);
      [84, 88, 91, 96].forEach((n, i) => chuong(a, d, n, t2 + .3 + i * .12, .07, 1.2));
      return t2 + 2.5 - t0;
    }
  };
})();
const SFX = (() => {
  function tone(f, d, t = 0, type = 'sine', vol = .16, force = false) {
    if (!settings.sfx && !force) return;
    const a = getAC(); if (!a) return;
    try {
      const o = a.createOscillator(), g = a.createGain(), s = a.currentTime + t;
      o.type = type; o.frequency.value = f; o.connect(g); g.connect(a.destination);
      g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(.001, s + d); o.start(s); o.stop(s + d + .02);
    } catch (e) {}
  }
  return {
    good() { tone(660, .14); tone(880, .22, .11); tone(1175, .3, .22); },
    bad() { tone(196, .32, 0, 'square', .06); tone(165, .35, .14, 'square', .06); },
    tick() { tone(1400, .025, 0, 'square', .03); },
    ding() { tone(988, .45, 0, 'sine', .18); tone(1319, .6, .12, 'sine', .14); },
    alarm() { [0, .35, .7].forEach(t => tone(880, .3, t, 'sine', .25, true)); },
    /* Nhạc mở màn (thay tiếng vỗ tay): ten = 'ken' | 'vui' | 'taDa'; bỏ trống thì chọn ngẫu nhiên, không lặp bản vừa phát */
    moMan(ten) {
      const a = getAC(); if (!a) return 0;
      try {
        const ds = ['ken', 'vui', 'taDa'];
        if (!ds.includes(ten)) { const k = ds.filter(x => x !== SFX._truoc); ten = k[(Math.random() * k.length) | 0]; }
        SFX._truoc = ten;
        const nen = a.createDynamicsCompressor(); nen.threshold.value = -14; nen.ratio.value = 3; nen.attack.value = .003; nen.release.value = .2;
        const tong = a.createGain(); tong.gain.value = .5; tong.connect(nen); nen.connect(a.destination);
        return NHAC[ten](a, tong, a.currentTime + .05);
      } catch (e) { return 0; }
    }
  };
})();

/* ---------- Giọng đọc: mỗi câu nói là một danh sách mã câu ---------- */
const tutor = $('#tutor'), face = $('#tutor-face'), cap = $('#caption');
const loiCua = k => (LOP.loi && LOP.loi[k]) || (BAI.loi && BAI.loi[k]) || '';
const fileCua = k => (LOP.giong && LOP.giong[k]) || (BAI.giong && BAI.giong[k]) || '';
const Voice = (() => {
  const synth = window.speechSynthesis || null;
  let voices = [], token = 0, tag = null, node = null, last = null, meter = null;
  const keep = [], bufCache = new Map();
  function load() {
    try { voices = synth ? synth.getVoices().filter(v => /^vi/i.test(v.lang)) : []; } catch (e) { voices = []; }
    const sel = $('#set-tts');
    sel.innerHTML = voices.length ? voices.map(v => `<option value="${v.name}">${v.name}</option>`).join('') : '<option value="">(Máy này chưa có giọng tiếng Việt)</option>';
    const p = pick(); if (p) sel.value = p.name;
  }
  function pick() {
    return voices.find(v => v.name === settings.ttsVoice) || voices.find(v => /HoaiMy|Natural|Online/i.test(v.name)) || voices.find(v => /Google/i.test(v.name)) || voices[0] || null;
  }
  if (synth) { load(); try { synth.addEventListener('voiceschanged', load); } catch (e) {} }
  const talking = on => { tutor.classList.toggle('talking', on); if (!on) face.style.transform = ''; };
  const showCap = t => { if (!settings.phuDe) { cap.hidden = true; return; } cap.textContent = t; cap.hidden = false; };
  function stop() {
    token++;
    try { synth && synth.cancel(); } catch (e) {}
    if (node) { try { node.onended = null; node.stop(); } catch (e) {} node = null; }
    if (tag) { try { tag.pause(); } catch (e) {} tag = null; }
    cancelAnimationFrame(meter); talking(false); cap.hidden = true;
  }
  /* Ảnh giáo viên "nhún" theo âm lượng giọng nói */
  function animate(analyser) {
    const data = new Uint8Array(analyser.fftSize);
    const loop = () => {
      analyser.getByteTimeDomainData(data);
      let s = 0; for (let i = 0; i < data.length; i += 4) { const d = (data[i] - 128) / 128; s += d * d; }
      const lv = Math.min(1, Math.sqrt(s / (data.length / 4)) * 4);
      if (!reduce) face.style.transform = `scale(${1 + lv * .06}) translateY(${-lv * 3}px)`;
      meter = requestAnimationFrame(loop);
    };
    loop();
  }
  function speakTTS(text, my) {
    return new Promise(res => {
      const v = pick();
      const parts = (text.match(/[^.!?]+[.!?]*/g) || [text]).map(s => s.trim()).filter(Boolean);
      if (!synth || !v || !settings.voiceOn) { showCap(text); setTimeout(res, Math.min(9000, 1400 + text.length * 50)); return; }
      let i = 0;
      const next = () => {
        if (my !== token || i >= parts.length) { res(); return; }
        const p = parts[i++]; showCap(p);
        const u = new SpeechSynthesisUtterance(p); u.voice = v; u.lang = v.lang; u.rate = settings.rate || 1;
        u.onend = next; u.onerror = next; keep.push(u); if (keep.length > 20) keep.shift();
        try { synth.speak(u); } catch (e) { res(); }
      };
      next();
    });
  }
  async function playWeb(src, text, my) {
    const a = getAC(); if (!a) throw new Error('no audio');
    let buf = bufCache.get(src);
    if (!buf) { const r = await fetch(src); if (!r.ok) throw new Error('fetch'); buf = await a.decodeAudioData(await r.arrayBuffer()); bufCache.set(src, buf); }
    if (my !== token) return;
    showCap(text);
    await new Promise(res => {
      const n = a.createBufferSource(); n.buffer = buf;
      try { n.playbackRate.value = settings.rate || 1; } catch (e) {}
      const an = a.createAnalyser(); an.fftSize = 512; n.connect(an); an.connect(a.destination);
      node = n; animate(an);
      n.onended = () => { if (node === n) node = null; cancelAnimationFrame(meter); res(); };
      n.start();
    });
  }
  function playTag(src, text, my) {
    return new Promise(res => {
      const el = new Audio(src); el.preload = 'auto';
      try { el.playbackRate = settings.rate || 1; } catch (e) {}
      tag = el; showCap(text);
      let done = false;
      try {
        const a = getAC();
        if (a && location.protocol !== 'file:') { const srcN = a.createMediaElementSource(el), an = a.createAnalyser(); an.fftSize = 512; srcN.connect(an); an.connect(a.destination); animate(an); }
      } catch (e) {}
      el.onended = () => { if (!done) { done = true; tag = null; cancelAnimationFrame(meter); res(); } };
      const fail = () => { if (!done) { done = true; tag = null; speakTTS(text, my).then(res); } };
      el.onerror = fail;
      const p = el.play(); if (p && p.catch) p.catch(fail);
    });
  }
  /* Trên file:// dùng thẻ <audio> (không fetch được); qua mạng dùng Web Audio (khung xem web có thể chặn <audio>) */
  const play = (src, text, my) => location.protocol === 'file:' ? playTag(src, text, my) : playWeb(src, text, my).catch(() => my === token ? playTag(src, text, my) : null);
  async function say(keys) {
    const list = (Array.isArray(keys) ? keys : [keys]).filter(Boolean);
    if (!list.length) return;
    stop(); const my = ++token; last = list; talking(true);
    for (const k of list) {
      if (my !== token) return;
      const text = loiCua(k); if (!text) { console.warn('Thiếu lời đọc:', k); continue; }
      const f = settings.voiceOn ? fileCua(k) : '';
      try { if (f) await play(f, text, my); else await speakTTS(text, my); } catch (e) {}
    }
    if (my === token) { talking(false); cap.hidden = true; }
  }
  return { say, stop, load, replay() { if (last) say(last); } };
})();
const say = k => Voice.say(k);

/* ---------- Giáo viên ảo ---------- */
$('#tutor-name').textContent = GV.ten || 'Giáo viên';
if (GV.anh) { const im = $('#tutor-img'); im.src = GV.anh; im.hidden = false; $('#tutor-svg').style.display = 'none'; }
(() => {
  let sx = 0, sy = 0, ox = 0, oy = 0, moved = false, down = false, lastTap = 0;
  tutor.addEventListener('pointerdown', e => {
    down = true; moved = false; sx = e.clientX; sy = e.clientY;
    const r = tutor.getBoundingClientRect(), s = stage.getBoundingClientRect(); ox = r.left - s.left; oy = r.top - s.top;
    try { tutor.setPointerCapture(e.pointerId); } catch (_) {}
  });
  tutor.addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
    if (moved && !document.body.classList.contains('narrow')) {
      const s = stage.getBoundingClientRect(), r = tutor.getBoundingClientRect();
      tutor.style.left = Math.max(0, Math.min(s.width - r.width, ox + dx)) + 'px';
      tutor.style.top = Math.max(0, Math.min(s.height - r.height, oy + dy)) + 'px';
      tutor.style.right = 'auto'; tutor.style.bottom = 'auto';
    }
  });
  tutor.addEventListener('pointerup', () => {
    if (!down) return; down = false; if (moved) return;
    const now = Date.now();
    if (now - lastTap < 320) { tutor.classList.toggle('small'); lastTap = 0; return; }
    lastTap = now; setTimeout(() => { if (lastTap === now) Voice.replay(); }, 330);
  });
})();

/* ---------- Lớp học: người trả lời, điểm cộng ---------- */
const DIEM_KEY = 'xhl.diem.' + (LOP.ma || 'mau');
const diem = store.get(DIEM_KEY, {});
const Roster = {
  cur: -1,
  set(i) { this.cur = i; this.ui(); },
  clear() { this.cur = -1; this.ui(); },
  name() { return this.cur >= 0 && LOP.hs[this.cur] ? LOP.hs[this.cur].ten : ''; },
  award(ok) {
    if (this.cur < 0 || !ok) return false;
    const n = this.name(); diem[n] = (diem[n] || 0) + 1; store.set(DIEM_KEY, diem); this.ui(); return true;
  },
  ui() {
    const el = $('#resp'), n = this.name(); el.hidden = !n;
    if (n) { $('.who', el).textContent = n; $('.pts', el).textContent = (diem[n] || 0) + ' điểm'; }
  }
};
$('#resp-plus').onclick = () => { if (Roster.award(true)) SFX.good(); };
$('#resp-x').onclick = () => Roster.clear();
const leadWrong = () => Roster.cur >= 0 ? 'hs.sai.' + Roster.cur : 'chung.chua-dung';
const leadRight = aw => Roster.cur >= 0 && aw ? 'hs.dung.' + Roster.cur : 'chung.chinh-xac';

/* ---------- Ghi kết quả về Google Sheet (gửi bù khi có mạng) ---------- */
const HANG_KEY = 'xhl.hang-cho';
const Log = (() => {
  let q = store.get(HANG_KEY, []), busy = false;
  function flush() {
    if (!CFG.sheet || busy || !q.length || !navigator.onLine) return;
    busy = true;
    const batch = q.slice(0, 40);
    fetch(CFG.sheet, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ rows: batch }) })
      .then(() => { q = q.slice(batch.length); store.set(HANG_KEY, q); })
      .catch(() => {})
      .finally(() => { busy = false; if (q.length) setTimeout(flush, 1500); });
  }
  window.addEventListener('online', flush);
  setInterval(flush, 30000);
  return {
    ghi(slideId, cau, traLoi, dung, maLoi, lan) {
      if (!CFG.sheet) return;
      q.push({ thoi_gian: new Date().toISOString(), truong: CFG.truong, giao_vien: GV.ten, lop: LOP.ten, bai: BAI.ma,
        slide: slideId, cau, hoc_sinh: Roster.name() || 'Cả lớp', tra_loi: String(traLoi), dung: !!dung, ma_loi: maLoi || '', lan: lan || 1 });
      if (q.length > 2000) q = q.slice(-2000);
      store.set(HANG_KEY, q); flush();
    }
  };
})();

/* ---------- Vẽ hệ trục, đồ thị ---------- */
function plot(cv, o) {
  const r = cv.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height);
  if (w < 4 || h < 4) return null;
  const dpr = window.devicePixelRatio || 1;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const { xmin, xmax } = o, sx = w / (xmax - xmin);
  let ymin, ymax;
  if (o.ymax != null && o.ymin != null) { ymin = o.ymin; ymax = o.ymax; }
  else { const span = h / sx; if (o.ymin != null) { ymin = o.ymin; ymax = ymin + span; } else if (o.ytop != null) { ymax = o.ytop; ymin = ymax - span; } else { ymin = (o.yc || 0) - span / 2; ymax = ymin + span; } }
  const sy = h / (ymax - ymin), X = x => (x - xmin) * sx, Y = y => h - (y - ymin) * sy;
  const base = parseFloat(getComputedStyle(stage).fontSize) || 16, fs = Math.max(11, Math.round(base * .95));
  const ink = css('--ink'), muted = css('--muted'), fUi = css('--f-ui'), gx = o.gx || 1, gy = o.gy || 1;
  c.fillStyle = css('--card'); c.fillRect(0, 0, w, h);
  if (o.half) {
    c.strokeStyle = css('--grid'); c.globalAlpha = .55; c.lineWidth = 1; c.beginPath();
    for (let x = Math.ceil(xmin * 2) / 2; x <= xmax; x += .5) { const p = Math.round(X(x)) + .5; c.moveTo(p, 0); c.lineTo(p, h); }
    for (let y = Math.ceil(ymin * 2) / 2; y <= ymax; y += .5) { const p = Math.round(Y(y)) + .5; c.moveTo(0, p); c.lineTo(w, p); }
    c.stroke(); c.globalAlpha = 1;
  }
  c.strokeStyle = css('--line'); c.lineWidth = 1; c.beginPath();
  for (let x = Math.ceil(xmin / gx) * gx; x <= xmax; x += gx) { const p = Math.round(X(x)) + .5; c.moveTo(p, 0); c.lineTo(p, h); }
  for (let y = Math.ceil(ymin / gy) * gy; y <= ymax; y += gy) { const p = Math.round(Y(y)) + .5; c.moveTo(0, p); c.lineTo(w, p); }
  c.globalAlpha = o.half ? 1 : .6; c.stroke(); c.globalAlpha = 1;
  c.strokeStyle = ink; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, Y(0)); c.lineTo(w, Y(0)); c.moveTo(X(0), h); c.lineTo(X(0), 0); c.stroke();
  c.fillStyle = ink; const ah = fs * .55;
  c.beginPath(); c.moveTo(w, Y(0)); c.lineTo(w - ah * 1.4, Y(0) - ah * .6); c.lineTo(w - ah * 1.4, Y(0) + ah * .6); c.fill();
  c.beginPath(); c.moveTo(X(0), 0); c.lineTo(X(0) - ah * .6, ah * 1.4); c.lineTo(X(0) + ah * .6, ah * 1.4); c.fill();
  c.font = `italic ${fs + 3}px KaTeX_Math, "Times New Roman", serif`; c.textBaseline = 'top';
  c.textAlign = 'right'; c.fillText(o.xl || 'x', w - 4, Y(0) + 6); c.textAlign = 'left'; c.fillText(o.yl || 'y', X(0) + 8, 2);
  if (!o.noLabels) {
    c.font = `${fs}px ${fUi}`; c.fillStyle = muted;
    const lx = o.lx || (sx * gx >= fs * 2.2 ? gx : gx * 2), ly = o.ly || (sy * gy >= fs * 1.5 ? gy : gy * 2);
    c.textAlign = 'center'; c.textBaseline = 'top';
    for (let x = Math.ceil(xmin / lx) * lx; x < xmax - .4 * gx; x += lx) if (Math.abs(x) > 1e-9 && X(x) > fs) c.fillText(fmt(x), X(x), Y(0) + 4);
    c.textAlign = 'right'; c.textBaseline = 'middle';
    for (let y = Math.ceil(ymin / ly) * ly; y < ymax - .4 * gy; y += ly) if (Math.abs(y) > 1e-9 && Y(y) < h - fs * .6 && Y(y) > fs) c.fillText(fmt(y), X(0) - 6, Y(y));
    c.textBaseline = 'top'; c.fillText('O', X(0) - 6, Y(0) + 4);
  }
  (o.segs || []).forEach(s => { c.save(); c.strokeStyle = s.color || muted; c.lineWidth = s.width || 1.8; c.setLineDash(s.dash || [6, 5]); c.beginPath(); c.moveTo(X(s.x1), Y(s.y1)); c.lineTo(X(s.x2), Y(s.y2)); c.stroke(); c.restore(); });
  (o.curves || []).forEach(cu => {
    const a0 = cu.from != null ? cu.from : xmin, a1 = cu.to != null ? cu.to : xmax;
    c.save(); c.strokeStyle = cu.color; c.lineWidth = cu.width || 3; c.lineJoin = 'round'; c.lineCap = 'round'; c.globalAlpha = cu.alpha || 1;
    c.beginPath(); let on = false;
    for (let px = X(a0); px <= X(a1) + .01; px += 1.5) {
      const yv = cu.f(xmin + px / sx), py = Y(yv);
      if (!isFinite(yv) || py < -h || py > 2 * h) { on = false; continue; }
      if (!on) { c.moveTo(px, py); on = true; } else c.lineTo(px, py);
    }
    c.stroke();
    if (cu.label) { c.globalAlpha = 1; c.font = `600 ${fs}px ${fUi}`; c.fillStyle = cu.color; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(cu.label, Math.min(w - fs * 4, X(cu.labelX) + 6), Math.max(fs, Math.min(h - fs, Y(cu.f(cu.labelX))))); }
    c.restore();
  });
  if (o.after) o.after(c, X, Y, { w, h, fs, sx, sy });
  (o.pts || []).forEach(p => {
    const px = X(p.x), py = Y(p.y);
    c.fillStyle = p.color || css('--blue'); c.beginPath(); c.arc(px, py, p.r || Math.max(4, fs * .34), 0, Math.PI * 2); c.fill();
    c.strokeStyle = css('--card'); c.lineWidth = 2; c.stroke();
    if (p.label) { c.font = `600 ${fs}px ${fUi}`; c.fillStyle = p.color || ink; c.textAlign = p.align || 'left'; c.textBaseline = 'bottom'; c.fillText(p.label, px + (p.align === 'right' ? -8 : 8), py - 6); }
  });
  return { X, Y, ix: px => xmin + px / sx, iy: py => ymin + (h - py) / sy, w, h, fs };
}

/* ---------- Câu hỏi dùng chung: trắc nghiệm, đúng/sai, trả lời ngắn ---------- */
function fbBox(el, cls, title, html) { el.className = 'qfb ' + cls; el.innerHTML = `<b class="t">${title}</b>${tx(html)}`; el.hidden = false; }
const solHTML = steps => '<ol>' + steps.map(s => `<li>${tx(s)}</li>`).join('') + '</ol>';

function mcq(host, P, q, sid, extra = {}) {
  host.classList.add('qz');
  host.innerHTML = `<div class="opts ${q.cot === 1 ? 'c1' : ''}">${q.phuong_an.map((o, i) => `<button class="opt" data-i="${i}"><b>${'ABCD'[i]}.</b><span>${tx(o.t)}</span></button>`).join('')}</div>
    <div class="qfb" hidden></div>
    <div class="row qctl"><button class="btn ghost" data-call>Gọi học sinh</button>${q.loi_giai ? '<button class="btn ghost" data-act="sol">Xem lời giải</button>' : ''}<button class="btn ghost" data-act="reset">Làm lại</button></div>`;
  const fb = $('.qfb', host); let tries = 0, done = false;
  host.__lo = () => {  // tự chạy hết giờ: hiện đáp án đúng + lời giải
    if (done) return [];
    done = true; const i = q.phuong_an.findIndex(o => o.dung), K = 'ABCD'[i];
    $$('.opt', host).forEach(x => { if (+x.dataset.i === i) x.classList.add('right'); else x.disabled = true; });
    extra.onSolved?.();
    if (q.loi_giai) { fbBox(fb, 'sol', `Đáp án đúng: ${K} · Lời giải`, solHTML(q.loi_giai)); return [P + '.giai']; }
    fbBox(fb, 'sol', `Đáp án đúng: ${K}`, q.phuong_an[i].giai_thich || ''); return [P + '.' + K];
  };
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.act === 'reset') { tries = 0; done = false; fb.hidden = true; $$('.opt', host).forEach(x => { x.classList.remove('right', 'wrong'); x.disabled = false; }); Voice.stop(); extra.onReset?.(); return; }
    if (b.dataset.act === 'sol') {
      done = true; $$('.opt', host).forEach(x => { if (q.phuong_an[+x.dataset.i].dung) x.classList.add('right'); });
      fbBox(fb, 'sol', 'Lời giải', solHTML(q.loi_giai)); extra.onSolved?.(); say([P + '.giai']); return;
    }
    if (!b.classList.contains('opt') || done || b.disabled) return;
    const i = +b.dataset.i, o = q.phuong_an[i], K = 'ABCD'[i]; tries++;
    Log.ghi(sid, P, K, o.dung, o.dung ? '' : P + '.' + K, tries);
    if (o.dung) {
      done = true; b.classList.add('right'); SFX.good(); const aw = Roster.award(tries === 1);
      fbBox(fb, 'ok', `Chính xác: ${K}`, o.giai_thich || ''); extra.onSolved?.();
      say([leadRight(aw), P + '.' + K]);
    } else {
      b.classList.add('wrong'); b.disabled = true; SFX.bad();
      fbBox(fb, 'no', `Chưa đúng: phương án ${K}`, o.giai_thich || ''); say([leadWrong(), P + '.' + K]);
    }
  });
}

function dungSai(host, P, q, sid) {
  host.classList.add('qz');
  const L = 'abcdefgh';
  host.innerHTML = `<div class="ds">${q.y.map((r, i) => `<div class="ds-row" data-i="${i}"><p>${L[i]}) ${tx(r.t)}</p><div class="tf"><button data-v="D" aria-label="Đúng">Đ</button><button data-v="S" aria-label="Sai">S</button></div><div class="why" hidden></div></div>`).join('')}</div>
    <div class="qfb" hidden></div>
    <div class="row qctl"><button class="btn" data-act="check">Kiểm tra</button><button class="btn ghost" data-call>Gọi học sinh</button><button class="btn ghost" data-act="reset">Làm lại</button></div>`;
  const pick = {}, fb = $('.qfb', host); let checked = false;
  host.__lo = () => {  // tự chạy hết giờ: tô đáp án đúng từng ý + hiện giải thích
    const doc = [];
    q.y.forEach((r, i) => {
      const row = $(`.ds-row[data-i="${i}"]`, host), daDung = checked && (pick[i] === 'D') === !!r.dung;
      if (!daDung) doc.push(P + '.' + i);
      row.classList.remove('no'); row.classList.add('ok');
      $$('.tf button', row).forEach(x => x.classList.toggle('sel', x.dataset.v === (r.dung ? 'D' : 'S')));
      const gt = r.giai_thich || '', coSan = /^\s*(Đúng|Sai)\b/i.test(gt);  // giải thích đã mở đầu bằng Đúng/Sai thì không lặp lại
      const w = $('.why', row); w.innerHTML = (coSan ? '' : `<b>${r.dung ? 'Đúng' : 'Sai'}.</b> `) + tx(gt); w.hidden = false;
    });
    if (!doc.length) return [];
    checked = true; fbBox(fb, 'sol', 'Đáp án', q.y.map((r, i) => `${L[i]}) ${r.dung ? 'Đúng' : 'Sai'}`).join(' · '));
    return doc;
  };
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.v && !checked) { const row = b.closest('.ds-row'); $$('.tf button', row).forEach(x => x.classList.toggle('sel', x === b)); pick[row.dataset.i] = b.dataset.v; return; }
    if (b.dataset.act === 'reset') { checked = false; fb.hidden = true; Object.keys(pick).forEach(k => delete pick[k]); $$('.ds-row', host).forEach(r => { r.classList.remove('ok', 'no'); $('.why', r).hidden = true; $$('.tf button', r).forEach(x => x.classList.remove('sel')); }); Voice.stop(); return; }
    if (b.dataset.act !== 'check') return;
    if (Object.keys(pick).length < q.y.length) { fbBox(fb, 'no', 'Chưa chọn đủ', `Hãy chọn Đ hoặc S cho cả ${q.y.length} ý.`); say([P + '.chon-du']); return; }
    checked = true; let right = 0; const sai = [];
    q.y.forEach((r, i) => {
      const row = $(`.ds-row[data-i="${i}"]`, host), ok = (pick[i] === 'D') === !!r.dung;
      row.classList.toggle('ok', ok); row.classList.toggle('no', !ok);
      const w = $('.why', row); w.innerHTML = (ok ? '✓ ' : '✗ ') + tx(r.giai_thich || ''); w.hidden = ok;
      if (ok) right++; else sai.push(P + '.' + i);
    });
    Log.ghi(sid, P, q.y.map((_, i) => pick[i]).join(''), right === q.y.length, sai.join(' '), 1);
    if (right === q.y.length) { SFX.good(); const aw = Roster.award(true); fbBox(fb, 'ok', `Chính xác cả ${q.y.length} ý!`, q.y.map((r, i) => `${L[i]}) ${r.dung ? 'Đúng' : 'Sai'}`).join(' · ')); say([leadRight(aw), P + '.het']); }
    else { SFX.bad(); fbBox(fb, 'no', `Đúng ${right}/${q.y.length} ý`, 'Xem giải thích dưới các ý tô đỏ.'); say([leadWrong(), P + '.dung-' + right, ...sai]); }
  });
}

function traLoiNgan(host, P, q, sid, opt = {}) {
  host.classList.add('qz');
  host.innerHTML = `<div class="short"><span class="slab">${tx(q.nhan || 'Đáp án:')}</span><input type="text" inputmode="decimal" autocomplete="off" aria-label="Đáp án"><span class="slab">${q.don_vi || ''}</span>
    <button class="btn" data-act="check">Kiểm tra</button>${opt.compact ? '' : '<button class="btn ghost" data-call>Gọi học sinh</button>'}<button class="btn ghost" data-act="sol">${q.loi_giai ? 'Xem lời giải' : 'Xem đáp án'}</button></div>
    <div class="qfb" hidden></div>`;
  const inp = $('input', host), fb = $('.qfb', host); let tries = 0, xong = false;
  const hienDapAn = () => { xong = true; inp.value = fmt(q.dap_an); inp.className = 'ok'; fbBox(fb, 'sol', q.loi_giai ? `Đáp án: ${fmt(q.dap_an)} · Lời giải` : 'Đáp án', q.loi_giai ? solHTML(q.loi_giai) : (q.dung || '')); return [q.loi_giai ? P + '.giai' : P + '.dung']; };
  host.__lo = () => (xong ? [] : hienDapAn());  // tự chạy hết giờ
  const check = () => {
    const raw = inp.value.trim(); if (!raw) { inp.focus(); return; }
    const v = parseFloat(raw.replace(',', '.').replace(MINUS, '-').replace(/[^\d.\-]/g, ''));
    if (isNaN(v)) { fbBox(fb, 'no', 'Chưa đọc được số', 'Hãy nhập một số, ví dụ 2 hoặc 7,28.'); return; }
    tries++;
    if (Math.abs(v - q.dap_an) <= (q.sai_so || 1e-9)) {
      inp.className = 'ok'; xong = true; SFX.good(); const aw = Roster.award(tries === 1);
      fbBox(fb, 'ok', 'Chính xác!', q.dung || ''); say([leadRight(aw), P + '.dung']);
      Log.ghi(sid, P, raw, true, '', tries);
    } else {
      inp.className = 'no'; SFX.bad();
      const j = (q.chan_doan || []).findIndex(d => Math.abs(d.gia_tri - v) < 1e-6);
      const g = j >= 0 ? q.chan_doan[j].giai_thich : q.goi_y, key = j >= 0 ? `${P}.sai${j}` : `${P}.goi-y`;
      fbBox(fb, 'no', `Chưa đúng: ${fmt(v)}`, g || ''); say([leadWrong(), key]);
      Log.ghi(sid, P, raw, false, key, tries);
    }
  };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
  inp.addEventListener('input', () => { inp.className = ''; });
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.act === 'check') check();
    if (b.dataset.act === 'sol') say(hienDapAn());
  });
}
function cauHoi(host, P, q, sid, extra) {
  if (q.loai === 'dung-sai') dungSai(host, P, q, sid);
  else if (q.loai === 'tra-loi-ngan') traLoiNgan(host, P, q, sid, extra || {});
  else mcq(host, P, q, sid, extra || {});
}

/* Câu hỏi khám phá nhỏ (chọn nhanh, có giọng nói) */
function miniQ(box, sid, list) {
  box.innerHTML = list.map((q, qi) => `<div class="mq" data-q="${qi}"><span>${tx(q.t)}</span>${q.lua_chon.map((o, i) => `<button class="chip" data-i="${i}">${tx(o.t)}</button>`).join('')}</div>`).join('');
  box.onclick = e => {
    const b = e.target.closest('.chip'); if (!b) return;
    const row = b.closest('.mq'), qi = +row.dataset.q, i = +b.dataset.i, o = list[qi].lua_chon[i];
    Log.ghi(sid, `${sid}.k${qi}`, i, o.dung, o.dung ? '' : `${sid}.k${qi}.${i}`, 1);
    if (o.dung) { $$('.chip', row).forEach(x => x.classList.remove('wrong')); b.classList.add('right'); SFX.good(); const aw = Roster.award(true); say([leadRight(aw), `${sid}.k${qi}.${i}`]); }
    else { b.classList.add('wrong'); SFX.bad(); say([leadWrong(), `${sid}.k${qi}.${i}`]); }
  };
}

window.__MAY = { parseHS, $, $$, tx, tex, fmt, fmtTex, coefTex, fillA, kn, fx, compile, plot, css, shuffle, say, Voice, SFX, Roster, Log, mcq, dungSai, traLoiNgan, cauHoi, miniQ, leadRight, leadWrong, fbBox, solHTML, BAI, GV, LOP, CFG, settings, stage, reduce };
})();
