/* =====================================================================
   CÁC MẪU SLIDE + ĐIỀU HƯỚNG · dùng chung cho mọi bài
   Mỗi mẫu: W[loai](slide, phần tử) -> { enter, draw, leave }
   ===================================================================== */
(() => {
'use strict';
const M = window.__MAY;
const { parseHS, CFG, $, $$, tx, tex, fmt, fmtTex, coefTex, fillA, kn, fx, plot, css, shuffle, say, Voice, SFX, Roster, Log, cauHoi, miniQ, leadRight, leadWrong, BAI, GV, LOP, settings, stage, reduce } = M;
const HD = { 1: 'Hoạt động 1 · Mở đầu', 2: 'Hoạt động 2 · Hình thành kiến thức', 3: 'Hoạt động 3 · Luyện tập', 4: 'Hoạt động 4 · Vận dụng', 5: 'Tổng kết' };
const gonChu = t => String(t || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
const actLabel = sl => tx(sl.nhan || HD[sl.hd] || '') + (sl.muc && !sl.nhan && gonChu(sl.muc) !== gonChu(sl.tieu_de) ? `<span class="muc">› ${tx(sl.muc)}</span>` : '');  // nhãn mục SGK
const head = (sl, h2 = true) => `<div class="act">${actLabel(sl)}</div>` + (h2 && sl.tieu_de ? `<h2>${tx(sl.tieu_de)}</h2>` : '');
const ps = arr => (arr || []).map(t => `<p>${tx(t)}</p>`).join('');
const W = {};

/* ---------- Hình minh họa theo nội dung bài (nền màn hình chào, bìa khi bài không có đồ thị) ----------
   kieu: "khong-gian" | "ham-mu-log" | "ham-dao-ham" | "ham-gioi-han" | "ham-bac-hai" | "ham-so" | "xac-suat" | "thong-ke"
         | "day-so" | "luong-giac" | "hinh-phang" | "tai-chinh" | "dai-so". cheDo: "nen" (nền tối) | "bia" (khung sáng). */
function minhHoa(kieu, cheDo) {
  const nen = cheDo === 'nen';
  const N = nen ? 'rgba(255,255,255,.22)' : '#1B57B0', V = nen ? 'rgba(255,190,60,.62)' : '#E0A100', D = nen ? 'rgba(255,120,110,.55)' : '#D9483B';
  const w = nen ? 3 : 4, mo = nen ? 'rgba(255,255,255,.07)' : 'rgba(27,87,176,.08)';
  const net = (x, y, c, dw = w, ext = '') => `stroke="${c}" stroke-width="${dw}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${ext}`;
  const duong = (pts, c, dw, ext) => `<polyline points="${pts.map((p) => p.join(',')).join(' ')}" ${net(0, 0, c, dw, ext)}/>`;
  const truc = (ox, oy, w1, h1) => `<g ${net(0, 0, N, w * .8)}><line x1="${ox - w1}" y1="${oy}" x2="${ox + w1}" y2="${oy}"/><line x1="${ox}" y1="${oy + h1}" x2="${ox}" y2="${oy - h1}"/></g>`
    + Array.from({ length: 9 }, (_, i) => `<line x1="${ox - w1 + i * w1 / 4}" y1="${oy - h1}" x2="${ox - w1 + i * w1 / 4}" y2="${oy + h1}" stroke="${mo}" stroke-width="2"/>`).join('');
  const ham = (f, ox, oy, sx, sy, x0, x1, c, dw = w * 1.3) => duong(Array.from({ length: 121 }, (_, i) => { const x = x0 + (x1 - x0) * i / 120; const y = f(x); return [ox + x * sx, oy - y * sy]; })
    .filter(([, y]) => y > -50 && y < 950), c, dw);
  const cham = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const khoi = (x, y, s, c) => { // hình hộp nét đứt cạnh khuất
    const d = s * .45;
    return `<g ${net(0, 0, c)}><rect x="${x}" y="${y}" width="${s}" height="${s * .8}"/><polyline points="${x},${y} ${x + d},${y - d} ${x + s + d},${y - d} ${x + s + d},${y + s * .8 - d} ${x + s},${y + s * .8}"/><line x1="${x + s}" y1="${y}" x2="${x + s + d}" y2="${y - d}"/>
      <polyline points="${x},${y + s * .8} ${x + d},${y + s * .8 - d} ${x + s + d},${y + s * .8 - d}" stroke-dasharray="14 12"/><line x1="${x + d}" y1="${y - d}" x2="${x + d}" y2="${y + s * .8 - d}" stroke-dasharray="14 12"/></g>`;
  };
  const xx = (x, y, s, c, so) => { // mặt xúc xắc
    const p = { 1: [[.5, .5]], 2: [[.28, .28], [.72, .72]], 3: [[.25, .25], [.5, .5], [.75, .75]], 4: [[.28, .28], [.72, .28], [.28, .72], [.72, .72]], 5: [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]], 6: [[.28, .22], [.72, .22], [.28, .5], [.72, .5], [.28, .78], [.72, .78]] }[so];
    return `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s * .16}" ${net(0, 0, c)}/>${p.map(([a, b]) => cham(x + a * s, y + b * s, s * .07, c)).join('')}`;
  };
  const chu = (t, x, y, co, c, xoay = 0) => `<text x="${x}" y="${y}" font-size="${co}" fill="${c}" font-family="Cambria Math, Cambria, Times New Roman, serif" font-style="italic" transform="rotate(${xoay} ${x} ${y})">${t}</text>`;
  let g = '';
  switch (kieu) {
    case 'khong-gian':
      g = khoi(140, 300, 300, N) + khoi(1180, 180, 240, V)
        + `<polygon points="560,700 1010,700 1110,600 660,600" ${net(0, 0, D)} fill="${mo}"/><polygon points="560,560 1010,560 1110,460 660,460" ${net(0, 0, N)}/>`
        + `<g ${net(0, 0, V)}><polygon points="1250,780 1460,780 1520,700 1310,700" /><line x1="1250" y1="780" x2="1385" y2="520"/><line x1="1460" y1="780" x2="1385" y2="520"/><line x1="1520" y1="700" x2="1385" y2="520"/><line x1="1310" y1="700" x2="1385" y2="520" stroke-dasharray="14 12"/></g>`
        + `<line x1="160" y1="760" x2="520" y2="640" ${net(0, 0, N, w, 'stroke-dasharray="4 14"')}/>`;
      break;
    case 'ham-mu-log':
      g = truc(800, 560, 640, 330) + ham((x) => 2 ** x, 800, 560, 110, 55, -6, 2.9, V) + ham((x) => Math.log2(x), 800, 560, 110, 55, 0.02, 6, D)
        + ham((x) => x, 800, 560, 110, 55, -4.5, 4.5, N, w, ) + chu('y = 2ˣ', 980, 170, 64, V) + chu('y = log₂x', 1240, 470, 56, D);
      break;
    case 'ham-dao-ham':
      // y = x³/3 − x và tiếp tuyến thật tại x = 1,5 (hệ số góc f'(1,5) = 1,25)
      g = truc(800, 470, 640, 330) + ham((x) => x ** 3 / 3 - x, 800, 470, 150, 120, -2.7, 2.7, V)
        + ham((x) => (1.5 ** 3 / 3 - 1.5) + 1.25 * (x - 1.5), 800, 470, 150, 120, 0, 3.4, D, w * 1.1)
        + cham(800 + 1.5 * 150, 470 - (1.5 ** 3 / 3 - 1.5) * 120, 13, D) + chu("f'(x)", 1260, 210, 70, N) + chu('Δy / Δx', 180, 200, 56, N);
      break;
    case 'ham-gioi-han':
      g = truc(800, 560, 640, 330) + ham((x) => 1 / x, 800, 560, 120, 110, 0.32, 5.5, V) + ham((x) => 1 / x, 800, 560, 120, 110, -5.5, -0.32, V)
        + chu('lim', 1180, 230, 80, N) + chu('x → ∞', 1170, 290, 40, N) + `<line x1="1300" y1="560" x2="1420" y2="560" ${net(0, 0, D, w * 1.4)}/>` + cham(1420, 560, 12, D);
      break;
    case 'ham-bac-hai':
      g = truc(800, 640, 640, 300) + ham((x) => x * x / 2 - 2, 800, 640, 120, 85, -4.6, 4.6, V) + cham(800 - 2 * 120, 640, 13, D) + cham(800 + 2 * 120, 640, 13, D) + chu('y = ax²', 1150, 210, 66, N);
      break;
    case 'ham-so':
      g = truc(800, 470, 640, 330) + ham((x) => x ** 3 / 3 - x, 800, 470, 150, 120, -2.8, 2.8, V) + ham((x) => Math.sin(x) * 1.2 - 1.6, 800, 470, 120, 100, -5.5, 5.5, N) + chu('y = f(x)', 1150, 200, 64, D);
      break;
    case 'xac-suat':
      g = xx(170, 230, 210, V, 5) + xx(420, 380, 170, N, 3) + xx(1250, 520, 190, N, 6)
        + `<g ${net(0, 0, N)}><line x1="760" y1="300" x2="960" y2="200"/><line x1="760" y1="300" x2="960" y2="400"/><line x1="960" y1="200" x2="1130" y2="150"/><line x1="960" y1="200" x2="1130" y2="250"/><line x1="960" y1="400" x2="1130" y2="350"/><line x1="960" y1="400" x2="1130" y2="450"/></g>`
        + [[760, 300], [960, 200], [960, 400], [1130, 150], [1130, 250], [1130, 350], [1130, 450]].map(([x, y]) => cham(x, y, 11, V)).join('')
        + `<circle cx="1360" cy="250" r="95" ${net(0, 0, D)}/>` + chu('P(A)', 1300, 270, 58, D);
      break;
    case 'thong-ke': {
      const h = [120, 210, 330, 420, 360, 250, 150, 90];
      g = h.map((v, i) => `<rect x="${330 + i * 120}" y="${760 - v}" width="112" height="${v}" ${net(0, 0, i === 3 ? V : N)} fill="${i === 3 ? mo : 'none'}"/>`).join('')
        + duong(h.map((v, i) => [386 + i * 120, 760 - v]), D, w * 1.1) + h.map((v, i) => cham(386 + i * 120, 760 - v, 10, D)).join('')
        + `<line x1="300" y1="760" x2="1340" y2="760" ${net(0, 0, N)}/>` + chu('x̄', 1380, 300, 90, V);
      break;
    }
    case 'day-so':
      g = Array.from({ length: 14 }, (_, n) => cham(180 + n * 95, 520 - 300 * (n % 2 ? -1 : 1) / (n + 1), 13, n % 2 ? D : V)).join('')
        + `<line x1="150" y1="520" x2="1500" y2="520" ${net(0, 0, N, w, 'stroke-dasharray="6 14"')}/>` + chu('uₙ → L', 1150, 230, 70, N)
        + Array.from({ length: 6 }, (_, i) => `<rect x="${220 + i * 70}" y="${800 - (i + 1) * 40}" width="62" height="${(i + 1) * 40}" ${net(0, 0, N)}/>`).join('');
      break;
    case 'luong-giac':
      g = `<circle cx="380" cy="450" r="250" ${net(0, 0, N)}/><line x1="100" y1="450" x2="660" y2="450" ${net(0, 0, N)}/><line x1="380" y1="170" x2="380" y2="730" ${net(0, 0, N)}/>`
        + `<line x1="380" y1="450" x2="${380 + 250 * Math.cos(.9)}" y2="${450 - 250 * Math.sin(.9)}" ${net(0, 0, V, w * 1.3)}/>` + cham(380 + 250 * Math.cos(.9), 450 - 250 * Math.sin(.9), 13, V)
        + ham((x) => Math.sin(x), 760, 450, 110, 200, 0, 7.5, D) + chu('sin x', 1250, 250, 64, D);
      break;
    case 'hinh-phang':
      g = `<circle cx="470" cy="450" r="270" ${net(0, 0, N)}/><polygon points="${[200, 1.6, 4.4].map((a, i) => i ? `${470 + 270 * Math.cos(a)},${450 - 270 * Math.sin(a)}` : '').filter(Boolean).join(' ')} ${470 + 270},450" ${net(0, 0, V)}/>`
        + `<polygon points="1000,760 1500,760 1000,330" ${net(0, 0, D)}/><rect x="1000" y="720" width="40" height="40" ${net(0, 0, D)}/>` + chu('a² + b² = c²', 1080, 260, 54, N);
      break;
    case 'tai-chinh':
      g = [150, 200, 265, 345, 450, 585].map((v, i) => `<rect x="${330 + i * 150}" y="${790 - v}" width="110" height="${v}" ${net(0, 0, i === 5 ? V : N)}/>`).join('')
        + ham((x) => 1.3 ** x, 330, 790, 150, 95, 0, 6.6, D) + chu('A = P(1 + r)ⁿ', 980, 190, 60, V)
        + [[200, 300], [250, 220], [180, 150]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="60" ry="22" ${net(0, 0, V)}/>`).join('');
      break;
    default:
      g = [['x² + 2x + 1', 160, 230, 70, -6], ['√a · √b', 1180, 200, 64, 5], ['a + b = c', 220, 720, 60, 4], ['π', 1380, 720, 120, 0], ['∑', 640, 160, 110, 0], ['(a − b)²', 980, 760, 62, -4]]
        .map(([t, x, y, c, r], i) => chu(t, x, y, c, i % 2 ? V : N, r)).join('');
  }
  return `<svg class="minh-hoa" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${g}</svg>`;
}

/* ---------- Bìa ---------- */
// tên bài dài thì thu chữ tiêu đề bìa lại cho gọn (tên ngắn như "Bài 19 / Lôgarit" giữ cỡ lớn)
const coBia = t => { const n = Math.max(0, ...String(t || '').split(/<br\s*\/?>/i).map(x => x.replace(/\$[^$]*\$/g, 'xxxx').replace(/<[^>]+>/g, '').trim().length)); return n > 32 ? ' class="dai2"' : n > 20 ? ' class="dai"' : ''; };
W['bia'] = (sl, el) => {
  el.classList.add('bia');
  if (!sl.do_thi && BAI.minh_hoa) {  // bài không có đồ thị riêng: bìa dùng hình minh họa theo nội dung thay cho parabol mặc định
    el.innerHTML = `<div class="cover"><div class="cover-l">
      <div class="act">${tx(sl.nhan || [BAI.mon && BAI.lop ? `${BAI.mon} ${BAI.lop}` : '', BAI.chuong].filter(Boolean).join(' · '))}</div>
      <h1${coBia(sl.tieu_de || BAI.tieu_de)}>${tx(sl.tieu_de || BAI.tieu_de)}</h1>
      <div class="sub">${tx(sl.phu_de || [BAI.so_bai, BAI.bo_sach].filter(Boolean).join(' · '))}</div>
      <div class="row"><button class="btn" data-start>Bắt đầu bài học</button></div>
      <div class="keys"><kbd>→</kbd> <kbd>Space</kbd> slide sau · <kbd>←</kbd> slide trước · <kbd>G</kbd> gọi học sinh · <kbd>L</kbd> nghe giảng<br><kbd>B</kbd> bút vẽ · <kbd>C</kbd> xóa nét · <kbd>N</kbd> ghi chú · <kbd>F</kbd> toàn màn hình</div>
    </div><div class="cover-r"><div class="plotbox minh-hoa-bia">${minhHoa(BAI.minh_hoa, 'bia')}</div></div></div>`;
    $('[data-start]', el).onclick = () => narrate();
    return {};
  }
  const d = sl.do_thi || { ham: 'x^2/2', xmin: -4.2, xmax: 4.2, ymin: -1.2, diem: [-2, -1, 0, 1, 2] };
  const phu = [CFG.truong, LOP.ten && `Lớp ${LOP.ten}`].filter(Boolean).join(' · ');
  const gvLine = '';  // trường, lớp, giáo viên hiển thị ở màn hình chào
  el.innerHTML = `<div class="cover"><div class="cover-l">
    <div class="act">${tx(sl.nhan || [BAI.mon && BAI.lop ? `${BAI.mon} ${BAI.lop}` : '', BAI.chuong].filter(Boolean).join(' · '))}</div>
    <h1${coBia(sl.tieu_de || BAI.tieu_de)}>${tx(sl.tieu_de || BAI.tieu_de)}</h1>
    <div class="sub">${tx(sl.phu_de || [BAI.so_bai, BAI.bo_sach].filter(Boolean).join(' · '))}</div>
    ${gvLine}
    <div class="row"><button class="btn" data-start>Bắt đầu bài học</button></div>
    <div class="keys"><kbd>→</kbd> <kbd>Space</kbd> slide sau · <kbd>←</kbd> slide trước · <kbd>G</kbd> gọi học sinh · <kbd>L</kbd> nghe giảng<br><kbd>B</kbd> bút vẽ · <kbd>C</kbd> xóa nét · <kbd>N</kbd> ghi chú · <kbd>F</kbd> toàn màn hình</div>
  </div><div class="cover-r"><div class="plotbox"><canvas></canvas></div></div></div>`;
  $('[data-start]', el).onclick = () => narrate();
  const f = fx(d.ham), draw = () => plot($('canvas', el), { xmin: d.xmin, xmax: d.xmax, ymin: d.ymin, ymax: d.ymax, curves: [{ f, color: css('--blue'), width: 4 }], pts: (d.diem || []).map(x => ({ x, y: f(x), color: css('--gold') })) });
  return { enter: draw, draw };
};

/* ---------- Nội dung (khối chữ, hộp kiến thức, máy tính, thẻ đồ thị) ---------- */
function khoi(b, sid, posts) {
  if (b.p != null) return `<p>${tx(b.p)}</p>`;
  if (b.nho != null) return `<p class="small">${tx(b.nho)}</p>`;
  if (b.nhan != null) return `<p class="lab">${tx(b.nhan)}</p>`;
  if (b.hop != null) return `<div class="box key"><p>${tx(b.hop)}</p></div>`;
  if (b.ds) return `<ul class="ds">${b.ds.map(t => `<li>${tx(t)}</li>`).join('')}</ul>`;
  if (b.hop_ds) { const h = Array.isArray(b.hop_ds) ? { ds: b.hop_ds } : b.hop_ds; return `<div class="box stack">${h.nhan ? `<p class="lab">${tx(h.nhan)}</p>` : ''}<ul class="ds">${(h.ds || []).map(t => `<li>${tx(t)}</li>`).join('')}</ul></div>`; }
  if (b.the_do_thi) {
    const d = b.the_do_thi, id = 'td' + Math.random().toString(36).slice(2, 8), am = d.mau === 'do';
    posts.push(() => { const f = fx(d.ham); return () => plot(document.getElementById(id), { xmin: d.xmin ?? -2.6, xmax: d.xmax ?? 2.6, ymin: d.ymin, ytop: d.ytop, noLabels: true, curves: [{ f, color: css(am ? '--red' : '--blue'), width: 3.5 }], pts: [{ x: 0, y: f(0), color: css(am ? '--red' : '--blue') }] }); });
    return `<div class="box ${am ? 'neg' : 'pos'}" style="display:flex;gap:1em;flex:1"><div class="plotbox" style="flex:0 0 42%"><canvas id="${id}"></canvas></div><div class="stack" style="justify-content:center">${d.dong.map((t, i) => `<p${i === 0 ? ` style="color:var(${am ? '--red' : '--blue'});font-weight:700"` : ''}>${tx(t)}</p>`).join('')}</div></div>`;
  }
  if (b.may_tinh_ax2) {
    const m = b.may_tinh_ax2, id = 'mt' + Math.random().toString(36).slice(2, 8);
    posts.push(() => {
      const root = document.getElementById(id); let a = m.a0 ?? m.cac_a[0], x = m.x0 ?? -2;
      const render = () => {
        $$('[data-a]', root).forEach(c => c.classList.toggle('sel', +c.dataset.a === a));
        $('.xval', root).textContent = fmt(x);
        const A = Math.abs(a) === .5 ? (a < 0 ? '-' : '') + '\\frac{1}{2}' : fmtTex(a), X = x < 0 ? `(${fmtTex(x)})` : fmtTex(x);
        $('.calc-out', root).innerHTML = tex(`f(${fmtTex(x)}) = ${A}\\cdot ${X}^2 = ${A}\\cdot ${fmtTex(x * x)} = \\mathbf{${fmtTex(a * x * x)}}`);
      };
      root.onclick = e => {
        const c = e.target.closest('[data-a]'); if (c) { a = +c.dataset.a; render(); }
        if (e.target.closest('[data-dx]')) { x = Math.max(m.xmin ?? -4, Math.min(m.xmax ?? 4, x + +e.target.closest('[data-dx]').dataset.dx)); render(); }
      };
      render(); return null;
    });
    return `<div class="box stack" id="${id}"><p class="lab">Máy tính giá trị</p>
      <div class="row">${m.cac_a.map(v => `<button class="chip" data-a="${v}">${tex('a = ' + (Math.abs(v) === .5 ? (v < 0 ? '-' : '') + '\\frac{1}{2}' : fmtTex(v)))}</button>`).join('')}</div>
      <div class="row"><span style="font-size:1.8em">${tex('x =')}</span><button class="btn ghost sm" data-dx="-1" aria-label="Giảm x">−</button><span class="xval"></span><button class="btn ghost sm" data-dx="1" aria-label="Tăng x">+</button></div>
      <div class="calc-out"></div>${m.goi_y ? `<p class="small">${tx(m.goi_y)}</p>` : ''}</div>`;
  }
  return '';
}
W['noi-dung'] = (sl, el) => {
  const posts = [];
  const top = (sl.dau || []).map(b => khoi(b, sl.id, posts)).join('');
  let body = '';
  if (sl.cot) body = `<div class="cols" style="${sl.ti_le ? `grid-template-columns:${sl.ti_le}` : ''}">${sl.cot.map(c => `<div class="stack">${c.map(b => khoi(b, sl.id, posts)).join('')}</div>`).join('')}</div>`;
  if (sl.khoi) body += `<div class="stack">${sl.khoi.map(b => khoi(b, sl.id, posts)).join('')}</div>`;  // có cả cột: khối nằm dưới hai cột
  el.innerHTML = head(sl) + top + body;
  const draws = posts.map(p => p()).filter(Boolean);
  const draw = () => draws.forEach(d => d());
  return { enter: draw, draw };
};

/* ---------- Mô phỏng vật rơi (mở đầu) ---------- */
W['mo-phong-roi'] = (sl, el) => {
  const H = sl.cao || 80, K = sl.k || 5, T = Math.sqrt(H / K), preds = sl.du_doan || [];
  el.innerHTML = head(sl, false) + `<div class="cols" style="grid-template-columns:1.05fr 1fr">
    <div class="drop-area"><div class="drop"><div class="ruler"></div><div class="tower-wrap"><div class="tower"></div><div class="ball"></div><div class="ground"></div></div></div><div class="plotbox"><canvas></canvas></div></div>
    <div class="stack"><h2>${tx(sl.tieu_de)}</h2>${ps(sl.de)}${sl.cau_hoi ? `<p class="q">${tx(sl.cau_hoi)}</p>` : ''}
      <div class="row pred">${preds.map(v => `<button class="chip" data-v="${v}">${fmt(v)} m</button>`).join('')}</div>
      <div class="tbl-wrap"><table class="vals"><tr><th>${tex('t')} (giây)</th>${[1, 2, 3, 4].map(t => `<td>${t}</td>`).join('')}</tr><tr><th>${tex('s')} (mét)</th>${[1, 2, 3, 4].map(t => `<td data-t="${t}" class="${t === 1 ? 'shown' : ''}">${t === 1 ? fmt(K) : '?'}</td>`).join('')}</tr></table></div>
      <div class="live"></div>
      <div class="row"><button class="btn" data-go>Thả bóng</button><button class="btn ghost" data-reset>Làm lại</button></div>
      <p class="q concl" hidden>${tx(sl.ket_luan || '')}</p></div></div>`;
  const ball = $('.ball', el), live = $('.live', el), cells = $$('[data-t]', el), concl = $('.concl', el), btn = $('[data-go]', el), ruler = $('.ruler', el), cv = $('canvas', el);
  for (let m = 0; m <= H; m += H / 4) { const d = document.createElement('div'); d.className = 'tick'; d.style.top = (m / H * 100) + '%'; d.textContent = fmt(m) + ' m'; ruler.appendChild(d); }
  let raf = 0, tNow = 0, pred = null;
  $$('.pred .chip', el).forEach(c => c.onclick = () => { $$('.pred .chip', el).forEach(x => x.classList.toggle('sel', x === c)); pred = +c.dataset.v; });
  const draw = () => plot(cv, { xmin: -.5, xmax: T + .7, ymin: -H * .11, ymax: H * 1.15, gx: 1, gy: H / 8, ly: H / 4, xl: 't', yl: 's',
    curves: tNow > 0 ? [{ f: x => K * x * x, from: 0, to: tNow, color: css('--red'), width: 3.5 }] : [],
    pts: [1, 2, 3, 4].filter(t => t <= tNow + 1e-6 && t <= T + 1e-6).map(t => ({ x: t, y: K * t * t, color: css('--gold'), label: fmt(K * t * t) + ' m', align: 'right' })) });
  function set(t) {
    tNow = t; const s = Math.min(H, K * t * t);
    ball.style.top = (s / H * 100) + '%';
    live.innerHTML = `${tex('t')} = ${fmt(Math.round(t * 10) / 10)} giây · ${tex('s')} = ${fmt(Math.round(s * 10) / 10)} m`;
    cells.forEach(c => { const tt = +c.dataset.t; if (t >= tt - 1e-6) { c.textContent = fmt(K * tt * tt); c.classList.add('shown'); } });
    draw();
  }
  function reset() { cancelAnimationFrame(raf); cells.forEach(c => { if (c.dataset.t !== '1') { c.textContent = '?'; c.classList.remove('shown'); } }); concl.hidden = true; btn.disabled = false; set(0); }
  btn.onclick = () => {
    reset(); btn.disabled = true; Voice.stop();
    const t0 = performance.now();
    const step = now => { const t = Math.min(T, (now - t0) / 1000); set(t); if (t < T) raf = requestAnimationFrame(step); else { concl.hidden = false; btn.disabled = false; Log.ghi(sl.id, 'du-doan', pred ?? '', pred === K * 4, '', 1); say([`${sl.id}.du-doan.${pred ?? 'x'}`, `${sl.id}.ket`]); } };
    raf = requestAnimationFrame(step);
  };
  $('[data-reset]', el).onclick = reset;
  reset();
  return { enter: draw, draw, leave() { if (btn.disabled) { cancelAnimationFrame(raf); set(T); btn.disabled = false; concl.hidden = false; } } };
};

/* ---------- Thẻ chọn (nhận biết) ---------- */
W['the-chon'] = (sl, el) => {
  el.innerHTML = head(sl) + (sl.huong_dan ? `<p class="small">${tx(sl.huong_dan)}</p>` : '') +
    `<div class="cards">${sl.the.map((c, i) => `<button class="card${String(c.t || '').length > 70 ? ' rat-dai' : String(c.t || '').length > 34 ? ' dai' : ''}" data-i="${i}"><span class="ct">${tx(c.t)}</span><span class="verdict">${tx(c.nhan || (c.dung ? 'Có' : 'Không'))}</span></button>`).join('')}</div>
    <div class="row"><button class="btn" data-check>Kiểm tra</button><button class="btn ghost" data-reset>Làm lại</button><button class="btn ghost" data-call>Gọi học sinh</button></div>`;
  const cards = $$('.card', el);
  cards.forEach(c => c.onclick = () => { if (el.classList.contains('checked')) say([`${sl.id}.the${c.dataset.i}`]); else c.classList.toggle('sel'); });
  $('[data-check]', el).onclick = () => {
    let right = 0; const miss = [];
    cards.forEach(c => { const ok = !!sl.the[+c.dataset.i].dung, s = c.classList.contains('sel'); c.classList.toggle('yes', ok); c.classList.toggle('no', !ok); c.classList.toggle('miss', ok !== s); if (ok === s) right++; else miss.push(`${sl.id}.the${c.dataset.i}`); });
    el.classList.add('checked');
    Log.ghi(sl.id, sl.id, cards.filter(c => c.classList.contains('sel')).map(c => c.dataset.i).join(','), right === cards.length, miss.join(' '), 1);
    if (right === cards.length) { SFX.good(); const aw = Roster.award(true); say([leadRight(aw), `${sl.id}.het`]); }
    else { SFX.bad(); say([`${sl.id}.dung-${right}`, ...miss.slice(0, 2)]); }
  };
  $('[data-reset]', el).onclick = () => { el.classList.remove('checked'); cards.forEach(c => c.classList.remove('sel', 'yes', 'no', 'miss')); Voice.stop(); };
  el.__lo = () => {  // tự chạy hết giờ: lật đáp án mọi thẻ, đọc giải thích (thẻ đúng trước)
    const daDung = el.classList.contains('checked') && cards.every(c => c.classList.contains('sel') === !!sl.the[+c.dataset.i].dung);
    if (daDung) return [];
    cards.forEach(c => { const ok = !!sl.the[+c.dataset.i].dung; c.classList.toggle('sel', ok); c.classList.toggle('yes', ok); c.classList.toggle('no', !ok); c.classList.remove('miss'); });
    el.classList.add('checked');
    const thu = cards.map(c => +c.dataset.i).sort((a, b) => (sl.the[b].dung ? 1 : 0) - (sl.the[a].dung ? 1 : 0));
    return thu.map(i => `${sl.id}.the${i}`);
  };
  return {};
};

/* ---------- Bảng giá trị (học sinh tự điền) ---------- */
W['bang-gia-tri'] = (sl, el) => {
  const xs = sl.xs;
  el.innerHTML = head(sl) + (sl.de ? ps(sl.de) : '') + `<div class="tbl-wrap"><table class="vals"><tr><th>${tex('x')}</th>${xs.map(x => `<td>${fmt(x)}</td>`).join('')}</tr>
    ${sl.hang.map((r, ri) => `<tr><th>${tx(r.nhan)}</th>${xs.map(x => `<td><input data-r="${ri}" data-x="${x}" autocomplete="off" aria-label="Giá trị tại x bằng ${x}"></td>`).join('')}</tr>`).join('')}</table></div>
    <div class="fbline"></div>
    <div class="row"><button class="btn ghost" data-call>Gọi học sinh</button><button class="btn ghost" data-all>Hiện đáp án</button><button class="btn ghost" data-clear>Xóa bảng</button></div>
    <p class="q obs" hidden>${tx(sl.nhan_xet || '')}</p>`;
  const inputs = $$('input', el), fb = $('.fbline', el), obs = $('.obs', el), fs = sl.hang.map(r => fx(r.ham));
  const val = inp => fs[+inp.dataset.r](+inp.dataset.x);
  function check(inp, speak) {
    const raw = inp.value.trim(), td = inp.parentElement; td.classList.remove('ok', 'bad'); if (!raw) return null;
    const r = +inp.dataset.r, x = +inp.dataset.x, v = parseFloat(raw.replace(',', '.').replace('−', '-')), y = val(inp), ok = Math.abs(v - y) < 1e-9;
    td.classList.add(ok ? 'ok' : 'bad');
    if (!ok && speak) {
      const k = sl.hang[r].he_so; let why = null;
      if (k != null && x !== 0) {
        if (k > 0 && v === -y) why = `${sl.id}.ly-do.duong`;
        else if (k < 0 && v === -y) why = `${sl.id}.ly-do.dau-tru`;
        else if (Math.abs(v) === Math.abs(k * x)) why = `${sl.id}.ly-do.quen-binh-phuong`;
        else if (Math.abs(v) === Math.abs(k * k * x * x)) why = `${sl.id}.ly-do.binh-phuong-he-so`;
      }
      fb.className = 'fbline no'; fb.innerHTML = `Ô ${tex('x = ' + fmtTex(x))} chưa đúng. Đáp số: ${fmt(y)}.`;
      SFX.bad(); say([leadWrong(), why, `${sl.id}.cach.${r}.${kn(x)}`]);
      Log.ghi(sl.id, `${sl.id}.${r}.${kn(x)}`, raw, false, why || '', 1);
    }
    return ok;
  }
  function done() {
    if (inputs.every(i => i.parentElement.classList.contains('ok')) && obs.hidden) { obs.hidden = false; fb.className = 'fbline ok'; fb.textContent = 'Hoàn thành bảng giá trị!'; SFX.good(); say([`${sl.id}.xong`]); }
  }
  inputs.forEach((inp, i) => {
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const ok = check(inp, true); if (ok) { fb.className = 'fbline ok'; fb.textContent = 'Đúng rồi!'; SFX.good(); inputs[i + 1]?.focus(); } done(); } });
    inp.addEventListener('change', () => { check(inp, false); done(); });
  });
  $('[data-all]', el).onclick = () => { inputs.forEach(inp => { inp.value = fmt(val(inp)); check(inp, false); }); done(); };
  $('[data-clear]', el).onclick = () => { inputs.forEach(inp => { inp.value = ''; inp.parentElement.classList.remove('ok', 'bad'); }); obs.hidden = true; fb.textContent = ''; Voice.stop(); };
  return {};
};

/* ---------- Khám phá họ đồ thị theo tham số a ---------- */
W['kham-pha-do-thi'] = (sl, el) => {
  const A = sl.a || { min: -3, max: 3, buoc: .25, dau: 1 }, K = sl.khung || { xmin: -5, xmax: 5 };
  el.innerHTML = head(sl, false) + `<div class="cols" style="grid-template-columns:1.25fr 1fr"><div class="plotbox"><canvas></canvas></div>
    <div class="stack"><h2>${tx(sl.tieu_de)}</h2><div class="formula-out"></div>
      <div class="ctrl"><label>Kéo để đổi hệ số ${tex('a')}</label><input type="range" min="${A.min}" max="${A.max}" step="${A.buoc}" value="${A.dau}"></div>
      <div class="row"><button class="btn ghost" data-pin>Giữ lại đồ thị này</button><button class="btn ghost" data-unpin>Xóa các đồ thị giữ lại</button></div>
      ${sl.doi_xung !== false ? `<p class="small">Kéo điểm M trên đồ thị để xem điểm đối xứng M′.</p>` : ''}
      ${sl.cau_hoi ? `<p class="lab">Câu hỏi khám phá</p><div class="mini-q"></div>` : ''}</div></div>`;
  const cv = $('canvas', el), ra = $('input', el), out = $('.formula-out', el), F = M.compile(sl.ho_ham);
  let last = A.dau, x0 = 2, pinned = [], drag = false, geo = null;
  const getA = () => { let a = +ra.value; if (a === 0 && sl.bo_qua_0 !== false) { a = last > 0 ? -A.buoc : A.buoc; ra.value = a; } last = a; return a; };
  function draw() {
    const a = getA(), col = a > 0 ? css('--blue') : css('--red'), gold = css('--gold'), f = x => F({ x, a }), y0 = f(x0);
    const curves = pinned.map(p => ({ f: x => F({ x, a: p }), color: p > 0 ? css('--blue') : css('--red'), width: 2, alpha: .35, label: 'a = ' + fmt(p), labelX: Math.min(K.xmax - 1, Math.sqrt(4.2 / Math.abs(p))) }));
    curves.push({ f, color: col, width: 3.8 });
    geo = plot(cv, { xmin: K.xmin, xmax: K.xmax, yc: 0, curves,
      segs: sl.doi_xung !== false ? [{ x1: -x0, y1: y0, x2: x0, y2: y0, color: gold }] : [],
      pts: sl.doi_xung !== false ? [{ x: x0, y: y0, color: gold, label: `M(${fmt(x0)}; ${fmt(y0)})`, r: 9 }, { x: -x0, y: y0, color: gold, label: `M′(${fmt(-x0)}; ${fmt(y0)})`, align: 'right' }] : [] });
    out.innerHTML = tex(fillA(sl.tex || 'y = {a}x^2', a)); out.classList.toggle('neg', a < 0);
  }
  ra.addEventListener('input', draw);
  const ex = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => { if (!geo || sl.doi_xung === false) return; const [px, py] = ex(e), a = getA(); if (Math.abs(geo.Y(F({ x: geo.ix(px), a })) - py) < 40) { drag = true; try { cv.setPointerCapture(e.pointerId); } catch (_) {} x0 = Math.round(Math.max(.25, Math.min(K.xmax - .5, Math.abs(geo.ix(px)))) * 4) / 4; draw(); } });
  cv.addEventListener('pointermove', e => { if (!drag || !geo) return; const [px] = ex(e); x0 = Math.round(Math.max(.25, Math.min(K.xmax - .5, Math.abs(geo.ix(px)))) * 4) / 4; draw(); });
  ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { drag = false; }));
  $('[data-pin]', el).onclick = () => { const a = getA(); if (!pinned.includes(a)) { pinned.push(a); if (pinned.length > 5) pinned.shift(); } draw(); };
  $('[data-unpin]', el).onclick = () => { pinned = []; draw(); };
  if (sl.cau_hoi) miniQ($('.mini-q', el), sl.id, sl.cau_hoi);
  return { enter: draw, draw };
};

/* ---------- Tự chấm điểm để vẽ đồ thị ---------- */
W['tu-ve-diem'] = (sl, el) => {
  const K = sl.khung || { xmin: -3.6, xmax: 3.6, ymin: -1.2 }, f = fx(sl.ham), XS = sl.xs, k = sl.he_so;
  el.innerHTML = head(sl, false) + `<div class="cols" style="grid-template-columns:1.25fr 1fr"><div class="plotbox"><canvas></canvas></div>
    <div class="stack"><h2>${tx(sl.tieu_de)}</h2>${ps(sl.de)}<div class="row prog"></div><div class="fbline"></div>
      <div class="row"><button class="btn" data-join disabled>Nối thành đồ thị</button><button class="btn ghost" data-reset>Làm lại</button><button class="btn ghost" data-call>Gọi học sinh</button></div>
      ${sl.nho ? `<p class="small">${tx(sl.nho)}</p>` : ''}</div></div>`;
  const cv = $('canvas', el), prog = $('.prog', el), fb = $('.fbline', el), join = $('[data-join]', el), step = sl.luoi || .5;
  let good = new Set(), bad = [], hover = null, prg = 0, raf = 0, geo = null;
  const ui = () => { prog.innerHTML = XS.map(x => `<span class="chip ${good.has(x) ? 'right' : ''}">${tex('x = ' + fmtTex(x))}${good.has(x) ? ' ✓' : ''}</span>`).join(''); join.disabled = good.size < XS.length || prg > 0; };
  function draw() {
    geo = plot(cv, { xmin: K.xmin, xmax: K.xmax, ymin: K.ymin, ymax: K.ymax, half: step === .5,
      curves: prg > 0 ? [{ f, color: css('--blue'), width: 3.5, from: K.xmin + .2, to: K.xmin + .2 + (K.xmax - K.xmin - .4) * prg }] : [],
      pts: [...good].map(x => ({ x, y: f(x), color: css('--green') })).concat(bad.map(p => ({ x: p.x, y: p.y, color: css('--red') }))),
      after(c, X, Y, g) { if (!hover) return; c.save(); c.strokeStyle = css('--gold'); c.lineWidth = 2; c.beginPath(); c.arc(X(hover.x), Y(hover.y), g.fs * .5, 0, Math.PI * 2); c.stroke(); c.fillStyle = css('--gold'); c.font = `600 ${g.fs}px ${css('--f-ui')}`; c.textAlign = 'left'; c.textBaseline = 'bottom'; c.fillText(`(${fmt(hover.x)}; ${fmt(hover.y)})`, X(hover.x) + 10, Y(hover.y) - 8); c.restore(); } });
  }
  const snap = e => { if (!geo) return null; const r = cv.getBoundingClientRect(); return { x: Math.round(geo.ix(e.clientX - r.left) / step) * step, y: Math.round(geo.iy(e.clientY - r.top) / step) * step }; };
  cv.addEventListener('pointermove', e => { hover = snap(e); draw(); });
  cv.addEventListener('pointerleave', () => { hover = null; draw(); });
  cv.addEventListener('click', e => {
    const p = snap(e); if (!p || prg > 0) return;
    const target = XS.includes(p.x), ok = target && Math.abs(p.y - f(p.x)) < 1e-9;
    Log.ghi(sl.id, `${sl.id}.x${kn(p.x)}`, `(${p.x};${p.y})`, ok, ok ? '' : `${sl.id}.x.${kn(p.x)}`, 1);
    if (ok) { if (good.has(p.x)) return; good.add(p.x); SFX.good(); Roster.award(true); fb.className = 'fbline ok'; fb.innerHTML = `Đúng: ${tex(`(${fmtTex(p.x)}; ${fmtTex(p.y)})`)} thuộc đồ thị.`; if (good.size === XS.length) say([`${sl.id}.du`]); }
    else {
      bad.push(p); setTimeout(() => { bad = bad.filter(b => b !== p); draw(); }, 2600); SFX.bad();
      fb.className = 'fbline no';
      if (target) { fb.innerHTML = `${tex(`(${fmtTex(p.x)}; ${fmtTex(p.y)})`)} chưa đúng: với ${tex('x = ' + fmtTex(p.x))} thì ${tex('y = ' + fmtTex(f(p.x)))}.`; say([leadWrong(), `${sl.id}.x.${kn(p.x)}`, k != null && k !== 1 && p.x !== 0 && Math.abs(p.y - p.x * p.x) < 1e-9 ? `${sl.id}.quen-he-so` : null]); }
      else { fb.innerHTML = `Hãy chọn điểm có hoành độ ${XS.map(x => tex(fmtTex(x))).join('; ')}.`; say([leadWrong(), `${sl.id}.chon-x`]); }
    }
    ui(); draw();
  });
  join.onclick = () => { const t0 = performance.now(); join.disabled = true; const an = now => { prg = Math.min(1, (now - t0) / 1600); draw(); if (prg < 1) raf = requestAnimationFrame(an); }; raf = requestAnimationFrame(an); say([`${sl.id}.noi`]); };
  $('[data-reset]', el).onclick = () => { cancelAnimationFrame(raf); good = new Set(); bad = []; prg = 0; fb.textContent = ''; fb.className = 'fbline'; ui(); draw(); Voice.stop(); };
  ui();
  return { enter() { if (prg > 0) prg = 1; draw(); }, draw, leave() { cancelAnimationFrame(raf); if (prg > 0) prg = 1; } };
};

/* ---------- Câu hỏi (trắc nghiệm / đúng-sai / trả lời ngắn), có thể kèm đồ thị ---------- */
W['cau-hoi'] = (sl, el) => {
  const list = sl.cau || [{ de: null, q: sl.q }], multi = !!sl.cau, dt = sl.do_thi;
  const left = `<div class="stack">${sl.tieu_de ? `<h2>${tx(sl.tieu_de)}</h2>` : ''}${ps(sl.de)}${list.map((c, j) => `${c.de ? `<p class="q">${tx(c.de)}</p>` : ''}<div class="qhost" data-j="${j}"></div>`).join('')}</div>`;
  el.innerHTML = `<div class="act">${actLabel(sl)}</div>` + (dt ? `<div class="cols" style="grid-template-columns:${dt.ti_le || '1.3fr 1fr'}">${left}<div class="plotbox"><canvas></canvas></div></div>` : left);
  let solved = dt && dt.hien === 'luon';
  const draw = () => {
    if (!dt) return;
    const f = dt.ham ? fx(dt.ham) : null, Kh = dt.khung;
    plot($('canvas', el), { xmin: Kh.xmin, xmax: Kh.xmax, ymin: Kh.ymin, ymax: Kh.ymax, yc: Kh.yc, ytop: Kh.ytop,
      curves: solved && f ? [{ f, color: css('--blue'), width: 3.5 }] : [],
      pts: solved ? (dt.diem || []).map(p => ({ x: p.x, y: p.y, label: p.nhan, align: p.x < 0 ? 'right' : 'left', color: css(p.dung ? '--green' : '--red') })) : [] });
  };
  $$('.qhost', el).forEach(h => { const j = +h.dataset.j, P = multi ? `${sl.id}.q${j}` : `${sl.id}.q`; cauHoi(h, P, list[j].q, sl.id, Object.assign({ onSolved() { solved = true; draw(); }, onReset() { solved = dt && dt.hien === 'luon'; draw(); } }, multi ? { compact: true } : {})); });
  return { enter: draw, draw };
};

/* ---------- Ghép hàm số với đồ thị ---------- */
W['ghep-do-thi'] = (sl, el) => {
  const R4 = ['I', 'II', 'III', 'IV', 'V', 'VI'], C = sl.cap;
  el.innerHTML = head(sl) + `<div class="match">${C.map((g, i) => `<div class="mcell"><div class="roman">Đồ thị ${R4[i]}</div><div class="plotbox"><canvas></canvas></div><div class="slot" data-i="${i}">thả vào đây</div></div>`).join('')}</div>
    <div class="tray"></div><div class="row"><button class="btn" data-check>Kiểm tra</button><button class="btn ghost" data-reset>Làm lại</button><button class="btn ghost" data-call>Gọi học sinh</button></div><div class="fbline"></div>`;
  const match = $('.match', el), tray = $('.tray', el), fb = $('.fbline', el); let sel = null;
  const tok = i => `<span class="tok" draggable="true" data-i="${i}">${tex(C[i].tex)}</span>`;
  const refresh = () => $$('.slot', match).forEach(s => { if (!$('.tok', s)) { s.textContent = 'thả vào đây'; s.className = 'slot'; } });
  function reset() { tray.innerHTML = shuffle(C.map((_, i) => i)).map(tok).join(''); $$('.slot', match).forEach(s => { s.innerHTML = 'thả vào đây'; s.className = 'slot'; }); fb.textContent = ''; fb.className = 'fbline'; sel = null; }
  function place(t, slot) { const prev = $('.tok', slot); if (prev) tray.appendChild(prev); slot.innerHTML = ''; slot.appendChild(t); slot.className = 'slot'; t.classList.remove('sel'); sel = null; refresh(); }
  el.addEventListener('dragstart', e => { const t = e.target.closest && e.target.closest('.tok'); if (t) { sel = t; try { e.dataTransfer.setData('text/plain', t.dataset.i); } catch (_) {} } });
  match.addEventListener('dragover', e => { const s = e.target.closest('.slot'); if (s) { e.preventDefault(); s.classList.add('over'); } });
  match.addEventListener('dragleave', e => { const s = e.target.closest('.slot'); if (s) s.classList.remove('over'); });
  match.addEventListener('drop', e => { const s = e.target.closest('.slot'); if (s && sel) { e.preventDefault(); place(sel, s); } });
  tray.addEventListener('dragover', e => e.preventDefault());
  tray.addEventListener('drop', e => { if (sel) { e.preventDefault(); tray.appendChild(sel); sel.classList.remove('sel'); sel = null; refresh(); } });
  el.addEventListener('click', e => {
    const t = e.target.closest('.tok'), s = e.target.closest('.slot');
    if (t && !s) { $$('.tok', el).forEach(x => x.classList.toggle('sel', x === t && !t.classList.contains('sel'))); sel = t.classList.contains('sel') ? t : null; return; }
    if (s) { if (sel) place(sel, s); else if (t) { tray.appendChild(t); refresh(); } }
  });
  $('[data-check]', el).onclick = () => {
    const slots = $$('.slot', match);
    if (slots.some(s => !$('.tok', s))) { fb.className = 'fbline no'; fb.textContent = `Hãy ghép đủ ${C.length} hàm số trước khi kiểm tra.`; say([`${sl.id}.chon-du`]); return; }
    let right = 0; const hints = [];
    slots.forEach((s, i) => { const ok = +$('.tok', s).dataset.i === i; s.className = 'slot ' + (ok ? 'ok' : 'no'); if (ok) right++; else hints.push(`${sl.id}.goi-y.${i}`); });
    Log.ghi(sl.id, sl.id, slots.map(s => $('.tok', s).dataset.i).join(','), right === C.length, hints.join(' '), 1);
    if (right === C.length) { SFX.good(); const aw = Roster.award(true); fb.className = 'fbline ok'; fb.textContent = `Chính xác cả ${C.length} cặp!`; say([leadRight(aw), `${sl.id}.het`]); }
    else { SFX.bad(); fb.className = 'fbline no'; fb.textContent = `Đúng ${right}/${C.length} cặp. Ô đỏ là cặp chưa đúng.`; say([leadWrong(), `${sl.id}.dung-${right}`, ...hints.slice(0, 2)]); }
  };
  $('[data-reset]', el).onclick = () => { reset(); Voice.stop(); };
  const draw = () => $$('canvas', match).forEach((cv, i) => { const f = fx(C[i].ham), a = f(1); plot(cv, { xmin: -2.5, xmax: 2.5, yc: a > 0 ? 1.6 : -1.6, noLabels: true, curves: [{ f, color: css('--ink'), width: 3 }], pts: [{ x: 1, y: a, color: css('--gold'), r: 4 }] }); });
  reset();
  return { enter: draw, draw };
};

/* ---------- Trò chơi hai đội: nhìn đồ thị đoán hàm số ---------- */
W['tro-choi-doan-ham'] = (sl, el) => {
  const pool = sl.cac_a, N = sl.so_cau || 6, F = M.compile(sl.ho_ham), team = i => i % 2 === 0 ? 'Xanh' : 'Đỏ', tk = i => i % 2 === 0 ? 'xanh' : 'do';
  el.innerHTML = `<div class="act">${actLabel(sl)}</div><div class="cols"><div class="plotbox"><canvas></canvas></div><div class="stack"><h2>${tx(sl.tieu_de)}</h2>
    <div class="teams"><span class="team blue">Đội Xanh: 0</span><span class="team red">Đội Đỏ: 0</span></div><p class="small status"></p><div class="opts gopts"></div><div class="fbline"></div>
    <div class="row"><button class="btn" data-next hidden>Câu tiếp</button><button class="btn ghost" data-restart>Chơi lại</button></div></div></div>`;
  const cv = $('canvas', el), box = $('.gopts', el), status = $('.status', el), msg = $('.fbline', el), next = $('[data-next]', el), tb = $('.team.blue', el), trd = $('.team.red', el);
  let rounds = [], ri = 0, sc = [0, 0], answered = false, over = false;
  const draw = () => { const a = rounds[Math.min(ri, N - 1)]; plot(cv, { xmin: -4, xmax: 4, yc: 0, curves: [{ f: x => F({ x, a }), color: css('--ink'), width: 3.5 }] }); };
  const score = () => { tb.textContent = `Đội Xanh: ${sc[0]}`; trd.textContent = `Đội Đỏ: ${sc[1]}`; tb.classList.toggle('turn', !over && ri % 2 === 0); trd.classList.toggle('turn', !over && ri % 2 === 1); };
  function show() {
    answered = false; const a = rounds[ri], opts = shuffle([a, ...shuffle(pool.filter(v => v !== a)).slice(0, 3)]);
    box.innerHTML = opts.map((v, i) => `<button class="opt" data-v="${v}"><b>${'ABCD'[i]}.</b>${tex(fillA(sl.tex, v))}</button>`).join('');
    status.textContent = `Câu ${ri + 1}/${N} · Lượt đội ${team(ri)}`; msg.className = 'fbline'; msg.textContent = 'Đồ thị trên là của hàm số nào?'; next.hidden = true; score(); draw();
  }
  function start() { rounds = shuffle(pool.slice()).slice(0, N); while (rounds.length < N) rounds.push(pool[Math.floor(Math.random() * pool.length)]); ri = 0; sc = [0, 0]; over = false; show(); }
  box.onclick = e => {
    const b = e.target.closest('.opt'); if (!b || answered) return; answered = true;
    const a = rounds[ri], ok = +b.dataset.v === a; if (ok) sc[ri % 2]++;
    $$('.opt', box).forEach(x => { if (+x.dataset.v === a) x.classList.add('right'); }); if (!ok) b.classList.add('wrong'); score();
    if (ok) { SFX.good(); msg.className = 'fbline ok'; msg.textContent = `Chính xác! Đội ${team(ri)} được 1 điểm.`; say([`${sl.id}.dung.${tk(ri)}`]); }
    else { SFX.bad(); msg.className = 'fbline no'; msg.innerHTML = tx((sl.goi_y_sai || 'Chưa đúng. Đáp án là ${f}$.').replace(/\{f\}/g, fillA(sl.tex, a)).replace(/\{so\}/g, fmtTex(a))); say([`${sl.id}.sai.${kn(a)}`]); }
    next.hidden = false; next.textContent = ri < N - 1 ? 'Câu tiếp' : 'Xem kết quả';
  };
  next.onclick = () => {
    if (over) { start(); return; }
    ri++; if (ri < N) { show(); say([`${sl.id}.luot.${tk(ri)}`]); return; }
    over = true; box.innerHTML = ''; score(); next.textContent = 'Chơi lại';
    const w = sc[0] === sc[1] ? 'hoa' : sc[0] > sc[1] ? 'xanh' : 'do', wt = { hoa: 'Hai đội hòa nhau', xanh: 'Đội Xanh thắng', do: 'Đội Đỏ thắng' }[w];
    status.textContent = `Kết thúc · ${wt}`; msg.className = 'fbline ok'; msg.textContent = `${wt} với tỉ số ${Math.max(...sc)} – ${Math.min(...sc)}.`;
    SFX.ding(); say([`${sl.id}.ket.${w}`, 'chung.vo-tay']).then(() => { if (over) SFX.moMan('taDa'); });
  };
  $('[data-restart]', el).onclick = () => { start(); Voice.stop(); };
  start();
  return { enter: draw, draw };
};

/* ---------- Cổng parabol và xe tải ---------- */
W['cong-parabol'] = (sl, el) => {
  const R = sl.nua_rong || 4, Hc = sl.cao || 8, k = Hc / (R * R), xe = Object.assign({ rong: 2.4, cao: 6 }, sl.xe || {}), thu = !!sl.thu;
  const ctrl = thu ? `<div class="ctrl"><label>Chiều rộng xe: <span class="wv"></span></label><input type="range" class="rw" min="1" max="${2 * R - .2}" step="0.2" value="${xe.rong}"></div><div class="ctrl"><label>Chiều cao xe: <span class="hv"></span></label><input type="range" class="rh" min="2" max="${Hc}" step="0.1" value="${xe.cao}"></div>` : '';
  el.innerHTML = `<div class="act">${actLabel(sl)}</div><div class="cols" style="grid-template-columns:1fr 1.15fr"><div class="stack"><div class="plotbox"><canvas></canvas></div>${ctrl}</div>
    <div class="stack"><h2>${tx(sl.tieu_de)}</h2>${ps(sl.de)}${thu ? '<div class="fbline tr"></div>' : ''}${sl.q_de ? `<p class="q">${tx(sl.q_de)}</p>` : ''}<div class="qhost"></div></div></div>`;
  const cv = $('canvas', el);
  function draw() {
    const w = thu ? +$('.rw', el).value : xe.rong, h = thu ? +$('.rh', el).value : xe.cao, half = w / 2, top = Hc - k * half * half, ok = half < R && h < top;
    plot(cv, { xmin: -(R + 1.5), xmax: R + 1.5, ymin: -Hc - 1.2, ymax: 1.2, gx: 1, gy: 1, ly: 2, curves: [{ f: x => -k * x * x, from: -R, to: R, color: css('--blue'), width: 4 }],
      after(c, X, Y, g) {
        c.save(); c.strokeStyle = css('--ink'); c.lineWidth = 3; c.beginPath(); c.moveTo(0, Y(-Hc)); c.lineTo(g.w, Y(-Hc)); c.stroke();
        c.fillStyle = ok ? 'rgba(28,115,66,.22)' : 'rgba(184,55,42,.25)'; c.strokeStyle = css(ok ? '--green' : '--red'); c.lineWidth = 2.5;
        c.beginPath(); c.rect(X(-half), Y(-Hc + h), X(half) - X(-half), Y(-Hc) - Y(-Hc + h)); c.fill(); c.stroke();
        c.setLineDash([5, 4]); c.strokeStyle = css('--gold'); c.lineWidth = 1.8;
        [-half, half].forEach(x => { if (Math.abs(x) < R) { c.beginPath(); c.moveTo(X(x), Y(-Hc)); c.lineTo(X(x), Y(-k * x * x)); c.stroke(); } });
        c.setLineDash([]); c.fillStyle = css('--gold'); c.font = `600 ${g.fs}px ${css('--f-ui')}`; c.textAlign = 'left'; c.textBaseline = 'bottom';
        if (half < R) c.fillText(`vòm cao ${fmt(Math.round(top * 100) / 100)} m`, X(half) + 6, Y(-k * half * half) + g.fs * 1.4);
        c.restore();
      } });
    if (thu) {
      $('.wv', el).textContent = fmt(w) + ' m'; $('.hv', el).textContent = fmt(h) + ' m';
      const fbl = $('.tr', el); fbl.className = 'fbline tr ' + (ok ? 'ok' : 'no');
      fbl.innerHTML = half >= R ? 'Xe rộng hơn chân cổng, không thể qua.' : `Tại mép xe ${tex('x = ' + fmtTex(half))}, vòm cao ${tex(`${fmtTex(Hc)} - ${fmtTex(k)}\\cdot ${fmtTex(half)}^2 = ${fmtTex(Math.round(top * 100) / 100)}`)} m. Xe ${ok ? 'qua được' : 'không qua được'}.`;
    }
  }
  if (thu) $$('input[type=range]', el).forEach(r => r.addEventListener('input', draw));
  if (sl.q) cauHoi($('.qhost', el), `${sl.id}.q`, sl.q, sl.id);
  return { enter: draw, draw };
};

/* ---------- THPT: chọn khoảng đi lên / đi xuống trên đồ thị ---------- */
W['chon-khoang'] = (sl, el) => {
  const K = sl.khung, f = fx(sl.ham), cuts = [K.xmin, ...sl.moc, K.xmax], n = cuts.length - 1, NH = { len: 'đi lên', xuong: 'đi xuống' };
  el.innerHTML = head(sl, false) + `<div class="cols" style="grid-template-columns:1.3fr 1fr"><div class="plotbox"><canvas></canvas></div>
    <div class="stack"><h2>${tx(sl.tieu_de)}</h2>${ps(sl.de)}<p class="small">Chạm vào từng đoạn của đồ thị: chạm 1 lần là "đi lên", 2 lần là "đi xuống".</p>
    <div class="fbline"></div><div class="row"><button class="btn" data-check>Kiểm tra</button><button class="btn ghost" data-reset>Làm lại</button><button class="btn ghost" data-call>Gọi học sinh</button></div></div></div>`;
  const cv = $('canvas', el), fb = $('.fbline', el); let pick = Array(n).fill(null), checked = null, geo = null;
  const colorOf = j => pick[j] === 'len' ? css('--green') : pick[j] === 'xuong' ? css('--red') : css('--muted');
  function draw() {
    geo = plot(cv, { xmin: K.xmin, xmax: K.xmax, ymin: K.ymin, ymax: K.ymax, xl: (sl.truc || [])[0], yl: (sl.truc || [])[1], gy: K.gy, curves: Array.from({ length: n }, (_, j) => ({ f, from: cuts[j], to: cuts[j + 1], color: colorOf(j), width: pick[j] ? 5 : 3.5 })),
      after(c, X, Y, g) {
        c.save(); c.font = `700 ${g.fs}px ${css('--f-ui')}`; c.textAlign = 'center'; c.textBaseline = 'bottom';
        for (let j = 0; j < n; j++) { const xm = (cuts[j] + cuts[j + 1]) / 2; if (pick[j]) { c.fillStyle = colorOf(j); c.fillText((checked ? (checked[j] ? '✓ ' : '✗ ') : '') + NH[pick[j]], X(xm), Math.max(g.fs * 1.4, Y(f(xm)) - 10)); } }
        sl.moc.forEach(m => { c.setLineDash([4, 4]); c.strokeStyle = css('--line'); c.beginPath(); c.moveTo(X(m), 0); c.lineTo(X(m), g.h); c.stroke(); });
        c.restore();
      } });
  }
  cv.addEventListener('click', e => {
    if (!geo) return; const r = cv.getBoundingClientRect(), x = geo.ix(e.clientX - r.left);
    const j = cuts.findIndex((c, i) => i < n && x >= c && x <= cuts[i + 1]); if (j < 0) return;
    pick[j] = pick[j] == null ? 'len' : pick[j] === 'len' ? 'xuong' : null; checked = null; draw();
  });
  $('[data-check]', el).onclick = () => {
    if (pick.some(p => !p)) { fb.className = 'fbline no'; fb.textContent = 'Hãy chọn cho tất cả các đoạn.'; say([`${sl.id}.chon-du`]); return; }
    checked = pick.map((p, j) => p === sl.dap_an[j]); const right = checked.filter(Boolean).length; draw();
    const sai = checked.map((ok, j) => ok ? null : `${sl.id}.k${j}`).filter(Boolean);
    Log.ghi(sl.id, sl.id, pick.join(','), right === n, sai.join(' '), 1);
    if (right === n) { SFX.good(); const aw = Roster.award(true); fb.className = 'fbline ok'; fb.textContent = 'Chính xác tất cả các đoạn!'; say([leadRight(aw), `${sl.id}.het`]); }
    else { SFX.bad(); fb.className = 'fbline no'; fb.textContent = `Đúng ${right}/${n} đoạn.`; say([leadWrong(), `${sl.id}.dung-${right}`, ...sai.slice(0, 2)]); }
  };
  $('[data-reset]', el).onclick = () => { pick = Array(n).fill(null); checked = null; fb.textContent = ''; fb.className = 'fbline'; draw(); Voice.stop(); };
  return { enter: draw, draw };
};

/* ---------- THPT: khám phá dấu đạo hàm qua tiếp tuyến ---------- */
W['kham-pha-dao-ham'] = (sl, el) => {
  const K = sl.khung, f = fx(sl.ham), d = fx(sl.dao_ham);
  el.innerHTML = head(sl, false) + `<div class="cols" style="grid-template-columns:1.3fr 1fr"><div class="plotbox"><canvas></canvas></div>
    <div class="stack"><h2>${tx(sl.tieu_de)}</h2>${ps(sl.de)}<div class="formula-out dh"></div><p class="trend" style="font-weight:700"></p>
    ${sl.cau_hoi ? `<p class="lab">Câu hỏi khám phá</p><div class="mini-q"></div>` : ''}</div></div>`;
  const cv = $('canvas', el), out = $('.dh', el), trend = $('.trend', el); let x0 = sl.x0 ?? (K.xmin + 1), drag = false, geo = null;
  function draw() {
    const y0 = f(x0), m = d(x0), col = m > 1e-9 ? css('--green') : m < -1e-9 ? css('--red') : css('--gold'), L = (K.xmax - K.xmin) * .14;
    geo = plot(cv, { xmin: K.xmin, xmax: K.xmax, ymin: K.ymin, ymax: K.ymax, curves: [{ f, color: css('--blue'), width: 3.5 }],
      segs: [{ x1: x0 - L, y1: y0 - m * L, x2: x0 + L, y2: y0 + m * L, color: col, width: 3, dash: [] }],
      pts: [{ x: x0, y: y0, color: col, r: 9, label: 'M' }] });
    out.innerHTML = tex(`x_0 = ${fmtTex(Math.round(x0 * 100) / 100)} \\quad f'(x_0) = ${fmtTex(Math.round(m * 100) / 100)}`); out.style.color = col; out.classList.remove('neg');
    trend.style.color = col;
    trend.textContent = m > 1e-9 ? 'Tiếp tuyến hướng lên: đồ thị đang đi lên, f′(x₀) > 0.' : m < -1e-9 ? 'Tiếp tuyến hướng xuống: đồ thị đang đi xuống, f′(x₀) < 0.' : 'Tiếp tuyến nằm ngang: f′(x₀) = 0.';
  }
  const setX = e => { const r = cv.getBoundingClientRect(); x0 = Math.max(K.xmin + .1, Math.min(K.xmax - .1, Math.round(geo.ix(e.clientX - r.left) * 20) / 20)); draw(); };
  cv.addEventListener('pointerdown', e => { if (!geo) return; drag = true; try { cv.setPointerCapture(e.pointerId); } catch (_) {} setX(e); });
  cv.addEventListener('pointermove', e => { if (drag) setX(e); });
  ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { drag = false; }));
  if (sl.cau_hoi) miniQ($('.mini-q', el), sl.id, sl.cau_hoi);
  return { enter: draw, draw };
};

/* ---------- THPT: điền bảng biến thiên ---------- */
W['bang-bien-thien'] = (sl, el) => {
  const moc = sl.moc, f = fx(sl.ham), n = moc.length + 1, SIGN = ['', '+', '−'], ARR = ['', '↗', '↘'];
  const gh = sl.gioi_han || ['-\\infty', '+\\infty'];
  let sg = Array(n).fill(0), ar = Array(n).fill(0), checked = false;
  el.innerHTML = head(sl) + ps(sl.de) + `<div class="tbl-wrap"><table class="bbt"><tbody></tbody></table></div>
    <p class="small">Chạm vào ô trống ở hàng ${tex("y'")} để chọn dấu, ở hàng ${tex('y')} để chọn mũi tên.</p><div class="fbline"></div>
    <div class="row"><button class="btn" data-check>Kiểm tra</button><button class="btn ghost" data-reset>Làm lại</button><button class="btn ghost" data-call>Gọi học sinh</button></div>`;
  const tb = $('tbody', el), fb = $('.fbline', el);
  function render(res) {
    let r1 = `<tr><th>${tex('x')}</th><td>${tex('-\\infty')}</td>`, r2 = `<tr><th>${tex("y'")}</th><td></td>`, r3 = `<tr><th>${tex('y')}</th><td>${tex(gh[0])}</td>`;
    for (let j = 0; j < n; j++) {
      const st = res ? (res[j] ? ' ok' : ' no') : '';
      r1 += `<td></td>`; r2 += `<td class="cell${sg[j] ? '' : ' empty'}${st}" data-s="${j}">${SIGN[sg[j]] || '?'}</td>`; r3 += `<td class="cell arrow${ar[j] ? '' : ' empty'}${st}" data-a="${j}">${ARR[ar[j]] || '?'}</td>`;
      if (j < n - 1) { r1 += `<td>${tex(fmtTex(moc[j]))}</td>`; r2 += `<td>${tex('0')}</td>`; r3 += `<td>${tex(fmtTex(Math.round(f(moc[j]) * 1000) / 1000))}</td>`; }
    }
    r1 += `<td>${tex('+\\infty')}</td></tr>`; r2 += `<td></td></tr>`; r3 += `<td>${tex(gh[1])}</td></tr>`;
    tb.innerHTML = r1 + r2 + r3;
  }
  tb.onclick = e => {
    if (checked) { checked = false; }
    const s = e.target.closest('[data-s]'), a = e.target.closest('[data-a]');
    if (s) { const j = +s.dataset.s; sg[j] = (sg[j] + 1) % 3; }
    if (a) { const j = +a.dataset.a; ar[j] = (ar[j] + 1) % 3; }
    render();
  };
  $('[data-check]', el).onclick = () => {
    if (sg.some(v => !v) || ar.some(v => !v)) { fb.className = 'fbline no'; fb.textContent = 'Hãy điền đủ dấu và mũi tên cho mọi khoảng.'; say([`${sl.id}.chon-du`]); return; }
    const res = sl.dau.map((d, j) => SIGN[sg[j]] === (d === '+' ? '+' : '−') && ARR[ar[j]] === (d === '+' ? '↗' : '↘'));
    const right = res.filter(Boolean).length, sai = res.map((ok, j) => ok ? null : `${sl.id}.o${j}`).filter(Boolean);
    checked = true; render(res);
    Log.ghi(sl.id, sl.id, sg.join('') + '|' + ar.join(''), right === n, sai.join(' '), 1);
    if (right === n) { SFX.good(); const aw = Roster.award(true); fb.className = 'fbline ok'; fb.textContent = 'Bảng biến thiên chính xác!'; say([leadRight(aw), `${sl.id}.het`]); }
    else { SFX.bad(); fb.className = 'fbline no'; fb.textContent = `Đúng ${right}/${n} khoảng. Ô đỏ là khoảng chưa đúng.`; say([leadWrong(), `${sl.id}.dung-${right}`, ...sai.slice(0, 2)]); }
  };
  $('[data-reset]', el).onclick = () => { sg = Array(n).fill(0); ar = Array(n).fill(0); checked = false; fb.textContent = ''; fb.className = 'fbline'; render(); Voice.stop(); };
  render();
  return {};
};

/* ---------- Mô phỏng HTML (AI viết) ----------
   Chạy trong iframe sandbox="allow-scripts" (không cùng nguồn): không đọc được bài giảng, tệp, bộ nhớ trình duyệt,
   không có mạng. Nạp khi vào slide, gỡ khi rời slide (dừng hoạt cảnh, lần sau vào lại từ đầu). */
const SIM_CSS = `:root{--ink:#172033;--muted:#5B6576;--blue:#1B57B0;--red:#B8372A;--green:#1C7342;--gold:#C98A12;--line:#D9DEE6;--paper:#FFFFFF}
*{box-sizing:border-box}html,body{margin:0;height:100%}body{font:18px/1.45 "Be Vietnam Pro",Arial,sans-serif;color:var(--ink);background:var(--paper);padding:12px;overflow:hidden}
canvas,svg{display:block;max-width:100%}button{font:600 16px inherit;padding:6px 14px;border-radius:8px;border:1px solid var(--blue);background:var(--blue);color:#fff;cursor:pointer}
button.phu{background:#fff;color:var(--blue)}input[type=range]{width:100%;accent-color:var(--blue)}label{font-weight:600}
.hang{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:6px 0}.so{font-variant-numeric:tabular-nums;font-weight:700;color:var(--blue)}`;
W['mo-phong'] = (sl, el) => {
  el.innerHTML = head(sl, false) + `<div class="cols" style="grid-template-columns:1.55fr 1fr"><div class="sim-khung"><iframe sandbox="allow-scripts" title="${tx(sl.tieu_de || 'Mô phỏng').replace(/<[^>]+>/g, '').replace(/"/g, '')}"></iframe></div>
    <div class="stack"><h2>${tx(sl.tieu_de)}</h2>${ps(sl.de)}${sl.huong_dan ? `<p class="small">${tx(sl.huong_dan)}</p>` : ''}
      ${sl.cau_hoi ? `<p class="lab">Câu hỏi khám phá</p><div class="mini-q"></div>` : ''}</div></div>`;
  const fr = $('iframe', el);
  const doc = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>${SIM_CSS}</style></head><body>${sl.html || ''}</body></html>`;
  if (sl.cau_hoi) miniQ($('.mini-q', el), sl.id, sl.cau_hoi);
  return { enter() { fr.srcdoc = doc; }, leave() { fr.srcdoc = ''; } };
};

/* ---------- Tổng kết + bảng vinh danh ---------- */
W['tong-ket'] = (sl, el) => {
  el.innerHTML = `<div class="act">${actLabel(sl)}</div><div class="cols"><div class="stack"><h2>Ghi nhớ</h2>${(sl.ghi_nho || []).map(t => `<p>• ${tx(t)}</p>`).join('')}
    ${sl.ve_nha ? `<div class="box stack" style="margin-top:.4em"><p class="lab">Về nhà</p>${sl.ve_nha.map(t => `<p>• ${tx(t)}</p>`).join('')}</div>` : ''}</div>
    <div class="stack"><h2>Bảng vinh danh</h2><div class="lead"></div><p class="small">Mỗi câu trả lời đúng ngay lần đầu được cộng 1 điểm.</p></div></div>`;
  return { enter() {
    const d = (() => { try { return JSON.parse(localStorage.getItem('xhl.diem.' + (LOP.ma || 'mau')) || '{}'); } catch (e) { return {}; } })();
    const top = Object.entries(d).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 7);
    $('.lead', el).innerHTML = top.length ? top.map(([n, v], i) => `<div class="li"><span>${i + 1}. ${n}</span><b>${v} điểm</b></div>`).join('') : '<p class="small">Chưa có điểm cộng. Dùng nút Gọi học sinh ở các bài luyện tập để tích điểm.</p>';
  } };
};

/* =================== DỰNG SLIDE =================== */
const hooks = {};
const slides = BAI.slides.map(sl => {
  const el = document.createElement('section'); el.className = 'slide'; el.id = 's-' + sl.id;
  stage.insertBefore(el, $('#ink'));
  try { hooks[sl.id] = (W[sl.loai] || W['noi-dung'])(sl, el) || {}; }
  catch (e) { console.error('Lỗi dựng slide', sl.id, e); el.innerHTML = `<div class="act">Lỗi</div><p>Không dựng được slide “${sl.id}”: ${e.message}</p>`; hooks[sl.id] = {}; }
  return { sl, el };
});

/* =================== ĐIỀU HƯỚNG, KHUNG, CÔNG CỤ =================== */
let cur = 0, narrow = false;
const counter = $('#count'), notesEl = $('#notes');
const narrate = () => { const s = slides[cur]; if (s && s.sl.giang !== false) say([s.sl.id + '.giang']); };
function go(i, silent) {
  i = Math.max(0, Math.min(slides.length - 1, i));
  const old = slides[cur]; old.el.classList.remove('on'); hooks[old.sl.id].leave?.();
  cur = i; const s = slides[i]; s.el.classList.add('on');
  counter.textContent = `${i + 1} / ${slides.length}`;
  notesEl.innerHTML = s.sl.ghi_chu ? (Array.isArray(s.sl.ghi_chu) ? s.sl.ghi_chu : [s.sl.ghi_chu]).map(t => `<p>${tx(t)}</p>`).join('') : '<p>Không có ghi chú cho slide này.</p>';
  try { history.replaceState(null, '', '#s' + (i + 1)); } catch (e) {}
  if (narrow) document.scrollingElement.scrollTop = 0;
  Voice.stop(); Roster.clear(); Picker.close(); sizeInk();
  hooks[s.sl.id].enter?.();
  if (TuChay.on) TuChay.vao(); else if (!silent && settings.autoRead) narrate();
}
function fit() {
  narrow = window.innerWidth < 760; document.body.classList.toggle('narrow', narrow);
  if (narrow) { stage.style.width = ''; stage.style.height = ''; stage.style.fontSize = ''; }
  else {
    const cs = getComputedStyle(vp), vw = vp.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), vh = vp.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const Wd = Math.floor(Math.min(vw, vh * 16 / 9)); stage.style.width = Wd + 'px'; stage.style.height = Math.round(Wd * 9 / 16) + 'px'; stage.style.fontSize = (Wd / 80) + 'px';
  }
  sizeInk(); hooks[slides[cur].sl.id].draw?.();
}
const vp = $('#viewport');
/* Bút vẽ */
const ink = $('#ink'), ictx = ink.getContext('2d'); let pen = false, drawing = false;
function sizeInk() { const dpr = window.devicePixelRatio || 1, w = stage.clientWidth, h = stage.clientHeight; ink.width = w * dpr; ink.height = h * dpr; ink.style.width = w + 'px'; ink.style.height = h + 'px'; ictx.setTransform(dpr, 0, 0, dpr, 0, 0); ictx.lineCap = 'round'; ictx.lineJoin = 'round'; }
const clearInk = () => ictx.clearRect(0, 0, ink.width, ink.height);
ink.addEventListener('pointerdown', e => { if (!pen) return; drawing = true; try { ink.setPointerCapture(e.pointerId); } catch (_) {} const r = ink.getBoundingClientRect(); ictx.strokeStyle = css('--red'); ictx.lineWidth = Math.max(2.5, stage.clientWidth / 320); ictx.beginPath(); ictx.moveTo(e.clientX - r.left, e.clientY - r.top); });
ink.addEventListener('pointermove', e => { if (!drawing) return; const r = ink.getBoundingClientRect(); ictx.lineTo(e.clientX - r.left, e.clientY - r.top); ictx.stroke(); });
['pointerup', 'pointercancel', 'pointerleave'].forEach(t => ink.addEventListener(t, () => { drawing = false; }));
function togglePen() { pen = !pen; document.body.classList.toggle('pen', pen); $('#b-pen').setAttribute('aria-pressed', pen); }
/* Đếm giờ */
const tChip = $('#timer'), tMenu = $('#timer-menu'); let tEnd = 0, tInt = null;
function tick() { const left = Math.max(0, Math.ceil((tEnd - Date.now()) / 1000)); tChip.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; if (left === 0) { clearInterval(tInt); tChip.classList.add('done'); tChip.textContent = 'Hết giờ'; SFX.alarm(); } }
function startTimer(sec) { clearInterval(tInt); tChip.classList.remove('done'); if (!sec) { tChip.hidden = true; return; } tEnd = Date.now() + sec * 1000; tChip.hidden = false; tick(); tInt = setInterval(tick, 250); }
$('#b-timer').onclick = () => { tMenu.hidden = !tMenu.hidden; };
$$('[data-sec]', tMenu).forEach(b => b.onclick = () => { startTimer(+b.dataset.sec); tMenu.hidden = true; });
tChip.onclick = () => startTimer(0);
/* Vòng quay gọi tên theo danh sách lớp */
const Picker = (() => {
  const el = $('#picker'), track = $('#reel-track'), reel = $('#reel'), info = $('#pick-info'), btn = $('#pick-spin'), L = LOP.hs;
  const called = new Set(); let busy = false, itemH = 0;
  const infoText = () => { info.textContent = !L.length ? 'Chưa có danh sách lớp. Bấm Cài đặt ở thanh dưới để dán danh sách học sinh.' : `Lớp ${LOP.ten || ''} · sĩ số ${L.length} · đã gọi ${called.size} bạn`; };
  const row = (i, cls = '') => `<div class="ri ${cls}"><span class="stt">${i + 1}.</span> ${L[i].ten}</div>`;
  function idle() { track.style.transition = 'none'; track.style.transform = 'translateY(0)'; track.innerHTML = L.length ? [L.length - 1, 0, 1 % L.length].map(i => row(i)).join('') : '<div class="ri">&nbsp;</div><div class="ri">?</div><div class="ri">&nbsp;</div>'; itemH = track.firstElementChild.getBoundingClientRect().height || 40; reel.style.height = itemH * 3 + 'px'; }
  function open() { el.hidden = false; if (!busy) idle(); infoText(); btn.focus(); }
  function close() { el.hidden = true; }
  function spin() {
    if (busy || !L.length) return;
    let pool = L.map((_, i) => i).filter(i => !called.has(i)); if (!pool.length) { called.clear(); pool = L.map((_, i) => i); }
    const target = pool[Math.floor(Math.random() * pool.length)], seq = [];
    for (let k = 0; k < Math.min(40, Math.max(18, L.length)); k++) seq.push(Math.floor(Math.random() * L.length));
    seq.push(target, (target + 1) % L.length);
    busy = true; btn.disabled = true; Voice.stop();
    track.style.transition = 'none'; track.style.transform = 'translateY(0)';
    track.innerHTML = [L.length - 1].concat(seq).map((i, k) => row(i, k === seq.length - 1 ? 'tg' : '')).join('');
    itemH = track.firstElementChild.getBoundingClientRect().height || itemH; reel.style.height = itemH * 3 + 'px';
    const pos = seq.length - 1, dur = reduce ? .05 : 2.8; void track.offsetHeight;
    track.style.transition = `transform ${dur}s cubic-bezier(.12,.72,.14,1)`; track.style.transform = `translateY(${-(pos - 1) * itemH}px)`;
    if (!reduce) { let t = 0, gap = 45; const tk = () => { if (t > dur * 1000 - 200) return; SFX.tick(); t += gap; gap *= 1.09; setTimeout(tk, gap); }; tk(); }
    setTimeout(() => {
      track.querySelector('.tg')?.classList.add('hit'); called.add(target); busy = false; btn.disabled = false; infoText();
      Roster.set(target); SFX.ding(); say(['hs.goi.' + target]).then(() => setTimeout(() => { if (!busy) close(); }, 700));
    }, dur * 1000 + 80);
  }
  btn.onclick = spin; $('#pick-close').onclick = close; $('#pick-reset').onclick = () => { called.clear(); infoText(); idle(); };
  return { open, close, spin };
})();
document.addEventListener('click', e => { if (e.target.closest('[data-call]')) Picker.open(); });
/* Cài đặt */
const setEl = $('#settings');
function syncBtns() {
  $('#b-voice').setAttribute('aria-pressed', settings.voiceOn); $('#b-voice').textContent = settings.voiceOn ? 'Giọng đọc: bật' : 'Giọng đọc: tắt';
  $('#b-auto').setAttribute('aria-pressed', settings.autoRead); $('#b-auto').textContent = settings.autoRead ? 'Tự đọc slide: bật' : 'Tự đọc slide: tắt';
}
const saveS = () => { try { localStorage.setItem('xhl.caidat', JSON.stringify(settings)); } catch (e) {} };
$('#b-settings').onclick = () => {
  $('#set-voice-on').checked = settings.voiceOn; $('#set-auto').checked = settings.autoRead; $('#set-sfx').checked = settings.sfx; $('#set-cap').checked = !!settings.phuDe; $('#set-truong').value = CFG.truong || ''; $('#set-lop').value = LOP.ten || ''; $('#set-hs').value = LOP.hs.map(h => h.goi && h.goi !== h.ten.split(' ').pop() ? `${h.ten}, ${h.goi}` : h.ten).join('\n'); $('#set-rate').value = settings.rate;
  Voice.load();
  const nCau = Object.keys(BAI.giong || {}).length, nTong = Object.keys(BAI.loi || {}).length;
  $('#set-info').textContent = `Bài: ${BAI.so_bai || BAI.ma} · Giáo viên: ${GV.ten || '(giọng mặc định)'} · Lớp: ${LOP.ten || '(chưa có)'} · Giọng thu sẵn: ${nCau}/${nTong} câu.`;
  setEl.hidden = false;
};
const closeSet = () => { settings.voiceOn = $('#set-voice-on').checked; settings.autoRead = $('#set-auto').checked; settings.sfx = $('#set-sfx').checked; settings.phuDe = $('#set-cap').checked; if (!settings.phuDe) $('#caption').hidden = true;
  const hs = parseHS($('#set-hs').value), cu = JSON.stringify(LOP.hs), lop = $('#set-lop').value.trim(), truong = $('#set-truong').value.trim();
  const doi = JSON.stringify(hs) !== cu || lop !== (LOP.ten || '') || truong !== (CFG.truong || '');
  if (doi) { settings.hsRieng = hs; settings.lopRieng = lop; settings.truongRieng = truong; } settings.rate = +$('#set-rate').value; settings.ttsVoice = $('#set-tts').value; saveS(); syncBtns(); setEl.hidden = true; if (doi) location.reload(); };
$('#set-close').onclick = closeSet;
setEl.addEventListener('click', e => { if (e.target === setEl) closeSet(); });
$('#set-score-reset').onclick = () => { try { localStorage.removeItem('xhl.diem.' + (LOP.ma || 'mau')); } catch (e) {} $('#set-info').textContent = 'Đã xóa điểm cộng của lớp trên máy này. Tải lại trang để cập nhật.'; };
/* Thanh điều khiển, phím tắt */
function toggleNotes() { notesEl.hidden = !notesEl.hidden; $('#b-notes').setAttribute('aria-pressed', !notesEl.hidden); fit(); }
function fullscreen() { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); } catch (e) {} }
$('#b-prev').onclick = () => go(cur - 1); $('#b-next').onclick = () => go(cur + 1); $('#b-call').onclick = () => Picker.open(); $('#b-listen').onclick = narrate;
$('#b-voice').onclick = () => { settings.voiceOn = !settings.voiceOn; if (!settings.voiceOn) Voice.stop(); saveS(); syncBtns(); };
$('#b-auto').onclick = () => { settings.autoRead = !settings.autoRead; saveS(); syncBtns(); if (settings.autoRead) narrate(); else Voice.stop(); };
$('#b-pen').onclick = togglePen; $('#b-clear').onclick = clearInk; $('#b-notes').onclick = toggleNotes; $('#b-full').onclick = fullscreen;
document.addEventListener('keydown', e => {
  if (!setEl.hidden) { if (e.key === 'Escape') closeSet(); return; }
  const t = e.target;
  if (t.matches && t.matches('input, textarea, select')) { if (e.key === 'Escape') t.blur(); return; }
  if ((e.key === ' ' || e.key === 'Enter') && t.matches && t.matches('button, [draggable]')) return;
  if (!$('#picker').hidden) { if (e.key === 'Escape') Picker.close(); else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); Picker.spin(); } return; }
  const k = e.key;
  if (['ArrowRight', 'PageDown', ' ', 'ArrowDown'].includes(k)) { e.preventDefault(); go(cur + 1); }
  else if (['ArrowLeft', 'PageUp', 'ArrowUp'].includes(k)) { e.preventDefault(); go(cur - 1); }
  else if (k === 'Home') go(0); else if (k === 'End') go(slides.length - 1);
  else if (/^[nN]$/.test(k)) toggleNotes(); else if (/^[bB]$/.test(k)) togglePen(); else if (/^[cC]$/.test(k)) clearInk();
  else if (/^[fF]$/.test(k)) fullscreen(); else if (/^[gG]$/.test(k)) Picker.open(); else if (/^[lL]$/.test(k)) narrate(); else if (/^[pP]$/.test(k)) (TuChay.on ? TuChay.tat() : TuChay.bat());
  else if (k === 'Escape') { tMenu.hidden = true; Voice.stop(); if (pen) togglePen(); }
});
/* =================== TỰ CHẠY CẢ BÀI ===================
   Giảng slide → (slide tương tác) chờ học sinh làm, có thanh đếm ngược → tự sang slide sau.
   Học sinh vẫn bấm, chọn, kéo thả, gõ đáp án bình thường: có thao tác thì chờ thêm, làm đúng hết thì rút ngắn;
   đang nghe nhận xét / đang quay gọi tên / mở cài đặt / bật bút vẽ thì đồng hồ dừng. Bấm ô đếm ngược để giữ slide. */
const TuChay = (() => {
  const TUONG_TAC = new Set(['cau-hoi', 'the-chon', 'mo-phong', 'mo-phong-roi', 'bang-gia-tri', 'kham-pha-do-thi', 'tu-ve-diem', 'ghep-do-thi',
    'tro-choi-doan-ham', 'cong-parabol', 'chon-khoang', 'kham-pha-dao-ham', 'bang-bien-thien']);
  const GIAY_MOI_CAU = 25, GIAY_NOI_DUNG = 2, GIAY_KHI_THAO_TAC = 15, GIAY_SAU_KHI_DUNG = 6, GIAY_XEM_LOI_GIAI = 6;
  const btn = $('#b-play'), chip = $('#tc-chip');
  let on = false, giu = false, tok = 0, dem = null, con = 0, tong = 1, soCau = 1, dung = 0, docXong = false, daLo = false, dangLo = false;
  const tuongTac = () => TUONG_TAC.has(slides[cur].sl.loai);
  const dangNoi = () => $('#tutor').classList.contains('talking');
  const vuong = () => !setEl.hidden || !$('#picker').hidden || pen || document.hidden;
  function nut() { btn.setAttribute('aria-pressed', on); btn.textContent = on ? '⏸ Dừng tự chạy' : '▶ Tự chạy'; if (!on) chip.hidden = true; }
  function ve() {
    let chu;
    if (!docXong) chu = 'Tự chạy · đang giảng…';
    else if (dangLo) chu = 'Hết giờ · cùng xem đáp án và lời giải';
    else if (giu) chu = 'Đang giữ slide · bấm để chạy tiếp';
    else if (vuong()) chu = 'Tự chạy tạm dừng';
    else if (dangNoi()) chu = 'Đang nghe nhận xét…';
    else chu = daLo ? `Xem lại lời giải · sang slide sau ${Math.ceil(con)} giây` : tuongTac() ? `Các em làm bài · hết giờ sau ${Math.ceil(con)} giây` : `Sang slide sau ${Math.ceil(con)} giây`;
    chip.hidden = false; chip.classList.toggle('giu', giu);
    chip.innerHTML = `<span>${chu}</span><i style="width:${docXong ? Math.max(0, Math.min(100, con / tong * 100)) : 100}%"></i>`;
  }
  async function vao() {
    if (!on || chaoMo) return;
    const my = ++tok; clearInterval(dem); docXong = false; giu = false; dung = 0; daLo = false; dangLo = false;
    const s = slides[cur];
    soCau = Math.max(1, $$('.qhost', s.el).length);
    tong = con = tuongTac() ? Math.min(90, GIAY_MOI_CAU * soCau + 5) : GIAY_NOI_DUNG;
    ve();
    if (s.sl.giang !== false) await say([s.sl.id + '.giang']);
    if (my !== tok || !on) return;
    docXong = true;
    if (cur >= slides.length - 1) { ketThuc(); return; }
    ve();
    dem = setInterval(() => {
      if (my !== tok || !on) { clearInterval(dem); return; }
      if (!giu && !vuong() && !dangNoi() && !dangLo) con -= .25;
      ve();
      if (con > 0 || dangLo) return;
      if (!daLo && tuongTac()) { loDapAn(my); return; }
      clearInterval(dem); go(cur + 1);
    }, 250);
  }
  // Hết giờ: hiện đáp án đúng + lời giải của mọi câu chưa làm đúng trên slide, đọc to, rồi cho xem lại
  async function loDapAn(my) {
    daLo = true;
    const s = slides[cur], doc = [s.el, ...$$('.qz', s.el)].filter(x => typeof x.__lo === 'function').flatMap(x => x.__lo() || []);
    if (!doc.length) { con = 0; return; }  // đã làm đúng hết / không có đáp án để lộ: sang slide luôn
    dangLo = true; ve(); SFX.ding();
    s.el.querySelector('.qfb:not([hidden]), .checked')?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    const coGiongHetGio = (LOP.giong || {})['chung.het-gio'] || (BAI.giong || {})['chung.het-gio'];  // chỉ đọc câu dẫn khi có sẵn giọng thầy cô
    await say((coGiongHetGio ? ['chung.het-gio'] : []).concat(doc));
    if (my !== tok || !on) return;
    dangLo = false; tong = con = GIAY_XEM_LOI_GIAI; ve();
  }
  function ketThuc() {
    chip.hidden = false; chip.classList.remove('giu'); chip.innerHTML = '<span>Hết bài · Cảm ơn các em!</span><i style="width:100%"></i>';
    SFX.moMan('taDa'); on = false; btn.setAttribute('aria-pressed', false); btn.textContent = '▶ Tự chạy';
    setTimeout(() => { if (!on) chip.hidden = true; }, 6000);
  }
  function bat() { on = true; nut(); if (chaoMo) batDau(); else vao(); }
  function tat() { on = false; tok++; clearInterval(dem); nut(); }
  // Học sinh thao tác trên slide: chờ thêm cho các em làm xong
  ['pointerdown', 'keydown', 'input'].forEach(t => stage.addEventListener(t, e => {
    if (!on || !docXong || (e.target.closest && e.target.closest('#hud, #tutor'))) return;
    if (tuongTac() && con < GIAY_KHI_THAO_TAC) { con = GIAY_KHI_THAO_TAC; tong = Math.max(tong, con); }
  }, true));
  // Làm đúng hết các câu trên slide: không bắt cả lớp chờ đủ giờ; làm sai thì cho thêm thời gian làm lại
  const goc = { good: SFX.good, bad: SFX.bad };
  SFX.good = (...a) => { if (on && docXong && ++dung >= soCau) con = Math.min(con, GIAY_SAU_KHI_DUNG); return goc.good(...a); };
  SFX.bad = (...a) => { if (on && docXong && tuongTac()) { con = Math.max(con, GIAY_KHI_THAO_TAC); tong = Math.max(tong, con); } return goc.bad(...a); };
  btn.onclick = () => (on ? tat() : bat());
  chip.onclick = () => { if (on && docXong) { giu = !giu; ve(); } };
  return { get on() { return on; }, vao, bat, tat };
})();

/* =================== MÀN HÌNH CHÀO (trước khi vào bài) =================== */
const chao = document.createElement('div');
chao.id = 'man-chao';
if (CFG.anh_truong) chao.classList.add('co-anh');
const lopTen = LOP.ten ? `Lớp ${LOP.ten}` : '';
// Nền: hình minh họa theo nội dung bài (trạm chọn kiểu BAI.minh_hoa), không dùng chung một ảnh cho mọi bài
chao.innerHTML = (CFG.anh_truong ? `<div class="mc-nen mc-nen-anh" style="background-image:url('${CFG.anh_truong}')"></div>`  // ảnh trường / ảnh giáo viên làm nền
  : `<div class="mc-nen mc-nen-mau">${minhHoa(BAI.minh_hoa, 'nen')}</div>`) + `<div class="mc-phu"></div>
  <div class="mc-tren">${CFG.logo ? `<img class="mc-logo" src="${CFG.logo}" alt="">` : ''}<div class="mc-truong">${CFG.truong ? `<span>Trường</span><b>${CFG.truong.replace(/^trường\s+/i, '')}</b>` : ''}</div></div>
  <div class="mc-giua">
    <div class="mc-mon">${[BAI.mon && BAI.lop ? `Môn ${BAI.mon} ${BAI.lop}` : '', lopTen].filter(Boolean).join(' · ')}</div>
    <h1 class="mc-ten">${tx(BAI.tieu_de || '')}</h1>
    <div class="mc-bai">${tx([BAI.so_bai, BAI.bo_sach].filter(Boolean).join(' · '))}</div>
  </div>
  <div class="mc-duoi">
    <div class="mc-gv">${GV.anh ? `<img src="${GV.anh}" alt="">` : ''}<div><span>Giáo viên</span><b>${GV.ten || ''}</b></div></div>
    <div class="mc-nut"><button class="mc-tuchay" type="button" title="Bài giảng tự chạy từ đầu đến cuối, học sinh vẫn làm bài được">▶ Tự chạy cả bài</button><button class="mc-batdau" type="button">Bắt đầu</button></div>
  </div>`;
stage.appendChild(chao);
let chaoMo = true;
function batDau() {
  if (!chaoMo) return; chaoMo = false;
  SFX.moMan(); chao.classList.add('mc-tat');
  setTimeout(() => { chao.hidden = true; go(0, true); if (!TuChay.on && settings.autoRead) narrate(); }, 5300);
}
$('.mc-batdau', chao).onclick = batDau;
$('.mc-tuchay', chao).onclick = () => TuChay.bat();
document.addEventListener('keydown', e => { if (chaoMo && ['Enter', ' ', 'ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); batDau(); } }, true);

/* Khởi động */
syncBtns();
let start = 0;
try { const m = /^#s(\d+)$/.exec(location.hash); if (m) start = Math.min(slides.length, +m[1]) - 1; } catch (e) {}
window.addEventListener('resize', fit);
document.addEventListener('fullscreenchange', () => setTimeout(fit, 50));
fit(); slides[0].el.classList.add('on'); go(Math.max(0, start), true);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
window.__XHL = { go, slides, W };
})();
