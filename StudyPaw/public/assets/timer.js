import { scheduleSave, flush } from './workspace.js';
import { api, ymd, dayPlus, modes } from './ui.js';

// Works on HTTP localhost too. UUIDs only identify a saved session, not an account.
export function token() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const a = crypto.getRandomValues(new Uint8Array(16));
    a[6] = (a[6] & 15) | 64;
    a[8] = (a[8] & 63) | 128;
    return Array.from(
        a,
        (v, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + v.toString(16).padStart(2, '0'),
    ).join('');
}

export class Timer {
    constructor(user, saved) {
        this.user = user;
        this.data = saved;
        if (!this.data) this.reset(0, false, 0, '', false);
    }
    persist(delay = 0) {
        scheduleSave('timer', this.data, delay);
    }
    reset(index = 0, rest = false, rounds = 0, topic = '', save = true) {
        const minutes = rest ? +this.user.rest * (rounds % 4 === 0 ? 3 : 1) : +this.user.focus;
        this.data = {
            index,
            rest,
            rounds,
            topic,
            token: token(),
            cap: index === 0 ? minutes * 60000 : 43200000,
            parts: {},
            elapsed: 0,
            start: null,
        };
        if (save) this.persist();
    }
    get busy() {
        return !!(this.data.start || this.data.elapsed);
    }
    get running() {
        return !!this.data.start;
    }
    get elapsed() {
        const d = this.data;
        return Math.min(d.cap, d.elapsed + (d.start ? Math.max(0, Date.now() - d.start) : 0));
    }
    get label() {
        const d = this.data;
        const s =
            d.index === 0 ? Math.ceil((d.cap - this.elapsed) / 1000) : Math.floor(this.elapsed / 1000);
        const values = [Math.floor(s / 60) % 60, s % 60];
        if (s >= 3600) values.unshift(Math.floor(s / 3600));
        return values.map((v) => String(v).padStart(2, '0')).join(':');
    }
    play() {
        if (!this.running) this.data.start = Date.now();
        this.persist();
    }
    pause() {
        if (!this.running) return;
        const d = this.data,
            elapsed = this.elapsed,
            end = d.start + elapsed - d.elapsed;
        // Split at midnight WIB, even if the tab was in the background.
        for (let from = d.start; from < end;) {
            const day = ymd(from);
            const next = Date.parse(dayPlus(day, 1) + 'T00:00:00+07:00');
            const to = Math.min(next, end);
            d.parts[day] = (d.parts[day] || 0) + to - from;
            from = to;
        }
        d.elapsed = elapsed;
        d.start = null;
        this.persist();
    }
    async finish() {
        this.pause();
        const d = this.data;
        if (d.rest) {
            this.reset(0, false, d.rounds, d.topic);
            await flush('timer');
            return 'Istirahat selesai. Siap untuk sesi berikutnya?';
        }
        const parts = Object.entries(d.parts)
            .map(([day, ms]) => ({ day, seconds: Math.floor(ms / 1000) }))
            .filter((p) => p.seconds);
        if (!parts.length) throw Error('Belajar minimal satu detik sebelum menyimpan.');
        await api('/sessions', 'POST', { token: d.token, mode: modes[d.index], topic: d.topic, parts });
        const completed = d.index === 0 && d.elapsed >= d.cap;
        this.reset(d.index, completed, d.rounds + Number(completed), d.topic);
        await flush('timer');
        return completed ? 'Sesi tersimpan. Yuk, mulai istirahat!' : 'Sesi tersimpan di Statistik.';
    }
}
