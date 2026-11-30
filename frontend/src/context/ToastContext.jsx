import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';

const ToastContext = createContext(null);

const STYLES = {
  success: {
    box: 'border-emerald-200 bg-white',
    icon: 'text-emerald-500',
    bar: 'bg-emerald-500',
    Icon: CheckCircle2,
  },
  error: {
    box: 'border-rose-200 bg-white',
    icon: 'text-rose-500',
    bar: 'bg-rose-500',
    Icon: XCircle,
  },
  info: {
    box: 'border-indigo-200 bg-white',
    icon: 'text-indigo-500',
    bar: 'bg-indigo-500',
    Icon: Info,
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback(
    (message, type = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
      setToasts((current) => [...current, { id, message, type }]);
      window.setTimeout(() => remove(id), 4500);
    },
    [remove]
  );

  const toast = useMemo(
    () => ({
      success: (message) => push(message, 'success'),
      error: (message) => push(message, 'error'),
      info: (message) => push(message, 'info'),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5">
        {toasts.map((item) => {
          const style = STYLES[item.type] || STYLES.info;
          const Icon = style.Icon;
          return (
            <div
              key={item.id}
              className={`pointer-events-auto relative flex animate-slide-up items-start gap-3 overflow-hidden rounded-xl border p-3.5 pr-10 shadow-soft ${style.box}`}
              role="status"
            >
              <span className={`absolute inset-y-0 left-0 w-1 ${style.bar}`} />
              <Icon size={20} className={`mt-0.5 shrink-0 ${style.icon}`} />
              <p className="text-sm font-medium leading-relaxed text-slate-700">{item.message}</p>
              <button
                type="button"
                onClick={() => remove(item.id)}
                className="absolute right-2.5 top-2.5 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                aria-label="Tutup notifikasi"
              >
                <X size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast harus dipakai di dalam ToastProvider');
  return context;
}
