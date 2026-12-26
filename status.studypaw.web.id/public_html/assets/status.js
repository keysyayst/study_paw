'use strict';
const get = (id) => document.getElementById(id);
const set = (id, value) => {
  if (get(id).textContent !== value) get(id).textContent = value;
};
const icon = (name) =>
  `<svg class="ico" aria-hidden="true"><use href="assets/icons.svg#${name}"></use></svg>`;
const empty = (name, text, color = 'violet') =>
  `<div class="empty"><span class="badge ${color}">${icon(name)}</span>${text}</div>`;
const numbers = new Intl.NumberFormat('id-ID');
const n = (v) => numbers.format(v);
const ratio = (v, total) => {
  if (!total) return '—';
  const p = (100 * v) / total;
  if (p > 99.99 && p < 100) return '>99,99%';
  if (p > 0 && p < 0.01) return '<0,01%';
  return p.toLocaleString('id-ID', { maximumFractionDigits: 2 }) + '%';
};
const timeFormat = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const dayFormat = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  day: 'numeric',
  month: 'short',
});
const clock = (t) => timeFormat.format(t * 1000).replace('.', ':');
const day = (t) => dayFormat.format(t * 1000);
const stamp = (t) => day(t) + ' ' + clock(t);
const periodTitle = { 1: '24 jam', 7: '7 hari', 30: '30 hari' };
let days = 1,
  data = null,
  unavailable = false,
  loading = false,
  limit = 5,
  stale = false;
const current = () => data?.windows?.[days];
const noData = 'Belum ada pemeriksaan';
const refresh = get('refresh');

function banner() {
  const last = data?.last;
  stale = !!last && (Date.now() / 1000 - last.at > 180 || last.at > Date.now() / 1000 + 180);
  let state = '';
  let title = 'Menunggu pemeriksaan pertama';
  let label = 'Belum ada data';
  let description = 'Status StudyPaw akan muncul setelah pemeriksaan pertama selesai.';
  if (unavailable || stale) {
    state = 'stale';
    label = 'Status belum diketahui';
    title = unavailable ? 'Data terbaru belum terbaca' : 'Pemantauan terjeda';
    description = last
      ? 'Ringkasan di bawah menggunakan hasil terakhir yang tersedia.'
      : 'Coba perbarui halaman sebentar lagi untuk melihat status layanan.';
  } else if (last) {
    state = last.ok ? 'ok' : 'down';
    label = last.ok ? 'Layanan normal' : 'Terdeteksi gangguan';
    title = last.ok ? 'StudyPaw bisa diakses' : 'Akses StudyPaw terganggu';
    description = last.ok
      ? `Halaman masuk berhasil dibuka dalam ${n(last.ms)} ms.`
      : last.label + '. Pemantau akan mencoba lagi pada pemeriksaan berikutnya.';
  }
  get('hero').className = 'hero ' + state;
  set('signal', label);
  set('headline', title);
  set('subtitle', description);
  set('checked', last ? 'Dicek ' + stamp(last.at) + ' WIB' : 'Diperbarui setiap menit');
  document.title = label + ' · Status StudyPaw';
}

function interval(i) {
  const w = current();
  const width = (w.to - w.from) / w.bins.length;
  const from = w.from + i * width,
    end = from + width - 60;
  return stamp(from) + ' – ' + (day(from) === day(end) ? clock(end) : stamp(end)) + ' WIB';
}
function description(i) {
  const b = current().bins[i];
  return (
    interval(i) +
    '\n' +
    (b.total
      ? `${n(b.ok)} dari ${n(b.total)} berhasil · ${ratio(b.ok, b.total)}` +
        (b.ms === null ? '' : '\nRespons rata-rata ' + n(b.ms) + ' ms')
      : 'Tanpa data')
  );
}
const tip = get('tip');
const hide = () => (tip.hidden = true);
function show(el, index) {
  tip.textContent = description(index);
  tip.hidden = false;
  const pos = el.getBoundingClientRect();
  tip.style.left =
    Math.max(
      8,
      Math.min(innerWidth - tip.offsetWidth - 8, pos.left + pos.width / 2 - tip.offsetWidth / 2),
    ) + 'px';
  tip.style.top =
    (pos.top > tip.offsetHeight + 18 ? pos.top - tip.offsetHeight - 10 : pos.bottom + 10) + 'px';
}
function controls(container, classFor, chart = false) {
  const bins = current()?.bins ?? Array({ 1: 48, 7: 56, 30: 60 }[days]).fill({ total: 0 });
  const buttons = bins.map((bin, i) => {
    const button = document.createElement('button');
    button.className = classFor(bin);
    button.tabIndex = i === bins.length - 1 && current() ? 0 : -1;
    if (!current()) {
      button.disabled = true;
      button.setAttribute('aria-hidden', 'true');
      button.style.cursor = 'default';
      return button;
    }
    button.setAttribute('aria-label', (chart ? 'Respons. ' : 'Ketersediaan. ') + description(i));
    ['mouseenter', 'focus', 'click'].forEach((evt) =>
      button.addEventListener(evt, () => show(button, i)),
    );
    ['mouseleave', 'blur'].forEach((evt) => button.addEventListener(evt, hide));
    button.addEventListener('keydown', (e) => {
      const next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: bins.length - 1 }[e.key];
      if (next !== undefined && buttons[next]) {
        e.preventDefault();
        button.tabIndex = -1;
        buttons[next].tabIndex = 0;
        buttons[next].focus();
      }
    });
    return button;
  });
  container.replaceChildren(...buttons);
}
window.addEventListener('scroll', hide, { passive: true });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') hide();
});
document.addEventListener('pointerdown', hide);
function axis(id, enabled) {
  const w = current();
  const holder = get(id);
  holder.replaceChildren();
  if (!enabled) return;
  const parts = innerWidth < 650 ? 2 : 4;
  for (let i = 0; i <= parts; i++) {
    const t = w ? w.from + Math.floor(((w.to - 60 - w.from) * i) / parts) : 0;
    const item = document.createElement('span');
    item.textContent = w
      ? days === 1 && i > 0 && i < parts
        ? clock(t)
        : days === 1 || i === 0 || i === parts
          ? stamp(t)
          : day(t)
      : i === 0
        ? periodTitle[days] + ' lalu'
        : i === parts
          ? 'Sekarang'
          : '';
    holder.append(item);
  }
}
function chart() {
  hide();
  const w = current(),
    box = get('graph');
  axis('timeAxis', true);
  axis('graphAxis', !!w?.ok);
  if (!w?.ok) {
    box.innerHTML = empty(
      'chart-no-axes-column',
      'Grafik akan muncul setelah ada pemeriksaan yang berhasil.',
    );
    return;
  }
  const width = box.clientWidth;
  const height = innerWidth < 650 ? 142 : 168;
  const left = 46,
    step = (width - left) / w.bins.length;
  const max = Math.max(...w.bins.map((b) => b.ms || 0));
  const peak = Math.ceil(max / 40) * 40;
  let svg = `<svg aria-hidden="true" viewBox="0 0 ${width} ${height}"><defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#a385e8" stop-opacity=".25"/><stop offset="1" stop-color="#a385e8" stop-opacity=".02"/></linearGradient></defs>`;
  for (let i = 0; i <= 4; i++) {
    const y = (i * height) / 4;
    svg += `<text fill="#796a61" font-size="10" x="0" y="${y + 3}">${n((peak * (4 - i)) / 4)}</text><path stroke="#eae2dc" stroke-dasharray="4 4" d="M${left} ${y}H${width}"/>`;
  }
  // Draw each uninterrupted series independently. Never interpolate missing intervals.
  let points = [];
  function finish() {
    if (!points.length) return;
    if (points.length > 1) {
      const path = 'M' + points.map((p) => p.join(' ')).join(' L');
      svg += `<path d="${path}V${height}H${points[0][0]}Z" fill="url(#area)"/><path d="${path}" fill="none" stroke="#8963c9" stroke-width="2.7" stroke-linejoin="round"/>`;
    }
    points.forEach(
      ([x, y]) =>
        (svg += `<circle cx="${x}" cy="${y}" r="${points.length === 1 ? 5 : 2.8}" fill="#8963c9" stroke="#fff" stroke-width="1.2"/>`),
    );
    points = [];
  }
  w.bins.forEach((b, i) => {
    if (b.ms === null) return finish();
    points.push([left + (i + 0.5) * step, height - (b.ms / peak) * height]);
  });
  finish();
  box.innerHTML = svg + '</svg><div class="dots"></div>';
  controls(box.querySelector('.dots'), () => '', true);
}
function events() {
  const w = current(),
    list = get('events');
  list.replaceChildren();
  set('zone', 'WIB · ' + periodTitle[days] + ' terakhir');
  if (!w?.incidentCount) {
    list.innerHTML = w
      ? empty('circle-check', 'Tidak ada gangguan dalam pemeriksaan yang tercatat.', 'mint')
      : empty('history', 'Riwayat akan tersedia setelah pemantauan dimulai.', 'peach');
    return;
  }
  w.events.slice(0, limit).forEach((item) => {
    const status = (stale || unavailable) && item.state === 'ongoing' ? 'unknown' : item.state;
    const [name, color, symbol] = {
      resolved: ['Pulih', 'mint', 'circle-check'],
      unknown: ['Pemulihan belum diketahui', 'honey', 'circle-dashed'],
      ongoing: ['Berlangsung', 'rose', 'circle-alert'],
    }[status];
    const row = document.createElement('article');
    row.className = 'event';
    row.innerHTML = `<span class="badge ${color}">${icon(symbol)}</span><div><strong></strong><p></p></div><span class="pill ${color}">${name}</span>`;
    row.querySelector('strong').textContent = item.reason;
    let end = item.recovered || item.last;
    const range =
      stamp(item.start) +
      (item.start === end ? '' : ' – ' + (day(item.start) === day(end) ? clock(end) : stamp(end)));
    row.querySelector('p').textContent =
      range +
      ' WIB · ' +
      n(item.count) +
      ' pemeriksaan gagal' +
      (item.recovered
        ? ' · Pulih dalam ±' + n(Math.max(1, Math.round((end - item.start) / 60))) + ' menit'
        : '');
    list.append(row);
  });
  if (w.events.length > limit) {
    const button = document.createElement('button');
    button.textContent = 'Lihat lebih banyak';
    button.className = 'more btn';
    button.onclick = () => {
      limit += 5;
      events();
    };
    list.append(button);
  } else if (w.events.length < w.incidentCount) {
    const note = document.createElement('p');
    note.textContent = 'Menampilkan 50 gangguan terbaru.';
    list.append(note);
  }
}
function render() {
  banner();
  const w = current();
  set('latency', w && !w.ok ? 'Belum ada respons berhasil' : 'Rata-rata saat tersedia');
  set('uptime', w ? ratio(w.ok, w.total) : '—');
  set('response', w?.ms != null ? n(w.ms) + ' ms' : '—');
  set('count', w ? n(w.incidentCount) : '—');
  set('success', w ? `${n(w.ok)} dari ${n(w.total)} berhasil` : noData);
  set('failures', w ? n(w.total - w.ok) + ' pemeriksaan gagal' : noData);
  set(
    'coverage',
    w ? `Cakupan ${ratio(w.total, 1440 * days)} · ${n(w.total)} pemeriksaan` : 'Cakupan belum tersedia',
  );
  controls(get('timeline'), (b) =>
    !b.total ? 'none' : b.ok === b.total ? 'good' : !b.ok ? 'bad' : 'mixed',
  );
  chart();
  events();
}
document.querySelectorAll('[data-days]').forEach(
  (btn) =>
    (btn.onclick = () => {
      days = Number(btn.dataset.days);
      document
        .querySelectorAll('[data-days]')
        .forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      limit = 5;
      render();
      set('notice', 'Periode ' + periodTitle[days] + '. Uptime ' + get('uptime').textContent);
    }),
);
async function load(manual = false) {
  if (loading) return;
  loading = true;
  refresh.disabled = true;
  const abort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), 10000);
  try {
    const res = await fetch('./live.json?t=' + Date.now(), { cache: 'no-store', signal: abort.signal });
    if (!res.ok) throw Error();
    const json = await res.json();
    if (
      json.version !== 1 ||
      json.last === undefined ||
      (json.last &&
        (!Number.isFinite(json.last.at) ||
          ![1, 7, 30].every(
            (d) => Array.isArray(json.windows[d].bins) && Array.isArray(json.windows[d].events),
          )))
    )
      throw Error();
    data = json;
    unavailable = false;
  } catch {
    unavailable = true;
  } finally {
    clearTimeout(timeout);
    loading = false;
    refresh.disabled = false;
  }
  render();
  if (manual) {
    set('notice', unavailable ? 'Data belum terbaca' : 'Data dimuat ulang');
    refresh.querySelector('span').textContent = unavailable ? 'Coba lagi' : 'Dimuat';
    setTimeout(() => (refresh.querySelector('span').textContent = 'Perbarui'), 1400);
  }
}
refresh.addEventListener('click', () => load(true));
let resize;
addEventListener('resize', () => {
  clearTimeout(resize);
  resize = setTimeout(chart, 140);
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) load();
});
setInterval(() => {
  if (!document.hidden) load();
}, 60000);
load();
