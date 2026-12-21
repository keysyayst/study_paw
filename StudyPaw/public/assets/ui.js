export const $ = (selector) => document.querySelector(selector);
export const esc = (value = '') =>
    String(value ?? '').replace(
        /[&<>"']/g,
        (s) =>
            ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;',
            })[s],
    );

export const icons = (name, size = 20) =>
    `<svg width="${size}" height="${size}" class="ico" aria-hidden="true"><use href="/assets/icons.svg#${name}"></use></svg>`;
export const btn = (act, label, icon = '', cls = 'soft', data = '') =>
    `<button type="button" class="${cls}" data-act="${act}" ${data}>${icon ? icons(icon, 17) : ''}${label}</button>`;
export const ib = (act, icon, label, data = '', cls = 'icon-btn') =>
    btn(act, '', icon, cls, `aria-label="${label}" title="${label}" ${data}`);
export const modes = ['Pomodoro', 'Feynman', 'Active Recall', 'Spaced Repetition'];
export const tips = [
    'Fokus dan istirahat bergantian.',
    'Jelaskan materi dengan bahasamu sendiri.',
    'Jawab kartu tanpa melihat jawabannya.',
    'Ulangi kartu sesuai jadwal ingatan.',
];
export const subjects = ['Programming', 'Networking', 'Cybersecurity'];
export const meta = {
    home: ['Beranda', 'house', ''],
    focus: ['Ruang Fokus', 'timer', 'Pilih cara belajar yang cocok untuk sesi ini.'],
    tasks: ['Tugas Saya', 'list-checks', 'Atur tugas dan tenggatmu satu per satu.', 'tugas'],
    stats: ['Statistik', 'chart-no-axes-column', 'Lihat durasi belajar dan riwayat sesimu.'],
    notes: ['Smart Notes', 'notebook-pen', 'Simpan materi dan ide per mata kuliah.', 'catatan'],
    cards: ['Flashcard', 'layers', 'Uji ingatanmu dengan latihan singkat.', 'kartu'],
    papers: [
        'Research Manager',
        'library-big',
        'Kelola bacaan, DOI, dan ringkasan penelitian.',
        'referensi',
    ],
    thesis: [
        'Progres Skripsi',
        'graduation-cap',
        'Catat revisi dan perkembangan setiap tahap.',
        'tahap',
    ],
    roadmap: ['Learning Roadmap', 'map', 'Susun target kemampuan dan pantau perkembangannya.', 'target'],
    settings: ['Pengaturan', 'settings', 'Sesuaikan akun dan kebiasaan belajarmu.'],
};
export const ymd = (date = Date.now()) =>
    new Intl.DateTimeFormat('sv-SE', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(new Date(date));
export const dayPlus = (day, n) => ymd(Date.parse(day + 'T12:00:00+07:00') + n * 86400000);
export const dateText = (date, format = { day: 'numeric', month: 'short', year: 'numeric' }) =>
    new Date(date.length === 10 ? date + 'T12:00:00+07:00' : date).toLocaleDateString('id-ID', {
        timeZone: 'Asia/Jakarta',
        ...format,
    });
export function duration(s) {
    const m = Math.floor(s / 60),
        h = Math.floor(m / 60);
    return m
        ? [h ? h + ' jam' : '', m % 60 ? (m % 60) + ' menit' : ''].filter(Boolean).join(' ')
        : s
          ? s + ' detik'
          : '0 menit';
}
export function toast(message) {
    $('#toast').textContent = message;
    $('#toast').classList.add('visible');
    clearTimeout(toast.timeout);
    toast.timeout = setTimeout(() => $('#toast').classList.remove('visible'), 3600);
}
export function modal(title, html) {
    const dialog = $('#modal');
    dialog.innerHTML = `<div class="section-head"><h2>${esc(title)}</h2>${ib('close', 'x', 'Tutup')}</div><div class="error" id="warning" hidden></div>${html}`;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
}
export async function api(path, method = 'GET', body) {
    const multipart = body instanceof FormData;
    if (multipart && method === 'PUT') {
        body.append('_method', 'PUT');
        method = 'POST';
    }
    const res = await fetch(path, {
        method,
        headers: {
            Accept: 'application/json',
            ...(multipart ? {} : { 'Content-Type': 'application/json' }),
            'X-CSRF-TOKEN': $('meta[name=csrf-token]').content,
        },
        body: multipart ? body : body ? JSON.stringify(body) : undefined,
        keepalive: path.startsWith('/workspace/') && new Blob([JSON.stringify(body)]).size < 60000,
        cache: 'no-store',
    });
    if (res.status === 401 || res.status === 419) {
        location.assign('/masuk');
        throw Error('Sesi berakhir. Silakan masuk lagi.');
    }
    if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw Error(
            res.status === 413
                ? 'PDF terlalu besar untuk pengaturan server saat ini.'
                : res.status === 429
                  ? 'Terlalu banyak permintaan. Coba lagi sebentar.'
                  : res.status >= 500
                    ? 'Server gagal memproses data. Coba lagi.'
                    : error.message || 'Gagal menyimpan data.',
        );
    }
    return res.status === 204 ? null : res.json();
}
export const color = (s) => {
    if (/skripsi|tesis|penelitian/i.test(s)) return 'lilac';
    if (/manajemen|program/i.test(s)) return 'blue';
    if (/jaringan|iot|network/i.test(s)) return 'green';
    return ['peach', 'green', 'lilac', 'blue'][(s || 'A').charCodeAt(0) % 4];
};
export const tag = (s, c = color(s)) => `<span class="tag ${c}">${esc(s)}</span>`;
export const progress = (p) =>
    `<div class="track" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><div style="width:${Math.min(100, p)}%"></div></div>`;
export const empty = (title, subtitle = '', act = '', label = '') => `<div class="empty">
    <img width="54" height="50" src="/assets/cat.svg" alt=""><strong>${esc(title)}</strong>
    ${subtitle ? `<p>${esc(subtitle)}</p>` : ''}${act ? btn(act, label, 'plus') : ''}</div>`;
export const field = (label, name, value = '', type = 'text', extra = '') =>
    `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
export const select = (
    label,
    name,
    value,
    opts,
    extra = '',
) => `<label>${label}<select name="${name}" ${extra}>
    ${opts.map((item) => `<option ${item === value ? 'selected' : ''}>${esc(item)}</option>`).join('')}</select></label>`;
export const area = (label, name, value, rows = 4, extra = '') =>
    `<label>${label}<textarea name="${name}" rows="${rows}" ${extra}>${esc(value)}</textarea></label>`;
export const submit = (text = 'Simpan') => `<button class="primary" type="submit">${text}</button>`;
export const form = (id, html, label, extra = '') =>
    `<form class="stack" data-form="${id}" ${extra}>${html}${submit(label)}</form>`;

// Original mini illustrations for the four methods.
const drawings = [
    `<path d="M24 13C2 5-4 40 18 43Q24 45 30 43C52 39 46 5 24 13Z" fill="#ff836b"/>
    <path d="M24 14Q18 4 11 7L17 13L10 18L22 16L25 22L28 16L37 17L31 12L37 7Q28 6 24 14Z" fill="#87bf7f"/>
    <path d="M10 26Q9 22 13 20" stroke="#ffded6" stroke-width="3"/>`,
    `<path d="M16 33C16 27 10 26 10 17A14 14 0 0 1 38 17C38 26 32 28 32 33Z" fill="#ffdc6e"/>
    <path d="M20 33L18 21L23 25L29 21L27 33M18 39H30M21 43H27"/><path d="M4 18H1M43 18H47M6 6L4 4M42 6L44 4"/>`,
    `<rect x="4" y="8" width="28" height="32" rx="5" fill="#a299e6" transform="rotate(-12 18 24)"/>
    <rect x="14" y="8" width="29" height="34" rx="5" fill="#ddd0ff" transform="rotate(9 29 24)"/>
    <path d="M26 20C26 14 35 16 34 21Q34 23 30 24L29 27M28 32L28 32.5" stroke-width="3"/>`,
    `<rect x="5" y="9" width="38" height="33" rx="6" fill="#fbfff7"/><path d="M5 20V14Q5 9 11 9H37Q43 9 43 14V20Z" fill="#7fcbaa"/>
    <path d="M15 5V13M33 5V13M18 30L23 35L31 26" stroke-width="3"/>`,
];
export const picture = (i) =>
    `<svg class="method-art" viewBox="0 0 48 48" stroke="#624436" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${drawings[i]}</svg>`;
