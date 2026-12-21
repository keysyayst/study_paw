@extends('layout')
@section('content')
<div class="shell">
    <aside id="rail">
        @include('brand')
        <nav id="nav" aria-label="Menu utama"></nav>
        <div class="rail-foot">
            <div class="encourage">
                <svg viewBox="0 0 170 85" fill="none" aria-hidden="true">
                  <g stroke="#79503b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M59 66Q63 23 106 30Q147 34 141 68Z" fill="#ffc37f"/>
                    <path d="M107 32L104 44M117 34L115 43" stroke="#df8d48" stroke-width="6"/>
                    <path d="M34 57Q26 38 31 24Q35 20 49 34Q60 31 68 34Q81 24 86 27L87 47Q103 73 60 74Q27 74 34 57Z" fill="#fff6e3"/>
                    <path d="M32 37L31 26L43 34M75 35L84 29L85 41" fill="#f4a071" stroke="none"/>
                    <path d="M41 53Q46 58 50 53M66 53Q71 58 75 53M55 59Q58 62 60 59" stroke-width="2.5"/>
                    <path d="M135 49C164 75 114 77 93 72Q84 62 95 58Q134 65 135 49Z" fill="#ffc37f"/>
                    <ellipse cx="44" cy="70" rx="11" ry="6" fill="#fff7e8"/><ellipse cx="74" cy="70" rx="11" ry="6" fill="#fff7e8"/>
                    <path d="M93 18h7l-8 7h8M110 5h10l-11 11h12" stroke="#a78a70" stroke-width="2.5"/>
                  </g>
                </svg>
                <strong>Pelan-pelan aja.</strong><br>Yang penting konsisten!
            </div>
            <a href="#settings" id="side-settings">Pengaturan</a>
        </div>
    </aside>
    <button id="shade" data-act="menu" aria-label="Tutup menu"></button>
    <div class="workspace">
        <header id="top"></header>
        <main id="view"><p>Menyiapkan ruang belajarmu…</p></main>
    </div>
</div>
<template id="illustration">@include('mochi')</template>
<dialog id="modal"></dialog>
<div id="toast" role="status"></div>
<form method="post" action="/keluar" id="logout">@csrf</form>
<script type="module" src="/assets/app.js"></script>
@endsection
