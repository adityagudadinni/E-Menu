import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  KeyRound,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  Order,
  TableConfig,
  TableSession,
  TableState,
  WaiterProfile,
} from '../../lib/types';

interface StaffFloorMapProps {
  tables: TableConfig[];
  sessions: Record<string, TableSession>;
  orders: Order[];
  activeWaiter: WaiterProfile;
  onSelectTable: (table: TableConfig) => void;
  onConfirmOrderByWaiter: (orderId: string) => void;
  onVerifyOtpInputByWaiter: (
    orderId: string,
    enteredOtp: string
  ) => { ok: boolean; error?: string };
  onApproveRepeatOrder: (orderId: string) => void;
}

export function getTableVisualState(
  table: TableConfig,
  orders: Order[],
  session?: TableSession
): TableState {
  const hasAwaitingOtp = orders.some(
    (o) => o.tableId === table.id && o.status === 'awaiting_otp'
  );
  if (hasAwaitingOtp) return 'needs_otp';

  const hasActiveOrder = orders.some(
    (o) =>
      o.tableId === table.id &&
      o.status !== 'paid' &&
      o.status !== 'cancelled'
  );
  if (hasActiveOrder || session?.otpVerified || table.assignedWaiterId) {
    return 'active';
  }

  return 'available';
}

const STATE_STYLES: Record<
  TableState,
  { card: string; badge: string; label: string }
> = {
  available: {
    card: 'border-stone-200 bg-white hover:border-stone-300',
    badge: 'bg-stone-100 text-stone-600',
    label: 'Available',
  },
  needs_otp: {
    card: 'border-amber-400 bg-amber-50/70 shadow-md ring-2 ring-amber-300/60',
    badge: 'bg-amber-500 text-stone-950 animate-pulse',
    label: 'New Order • OTP Ready',
  },
  active: {
    card: 'border-indigo-300 bg-indigo-50/50 hover:border-indigo-400',
    badge: 'bg-indigo-600 text-white',
    label: 'Claimed & Active',
  },
};

export const StaffFloorMap: React.FC<StaffFloorMapProps> = ({
  tables,
  sessions,
  orders,
  activeWaiter,
  onSelectTable,
  onConfirmOrderByWaiter,
  onVerifyOtpInputByWaiter,
  onApproveRepeatOrder,
}) => {
  const awaitingOrders = orders.filter((o) => o.status === 'awaiting_otp');
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [otpErrors, setOtpErrors] = useState<Record<string, string>>({});

  return (
    <div className="space-y-5">
      {/* Broadcast Incoming Orders + Visible 4-Digit OTP to ALL Waiters */}
      {awaitingOrders.length > 0 && (
        <div className="rounded-3xl border-2 border-amber-400 bg-amber-50 p-4 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-950 font-extrabold text-sm">
              <KeyRound className="w-4 h-4 text-amber-700" />
              <span>
                New Table Orders — Share OTP ({awaitingOrders.length})
              </span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {awaitingOrders.map((order) => {
              const isRepeatVerifiedTable = Boolean(
                sessions[order.tableId]?.otpVerified
              );
              const itemSummary = order.items
                .map((i) => `${i.quantity}x ${i.name}`)
                .join(', ');

              return (
                <div
                  key={order.id}
                  className="rounded-2xl bg-white p-4 border border-amber-200 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-stone-900">
                        {order.tableName} • #{order.id}
                      </p>
                      <p className="text-xs text-stone-600 line-clamp-2 mt-0.5">
                        {itemSummary}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                      Awaiting OTP
                    </span>
                  </div>

                  {/* Waiter-Specific 4-Digit OTP */}
                  <div className="rounded-2xl bg-stone-950 p-3.5 text-white flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 block">
                        Your OTP ({activeWaiter.name})
                      </span>
                      <span className="text-[11px] text-stone-300">
                        Share at {order.tableName} to claim table
                      </span>
                    </div>
                    <span className="text-2xl font-mono font-black tracking-[0.25em] text-white">
                      {order.waiterOtps?.[activeWaiter.id] ?? order.orderOtp}
                    </span>
                  </div>

                  {/* Direct Verify OTP at Table Input */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={otpInputs[order.id] ?? ''}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                        setOtpInputs((p) => ({ ...p, [order.id]: val }));
                        setOtpErrors((p) => ({ ...p, [order.id]: '' }));
                      }}
                      placeholder="Enter 4-digit OTP"
                      className="w-36 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-mono font-bold tracking-widest text-stone-900 focus:border-stone-900 focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const code = otpInputs[order.id] ?? '';
                        const res = onVerifyOtpInputByWaiter(order.id, code);
                        if (!res.ok) {
                          setOtpErrors((p) => ({
                            ...p,
                            [order.id]: res.error ?? 'OTP mismatch',
                          }));
                        }
                      }}
                      className="flex-1 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-extrabold text-stone-900 hover:bg-stone-100"
                    >
                      Verify OTP at Table
                    </button>
                  </div>
                  {otpErrors[order.id] && (
                    <p className="text-[11px] font-semibold text-rose-600">
                      {otpErrors[order.id]}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {isRepeatVerifiedTable && (
                      <button
                        type="button"
                        onClick={() => onApproveRepeatOrder(order.id)}
                        className="flex-1 rounded-xl bg-emerald-600 py-2.5 px-3 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700 transition"
                      >
                        1-Tap Approve Repeat
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onConfirmOrderByWaiter(order.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-stone-900 py-2.5 px-3 text-xs font-extrabold text-amber-300 shadow-sm hover:bg-stone-800 transition"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      Confirm OTP at Table
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-stone-600">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-stone-200 px-2.5 py-1">
          <span className="h-2 w-2 rounded-full bg-stone-400" /> Available
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-1 text-amber-900">
          <span className="h-2 w-2 rounded-full bg-amber-500" /> New Order • OTP Ready
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-1 text-indigo-900">
          <span className="h-2 w-2 rounded-full bg-indigo-600" /> Claimed & Active
        </span>
      </div>

      {/* Tables Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {tables.map((table) => {
          const session = sessions[table.id];
          const vState = getTableVisualState(table, orders, session);
          const style = STATE_STYLES[vState];
          const tableOrders = orders.filter(
            (o) =>
              o.tableId === table.id &&
              o.status !== 'paid' &&
              o.status !== 'cancelled'
          );

          return (
            <motion.div
              key={table.id}
              layout
              className={`rounded-3xl border-2 p-4 transition cursor-pointer ${style.card}`}
              onClick={() => onSelectTable(table)}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-stone-900">
                      {table.name}
                    </h3>
                    <span className="text-[11px] font-medium text-stone-500">
                      {table.zone}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-stone-500">
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> {table.seats} seats
                    </span>
                  </div>
                </div>

                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${style.badge}`}
                >
                  {style.label}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between pt-3 border-t border-stone-200/70 text-xs">
                {table.assignedWaiterName ? (
                  <span className="inline-flex items-center gap-1 font-bold text-indigo-800">
                    <UserCheck className="w-3.5 h-3.5" />
                    {table.name} is handled by {table.assignedWaiterName}
                  </span>
                ) : (
                  <span className="text-stone-400">Unclaimed</span>
                )}

                <div className="flex items-center gap-2">
                  {tableOrders.length > 0 ? (
                    <span className="inline-flex items-center gap-1 font-bold text-stone-800">
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      {tableOrders.length} order(s)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-stone-400">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Ready
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
