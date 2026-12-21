<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\StudyController;
use Illuminate\Support\Facades\Route;

Route::middleware('guest')->group(function () {
    Route::view('/masuk', 'auth')->name('login');
    Route::post('/masuk', [AccountController::class, 'login'])->middleware('throttle:8,1');
    if (config('app.registration')) {
        Route::view('/daftar', 'auth', ['signup' => true]);
        Route::post('/daftar', [AccountController::class, 'register'])->middleware('throttle:5,1');
    }
});

Route::middleware('auth')->group(function () {
    Route::view('/', 'app')->name('dashboard');
    Route::post('/keluar', [AccountController::class, 'logout']);
    Route::put('/profile', [AccountController::class, 'update']);
    Route::controller(StudyController::class)->group(function () {
        Route::get('/state', 'state');
        Route::put('/workspace/{kind}', 'workspace')->whereIn('kind', ['draft', 'timer']);
        Route::get('/papers/{id}/pdf', 'download')->whereNumber('id');
        Route::post('/items/{kind}', 'store');
        Route::put('/items/{id}', 'update')->whereNumber('id');
        Route::delete('/items/{id}', 'delete')->whereNumber('id');
        Route::post('/review/{id}', 'review')->whereNumber('id');
        Route::post('/sessions', 'record');
        Route::delete('/sessions/{id}', 'removeSession')->whereNumber('id');
        Route::delete('/examples', 'clearExamples');
    });
});
