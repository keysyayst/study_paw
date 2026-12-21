<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Support\Examples;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AccountController extends Controller
{
    public function register(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:40',
            'email' => 'required|email|max:200|unique:users,email',
            'password' => 'required|string|min:8|max:72|confirmed',
        ], [
            'email.unique' => 'Email ini sudah terdaftar. Silakan masuk.',
            'password.confirmed' => 'Konfirmasi kata sandi belum sama.',
            'password.min' => 'Gunakan setidaknya 8 karakter.',
        ]);
        $user = DB::transaction(function () use ($data, $request) {
            $user = User::create($data);
            if ($request->boolean('examples')) {
                Examples::populate($user);
            }

            return $user;
        });
        Auth::login($user);
        $request->session()->regenerate();

        return redirect('/');
    }

    public function login(Request $request)
    {
        $login = $request->validate(['email' => 'required|email', 'password' => 'required|string']);
        if (! Auth::attempt($login, $request->boolean('remember'))) {
            throw ValidationException::withMessages(['email' => 'Email atau kata sandi belum cocok.']);
        }
        $request->session()->regenerate();

        return redirect()->intended('/');
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'name' => 'sometimes|required|string|max:40',
            'thesis' => 'nullable|string|max:250',
            'goal' => 'sometimes|required|integer|between:1,1440',
            'focus' => 'sometimes|required|integer|between:1,180',
            'rest' => 'sometimes|required|integer|between:1,60',
            'current_password' => 'required_with:password|nullable|current_password',
            'password' => 'nullable|string|min:8|max:72|confirmed',
        ], ['current_password.current_password' => 'Kata sandi saat ini salah.', 'password.confirmed' => 'Konfirmasi kata sandi belum sama.']);
        unset($data['current_password']);
        if (empty($data['password'])) {
            unset($data['password']);
        }
        $request->user()->forceFill($data)->save();

        return response()->noContent();
    }

    public function logout(Request $request)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/masuk');
    }
}
