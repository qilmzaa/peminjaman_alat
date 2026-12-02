import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, LockKeyhole, UserRound } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { Spinner } from '../components/Loading';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/client';

const DEMO_ACCOUNTS = [
  { label: 'Admin', username: 'admin', password: 'admin123' },
  { label: 'Petugas', username: 'petugas1', password: 'petugas123' },
  { label: 'Peminjam', username: 'siswa1', password: 'siswa123' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ username: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form.username.trim(), form.password);
      const from = location.state?.from?.pathname || '/dashboard';
      navigate(from, { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (account) => {
    setForm({ username: account.username, password: account.password });
    setError('');
  };

  return (
    <AuthShell>
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Selamat datang kembali</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">Masuk ke aplikasi</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Masuk dengan akun admin, petugas, atau peminjam sesuai peran Anda.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-7 space-y-4">
        {error ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p className="leading-relaxed">{error}</p>
          </div>
        ) : null}

        <div>
          <label htmlFor="username" className="label">
            Username
          </label>
          <div className="relative">
            <UserRound size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="username"
              name="username"
              type="text"
              className="input pl-10"
              placeholder="Masukkan username"
              autoComplete="username"
              value={form.username}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="password" className="label">
            Password
          </label>
          <div className="relative">
            <LockKeyhole size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              className="input pl-10 pr-11"
              placeholder="Masukkan password"
              autoComplete="current-password"
              value={form.password}
              onChange={handleChange}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((current) => !current)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        <button type="submit" className="btn btn-primary w-full !py-3" disabled={loading}>
          {loading ? <Spinner size={17} /> : null}
          {loading ? 'Memproses...' : 'Masuk'}
          {!loading ? <ArrowRight size={17} /> : null}
        </button>
      </form>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Akun uji coba</p>
        <div className="mt-2.5 grid grid-cols-1 gap-2">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.username}
              type="button"
              onClick={() => fillDemo(account)}
              className="rounded-xl border border-slate-200 px-2 py-2 text-center transition hover:border-indigo-300 hover:bg-indigo-50"
            >
              <span className="block text-xs font-bold text-slate-700">{account.label}</span>
              <span className="mt-0.5 block truncate text-[10px] text-slate-400">{account.username}</span>
            </button>
          ))}
        </div>
        <p className="mt-2.5 text-[11px] leading-relaxed text-slate-400">
          Klik salah satu akun untuk mengisi form secara otomatis.
        </p>
      </div>

      <p className="mt-6 text-center text-sm text-slate-500">
        Belum punya akun peminjam?{' '}
        <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-700">
          Daftar sekarang
        </Link>
      </p>

    </AuthShell>
  );
}
