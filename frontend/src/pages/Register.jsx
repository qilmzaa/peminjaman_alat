import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Contact,
  Eye,
  EyeOff,
  LockKeyhole,
  Phone,
  UserRound,
} from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { Spinner } from '../components/Loading';
import { useToast } from '../context/ToastContext';
import api, { getErrorMessage } from '../api/client';

const EMPTY_FORM = {
  nama_lengkap: '',
  username: '',
  no_telp: '',
  password: '',
  passwordConfirm: '',
};

export default function Register() {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY_FORM);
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

    if (form.nama_lengkap.trim().length < 3) {
      setError('Nama lengkap minimal 3 karakter');
      return;
    }
    if (!/^[A-Za-z0-9._-]{3,50}$/.test(form.username.trim())) {
      setError('Username harus 3-50 karakter dan hanya berisi huruf, angka, titik, garis bawah, atau tanda hubung');
      return;
    }
    if (form.password.length < 6) {
      setError('Password minimal 6 karakter');
      return;
    }
    if (form.password !== form.passwordConfirm) {
      setError('Konfirmasi password tidak sama');
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', {
        nama_lengkap: form.nama_lengkap.trim(),
        username: form.username.trim(),
        no_telp: form.no_telp.trim(),
        password: form.password,
      });
      toast.success(data.message);
      navigate('/login', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">Akun peminjam baru</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">Daftar akun peminjam</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Buat akun untuk mengajukan peminjaman alat laboratorium. Akun admin dan petugas dibuat oleh administrator.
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
          <label htmlFor="nama_lengkap" className="label">
            Nama lengkap
          </label>
          <div className="relative">
            <Contact size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="nama_lengkap"
              name="nama_lengkap"
              type="text"
              className="input pl-10"
              placeholder="Masukkan nama lengkap"
              maxLength={100}
              autoComplete="name"
              value={form.nama_lengkap}
              onChange={handleChange}
              required
            />
          </div>
        </div>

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
              maxLength={50}
              autoComplete="username"
              value={form.username}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="no_telp" className="label">
            Nomor telepon <span className="font-normal text-slate-400">(opsional)</span>
          </label>
          <div className="relative">
            <Phone size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="no_telp"
              name="no_telp"
              type="text"
              className="input pl-10"
              placeholder="Contoh: 081234567890"
              maxLength={15}
              autoComplete="tel"
              value={form.no_telp}
              onChange={handleChange}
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
              placeholder="Minimal 6 karakter"
              autoComplete="new-password"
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

        <div>
          <label htmlFor="passwordConfirm" className="label">
            Ulangi password
          </label>
          <div className="relative">
            <LockKeyhole size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="passwordConfirm"
              name="passwordConfirm"
              type={showPassword ? 'text' : 'password'}
              className="input pl-10"
              placeholder="Masukkan kembali password"
              autoComplete="new-password"
              value={form.passwordConfirm}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <button type="submit" className="btn btn-primary w-full !py-3" disabled={loading}>
          {loading ? <Spinner size={17} /> : null}
          {loading ? 'Memproses...' : 'Daftar'}
          {!loading ? <ArrowRight size={17} /> : null}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Sudah punya akun?{' '}
        <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
          Masuk sekarang
        </Link>
      </p>
    </AuthShell>
  );
}
