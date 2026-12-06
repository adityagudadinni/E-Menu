import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  CreditCard,
  IndianRupee,
  Smartphone,
  Star,
  Users,
  X,
} from 'lucide-react';
import type { Order, PaymentMethod } from '../../lib/types';

interface BillSplitPaymentModalProps {
  tableName: string;
  orders: Order[];
  cgstPercent: number;
  sgstPercent: number;
  currencySymbol: string;
  onClose: () => void;
  onPayBill: (
    method: PaymentMethod,
    tipAmount: number,
    splitCount: number,
    rating?: number,
    reviewNote?: string
  ) => void;
}

const TIP_OPTIONS = [0, 5, 10, 15];

export const BillSplitPaymentModal: React.FC<BillSplitPaymentModalProps> = ({
  tableName,
  orders,
  cgstPercent,
  sgstPercent,
  currencySymbol,
  onClose,
  onPayBill,
}) => {
  const unpaidOrders = orders.filter(
    (o) => o.status !== 'paid' && o.status !== 'cancelled'
  );
  const allItems = unpaidOrders.flatMap((o) => o.items);
  const subtotal = unpaidOrders.reduce((s, o) => s + o.subtotal, 0);
  const cgst = Number(((subtotal * cgstPercent) / 100).toFixed(2));
  const sgst = Number(((subtotal * sgstPercent) / 100).toFixed(2));
  const gst = Math.round(cgst + sgst);

  const [tipPct, setTipPct] = useState(5);
  const [splitMode, setSplitMode] = useState<'equal' | 'custom'>('equal');
  const [splitCount, setSplitCount] = useState(2);
  const [customShare, setCustomShare] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [paidDone, setPaidDone] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewNote, setReviewNote] = useState('');

  const tipAmount = Math.round((subtotal * tipPct) / 100);
  const grandTotal = subtotal + gst + tipAmount;
  const perPerson =
    splitMode === 'equal'
      ? Math.ceil(grandTotal / Math.max(1, splitCount))
      : Number(customShare) || grandTotal;

  const isBillPresented = unpaidOrders.some(
    (o) => o.status === 'bill_presented'
  );
  const isBillPrinted = unpaidOrders.some((o) => o.status === 'bill_printed');

  const handleConfirmPay = () => {
    onPayBill(method, tipAmount, splitCount, rating, reviewNote.trim() || undefined);
    setPaidDone(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4">
      <motion.div
        initial={{ y: 70, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div>
            <h3 className="text-lg font-bold text-stone-900">
              {paidDone ? 'Digital Receipt' : `Table Bill — ${tableName}`}
            </h3>
            <p className="text-xs text-stone-500">
              {paidDone
                ? 'Thank you for dining with NoWave!'
                : 'Itemized summary, split & checkout'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-stone-400 hover:bg-stone-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {paidDone ? (
          <div className="py-6 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-stone-900">
                {currencySymbol}
                {grandTotal} Paid
              </p>
              <p className="text-xs text-stone-500 mt-1">
                Paid via {method} • {splitMode === 'equal' ? `${splitCount}-way split` : 'Custom split'}
              </p>
            </div>
            <div className="rounded-2xl bg-stone-50 p-4 text-left text-xs text-stone-600 border border-stone-200">
              <div className="flex justify-between">
                <span>Rating Submitted</span>
                <span className="font-bold text-amber-600">{rating} ★</span>
              </div>
              {reviewNote && (
                <p className="mt-1 italic text-stone-700">“{reviewNote}”</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-2xl bg-stone-900 py-3 text-sm font-bold text-white"
            >
              Done
            </button>
          </div>
        ) : unpaidOrders.length === 0 ? (
          <div className="py-10 text-center text-sm text-stone-500">
            No active unpaid orders on {tableName}.
          </div>
        ) : (
          <div className="mt-4 space-y-5">
            {/* Itemized List */}
            <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5 space-y-2 max-h-44 overflow-y-auto">
              {allItems.map((item) => {
                const line =
                  (item.unitPrice +
                    item.addons.reduce((a, b) => a + b.price, 0)) *
                  item.quantity;
                return (
                  <div
                    key={item.id}
                    className="flex justify-between text-xs text-stone-800"
                  >
                    <span>
                      <span className="font-bold">{item.quantity}x</span>{' '}
                      {item.name} ({item.portion})
                    </span>
                    <span className="font-semibold">
                      {currencySymbol}
                      {line}
                    </span>
                  </div>
                );
              })}
              <div className="border-t border-stone-200 pt-2 space-y-1 text-xs">
                <div className="flex justify-between text-stone-600">
                  <span>Subtotal</span>
                  <span>
                    {currencySymbol}
                    {subtotal}
                  </span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>CGST ({cgstPercent}%)</span>
                  <span>
                    {currencySymbol}
                    {cgst.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>SGST ({sgstPercent}%)</span>
                  <span>
                    {currencySymbol}
                    {sgst.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Tip Selector */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Add Waiter Tip (Optional)
              </label>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {TIP_OPTIONS.map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setTipPct(pct)}
                    className={`rounded-xl border py-2 text-xs font-bold transition ${
                      tipPct === pct
                        ? 'border-stone-900 bg-stone-900 text-white'
                        : 'border-stone-200 bg-white text-stone-700'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>

            {/* Split Selector */}
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Split Bill
                </label>
                <div className="flex rounded-xl bg-stone-100 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setSplitMode('equal')}
                    className={`rounded-lg px-2.5 py-1 ${
                      splitMode === 'equal'
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-500'
                    }`}
                  >
                    Equal
                  </button>
                  <button
                    type="button"
                    onClick={() => setSplitMode('custom')}
                    className={`rounded-lg px-2.5 py-1 ${
                      splitMode === 'custom'
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-500'
                    }`}
                  >
                    Custom
                  </button>
                </div>
              </div>

              {splitMode === 'equal' ? (
                <div className="mt-2 flex items-center justify-between rounded-2xl border border-stone-200 bg-stone-50 px-4 py-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-stone-700">
                    <Users className="w-4 h-4 text-stone-500" />
                    <span>Split {splitCount}-way</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setSplitCount(n)}
                        className={`h-7 w-7 rounded-lg text-xs font-bold ${
                          splitCount === n
                            ? 'bg-stone-900 text-white'
                            : 'bg-white border border-stone-200 text-stone-700'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <input
                  type="number"
                  value={customShare}
                  onChange={(e) => setCustomShare(e.target.value)}
                  placeholder={`Enter custom share (Total ${currencySymbol}${grandTotal})`}
                  className="mt-2 w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm focus:border-stone-900 focus:bg-white focus:outline-none"
                />
              )}
            </div>

            {/* Payment Method */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Payment Method
              </label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'UPI', icon: Smartphone },
                    { id: 'Card', icon: CreditCard },
                    { id: 'Cash at Counter', icon: IndianRupee },
                  ] as const
                ).map(({ id, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMethod(id)}
                    className={`flex flex-col items-center gap-1 rounded-2xl border p-2.5 text-xs font-bold transition ${
                      method === id
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                        : 'border-stone-200 bg-white text-stone-700'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-[11px]">{id}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 1-Tap Rating */}
            <div className="rounded-2xl bg-stone-50 p-3.5 border border-stone-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-700">
                  Rate your experience
                </span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setRating(s)}
                      className="p-0.5"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          s <= rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-stone-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Quick note for the team (optional)"
                className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs focus:outline-none"
              />
            </div>

            {isBillPresented ? (
              <button
                type="button"
                onClick={handleConfirmPay}
                className="w-full rounded-2xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-emerald-700"
              >
                Pay {currencySymbol}
                {perPerson}{' '}
                {splitCount > 1 && splitMode === 'equal' ? '(Your Share)' : ''}{' '}
                • Total {currencySymbol}
                {grandTotal}
              </button>
            ) : (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-center text-xs font-bold text-amber-900">
                {isBillPrinted
                  ? 'Your server is bringing your bill to the table... Payment unlocks once delivered.'
                  : 'Your bill is being prepared by the counter... Ask your server to send the bill when ready.'}
              </div>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
};
