import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function NotFound() {
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-100 px-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-indigo-50 text-indigo-600">
        <Compass size={32} />
      </div>
      <p className="mt-6 text-6xl font-extrabold tracking-tight text-slate-900">404</p>
      <h1 className="mt-2 text-xl font-bold text-slate-800">Halaman tidak ditemukan</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
        Halaman yang Anda cari mungkin sudah dipindahkan atau alamatnya tidak valid.
      </p>
      <Link to={user ? '/dashboard' : '/login'} className="btn btn-primary mt-6">
        <ArrowLeft size={17} />
        {user ? 'Kembali ke Dashboard' : 'Masuk ke Aplikasi'}
      </Link>
    </div>
  );
}
