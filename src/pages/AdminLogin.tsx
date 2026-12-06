import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, ShieldAlert } from 'lucide-react';
import { getAdminPasscode } from '../lib/seedData';

export const ADMIN_AUTH_KEY = 'nowave_admin_authenticated';

export const AdminLogin: React.FC = () => {
  const navigate = useNavigate();
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const configuredPasscode = getAdminPasscode();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (configuredPasscode && passcode.trim() !== configuredPasscode) {
      setError('Invalid manager passcode.');
      return;
    }
    window.sessionStorage.setItem(ADMIN_AUTH_KEY, 'true');
    navigate('/admin');
  };

  return (
    <div className="min-h-screen bg-stone-950 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl bg-stone-900 border border-stone-800 p-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400 text-stone-950">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold">Manager Admin</h1>
            <p className="text-xs text-stone-400">NoWave E-Menu Control Center</p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          {configuredPasscode ? (
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-stone-400">
                Admin Passcode
              </label>
              <input
                type="password"
                value={passcode}
                onChange={(e) => {
                  setPasscode(e.target.value);
                  setError(null);
                }}
                placeholder="Enter manager passcode"
                autoFocus
                className="mt-2 w-full rounded-2xl border border-stone-700 bg-stone-950 px-4 py-3 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
              <code className="font-mono">VITE_ADMIN_PASSCODE</code> is not set
              in environment. Set it before deploying to production.
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-950/60 border border-rose-800 p-2.5 text-xs text-rose-300">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-2xl bg-amber-400 py-3 text-sm font-extrabold text-stone-950 hover:bg-amber-300"
          >
            Enter Dashboard
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-stone-800 flex justify-between text-xs text-stone-500">
          <Link to="/menu" className="hover:text-stone-300">
            ← Customer Menu
          </Link>
          <Link to="/waiter" className="hover:text-stone-300">
            Waiter Pad →
          </Link>
        </div>
      </div>
    </div>
  );
};
