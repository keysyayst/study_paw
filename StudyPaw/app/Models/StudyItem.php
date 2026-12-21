<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StudyItem extends Model
{
    protected $fillable = ['kind', 'data', 'example'];

    protected $casts = ['data' => 'array', 'example' => 'boolean'];

    protected $hidden = ['user_id'];
}
