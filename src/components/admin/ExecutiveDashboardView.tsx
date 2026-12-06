import React from 'react';
import {
  Activity,
  Award,
  ClipboardCheck,
  Download,
  IndianRupee,
  Star,
  Users,
  Utensils,
} from 'lucide-react';
import type { OrderStatus, RestaurantState } from '../../lib/types';

interface ExecutiveDashboardViewProps {
  state: RestaurantState;
}

const ACTIVE_STATUSES: OrderStatus[] = [
  'awaiting_otp',
  'otp_verified',
  'sent_to_kitchen',
  'preparing',
  'ready_to_serve',
  'served',
  'bill_requested',
  'bill_printed',
  'bill_presented',
];

const CONFIRMED_OR_LATER: OrderStatus[] = [
  'otp_verified',
  'sent_to_kitchen',
  'preparing',
  'ready_to_serve',
  'served',
  'bill_requested',
  'bill_printed',
  'bill_presented',
  'paid',
];

export const ExecutiveDashboardView: React.FC<ExecutiveDashboardViewProps> = ({
  state,
}) => {
  const paidOrders = state.orders.filter((o) => o.status === 'paid');
  const todayRevenue = paidOrders.reduce((s, o) => s + o.totalAmount, 0);

  const liveOrders = state.orders.filter((o) =>
    ACTIVE_STATUSES.includes(o.status)
  );

  const activeTablesCount = state.tables.filter(
    (t) =>
      Boolean(state.sessions[t.id]) ||
      liveOrders.some((o) => o.tableId === t.id)
  ).length;

  const ratedOrders = state.orders.filter((o) => typeof o.rating === 'number');
  const avgRating =
    ratedOrders.length > 0
      ? (
          ratedOrders.reduce((s, o) => s + (o.rating ?? 0), 0) /
          ratedOrders.length
        ).toFixed(1)
      : '5.0';

  const handleDownloadShiftCsv = () => {
    const rows: string[] = [
      'OrderID,Table,Captain,Status,PaymentMode,Subtotal,CGST,SGST,Tip,Total,CreatedAt',
    ];
    state.orders.forEach((o) => {
      const cgst = o.cgstAmount ?? Number((o.taxAmount / 2).toFixed(2));
      const sgst = o.sgstAmount ?? Number((o.taxAmount / 2).toFixed(2));
      rows.push(
        [
          o.id,
          `"${o.tableName}"`,
          `"${o.waiterName ?? 'Unassigned'}"`,
          o.status,
          `"${o.paymentMethod ?? 'Pending'}"`,
          o.subtotal,
          cgst,
          sgst,
          o.tipAmount,
          o.totalAmount,
          new Date(o.createdAt).toISOString(),
        ].join(',')
      );
    });

    rows.push('');
    rows.push('Captain,ConfirmedOrders,TotalSales');
    state.waiters.forEach((w) => {
      const wOrders = state.orders.filter(
        (o) => o.waiterId === w.id && CONFIRMED_OR_LATER.includes(o.status)
      );
      const wSales = wOrders.reduce((s, o) => s + o.totalAmount, 0);
      rows.push(`"${w.name}",${wOrders.length},${wSales}`);
    });

    const blob = new Blob([rows.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `NoWave-Shift-Summary-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-stone-900">
            Executive Overview
          </h2>
          <p className="text-xs text-stone-500">
            Live outlet KPIs, captain attribution, and shift export
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadShiftCsv}
          className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-amber-300 shadow-xs hover:bg-stone-800"
        >
          <Download className="w-3.5 h-3.5" />
          Download Shift Summary (CSV)
        </button>
      </div>
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl bg-white p-5 border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>Today’s Revenue</span>
            <IndianRupee className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-stone-900">
            {state.settings.currencySymbol}
            {todayRevenue.toLocaleString()}
          </p>
          <p className="mt-1 text-[11px] text-stone-500">
            {paidOrders.length} settled bill(s)
          </p>
        </div>

        <div className="rounded-3xl bg-white p-5 border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>Active Tables</span>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-stone-900">
            {activeTablesCount} / {state.tables.length}
          </p>
          <p className="mt-1 text-[11px] text-stone-500">
            Live floor occupancy
          </p>
        </div>

        <div className="rounded-3xl bg-white p-5 border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>Orders in Progress</span>
            <Activity className="w-4 h-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-stone-900">
            {liveOrders.length}
          </p>
          <p className="mt-1 text-[11px] text-stone-500">
            Awaiting OTP, preparing & served
          </p>
        </div>

        <div className="rounded-3xl bg-white p-5 border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>Average Rating</span>
            <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-stone-900">
            {avgRating} ★
          </p>
          <p className="mt-1 text-[11px] text-stone-500">
            {ratedOrders.length} guest review(s)
          </p>
        </div>
      </div>

      {/* Live Table & Waiter Ownership Monitor */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-3xl bg-white p-5 border border-stone-200 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <Utensils className="w-4 h-4 text-stone-600" />
              Live Table & Waiter Ownership
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-stone-500">
                  <th className="pb-2 font-semibold">Table</th>
                  <th className="pb-2 font-semibold">Zone</th>
                  <th className="pb-2 font-semibold">Waiter Owner</th>
                  <th className="pb-2 font-semibold">Order Status</th>
                  <th className="pb-2 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {state.tables.map((t) => {
                  const tableOrders = liveOrders.filter(
                    (o) => o.tableId === t.id
                  );
                  const latest = tableOrders[0];
                  const amount = tableOrders.reduce(
                    (s, o) => s + o.totalAmount,
                    0
                  );
                  const ownerName =
                    t.assignedWaiterName ?? latest?.waiterName;

                  return (
                    <tr key={t.id}>
                      <td className="py-3 font-bold text-stone-900">
                        {t.name}
                      </td>
                      <td className="py-3 text-stone-500">{t.zone}</td>
                      <td className="py-3 font-semibold text-stone-800">
                        {ownerName ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-800">
                            {t.name} is handled by {ownerName}
                          </span>
                        ) : (
                          <span className="text-stone-400">—</span>
                        )}
                      </td>
                      <td className="py-3">
                        {latest ? (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                            {latest.status.replace('_', ' ')}
                          </span>
                        ) : (
                          <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[10px] font-semibold text-stone-500">
                            Available
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-right font-bold text-stone-900">
                        {amount > 0
                          ? `${state.settings.currencySymbol}${amount}`
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Waiter Performance & Table Ownership Summary */}
        <div className="rounded-3xl bg-white p-5 border border-stone-200 shadow-2xs">
          <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2 mb-4">
            <Award className="w-4 h-4 text-amber-500" />
            Waiter Performance & Ownership
          </h3>
          <div className="space-y-3">
            {state.waiters.map((w) => {
              const activeOwned = state.tables.filter(
                (t) => t.assignedWaiterId === w.id
              ).length;
              const confirmedOrders = state.orders.filter(
                (o) =>
                  o.waiterId === w.id && CONFIRMED_OR_LATER.includes(o.status)
              );
              const totalSales = confirmedOrders.reduce(
                (s, o) => s + o.totalAmount,
                0
              );

              return (
                <div
                  key={w.id}
                  className="rounded-2xl bg-stone-50 p-3.5 border border-stone-200/70 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-stone-900">
                        {w.name}
                      </p>
                      <p className="text-[11px] text-stone-500">{w.role}</p>
                    </div>
                    <span className="text-sm font-extrabold text-emerald-700">
                      {state.settings.currencySymbol}
                      {totalSales.toLocaleString()}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-stone-200/60 text-[11px]">
                    <div className="text-stone-600">
                      Active Tables:{' '}
                      <span className="font-bold text-stone-900">
                        {activeOwned}
                      </span>
                    </div>
                    <div className="text-right text-stone-600">
                      Confirmed Orders:{' '}
                      <span className="font-bold text-stone-900">
                        {confirmedOrders.length}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Orders & Completed Order History */}
      <div className="rounded-3xl bg-white p-5 border border-stone-200 shadow-2xs">
        <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2 mb-4">
          <ClipboardCheck className="w-4 h-4 text-stone-600" />
          Active Orders & Completed History
        </h3>

        {state.orders.length === 0 ? (
          <p className="text-xs text-stone-500 py-4 text-center">
            No orders placed yet. Orders will appear here with attributed waiter names.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-stone-500">
                  <th className="pb-2 font-semibold">Order ID</th>
                  <th className="pb-2 font-semibold">Table</th>
                  <th className="pb-2 font-semibold">Items</th>
                  <th className="pb-2 font-semibold">Confirmed By Waiter</th>
                  <th className="pb-2 font-semibold">Status</th>
                  <th className="pb-2 font-semibold text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {state.orders.map((order) => {
                  const attributedWaiter = order.waiterName;
                  return (
                    <tr key={order.id}>
                      <td className="py-3 font-mono font-bold text-stone-900">
                        #{order.id}
                      </td>
                      <td className="py-3 font-semibold text-stone-800">
                        {order.tableName}
                      </td>
                      <td className="py-3 text-stone-600">
                        {order.items
                          .map((i) => `${i.quantity}x ${i.name}`)
                          .join(', ')}
                      </td>
                      <td className="py-3">
                        {attributedWaiter ? (
                          <span className="inline-flex items-center rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                            {attributedWaiter}
                          </span>
                        ) : (
                          <span className="text-stone-400">Unassigned</span>
                        )}
                      </td>
                      <td className="py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            order.status === 'paid'
                              ? 'bg-emerald-100 text-emerald-900'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {order.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3 text-right font-bold text-stone-900">
                        {state.settings.currencySymbol}
                        {order.totalAmount}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
