import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { LockKeyhole, ShieldAlert, UserCheck, X } from 'lucide-react';

interface TableOrderVerificationModalProps {
  tableName: string;
  orderId: string;
  verifyingWaiterName?: string;
  onClose: () => void;
  onConfirmOtp: (
    orderId: string,
    otp: string
  ) => { ok: boolean; error?: string };
}

export const TableOrderVerificationModal: React.FC<
  TableOrderVerificationModalProps
> = ({ tableName, orderId, verifyingWaiterName, onClose, onConfirmOtp }) => {
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.trim().length !== 4) {
      setError('Please enter the 4-digit OTP shared by your server.');
      return;
    }
    const res = onConfirmOtp(orderId, otp.trim());
    if (!res.ok) {
      setError(res.error ?? 'Invalid OTP');
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
            <LockKeyhole className="w-5 h-5" />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-stone-400 hover:bg-stone-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <h3 className="mt-4 text-lg font-bold text-stone-900">
          Order Request Sent! ({tableName})
        </h3>
        <p className="mt-1 text-xs text-stone-600 leading-relaxed">
          Your server is on the way—enter the{' '}
          <span className="font-semibold text-stone-900">4-digit OTP</span>{' '}
          they share with you to confirm your order.
        </p>

        {verifyingWaiterName ? (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-bold text-emerald-800">
            <UserCheck className="w-3.5 h-3.5" />
            {verifyingWaiterName} is approaching your table
          </div>
        ) : (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-semibold text-amber-900">
            <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
            Waiting for a server to approach...
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <input
            type="text"
            inputMode="numeric"
            maxLength={4}
            value={otp}
            onChange={(e) => {
              setOtp(e.target.value.replace(/\D/g, '').slice(0, 4));
              setError(null);
            }}
            placeholder="• • • •"
            autoFocus
            className="w-full rounded-2xl border-2 border-stone-200 bg-stone-50 py-3.5 text-center text-2xl font-bold tracking-[0.6em] text-stone-900 focus:border-stone-900 focus:bg-white focus:outline-none"
          />

          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700 border border-rose-200">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-2xl bg-stone-900 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-stone-800 active:scale-[0.99]"
          >
            Confirm Order
          </button>
        </form>
      </motion.div>
    </div>
  );
};
