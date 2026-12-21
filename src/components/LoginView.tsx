import {
  ASSETS_PATHS,
  DEFAULT_STORE_SETTINGS,
  isSupabaseConfigured,
} from '../shared';
import { AlertTriangle, Lock } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { signInVerifiedAdmin } from '../services/adminSupabase';

interface LoginViewProps {
  externalError?: string;
}

export function LoginView({ externalError }: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isProd = import.meta.env.PROD;
  const supabaseReady = isSupabaseConfigured();
  const displayError = error || externalError || '';

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!supabaseReady) {
      setError(
        isProd
          ? 'Environment Variables Supabase belum diatur di Vercel. Tambahkan VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY lalu Redeploy.'
          : 'Konfigurasi Supabase belum diisi di file .env.',
      );
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await signInVerifiedAdmin(email, password);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal masuk ke Deru Admin.';
      if (msg.toLowerCase().includes('invalid login credentials')) {
        setError('Email atau kata sandi tidak cocok.');
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#1F2B18] px-4 py-12 text-[#F3E9D2] sm:px-6">
      <div className="mx-auto max-w-md">
        <div className="rounded-3xl border border-[#F3E9D2]/15 bg-[#FFFDF7] p-6 text-[#24301F] shadow-2xl sm:p-8">
          <div className="flex items-center gap-3.5">
            <img
              src={ASSETS_PATHS.logo}
              alt="Logo Gerai Deru"
              className="h-12 w-12 shrink-0 rounded-xl object-contain"
            />
            <div>
              <h1 className="text-xl font-bold text-[#24301F]">Deru Admin</h1>
              <p className="text-xs text-[#5A6652]">
                {DEFAULT_STORE_SETTINGS.nama}
              </p>
            </div>
          </div>

          <p className="mt-4 rounded-2xl bg-[#F6F1E6] p-3.5 text-xs leading-relaxed text-[#5A6652]">
            Masuk dengan akun pemilik atau staf yang terdaftar di tabel{' '}
            <code>admins</code> Supabase. Akun di luar daftar admin otomatis
            ditolak oleh RLS.
          </p>

          {!supabaseReady ? (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#7A4A2B]/30 bg-[#7A4A2B]/10 p-3.5 text-xs text-[#7A4A2B]"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="font-bold">
                  {isProd
                    ? 'Environment Variables Supabase belum diatur di Vercel'
                    : 'File .env Supabase belum dikonfigurasi'}
                </p>
                <p className="mt-0.5">
                  {isProd ? (
                    <>
                      Tambahkan <code>VITE_SUPABASE_URL</code> dan{' '}
                      <code>VITE_SUPABASE_ANON_KEY</code> di Vercel Project
                      Settings → Environment Variables, lalu klik{' '}
                      <strong>Redeploy</strong>.
                    </>
                  ) : (
                    <>
                      Salin <code>.env.example</code> menjadi <code>.env</code>{' '}
                      lalu isi <code>VITE_SUPABASE_URL</code> dan{' '}
                      <code>VITE_SUPABASE_ANON_KEY</code>.
                    </>
                  )}
                </p>
              </div>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold text-[#24301F]"
              >
                Email admin
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@deru.id"
                className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2.5 text-sm text-[#24301F] focus:border-[#4C6B32] focus:bg-[#FFFDF7] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-[#24301F]"
              >
                Kata sandi
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="mt-1 w-full rounded-2xl border border-[#24301F]/15 bg-[#F6F1E6] px-3.5 py-2.5 text-sm text-[#24301F] focus:border-[#4C6B32] focus:bg-[#FFFDF7] focus:outline-none"
              />
            </div>

            {displayError ? (
              <p
                role="alert"
                className="rounded-xl bg-[#7A4A2B]/10 px-3.5 py-2.5 text-xs font-semibold text-[#7A4A2B]"
              >
                {displayError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="btn-press inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#4C6B32] px-5 py-3 text-sm font-semibold text-[#FFFDF7] hover:bg-[#3D5727] disabled:opacity-60"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Memverifikasi...' : 'Masuk ke Admin'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
