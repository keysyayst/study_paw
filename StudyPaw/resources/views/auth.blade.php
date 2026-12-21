@extends('layout')
@section('content')
@php($signup = $signup ?? false)
<main class="auth">
    <div class="authbox">
        <section class="poster">
            @include('brand')
            <div><h1>Belajar bareng<br><em>Mochi!</em></h1>
            <p>Atur waktu, simpan ide, dan rayakan progres kecilmu setiap hari.</p></div>
            @include('mochi')
        </section>
        <form class="authform stack" action="{{ $signup ? '/daftar' : '/masuk' }}" method="post">
            @csrf
            <div><h1>{{ $signup ? 'Buat akun' : 'Selamat datang!' }}</h1>
            <p>{{ $signup ? 'Siapkan ruang belajar pribadimu.' : 'Masuk untuk melanjutkan belajarmu.' }}</p></div>
            @if ($errors->any())<div class="error" role="alert">{{ $errors->first() }}</div>@endif
            @if ($signup)
                <label>Nama panggilan<input name="name" required maxlength="40" value="{{ old('name') }}" autocomplete="nickname" placeholder="Nama kamu"></label>
            @endif
            <label>Email<input name="email" type="email" autocomplete="email" required value="{{ old('email') }}" maxlength="200" placeholder="nama@email.com"></label>
            <label>Kata sandi<input name="password" type="password" required minlength="8" maxlength="72" autocomplete="{{ $signup ? 'new-password' : 'current-password' }}" placeholder="Minimal 8 karakter"></label>
            @if ($signup)
                <label>Ulangi kata sandi<input name="password_confirmation" type="password" required minlength="8" maxlength="72" autocomplete="new-password" placeholder="Ketik ulang kata sandi"></label>
                <label class="check"><input type="checkbox" name="examples" value="1" @checked(old('examples'))> Isi dengan data contoh untuk demo</label>
            @else
                <label class="check"><input type="checkbox" name="remember" value="1"> Ingat saya di perangkat ini</label>
            @endif
            <button class="primary">{{ $signup ? 'Daftar sekarang' : 'Masuk' }}</button>
            @if($signup)<p>Sudah punya akun? <a href="/masuk">Masuk</a></p>
            @elseif(config('app.registration'))<p>Belum punya akun? <a href="/daftar">Daftar gratis</a></p>@endif
        </form>
    </div>
</main>
@endsection
