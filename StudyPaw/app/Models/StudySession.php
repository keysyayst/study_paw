<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StudySession extends Model
{
    protected $fillable = ['token', 'day', 'mode', 'topic', 'seconds', 'example'];

    protected $casts = ['seconds' => 'integer', 'example' => 'boolean'];

    protected $hidden = ['user_id'];
}
