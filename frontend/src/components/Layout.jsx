import { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Barcode,
  Boxes,
  ClipboardCheck,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  RotateCcw,
  ScrollText,
  Tags,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getInitials, formatTanggal } from '../utils/format';
import { ROLE_LABELS } from '../utils/constants';
import { RoleBadge } from './Badges';

const MENUS = {
  admin: [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/pengajuan', label: 'Pengajuan', icon: ClipboardCheck },
    { to: '/pengembalian', label: 'Pengembalian', icon: RotateCcw },
    { to: '/laporan', label: 'Laporan', icon: BarChart3 },
    { to: '/alat', label: 'Kelola Alat', icon: Package },
    { to: '/cetak-label', label: 'Cetak Label', icon: Barcode },
    { to: '/kategori', label: 'Kategori', icon: Tags },
    { to: '/pengguna', label: 'Pengguna', icon: Users },
    { to: '/log', label: 'Log Aktivitas', icon: ScrollText },
  ],
  petugas: [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/pengajuan', label: 'Pengajuan', icon: ClipboardCheck },
    { to: '/pengembalian', label: 'Pengembalian', icon: RotateCcw },
    { to: '/laporan', label: 'Laporan', icon: BarChart3 },
    { to: '/alat', label: 'Daftar Alat', icon: Package },
    { to: '/cetak-label', label: 'Cetak Label', icon: Barcode },
  ],
  peminjam: [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/alat', label: 'Daftar Alat', icon: Package },
    { to: '/peminjaman-saya', label: 'Peminjaman Saya', icon: ClipboardList },
  ],
};

function SidebarContent({ onNavigate }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const menu = MENUS[user.role] || MENUS.peminjam;

  const handleLogout = () => {
    logout();
    toast.info('Anda telah keluar dari aplikasi');
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-20 items-center gap-3 border-b border-white/10 px-5">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-500 shadow-lg shadow-indigo-950/40">
          <Boxes size={24} className="text-white" />
        </div>
        <div>
          <p className="text-[15px] font-extrabold tracking-tight text-white">Lab RPL</p>
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Peminjaman Alat</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5">
        <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Menu Utama</p>
        <nav className="space-y-1">
          {menu.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onNavigate}
                className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
              >
                <Icon size={19} strokeWidth={2} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-white/10 p-3">
        <div className="rounded-2xl bg-white/5 p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-400 to-violet-500 text-sm font-bold text-white">
              {getInitials(user.nama_lengkap)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user.nama_lengkap}</p>
              <p className="truncate text-xs text-slate-400">@{user.username}</p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <RoleBadge role={user.role} />
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-slate-300 transition hover:bg-rose-500/15 hover:text-rose-300"
            >
              <LogOut size={14} />
              Keluar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Layout() {
  const { user } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const pageTitle = useMemo(() => {
    const menu = MENUS[user?.role] || MENUS.peminjam;
    const current =
      menu.find((item) => item.to === location.pathname) ||
      menu.find((item) => item.to !== '/dashboard' && location.pathname.startsWith(`${item.to}/`));
    return current?.label || 'Dashboard';
  }, [location.pathname, user?.role]);

  const today = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  return (
    <div className="min-h-screen bg-slate-100">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 bg-slate-900 lg:block">
        <SidebarContent />
      </aside>

      {sidebarOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="absolute inset-y-0 left-0 w-[290px] animate-fade-in bg-slate-900 shadow-2xl">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-3 z-10 rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
              aria-label="Tutup menu"
            >
              <X size={18} />
            </button>
            <SidebarContent onNavigate={() => setSidebarOpen(false)} />
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-72">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
            aria-label="Buka menu"
          >
            <Menu size={22} />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-slate-900">{pageTitle}</p>
            <p className="hidden truncate text-xs text-slate-500 sm:block">{today}</p>
          </div>
          <div className="hidden items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 md:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="text-xs font-semibold text-slate-600">{ROLE_LABELS[user.role]}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold text-white shadow-sm">
              {getInitials(user.nama_lengkap)}
            </div>
            <div className="hidden text-right sm:block">
              <p className="max-w-[160px] truncate text-xs font-bold text-slate-800">{user.nama_lengkap}</p>
              <p className="text-[11px] text-slate-500">@{user.username}</p>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
        <footer className="mx-auto w-full max-w-7xl px-4 pb-6 text-center text-[11px] text-slate-400 sm:px-6 lg:px-8">
          Peminjaman Alat Lab RPL &copy; {new Date().getFullYear()} &middot; {formatTanggal(new Date().toISOString())}
        </footer>
      </div>
    </div>
  );
}
