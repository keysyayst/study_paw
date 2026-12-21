import { scheduleSave, flushAll } from './workspace.js';
import {
    $,
    esc,
    icons as ic,
    btn,
    ib,
    modes,
    tips,
    subjects,
    meta,
    ymd,
    dayPlus,
    dateText,
    duration,
    toast,
    modal,
    api,
    color,
    tag,
    progress,
    empty,
    field,
    area,
    select,
    submit,
    form,
    picture,
} from './ui.js';
import { Timer, token } from './timer.js';

let state,
    timer,
    page,
    filter = '',
    query = '',
    taskDay = '',
    studyDeck = '',
    practice = null,
    stage = 0;
let saving = false,
    pending = null,
    statsDay = '';
const records = (k) =>
    state.items
        .filter((x) => x.kind === k)
        .map((x) => ({ ...x.data, id: x.id, changed: x.updated_at, example: x.example }));
const record = (id) => {
    const x = state.items.find((item) => item.id === +id);
    if (!x) throw Error('Item tidak ditemukan. Muat ulang halaman.');
    return { ...x.data, id: x.id, kind: x.kind };
};
const ident = (id) => `data-id="${id}"`;
const unique = (values) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
const courses = (kind) => unique(records(kind).map((d) => d.subject));
const due = () => records('cards').filter((d) => d.due <= state.today);
const todays = () => records('tasks').filter((d) => d.day === state.today);
const overdue = () => records('tasks').filter((d) => d.day < state.today && !d.done);
const sum = (logs) => logs.reduce((v, s) => v + Number(s.seconds), 0);
const totals = () =>
    state.sessions.reduce((a, s) => {
        a[s.day] = (a[s.day] || 0) + Number(s.seconds);
        return a;
    }, {});
const illustration = () => $('#illustration').innerHTML;
const smile = `<svg class="sun" viewBox="0 0 42 42" fill="none" stroke="#f3a320" stroke-width="2.6" stroke-linecap="round" aria-hidden="true">
    <path d="M21 1v4M21 37v4M1 21h4M37 21h4M7 7l3 3m22 22 3 3M7 35l3-3M32 10l3-3"/>
    <circle cx="21" cy="21" r="12" fill="#ffd05d" stroke="#ffb731" stroke-width="1.8"/>
    <path d="M16 19v1M26 19v1M18 24q3 4 6 0" stroke="#743e25" stroke-width="2"/></svg>`;
const fire = `<svg width="18" height="19" viewBox="0 0 24 26" aria-hidden="true"><path fill="#ff7436" d="M12 25C1 25-2 13 6 7Q5 13 9 12Q7 6 13 0Q13 6 18 9L19 6C28 17 20 25 12 25"/><path fill="#ffdf67" d="M12 24Q5 22 10 15L11 18L14 12Q20 22 12 24"/></svg>`;

async function sync() {
    state = await api('/state');
    if (!timer) {
        timer = new Timer(state.user, state.timer);
        draftValues = state.draft || ['', '', '', ''];
    }
    timer.user = state.user;
}
function navigate() {
    const key = location.hash.slice(1);
    page = Object.hasOwn(meta, key) ? key : 'home';
    document.body.classList.remove('open');
    $('#modal').close();
    filter = '';
    query = '';
    statsDay = '';
    taskDay = state.today;
    render();
    window.scrollTo({ top: 0 });
}
function go(where) {
    if (page === where) render();
    else location.hash = where;
}
function header() {
    const counts = todays().filter((d) => !d.done).length;
    const link = (
        k,
    ) => `<a href="#${k}" class="nav-item ${page === k ? 'selected' : ''}" ${page === k ? 'aria-current="page"' : ''}>
        ${ic(meta[k][1])}${meta[k][0]}${k === 'tasks' && counts ? `<small>${counts}</small>` : ''}</a>`;
    $('#nav').innerHTML =
        `<div class="nav-title">Menu utama</div>${['home', 'focus', 'tasks', 'stats'].map(link).join('')}
        <div class="nav-title">Ruang belajar</div>${['notes', 'cards', 'papers', 'thesis', 'roadmap'].map(link).join('')}`;
    $('#side-settings').innerHTML = ic('settings') + 'Pengaturan';
    $('#side-settings').className = 'nav-item ' + (page === 'settings' ? 'selected' : '');
    const user = state.user;
    const greeting = page === 'home' ? `Hai, ${esc(user.name.split(' ')[0])}! ${smile}` : meta[page][0];
    document.title = meta[page][0] + ' · StudyPaw';
    $('#top').innerHTML = `${ib('menu', 'menu', 'Buka menu', '', 'icon-btn mobile')}
        <div class="intro"><h1>${greeting}</h1><p>${page === 'home' ? 'Yuk, belajar bareng Mochi hari ini!' : meta[page][2]}</p></div>
        <div class="top-tools">
            <div class="date">${ic('calendar-days', 18)}${dateText(state.today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
            ${ib('reminders', 'bell', 'Pengingat', '', 'bell icon-btn ' + (counts + due().length + overdue().length ? 'ping' : ''))}
            ${btn('profile', esc(Array.from(user.name)[0].toUpperCase()), '', 'avatar', 'aria-label="Profil akun"')}
        </div>`;
}
function hero() {
    const d = timer.data;
    return `<section class="hero ${timer.running && !d.rest ? 'lit' : ''} ${d.rest ? 'resting' : ''}">
        <div class="timer-ui">
            ${btn('choose', (d.rest ? 'Istirahat' : modes[d.index]) + ic('chevron-down', 15), 'timer', 'dropdown')}
            <div class="digits ${timer.label.length > 5 ? 'long' : ''}" data-clock>${timer.label}</div>
            <div class="actions">
                ${btn('play', timer.running ? 'Jeda' : timer.busy ? 'Lanjut' : d.rest ? 'Istirahat' : 'Mulai Fokus', timer.running ? 'pause' : 'play', 'primary start')}
                ${timer.busy && !d.rest ? ib('finish', 'check', 'Selesai dan simpan', '', 'circle save-time') : ''}
                ${ib('reset', d.rest ? 'skip-forward' : 'rotate-ccw', d.rest ? 'Lewati istirahat' : 'Atur ulang timer', '', 'circle')}
            </div>
        </div>${illustration()}</section>`;
}
function methods() {
    return `<section class="panel methods"><div class="section-head"><h2>${ic('sparkles')}Mode Belajar</h2></div>
        <div class="method-grid">${modes
            .map(
                (
                    m,
                    i,
                ) => `<button data-act="mode" data-index="${i}" class="method m${i}" title="${tips[i]}">
        ${picture(i)}<span>${m}</span>${ic('arrow-up-right', 15)}</button>`,
            )
            .join('')}</div></section>`;
}
function activity() {
    const t = totals(),
        today = state.today,
        amount = t[today] || 0,
        goal = Number(state.user.goal) * 60;
    let day = amount ? today : dayPlus(today, -1),
        streak = 0;
    while (t[day]) {
        streak++;
        day = dayPlus(day, -1);
    }
    const week = Array.from({ length: 7 }, (_, i) => dayPlus(today, i - 6));
    const peak = Math.max(60, ...week.map((k) => t[k] || 0));
    const m = Math.floor(amount / 60),
        h = Math.floor(m / 60);
    return `<section class="panel activity">
        <div class="section-head"><h2>${ic('chart-no-axes-column')}Waktu Belajar</h2>
        <span class="streak" title="Hari belajar berturut-turut">${fire}${streak} hari</span></div>
        <div class="today">${h ? `<b>${h}</b> jam ` : ''}<b>${m % 60}</b> menit <small>hari ini</small></div>
        ${progress(Math.round((100 * amount) / goal))}
        <div class="goal">Target harian ${duration(goal)}<strong>${Math.floor((100 * amount) / goal)}%</strong></div>
        <div class="week">${week
            .map(
                (
                    k,
                ) => `<button class="day ${k === today ? 'current' : ''}" data-act="day" data-day="${k}" title="${dateText(k)} · ${duration(t[k] || 0)}">
            <span><i style="height:${(100 * (t[k] || 0)) / peak}%"></i></span>${dateText(k, { weekday: 'short' }).slice(0, 3)}</button>`,
            )
            .join('')}</div>
    </section>`;
}
function taskRows(data, home = false) {
    return data
        .map(
            (d) => `<div class="task ${d.done ? 'checked' : ''}">
        ${ib('toggle', d.done ? 'check' : '', d.done ? 'Buka kembali' : 'Tandai selesai', ident(d.id), 'tick')}
        <button class="task-title" data-act="edit" ${ident(d.id)}>${esc(d.title)}
        ${home ? '' : `<small>${dateText(d.day)} · ${d.priority}${d.day < state.today && !d.done ? ' · Terlewat' : ''}</small>`}</button>
        ${tag(d.subject)}${home ? `<span title="Prioritas ${d.priority}" class="priority ${d.priority}">${ic('flag', 16)}</span>` : ib('remove', 'trash-2', 'Hapus', ident(d.id))}</div>`,
        )
        .join('');
}
function taskPanel() {
    const tasks = todays().sort((a, b) => Number(a.done) - Number(b.done));
    const checked = tasks.filter((t) => t.done).length;
    return `<section class="panel task-panel">
        <div class="section-head"><h2>${ic('list-checks')}Tugas Hari Ini<span class="num">${checked}/${tasks.length}</span></h2>
        <a class="more" href="#tasks">Lihat semua ${ic('chevron-right', 15)}</a></div>
        <div class="tasklist">${tasks.length ? taskRows(tasks.slice(0, 4), true) : empty('Hari ini masih kosong', 'Tambahkan target kecil untuk memulai.')}</div>
        ${btn('new-task', 'Tambah tugas', 'plus', 'add-task')}</section>`;
}
function home() {
    const notes = records('notes').slice(0, 3);
    return `<div class="dashboard">${hero()}${activity()}${taskPanel()}${methods()}</div>
        <section class="recent"><div class="section-head"><h2>${ic('notebook-pen')}Catatan Terbaru</h2>
        <a class="more" href="#notes">Lihat semua ${ic('chevron-right', 15)}</a></div>
        <div class="grid">${notes.length ? notes.map(noteTile).join('') : btn('new-note', 'Tulis catatan pertama', 'plus', 'soft')}</div></section>`;
}
function render() {
    header();
    const body =
        page === 'home'
            ? home()
            : page === 'focus'
              ? focus()
              : page === 'stats'
                ? stats()
                : page === 'settings'
                  ? settings()
                  : collection();
    const mini =
        timer.busy && !['home', 'focus'].includes(page)
            ? `<a href="#focus" class="mini">${ic('timer')}${timer.data.rest ? 'Istirahat' : modes[timer.data.index]} · <b data-clock>${timer.label}</b>${ic('arrow-up-right', 16)}</a>`
            : '';
    $('#view').innerHTML = body + mini;
}

function orderedNotes() {
    return records('notes').sort((a, b) => Number(b.pinned) - Number(a.pinned));
}
function noteTile(d) {
    return `<article class="tile note ${color(d.subject)}">
        <div class="section-head">${tag(d.subject)}${ib('pin', 'pin', d.pinned ? 'Lepas sematan' : 'Sematkan', ident(d.id), 'icon-btn ' + (d.pinned ? 'pinned' : ''))}</div>
        <button data-act="read" ${ident(d.id)} class="tile-content"><h3>${esc(d.title)}</h3><p class="clamp">${esc(d.body)}</p></button>
        <div class="foot">${dateText(d.changed)}${ic('arrow-up-right', 16)}</div></article>`;
}
const controls = (id) =>
    `<div class="row tight">${ib('edit', 'pencil', 'Edit', ident(id))}${ib('remove', 'trash-2', 'Hapus', ident(id))}</div>`;
const doiLink = (doi) =>
    doi
        ? `<a target="_blank" rel="noopener noreferrer" class="external" href="https://doi.org/${esc(encodeURI(doi).replaceAll('#', '%23').replaceAll('?', '%3F'))}">${ic('external-link', 15)}${esc(doi)}</a>`
        : '';
const pdfLink = (d) =>
    d.document
        ? '<a href="/papers/' + d.id + '/pdf" class="external" download>Unduh jurnal PDF ↓</a>'
        : '';
const labels = (s) =>
    (s || '')
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean)
        .map((v) => tag(v))
        .join(' ');
function tile(d) {
    if (page === 'notes') return noteTile(d);
    if (page === 'papers')
        return `<article class="panel tile"><div class="section-head">${tag(d.status)}${controls(d.id)}</div>
        <button class="tile-content" data-act="read" ${ident(d.id)}><h3>${esc(d.title)}</h3><p>${esc([d.authors, d.year].filter(Boolean).join(' · '))}</p>
        <p class="clamp">${esc(d.body)}</p></button>${doiLink(d.doi)}${pdfLink(d)}<div>${labels(d.keywords)}</div></article>`;
    if (page === 'cards')
        return `<article class="panel tile"><div class="section-head">${tag(d.subject)}${controls(d.id)}</div>
        <button class="tile-content" data-act="read" ${ident(d.id)}><h3>${esc(d.question)}</h3><p>Lihat jawaban →</p></button>
        <div class="foot">${d.due <= state.today ? 'Siap diulas' : 'Ulas ' + dateText(d.due)}<span>${d.reviews} ulasan</span></div></article>`;
    return `<article class="panel tile"><div class="section-head">${tag(d.subject || (d.progress === 100 ? 'Selesai' : d.progress ? 'Dikerjakan' : 'Belum mulai'))}${controls(d.id)}</div>
        <button class="tile-content" data-act="edit" ${ident(d.id)}><h3>${esc(d.title)}</h3><p class="clamp">${esc(d.body)}</p></button>
        ${d.link ? `<a class="external" href="${esc(d.link)}" target="_blank" rel="noopener noreferrer">${ic('external-link', 16)}Buka materi</a>` : ''}
        ${progress(d.progress)}<div class="foot"><span>${d.day ? dateText(d.day) : 'Tanpa tenggat'}</span><strong>${d.progress}%</strong></div></article>`;
}
function results() {
    let rows = page === 'notes' ? orderedNotes() : records(page);
    if (page === 'tasks') {
        rows = rows
            .filter((d) => !taskDay || d.day === taskDay)
            .sort((a, b) => Number(a.done) - Number(b.done) || a.day.localeCompare(b.day));
        if (filter)
            rows = rows.filter((d) =>
                filter === 'Selesai'
                    ? d.done
                    : filter === 'Terlewat'
                      ? !d.done && d.day < state.today
                      : !d.done,
            );
    } else if (page === 'thesis') rows.sort((a, b) => a.id - b.id);
    else if (filter) rows = rows.filter((d) => d.subject === filter || d.status === filter);
    if (query)
        rows = rows.filter((d) =>
            [
                'title',
                'subject',
                'body',
                'tags',
                'question',
                'answer',
                'doi',
                'keywords',
                'authors',
                'year',
            ].some((k) =>
                String(d[k] || '')
                    .toLowerCase()
                    .includes(query.toLowerCase()),
            ),
        );
    if (!rows.length)
        return empty(
            'Belum ada ' + meta[page][3],
            query || filter
                ? 'Coba ubah pencarian atau filter.'
                : 'Kamu bisa menambahkan yang pertama di sini.',
            'new',
            'Tambah ' + meta[page][3],
        );
    return page === 'tasks'
        ? `<div class="panel tasklist">${taskRows(rows)}</div>`
        : `<div class="grid">${rows.map(tile).join('')}</div>`;
}
function collection() {
    const rows = records(page);
    const average = rows.length
        ? Math.round(rows.reduce((s, d) => s + Number(d.progress || 0), 0) / rows.length)
        : 0;
    const filters =
        page === 'tasks'
            ? ['Belum selesai', 'Selesai', 'Terlewat']
            : page === 'papers'
              ? ['Belum dibaca', 'Sedang dibaca', 'Selesai']
              : courses(page);
    const options = filters.length
        ? `<select aria-label="Filter" id="filter"><option value="">Semua ${page === 'tasks' || page === 'papers' ? 'status' : page === 'roadmap' ? 'bidang' : 'mata kuliah'}</option>
        ${filters.map((f) => `<option ${f === filter ? 'selected' : ''}>${esc(f)}</option>`).join('')}</select>`
        : '';
    let banner = '';
    if (page === 'tasks')
        banner = `<div class="row wrap toolbar">${btn('today', 'Hari ini', '', 'pill ' + (taskDay === state.today ? 'active' : ''))}
        ${btn('all', 'Semua tanggal', '', 'pill ' + (!taskDay ? 'active' : ''))}
        <input id="task-day" aria-label="Tanggal tugas" type="date" value="${taskDay}"></div>`;
    if (page === 'cards')
        banner = `<div class="panel summary"><div><h2>${due().length} kartu siap diulas</h2><p>${rows.length} kartu di ${courses('cards').length} mata kuliah</p></div>
        <div class="row wrap">${btn('mode', 'Active Recall', 'layers', 'soft', 'data-index="2"')}${btn('mode', 'Spaced Repetition', 'calendar-days', 'primary', 'data-index="3"')}</div></div>`;
    if (['thesis', 'roadmap'].includes(page))
        banner = `<section class="panel summary">
        <div class="grow"><h2>${page === 'thesis' ? esc(state.user.thesis || 'Judul skripsi belum diisi') : 'Progres semua target'}</h2>
        <p>${rows.filter((d) => +d.progress === 100).length} dari ${rows.length} ${meta[page][3]} selesai · Rata-rata ${average}%</p>${progress(average)}</div>
        ${page === 'thesis' ? btn('title', 'Ubah judul', 'pencil') : ''}</section>`;
    return `${banner}<div class="toolbar row wrap"><label class="search">${ic('search', 18)}<input type="search" aria-label="Cari" id="query" value="${esc(query)}" placeholder="Cari ${meta[page][3]}…"></label>
        ${options}${btn('new', 'Tambah ' + meta[page][3], 'plus', 'primary')}</div><div id="results">${results()}</div>`;
}
function edit(kind, d = {}) {
    const title = field('Judul', 'title', d.title, 'text', 'required maxlength="240"');
    const subject =
        field(
            kind === 'roadmap' ? 'Bidang' : 'Mata kuliah / kategori',
            'subject',
            d.subject,
            'text',
            'required list="choices" maxlength="80"',
        ) +
        `<datalist id="choices">${unique(
            kind === 'roadmap'
                ? subjects.concat(courses('roadmap'))
                : state.items.filter((a) => a.kind !== 'roadmap').map((a) => a.data.subject),
        )
            .map((s) => `<option value="${esc(s)}"></option>`)
            .join('')}</datalist>`;
    let body = '';
    if (kind === 'tasks')
        body =
            title +
            subject +
            `<div class="pair">${field('Tanggal', 'day', d.day || taskDay || state.today, 'date', 'required')}
        ${select('Prioritas', 'priority', d.priority || 'Sedang', ['Tinggi', 'Sedang', 'Rendah'])}</div><label class="check"><input type="checkbox" name="done" ${d.done ? 'checked' : ''}>Sudah selesai</label>`;
    if (kind === 'notes')
        body =
            title +
            subject +
            area('Isi catatan', 'body', d.body, 9, 'required maxlength="50000"') +
            field('Tag, pisahkan dengan koma', 'tags', d.tags, 'text', 'maxlength="300"') +
            `<label class="check"><input name="pinned" type="checkbox" ${d.pinned ? 'checked' : ''}>Sematkan di atas</label>`;
    if (kind === 'cards')
        body =
            subject +
            area('Pertanyaan', 'question', d.question, 3, 'required maxlength="1500"') +
            area('Jawaban', 'answer', d.answer, 5, 'required maxlength="5000"');
    if (kind === 'papers')
        body =
            title +
            field('Penulis', 'authors', d.authors, 'text', 'maxlength="500"') +
            `<div class="pair">${field('Tahun', 'year', d.year, 'number', 'min="1000" max="2100"')}
        ${select('Status baca', 'status', d.status, ['Belum dibaca', 'Sedang dibaca', 'Selesai'])}</div>` +
            field(
                'DOI atau tautan DOI',
                'doi',
                d.doi,
                'text',
                'placeholder="10.1234/contoh" maxlength="280"',
            ) +
            field(
                'Kata kunci, pisahkan dengan koma',
                'keywords',
                d.keywords,
                'text',
                'maxlength="500"',
            ) +
            area('Ringkasan penelitian', 'body', d.body, 5, 'maxlength="30000"') +
            '<label>Jurnal PDF (opsional, maks. 10 MB)<input type="file" name="pdf" accept="application/pdf,.pdf"></label>' +
            (d.document
                ? '<label class="check"><input type="checkbox" name="remove_pdf" value="1">Hapus lampiran sebelumnya</label>'
                : '');
    if (['roadmap', 'thesis'].includes(kind))
        body =
            title +
            (kind === 'roadmap'
                ? subject +
                  field('Tautan materi', 'link', d.link, 'url', 'placeholder="https://" maxlength="600"')
                : '') +
            `<div class="pair">${field('Progres (%)', 'progress', d.progress || 0, 'number', 'required min="0" max="100"') + field('Target tanggal', 'day', d.day, 'date')}</div>` +
            area(
                kind === 'thesis' ? 'Perkembangan dan catatan revisi' : 'Rencana belajar',
                'body',
                d.body,
                5,
                'maxlength="30000"',
            );
    modal(
        (d.id ? 'Edit ' : 'Tambah ') + meta[kind][3],
        form('item', body, 'Simpan', `data-kind="${kind}" data-id="${d.id || ''}"`) +
            (d.id
                ? btn('remove', 'Hapus ' + meta[kind][3], 'trash-2', 'danger plain', ident(d.id))
                : ''),
    );
}
function readItem(d) {
    modal(
        d.title || 'Jawaban flashcard',
        `<div class="stack">
        ${d.subject ? tag(d.subject) : tag(d.status)}
        ${d.question ? `<h3>${esc(d.question)}</h3>` : ''}
        ${d.authors ? `<p>${esc(d.authors)} ${esc(d.year)}</p>` : ''}
        <div class="prose">${esc(d.body || d.answer || 'Belum ada ringkasan.')}</div>
        ${doiLink(d.doi)}${pdfLink(d)}<div>${labels(d.tags || d.keywords)}</div>
        <div class="row wrap">${btn('edit', 'Edit', 'pencil', 'soft', ident(d.id))}
        ${d.kind === 'notes' ? btn('convert', 'Jadikan flashcard', 'layers', 'soft', ident(d.id)) : ''}${ib('remove', 'trash-2', 'Hapus', ident(d.id))}</div></div>`,
    );
}

const steps = [
    ['Pilih satu konsep', 'Apa inti materi yang mau kamu kuasai?'],
    [
        'Jelaskan dengan sederhana',
        'Bayangkan kamu menjelaskannya ke teman yang baru pertama kali mendengar konsep ini.',
    ],
    [
        'Temukan bagian yang belum jelas',
        'Di bagian mana kamu masih bingung? Cek lagi sumbermu dan tulis koreksinya.',
    ],
    ['Sederhanakan lagi', 'Tulis ulang penjelasanmu, lalu tambahkan satu contoh sehari-hari.'],
];
let draftValues = ['', '', '', ''];
const getDraft = () => draftValues;
function clearDraft() {
    draftValues = ['', '', '', ''];
    scheduleSave('draft', draftValues);
}
function feynman() {
    const draft = getDraft();
    return `<section class="panel stack"><div class="section-head"><h2>${picture(1)}Feynman</h2>${tag('Langkah ' + (stage + 1) + ' / 4', 'peach')}</div>
        ${progress((stage + 1) * 25)}<h3>${steps[stage][0]}</h3><p>${steps[stage][1]}</p>
        <textarea id="draft" rows="6" aria-label="Jawaban Feynman" maxlength="7000" placeholder="Tulis dengan bahasamu sendiri…">${esc(draft[stage])}</textarea>
        <div class="row wrap">${stage ? btn('back', 'Kembali', 'arrow-left') : ''}${stage === 3 ? btn('save-draft', 'Simpan ke Smart Notes', 'notebook-pen', 'primary') : btn('next', 'Lanjut', 'arrow-right', 'primary')}
        ${ib('erase-draft', 'trash-2', 'Hapus draf')}</div><small data-draft-status>Draf disimpan otomatis ke MySQL.</small></section>`;
}
function reviewPanel(i) {
    if (studyDeck && !courses('cards').includes(studyDeck)) studyDeck = '';
    const list = (i === 2 ? records('cards') : due()).filter(
        (x) => !studyDeck || x.subject === studyDeck,
    );

    const box = `<div class="section-head"><h2>${picture(i)}${modes[i]}</h2><select id="deck" aria-label="Mata kuliah"><option value="">Semua mata kuliah</option>
        ${courses('cards')
            .map((c) => `<option ${c === studyDeck ? 'selected' : ''}>${esc(c)}</option>`)
            .join('')}</select></div>`;
    let main = '';
    if (practice && practice.index === i && !practice.ids.length) {
        main = `<h2>Latihan selesai!</h2><p>${practice.good} dari ${practice.total} kartu berhasil kamu ingat.</p>
        <div class="row wrap">${btn('again', 'Lihat kartu tersedia', 'rotate-ccw')}${timer.busy ? btn('finish', 'Simpan sesi', 'check', 'primary') : ''}</div>`;
    } else if (!practice || practice.index !== i) {
        main = list.length
            ? `<h2>${list.length} kartu tersedia</h2><p>${i === 2 ? 'Jawab dari ingatan lalu cek jawabanmu. Jadwal ulasan tetap sama.' : 'Nilai jawabanmu untuk mengatur tanggal ulasan berikutnya. Kartu yang lupa muncul lagi hari ini.'}</p>
            ${btn('practice', 'Mulai latihan', 'play', 'primary')}`
            : empty(
                  records('cards').length ? 'Semua kartu sudah diulas' : 'Belum ada kartu',
                  'Tambahkan kartu atau pilih mata kuliah lain.',
                  'new-card',
                  'Tambah kartu',
              );
    } else {
        const d = record(practice.ids[0]);
        const n = d.interval;
        main = `<div class="section-head">${tag(d.subject)}<small>Kartu ${practice.total - practice.ids.length + 1} / ${practice.total}</small></div>
            <h2 class="prose">${esc(d.question)}</h2>
            ${
                practice.shown
                    ? `${practice.reply ? `<div><small>Jawabanmu</small><p class="prose">${esc(practice.reply)}</p></div>` : ''}
            <div class="answer"><small>Kunci jawaban</small><div class="prose">${esc(d.answer)}</div></div>
            <div class="row wrap">${(i === 2
                ? [
                      ['again', 'Belum ingat'],
                      ['good', 'Ingat'],
                  ]
                : [
                      ['again', 'Lupa · hari ini'],
                      ['hard', 'Sulit · 1 hari'],
                      ['good', 'Ingat · ' + Math.min(365, Math.max(2, n * 2)) + ' hari'],
                      ['easy', 'Mudah · ' + Math.min(365, Math.max(4, n * 3)) + ' hari'],
                  ]
            )
                .map(([g, s]) =>
                    btn('grade', s, '', g === 'good' ? 'primary' : 'soft', `data-grade="${g}"`),
                )
                .join('')}</div>`
                    : `<textarea id="reply" aria-label="Jawabanmu" rows="3" placeholder="Coba jawab dulu, di sini atau dalam hati…">${esc(practice.reply)}</textarea>${btn('reveal', 'Lihat jawaban', 'eye', 'primary')}`
            }`;
    }
    return `<section class="panel stack">${box}${main}</section>`;
}
function focus() {
    const d = timer.data;
    return `<div class="dashboard focus"><div class="stack">${hero()}
        <label class="topic">Topik sesi<input type="text" id="topic" maxlength="240" value="${esc(d.topic)}" placeholder="Misalnya, konsep subnetting"></label>
        ${
            d.index === 0
                ? `<div class="panel stack"><h2>${ic('timer')}Siklus Pomodoro</h2>
        <p>${state.user.focus} menit fokus dan ${state.user.rest} menit istirahat. Setiap empat putaran, waktunya istirahat tiga kali lebih lama.</p>
        <strong>${d.rounds} putaran selesai</strong><a href="#settings">Atur durasi</a></div>`
                : d.index === 1
                  ? feynman()
                  : reviewPanel(d.index)
        }
        </div><div class="stack">${methods()}<div class="panel stack"><h2>${ic('clock-3')}Sesi belajar</h2>
        <p>${d.index === 0 ? 'Timer menyimpan sesi penuh secara otomatis. Mulai istirahat saat kamu siap.' : 'Gunakan stopwatch untuk mencatat waktu latihanmu.'} Tekan centang untuk menyimpan lebih awal.</p>
        ${btn('manual', 'Catat durasi manual', 'plus')}</div></div></div>`;
}
function stats() {
    const t = totals(),
        days = Object.keys(t).sort().reverse();
    const rows = state.sessions.filter((d) => !statsDay || statsDay === d.day);
    return `<div class="dashboard stats"><section class="panel stack"><h2>${ic('calendar-days')}Rekap belajar</h2>
        <div class="metrics"><div>Hari ini<strong>${duration(t[state.today] || 0)}</strong></div>
        <div>7 hari terakhir<strong>${duration(sum(state.sessions.filter((s) => s.day >= dayPlus(state.today, -6))))}</strong></div>
        <div>Total<strong>${duration(sum(state.sessions))}</strong></div></div>
        <p>${days.length} hari aktif · Durasi dihitung dari sesi yang sudah disimpan.</p>
        ${btn('manual', 'Catat durasi manual', 'plus', 'primary')}</section>${activity()}</div>
        <div class="section-head history"><h2>Riwayat sesi</h2><div class="row wrap"><input aria-label="Pilih tanggal" type="date" id="stats-day" max="${state.today}" value="${statsDay}">${btn('all-days', 'Semua')}</div></div>
        ${
            rows.length
                ? days
                      .filter((day) => !statsDay || day === statsDay)
                      .map(
                          (day) => `<section class="panel log">
            <div class="section-head"><h3>${dateText(day)}</h3><strong>${duration(t[day])}</strong></div>
            ${rows
                .filter((s) => s.day === day)
                .map(
                    (
                        s,
                    ) => `<div class="row">${tag(s.mode)}<span class="grow">${esc(s.topic || 'Sesi belajar')}${s.example ? ' · contoh' : ''}</span>
            <b>${duration(s.seconds)}</b>${ib('remove-log', 'trash-2', 'Hapus sesi', ident(s.id))}</div>`,
                )
                .join('')}</section>`,
                      )
                      .join('')
                : empty('Belum ada sesi tersimpan')
        }`;
}
function settings() {
    const u = state.user;
    const example = state.items.some((x) => x.example) || state.sessions.some((x) => x.example);
    return `<div class="columns"><section class="panel stack"><h2>${ic('user-round')}Profil dan waktu belajar</h2>
        <p>${esc(u.email)} · WIB</p>${form(
            'profile',
            field('Nama panggilan', 'name', u.name, 'text', 'required maxlength="40"') +
                field('Target harian (menit)', 'goal', u.goal, 'number', 'min="1" max="1440" required') +
                `<div class="pair">${field('Fokus (menit)', 'focus', u.focus, 'number', 'required min="1" max="180"') + field('Istirahat (menit)', 'rest', u.rest, 'number', 'required min="1" max="60"')}</div>
            <small>Perubahan durasi berlaku pada sesi baru.</small>`,
            'Simpan pengaturan',
        )}
        ${btn('logout', 'Keluar', 'log-out')}</section><div class="stack">
        <section class="panel stack"><h2>${ic('lock-keyhole')}Kata sandi</h2>
        ${form(
            'password',
            field(
                'Kata sandi saat ini',
                'current_password',
                '',
                'password',
                'required autocomplete="current-password"',
            ) +
                field(
                    'Kata sandi baru',
                    'password',
                    '',
                    'password',
                    'required minlength="8" maxlength="72" autocomplete="new-password"',
                ) +
                field(
                    'Ulangi kata sandi baru',
                    'password_confirmation',
                    '',
                    'password',
                    'required minlength="8" maxlength="72" autocomplete="new-password"',
                ),
            'Ubah kata sandi',
        )}</section>
        ${example ? `<section class="panel stack"><h2>Data contoh</h2><p>Contoh yang kamu edit tetap disimpan. Ulasan kartu contoh ikut dihapus.</p>${btn('clear', 'Hapus data contoh', 'trash-2', 'danger')}</section>` : ''}</div></div>`;
}

function confirmAction(title, message, callback, label = 'Hapus') {
    pending = callback;
    modal(
        title,
        `<div class="stack"><p>${esc(message)}</p><div class="row">${btn('close', 'Batal')}${btn('confirm', label, '', 'danger')}</div></div>`,
    );
}
async function change(path, method, body, message) {
    await api(path, method, body);
    await sync();
    $('#modal').close();
    if (filter && !['tasks', 'papers'].includes(page) && !courses(page).includes(filter)) filter = '';
    render();
    if (message) toast(message);
}
function alertError(error) {
    console.error(error);
    if ($('#modal').open) {
        const w = $('#warning');
        w.textContent = error.message;
        w.hidden = false;
        w.scrollIntoView({ block: 'center' });
    } else toast(error.message);
}
async function selectedMode(index) {
    const d = timer.data;
    const switchTo = () => {
        if (index !== d.index) {
            timer.reset(index, false, 0, d.topic);
            practice = null;
        }
        $('#modal').close();
        go('focus');
    };
    if (timer.busy && index !== d.index) {
        confirmAction(
            'Pindah mode?',
            d.rest ? 'Istirahat akan berakhir.' : 'Simpan durasi sesi ini lalu pindah mode?',
            async () => {
                if (!d.rest) {
                    await timer.finish();
                    await sync();
                }
                switchTo();
            },
            'Lanjutkan',
        );
    } else switchTo();
}
async function finish() {
    if (saving) return;
    saving = true;
    try {
        const message = await timer.finish();
        await sync();
        render();
        toast(message);
    } finally {
        saving = false;
        if (!timer.running && timer.data.elapsed) render();
    }
}
let lastDay = ymd();
function tick() {
    document.querySelectorAll('[data-clock]').forEach((el) => {
        const label = timer.label;
        if (el.textContent !== label) el.textContent = label;
        el.classList.toggle('long', label.length > 5);
    });
    if (timer.running && timer.elapsed >= timer.data.cap && !saving) finish().catch(alertError);
    if (ymd() !== lastDay && !$('#modal').open && !saving) {
        lastDay = state.today = ymd();
        taskDay = state.today;
        render();
    }
}
function onReminder() {
    const left = todays().filter((x) => !x.done);
    modal(
        'Pengingat',
        `<div class="stack">
        ${left.length || overdue().length ? `<a href="#tasks">${left.length} tugas hari ini · ${overdue().length} terlewat</a>` : ''}
        ${due().length ? btn('mode', due().length + ' kartu siap diulas', 'layers', 'soft', 'data-index="3"') : ''}
        ${!left.length && !overdue().length && !due().length ? empty('Semua sudah beres!') : ''}
        ${[...overdue(), ...left].map((x) => `<button data-act="edit" ${ident(x.id)} class="soft">${esc(x.title)} · ${dateText(x.day)}</button>`).join('')}</div>`,
    );
}
async function act(b) {
    const { act: a, id, index, grade } = b.dataset;
    switch (a) {
        case 'menu':
            document.body.classList.toggle('open');
            break;
        case 'profile':
            modal(
                state.user.name,
                `<div class="stack"><p>${esc(state.user.email)}</p><a class="soft" href="#settings">Pengaturan akun</a>${btn('logout', 'Keluar', 'log-out')}</div>`,
            );
            break;
        case 'logout':
            if (timer.running) timer.pause();
            await flushAll();
            $('#logout').submit();
            break;
        case 'close':
            $('#modal').close();
            break;
        case 'confirm':
            await pending();
            break;
        case 'reminders':
            onReminder();
            break;
        case 'choose':
            modal(
                'Pilih mode belajar',
                `<div class="stack">${modes.map((m, i) => btn('mode', picture(i) + `<span>${m}<small>${tips[i]}</small></span>`, '', 'option m' + i, `data-index="${i}"`)).join('')}</div>`,
            );
            break;
        case 'mode':
            await selectedMode(+index);
            break;
        case 'play':
            if (timer.running) timer.pause();
            else timer.play();
            render();
            break;
        case 'finish':
            await finish();
            break;
        case 'reset': {
            const d = timer.data;
            const reset = () => {
                timer.reset(d.index, false, d.rounds, d.topic);
                $('#modal').close();
                render();
            };
            if (timer.busy && !d.rest)
                confirmAction(
                    'Atur ulang timer?',
                    'Durasi yang belum disimpan akan hilang. Untuk menyimpan, batalkan lalu tekan centang.',
                    reset,
                    'Atur ulang',
                );
            else {
                reset();
                toast(d.rest ? 'Istirahat dilewati.' : 'Timer diatur ulang.');
            }
            break;
        }
        case 'new':
            edit(page);
            break;
        case 'new-task':
            edit('tasks', { day: state.today });
            break;
        case 'new-note':
            edit('notes');
            break;
        case 'new-card':
            edit('cards');
            break;
        case 'convert': {
            const d = record(id);
            edit('cards', { subject: d.subject, question: d.title, answer: d.body.slice(0, 5000) });
            break;
        }
        case 'read':
            readItem(record(id));
            break;
        case 'edit':
            edit(record(id).kind, record(id));
            break;
        case 'pin':
        case 'toggle': {
            const d = record(id);
            const key = a === 'pin' ? 'pinned' : 'done';
            await change(
                '/items/' + id,
                'PUT',
                { ...d, [key]: !d[key] },
                a === 'toggle' && !d.done ? 'Satu tugas selesai. Tos dari Mochi!' : '',
            );
            break;
        }
        case 'remove':
        case 'remove-log':
        case 'clear': {
            const examples = a === 'clear';
            confirmAction(
                examples ? 'Hapus data contoh?' : 'Hapus entri ini?',
                examples
                    ? 'Data contoh yang belum diedit akan dihapus, termasuk durasi simulasi.'
                    : 'Entri yang dihapus tidak dapat dikembalikan.',
                async () => {
                    practice = null;
                    await change(
                        examples ? '/examples' : (a === 'remove' ? '/items/' : '/sessions/') + id,
                        'DELETE',
                        null,
                        'Berhasil dihapus.',
                    );
                },
            );
            break;
        }
        case 'title':
            modal(
                'Judul skripsi',
                form('title', area('Judul', 'thesis', state.user.thesis, 4, 'maxlength="250"')),
            );
            break;
        case 'today':
        case 'all':
            taskDay = a === 'today' ? state.today : '';
            filter = '';
            render();
            break;
        case 'day': {
            const day = b.dataset.day;
            if (page === 'stats') {
                statsDay = day;
                render();
                $('.history').scrollIntoView({ behavior: 'smooth' });
            } else
                modal(
                    dateText(day),
                    `<div class="stack"><h2>${duration(totals()[day] || 0)} belajar</h2>
                ${state.sessions
                    .filter((s) => s.day === day)
                    .map((s) => `<p>${esc(s.topic || s.mode)} · ${duration(s.seconds)}</p>`)
                    .join('')}<a href="#stats">Lihat statistik</a></div>`,
                );
            break;
        }
        case 'all-days':
            statsDay = '';
            render();
            break;
        case 'manual':
            modal(
                'Catat sesi belajar',
                form(
                    'manual',
                    field('Topik', 'topic', '', 'text', 'maxlength="240" required') +
                        field(
                            'Tanggal',
                            'day',
                            statsDay || state.today,
                            'date',
                            `required max="${state.today}"`,
                        ) +
                        field('Durasi (menit)', 'minutes', 25, 'number', 'min="1" max="1440" required'),
                    'Simpan sesi',
                ),
            );
            break;
        case 'back':
            stage--;
            render();
            break;
        case 'next':
        case 'save-draft': {
            const draft = getDraft();
            if (!draft[stage].trim()) return toast('Isi langkah ini dulu, ya.');
            if (stage < 3) {
                stage++;
                render();
            } else {
                const body = draft.map((answer, i) => steps[i][0] + '\n' + answer).join('\n\n');
                modal(
                    'Simpan hasil Feynman',
                    form(
                        'feynman',
                        field(
                            'Judul',
                            'title',
                            draft[0].slice(0, 150),
                            'text',
                            'required maxlength="240"',
                        ) +
                            field(
                                'Mata kuliah',
                                'subject',
                                'Feynman',
                                'text',
                                'required maxlength="80"',
                            ) +
                            area('Isi catatan', 'body', body, 8, 'required maxlength="50000"'),
                    ),
                );
            }
            break;
        }
        case 'erase-draft':
            confirmAction(
                'Hapus draf?',
                'Semua jawaban Feynman yang belum disimpan akan hilang.',
                () => {
                    stage = 0;
                    clearDraft();
                    $('#modal').close();
                    render();
                },
            );
            break;
        case 'practice': {
            const i = timer.data.index;
            const ids = (i === 2 ? records('cards') : due())
                .filter((x) => !studyDeck || x.subject === studyDeck)
                .map((x) => x.id);
            if (!ids.length) return;
            practice = { index: i, ids, total: ids.length, good: 0, shown: false, reply: '' };
            if (!timer.running) timer.play();
            render();
            break;
        }
        case 'reveal':
            practice.shown = true;
            render();
            break;
        case 'grade':
            if (practice.index === 3) {
                await api('/review/' + practice.ids[0], 'POST', { grade });
                await sync();
            }
            if (grade === 'good' || grade === 'easy') practice.good++;
            practice.ids.shift();
            practice.reply = '';
            practice.shown = false;
            render();
            break;
        case 'again':
            practice = null;
            render();
            break;
    }
}
async function send(f) {
    const data = Object.fromEntries(new FormData(f));
    const { form: action, kind, id } = f.dataset;
    if (action === 'item' || action === 'feynman') {
        if (kind === 'tasks') data.done = f.elements.done.checked;
        if (kind === 'notes') data.pinned = f.elements.pinned.checked;
        if (kind === 'papers')
            data.doi = data.doi.trim().replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i, '');
        let payload = data;
        if (kind === 'papers') {
            if (data.pdf.size > 10485760) throw Error('Ukuran PDF maksimal 10 MB.');
            payload = new FormData(f);
            payload.set('doi', data.doi);
            if (!data.pdf.name) payload.delete('pdf');
        }
        if (kind === 'cards') practice = null;
        if (action === 'feynman') Object.assign(data, { tags: 'Feynman', pinned: false });
        if (kind === 'tasks' && page === 'tasks' && taskDay) taskDay = data.day;
        if (!id) {
            query = '';
            filter = '';
        }
        await change(
            '/items/' + (id || kind || 'notes'),
            id ? 'PUT' : 'POST',
            payload,
            'Berhasil disimpan.',
        );
        if (action === 'feynman') {
            clearDraft();
            stage = 0;
            render();
        }
    } else if (action === 'manual') {
        f.dataset.token ||= token();
        await change(
            '/sessions',
            'POST',
            {
                mode: 'Manual',
                topic: data.topic,
                token: f.dataset.token,
                parts: [{ day: data.day, seconds: +data.minutes * 60 }],
            },
            'Durasi sudah dicatat.',
        );
    } else {
        await change('/profile', 'PUT', data, 'Perubahan disimpan.');
        if (!timer.busy && !timer.data.rest) {
            timer.reset(timer.data.index, false, timer.data.rounds, timer.data.topic);
            render();
        }
    }
}
document.addEventListener('click', async (e) => {
    if (e.target.closest('a[href^="#"]')) {
        $('#modal').close();
        document.body.classList.remove('open');
    }
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled || saving) return;
    b.disabled = true;
    try {
        await act(b);
        await flushAll();
    } catch (error) {
        alertError(error);
    } finally {
        b.disabled = false;
    }
});
document.addEventListener('submit', async (e) => {
    if (!e.target.dataset.form) return;
    e.preventDefault();
    const b = e.target.querySelector('[type=submit]');
    if (b.disabled) return;
    b.disabled = true;
    try {
        await send(e.target);
        await flushAll();
    } catch (error) {
        alertError(error);
    } finally {
        b.disabled = false;
    }
});
document.addEventListener('input', (e) => {
    const { id, value } = e.target;
    if (id === 'query') {
        query = value;
        $('#results').innerHTML = results();
    }
    if (id === 'topic') {
        timer.data.topic = value;
        timer.persist(300);
    }
    if (id === 'reply') practice.reply = value;
    if (id === 'draft') {
        const draft = getDraft();
        draft[stage] = value;
        scheduleSave('draft', draft, 300);
    }
});
document.addEventListener('change', (e) => {
    const { id, value } = e.target;
    if (id === 'filter') {
        filter = value;
        $('#results').innerHTML = results();
    }
    if (id === 'task-day') {
        taskDay = value;
        filter = '';
        render();
    }
    if (id === 'stats-day') {
        statsDay = value;
        render();
    }
    if (id === 'deck') {
        studyDeck = value;
        practice = null;
        render();
    }
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') document.body.classList.remove('open');
});
window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload();
});
async function boot() {
    try {
        await sync();
        navigate();
        window.addEventListener('hashchange', navigate);
        setInterval(tick, 400);
        tick();
    } catch (error) {
        console.error(error);
        $('#view').innerHTML =
            `<div class="panel stack"><h2>Ruang belajar belum terbuka.</h2><p>${esc(error.message)}</p><a href="/">Coba lagi</a></div>`;
    }
}
boot();
