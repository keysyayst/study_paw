<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;
use RuntimeException;

final class PaperPdf
{
    // Batasi ukuran tiap pernyataan SQL agar lampiran 10 MB juga bisa diproses
    // ketika server memakai batas ukuran paket yang lebih rendah.
    public static function replace(int $id, ?string $bytes): void
    {
        DB::table('study_pdf_parts')->where('study_item_id', $id)->delete();
        if ($bytes === null) {
            return;
        }
        if (strlen($bytes) === 0 || strlen($bytes) > 10485760) {
            throw new RuntimeException('Ukuran PDF tidak valid.');
        }
        $rows = [];
        for ($i = 0, $offset = 0; $offset < strlen($bytes); $i++,$offset += 60000) {
            $rows[] = ['study_item_id' => $id, 'part' => $i, 'content' => substr($bytes, $offset, 60000)];
            if (count($rows) === 8) {
                DB::table('study_pdf_parts')->insert($rows);
                $rows = [];
            }
        }
        if ($rows) {
            DB::table('study_pdf_parts')->insert($rows);
        }
    }

    public static function read(int $id): string
    {
        return DB::table('study_pdf_parts')->where('study_item_id', $id)->orderBy('part')->pluck('content')->implode('');
    }
}
