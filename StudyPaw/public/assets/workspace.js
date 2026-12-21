import { api, toast } from './ui.js';

// Satu antrean per jenis data menjaga urutan penulisan ketika pengguna mengetik cepat.
// Tidak menyimpan salinan data belajar di localStorage.
const streams = new Map();
export function scheduleSave(kind, value, delay = 0) {
    const job = streams.get(kind) || { pending: null, active: null };
    streams.set(kind, job);
    clearTimeout(job.timeout);
    job.pending = JSON.stringify(value);
    if (kind === 'draft') draftLabel('Menyimpan draf…');
    if (delay) job.timeout = setTimeout(() => flush(kind).catch(report), delay);
    else flush(kind).catch(report);
}
function draftLabel(message) {
    const el = document.querySelector('[data-draft-status]');
    if (el) el.textContent = message;
}
function report(error) {
    toast('Data belum tersimpan. Cek koneksi MySQL atau server.');
    console.error(error);
}
export async function flush(kind) {
    const job = streams.get(kind);
    if (!job) return;
    clearTimeout(job.timeout);
    if (job.active) return job.active;
    if (job.pending === null) return;
    job.active = (async () => {
        while (job.pending !== null) {
            const snapshot = job.pending;
            job.pending = null;
            try {
                await api('/workspace/' + kind, 'PUT', { value: JSON.parse(snapshot) });
            } catch (e) {
                job.pending ??= snapshot;
                if (kind === 'draft')
                    draftLabel('Draf belum tersimpan. Coba lagi setelah koneksi pulih.');
                throw e;
            }
        }
        if (kind === 'draft') draftLabel('Draf tersimpan di MySQL.');
    })();
    try {
        await job.active;
    } finally {
        job.active = null;
    }
}
export const flushAll = () => Promise.all([flush('timer'), flush('draft')]);
for (const event of ['online', 'pagehide', 'focus'])
    window.addEventListener(event, () => flushAll().catch(report));
document.addEventListener('visibilitychange', () => {
    if (document.hidden) flushAll().catch(report);
});
