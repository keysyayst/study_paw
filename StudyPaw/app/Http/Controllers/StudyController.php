<?php

namespace App\Http\Controllers;

use App\Support\PaperPdf;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class StudyController extends Controller
{
    private const MODES = ['Pomodoro', 'Feynman', 'Active Recall', 'Spaced Repetition', 'Manual'];

    public function state(Request $request)
    {
        $user = $request->user();
        $workspace = DB::table('study_workspace')->where('user_id', $user->id)->first();

        return response()->json([
            'user' => $user->only('id', 'name', 'email', 'goal', 'focus', 'rest', 'thesis'),
            'timer' => isset($workspace->timer) ? json_decode($workspace->timer) : null,
            'draft' => isset($workspace->draft) ? json_decode($workspace->draft) : null,
            'today' => today()->toDateString(),
            'items' => $user->items()->latest('updated_at')->orderByDesc('id')->get(),
            'sessions' => $user->sessionsLog()->orderByDesc('day')->orderByDesc('id')->get(),
        ])->header('Cache-Control', 'no-store, private');
    }

    private function fields(Request $r, string $kind): array
    {
        $text = 'required|string|max:240';
        $subject = 'required|string|max:80';
        $body = 'nullable|string|max:30000';
        $day = 'nullable|date_format:Y-m-d';
        $rules = match ($kind) {
            'tasks' => ['title' => $text, 'subject' => $subject, 'day' => 'required|date_format:Y-m-d',
                'priority' => 'required|in:Tinggi,Sedang,Rendah', 'done' => 'required|boolean'],
            'notes' => ['title' => $text, 'subject' => $subject, 'body' => 'required|string|max:50000',
                'tags' => 'nullable|string|max:300', 'pinned' => 'required|boolean'],
            'cards' => ['question' => 'required|string|max:1500', 'answer' => 'required|string|max:5000', 'subject' => $subject],
            'papers' => ['title' => $text, 'pdf' => 'nullable|file|mimes:pdf|extensions:pdf|max:10240', 'authors' => 'nullable|string|max:500', 'year' => 'nullable|integer|between:1000,2100',
                'doi' => ['nullable', 'string', 'max:250', 'regex:~^10\.\d{4,9}/\S+$~i'],
                'keywords' => 'nullable|string|max:500', 'body' => $body, 'status' => 'required|in:Belum dibaca,Sedang dibaca,Selesai'],
            'thesis' => ['title' => $text, 'day' => $day, 'progress' => 'required|integer|between:0,100', 'body' => $body],
            'roadmap' => ['title' => $text, 'subject' => $subject, 'day' => $day, 'body' => $body,
                'progress' => 'required|integer|between:0,100', 'link' => 'nullable|url:http,https|max:600'],
            default => abort(404),
        };
        $data = $r->validate($rules, [
            'required' => 'Kolom :attribute perlu diisi.',
            'doi.regex' => 'Gunakan format DOI seperti 10.1234/contoh.',
            'pdf.mimes' => 'Pilih berkas PDF yang valid.',
            'pdf.extensions' => 'Ekstensi berkas harus .pdf.',
            'pdf.max' => 'Ukuran PDF maksimal 10 MB.',
            'link.url' => 'Tautan perlu diawali http:// atau https://.',
            'max' => 'Isi :attribute terlalu panjang.',
        ]);
        foreach (['done', 'pinned'] as $key) {
            if (isset($data[$key])) {
                $data[$key] = $r->boolean($key);
            }
        }
        if (isset($data['progress'])) {
            $data['progress'] = (int) $data['progress'];
        }
        if ($kind === 'papers') {
            unset($data['pdf']);
            if ($r->hasFile('pdf')) {
                $data['document'] = true;
            } elseif ($r->boolean('remove_pdf')) {
                $data['document'] = null;
            }
        }

        return $data;
    }

    public function store(Request $r, string $kind)
    {
        $data = $this->fields($r, $kind);
        if ($kind === 'cards') {
            $data += ['due' => today()->toDateString(), 'interval' => 0, 'reviews' => 0];
        }

        return DB::transaction(function () use ($r, $kind, $data) {
            $item = $r->user()->items()->create(compact('kind', 'data'));
            if ($kind === 'papers' && $r->hasFile('pdf')) {
                PaperPdf::replace($item->id, $r->file('pdf')->get());
            }

            return $item;
        });
    }

    public function update(Request $r, int $id)
    {
        return DB::transaction(function () use ($r, $id) {
            $item = $r->user()->items()->lockForUpdate()->findOrFail($id);
            $data = $this->fields($r, $item->kind);
            $item->update(['data' => $data + $item->data, 'example' => false]);
            if ($item->kind === 'papers' && array_key_exists('document', $data)) {
                PaperPdf::replace($item->id, $data['document'] ? $r->file('pdf')->get() : null);
            }

            return $item;
        });
    }

    public function delete(Request $r, int $id)
    {
        $r->user()->items()->findOrFail($id)->delete();

        return response()->noContent();
    }

    public function download(Request $r, int $id)
    {
        $paper = $r->user()->items()->where('kind', 'papers')->findOrFail($id);
        abort_unless($paper->data['document'] ?? false, 404);
        $bytes = PaperPdf::read($paper->id);
        abort_if($bytes === '', 404);

        return response($bytes, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="StudyPaw-jurnal-'.$id.'.pdf"',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store',
        ]);
    }

    public function workspace(Request $r, string $kind)
    {
        abort_unless(in_array($kind, ['timer', 'draft'], true), 404);
        if ($kind === 'draft') {
            $r->validate(['value' => 'required|array|list|size:4', 'value.*' => 'nullable|string|max:7000']);
            $value = array_map(fn ($text) => (string) $text, $r->input('value'));
        } else {
            $r->validate([
                'value' => 'required|array:index,rest,rounds,topic,token,cap,elapsed,start,parts',
                'value.index' => 'required|integer|between:0,3',
                'value.rest' => 'required|boolean',
                'value.rounds' => 'required|integer|between:0,1000000',
                'value.topic' => 'present|nullable|string|max:240',
                'value.token' => 'required|uuid',
                'value.cap' => 'required|integer|between:1000,43200000',
                'value.elapsed' => 'required|integer|between:0,43200000',
                'value.start' => 'present|nullable|integer|between:1,9999999999999',
                'value.parts' => 'present|array|max:31',
                'value.parts.*' => 'integer|between:0,86400000',
            ]);
            $value = $r->input('value');
            foreach (array_keys($value['parts']) as $day) {
                abort_unless(preg_match('/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/D', $day), 422);
            }
            $value['parts'] = (object) $value['parts'];
            $value['topic'] = (string) $value['topic'];
        }
        DB::table('study_workspace')->upsert([[
            'user_id' => $r->user()->id,
            $kind => json_encode($value, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
            'created_at' => now(), 'updated_at' => now(),
        ]], ['user_id'], [$kind, 'updated_at']);

        return response()->noContent();
    }

    // Only scheduled reviews change the next due date. Practice is unlimited.
    public function review(Request $r, int $id)
    {
        $grade = $r->validate(['grade' => 'required|in:again,hard,good,easy'])['grade'];

        return DB::transaction(function () use ($r, $id, $grade) {
            $card = $r->user()->items()->where('kind', 'cards')->lockForUpdate()->findOrFail($id);
            $data = $card->data;
            abort_if($data['due'] > today()->toDateString(), 409, 'Kartu ini sudah diulas.');
            $old = $data['interval'];
            $days = match ($grade) {
                'again' => 0, 'hard' => 1, 'good' => max(2, $old * 2), 'easy' => max(4, $old * 3),
            };
            $data['interval'] = min(365, $days);
            $data['due'] = today()->addDays($data['interval'])->toDateString();
            $data['reviews']++;
            $card->update(['data' => $data]);

            return $card;
        });
    }

    public function record(Request $r)
    {
        $data = $r->validate([
            'token' => 'required|uuid',
            'mode' => ['required', Rule::in(self::MODES)],
            'topic' => 'nullable|string|max:240',
            'parts' => 'required|array|min:1|max:31',
            'parts.*.day' => 'required|distinct|date_format:Y-m-d|before_or_equal:today',
            'parts.*.seconds' => 'required|integer|between:1,86400',
        ]);
        // A repeated save (e.g. after a lost response) cannot duplicate a timer.
        DB::transaction(function () use ($r, $data) {
            foreach ($data['parts'] as $part) {
                $r->user()->sessionsLog()->firstOrCreate(
                    ['token' => $data['token'], 'day' => $part['day']],
                    ['mode' => $data['mode'], 'seconds' => $part['seconds'], 'topic' => $data['topic'] ?? null]
                );
            }
        });

        return response()->noContent();
    }

    public function removeSession(Request $r, int $id)
    {
        $r->user()->sessionsLog()->findOrFail($id)->delete();

        return response()->noContent();
    }

    public function clearExamples(Request $r)
    {
        DB::transaction(function () use ($r) {
            $r->user()->items()->where('example', true)->delete();
            $r->user()->sessionsLog()->where('example', true)->delete();
        });

        return response()->noContent();
    }
}
