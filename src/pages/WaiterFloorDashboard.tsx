import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightLeft,
  BellRing,
  CheckCircle2,
  ChefHat,
  ClipboardList,
  KeyRound,
  LayoutGrid,
  LogOut,
  Plus,
  Printer,
  Receipt,
  Send,
  Trash2,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useRestaurantStore } from '../lib/RestaurantStore';
import type {
  Order,
  OrderItem,
  TableConfig,
  TableSession,
  VoidReason,
  WaiterProfile,
} from '../lib/types';
import { StaffFloorMap } from '../components/waiter/StaffFloorMap';
import { CaptainOrderModal } from '../components/waiter/CaptainOrderModal';

const WAITER_SESSION_KEY = 'nowave_active_waiter_id';

function playNotificationChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // ignore autoplay restrictions
  }
}

export const WaiterFloorDashboard: React.FC = () => {
  const { state, store } = useRestaurantStore();
  const [activeWaiterId, setActiveWaiterId] = useState<string | null>(() =>
    window.sessionStorage.getItem(WAITER_SESSION_KEY)
  );

  const [activeTab, setActiveTab] = useState<'floor' | 'my_tables' | 'all_tables'>('floor');
  const [muted, setMuted] = useState(false);
  const [captainModalOpen, setCaptainModalOpen] = useState(false);
  const [inspectedTable, setInspectedTable] = useState<TableConfig | null>(
    null
  );
  const [serveWarning, setServeWarning] = useState<string | null>(null);
  const [voidTarget, setVoidTarget] = useState<{
    orderId: string;
    itemId: string;
    itemName: string;
  } | null>(null);
  const [transferTarget, setTransferTarget] = useState<Record<string, string>>(
    {}
  );

  const activeWaiter: WaiterProfile | undefined = state.waiters.find(
    (w) => w.id === activeWaiterId
  );

  // Real-time audio chime on new awaiting_otp orders, ready_to_serve items, or bill_printed
  const prevAlertCountRef = useRef<number>(0);
  const awaitingCount = state.orders.filter(
    (o) => o.status === 'awaiting_otp'
  ).length;
  const readyItemCount = state.orders.reduce(
    (sum, o) =>
      sum + o.items.filter((i) => i.itemStatus === 'ready').length,
    0
  );
  const billPrintedCount = state.orders.filter(
    (o) => o.status === 'bill_printed'
  ).length;
  const totalAlerts = awaitingCount + readyItemCount + billPrintedCount;

  useEffect(() => {
    if (activeWaiter && !muted && totalAlerts > prevAlertCountRef.current) {
      playNotificationChime();
    }
    prevAlertCountRef.current = totalAlerts;
  }, [totalAlerts, muted, activeWaiter]);

  const handleSelectWaiter = (staffId: string) => {
    window.sessionStorage.setItem(WAITER_SESSION_KEY, staffId);
    setActiveWaiterId(staffId);
  };

  const handleLogout = () => {
    window.sessionStorage.removeItem(WAITER_SESSION_KEY);
    setActiveWaiterId(null);
  };

  const myTables = useMemo(() => {
    if (!activeWaiter) return [];
    return state.tables.filter((t) => {
      const session: TableSession | undefined = state.sessions[t.id];
      return (
        t.assignedWaiterId === activeWaiter.id ||
        session?.assignedWaiterId === activeWaiter.id
      );
    });
  }, [state.tables, state.sessions, activeWaiter]);

  // Read-only Table Details Drawer on click (never claims table accidentally)
  const handleInspectTable = (table: TableConfig) => {
    setInspectedTable(table);
  };

  // --- 1-Tap Staff Profile Selector ---
  if (!activeWaiter) {
    return (
      <div className="min-h-screen bg-stone-950 text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl bg-stone-900 border border-stone-800 p-6 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400 text-stone-950 font-black">
              NW
            </div>
            <div>
              <h1 className="text-lg font-bold">Waiter Floor Dashboard</h1>
              <p className="text-xs text-stone-400">
                Tap your name to start your floor shift
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <label className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Active Floor Staff
            </label>
            {state.waiters.length === 0 ? (
              <div className="rounded-2xl border border-stone-800 bg-stone-950/60 p-4 text-xs text-stone-400">
                No staff profiles added yet. Ask your manager to add waiters in
                Admin → Outlet Settings & Staff.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {state.waiters.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => handleSelectWaiter(w.id)}
                    className="rounded-2xl border border-stone-800 bg-stone-950/70 p-3.5 text-left transition hover:border-amber-400 hover:bg-amber-400/10 active:scale-[0.98]"
                  >
                    <p className="text-sm font-bold text-white">{w.name}</p>
                    <p className="text-[11px] text-amber-300/90 mt-0.5">
                      {w.role}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-stone-800 flex justify-between text-xs text-stone-500">
            <Link to="/menu" className="hover:text-stone-300">
              ← Customer Menu
            </Link>
            <Link to="/admin" className="hover:text-stone-300">
              Manager Admin →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const inspectedTableOrders = inspectedTable
    ? state.orders.filter(
        (o) =>
          o.tableId === inspectedTable.id &&
          o.status !== 'paid' &&
          o.status !== 'cancelled'
      )
    : [];

  return (
    <div className="min-h-screen bg-stone-100 pb-16">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-stone-950 text-white border-b border-stone-800">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400 text-stone-950 font-black text-xs">
              NW
            </span>
            <div>
              <h1 className="text-sm sm:text-base font-bold">
                {activeWaiter.name} • {activeWaiter.role}
              </h1>
              <p className="text-[11px] text-stone-400">
                {state.settings.restaurantName} • {myTables.length} Active
                Table(s)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className={`rounded-xl p-2 text-xs font-semibold border transition ${
                muted
                  ? 'border-stone-700 bg-stone-900 text-stone-400'
                  : 'border-amber-400/40 bg-amber-400/10 text-amber-300'
              }`}
              title={muted ? 'Unmute chime' : 'Mute chime'}
            >
              {muted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-xs font-semibold text-stone-300 hover:text-white"
            >
              <LogOut className="w-3.5 h-3.5" />
              Switch Waiter
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 pb-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('floor')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                activeTab === 'floor'
                  ? 'bg-amber-400 text-stone-950'
                  : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              Floor Map & Alerts
              {totalAlerts > 0 && (
                <span className="ml-1 rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] text-white">
                  {totalAlerts}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('my_tables')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                activeTab === 'my_tables'
                  ? 'bg-amber-400 text-stone-950'
                  : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              My Tables / Order Pad ({myTables.length})
              {readyItemCount > 0 && (
                <span className="ml-1 rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] text-stone-950 font-black">
                  {readyItemCount} Ready
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('all_tables')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                activeTab === 'all_tables'
                  ? 'bg-amber-400 text-stone-950'
                  : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
              }`}
            >
              All Floor Tables ({state.tables.length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/kitchen"
              className="rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-xs font-bold text-stone-200 hover:bg-stone-800"
            >
              Kitchen Board
            </Link>
            <button
              type="button"
              onClick={() => setCaptainModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-stone-950 shadow-sm hover:bg-emerald-400"
            >
              <Plus className="w-4 h-4" />
              Take Table Order (Captain Pad)
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-5 space-y-4">
        {serveWarning && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-900 shadow-xs">
            <span>{serveWarning}</span>
            <button
              type="button"
              onClick={() => setServeWarning(null)}
              className="rounded-lg bg-rose-200/70 px-2.5 py-1 text-[11px] hover:bg-rose-200"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'floor' ? (
          <StaffFloorMap
            tables={state.tables}
            sessions={state.sessions}
            orders={state.orders}
            onSelectTable={handleInspectTable}
            onConfirmOrderByWaiter={(orderId) => {
              store.confirmOrderByWaiter(orderId, activeWaiter);
              setActiveTab('my_tables');
            }}
            onVerifyOtpInputByWaiter={(orderId, enteredOtp) => {
              const res = store.confirmOrderWithOtp(
                orderId,
                enteredOtp,
                activeWaiter
              );
              if (res.ok) {
                setActiveTab('my_tables');
              }
              return res;
            }}
            onApproveRepeatOrder={(orderId) => {
              store.approveRepeatOrder(orderId, activeWaiter);
              setActiveTab('my_tables');
            }}
          />
        ) : activeTab === 'my_tables' && myTables.length === 0 ? (
          <div className="rounded-3xl bg-white p-12 text-center border border-stone-200">
            <ClipboardList className="w-10 h-10 text-stone-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-stone-900">
              No tables assigned yet
            </h3>
            <p className="mt-1 text-xs text-stone-500">
              Confirm an incoming QR order’s OTP or submit a Captain Assisted
              Order to lock a table here.
            </p>
            <button
              type="button"
              onClick={() => setActiveTab('floor')}
              className="mt-4 rounded-xl bg-stone-900 px-4 py-2.5 text-xs font-bold text-white"
            >
              Open Floor Map
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {(activeTab === 'all_tables' ? state.tables : myTables).map((table) => {
              const tableOrders: Order[] = state.orders.filter(
                (o) => o.tableId === table.id && o.status !== 'cancelled'
              );
              const activeOrders = tableOrders.filter(
                (o) => o.status !== 'paid'
              );
              const allPaid =
                tableOrders.length > 0 && activeOrders.length === 0;
              const allServed =
                activeOrders.length > 0 &&
                activeOrders.every((o) => o.status === 'served');
              const hasBillRequested = activeOrders.some(
                (o) => o.status === 'bill_requested'
              );
              const hasBillPrinted = activeOrders.some(
                (o) => o.status === 'bill_printed'
              );
              const hasBillPresented = activeOrders.some(
                (o) => o.status === 'bill_presented'
              );

              return (
                <div
                  key={table.id}
                  className="rounded-3xl bg-white border border-stone-200 shadow-sm overflow-hidden"
                >
                  {/* Table Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-stone-900 px-5 py-4 text-white">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-extrabold">{table.name}</h3>
                        <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                          OTP Verified
                        </span>
                      </div>
                      <p className="text-xs text-stone-400">
                        {table.zone} • {table.name} is handled by{' '}
                        {activeWaiter.name}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Transfer Table */}
                      <select
                        value={transferTarget[table.id] ?? ''}
                        onChange={(e) => {
                          const targetId = e.target.value;
                          if (!targetId) return;
                          setTransferTarget((p) => ({
                            ...p,
                            [table.id]: targetId,
                          }));
                          store.transferTable(table.id, targetId);
                        }}
                        className="rounded-xl border border-stone-700 bg-stone-800 px-2.5 py-1.5 text-xs font-semibold text-stone-200"
                      >
                        <option value="">Transfer table...</option>
                        {state.waiters
                          .filter((w) => w.id !== activeWaiter.id)
                          .map((w) => (
                            <option key={w.id} value={w.id}>
                              → {w.name}
                            </option>
                          ))}
                      </select>

                      {allServed && (
                        <button
                          type="button"
                          onClick={() => store.requestBillFromManager(table.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-stone-950 hover:bg-amber-300"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          Send Bill to Manager
                        </button>
                      )}

                      {hasBillPrinted && (
                        <button
                          type="button"
                          onClick={() =>
                            store.markBillDeliveredToCustomer(table.id)
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-400 px-3.5 py-2 text-xs font-extrabold text-stone-950 hover:bg-sky-300"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Bring Printed Bill & Mark Delivered
                        </button>
                      )}

                      {hasBillPresented && (
                        <button
                          type="button"
                          onClick={() => {
                            store.verifyAndSettleBill(
                              table.id,
                              'Cash at Counter'
                            );
                            store.settleAndCloseTable(table.id);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-stone-950 hover:bg-emerald-400"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Mark Cash/UPI Paid & Close Table
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => store.settleAndCloseTable(table.id)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                          allPaid
                            ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                            : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                        }`}
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                        Settle / Close Table
                      </button>
                    </div>
                  </div>

                  {/* Billing Stage Banners */}
                  {hasBillRequested && (
                    <div className="bg-amber-50 border-b border-amber-200 px-5 py-2.5 text-xs font-bold text-amber-900 flex items-center gap-2">
                      <Receipt className="w-4 h-4 text-amber-700" />
                      Bill Requested • Waiting for Manager to print GST bill
                    </div>
                  )}
                  {hasBillPrinted && (
                    <div className="bg-sky-50 border-b border-sky-200 px-5 py-2.5 text-xs font-bold text-sky-900 flex items-center gap-2">
                      <BellRing className="w-4 h-4 text-sky-600 animate-bounce" />
                      Bill Printed by Manager • Bring to {table.name} and tap
                      “Mark Bill Delivered to Customer”
                    </div>
                  )}
                  {hasBillPresented && (
                    <div className="bg-emerald-50 border-b border-emerald-200 px-5 py-2.5 text-xs font-bold text-emerald-900 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Bill Delivered to {table.name} • Guest payment unlocked
                    </div>
                  )}

                  {/* Kitchen Pass View */}
                  <div className="p-5 space-y-4">
                    {activeOrders.length === 0 ? (
                      <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-center text-xs font-bold text-emerald-800">
                        {allPaid
                          ? 'Guest has paid the bill! Tap "Settle / Close Table" above to reset table.'
                          : 'Table assigned. Waiting for order.'}
                      </div>
                    ) : (
                      activeOrders.map((order) => {
                        const grouped = order.items.reduce<
                          Record<string, OrderItem[]>
                        >((acc, item) => {
                          const cat = item.categoryName ?? 'Dishes';
                          acc[cat] = acc[cat] ? [...acc[cat], item] : [item];
                          return acc;
                        }, {});

                        const readyCount = order.items.filter(
                          (i) => i.itemStatus === 'ready'
                        ).length;
                        const hasReadyItems = readyCount > 0;

                        return (
                          <div
                            key={order.id}
                            className={`rounded-2xl border-2 p-4 space-y-4 ${
                              hasReadyItems
                                ? 'border-emerald-500 bg-emerald-50/30'
                                : 'border-stone-900 bg-stone-50'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] font-black uppercase tracking-wider text-stone-500">
                                    ORDER PAD • #{order.id}
                                  </span>
                                  {hasReadyItems && (
                                    <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-black uppercase text-white animate-pulse">
                                      Ready to Serve
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-stone-600 mt-0.5">
                                  Status:{' '}
                                  <span className="font-extrabold uppercase text-stone-900">
                                    {order.status.replace(/_/g, ' ')}
                                  </span>
                                </p>
                              </div>

                              {/* Strict Pipeline Progression Buttons */}
                              <div className="flex flex-wrap gap-2">
                                {order.status === 'awaiting_otp' && (
                                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 px-3 py-2 text-xs font-bold text-amber-900">
                                    <KeyRound className="w-3.5 h-3.5" />
                                    Awaiting Guest OTP
                                  </span>
                                )}

                                {order.status === 'otp_verified' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      store.sendOrderToKitchen(order.id)
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2.5 text-xs font-extrabold text-amber-300 shadow-md hover:bg-stone-800"
                                  >
                                    <Send className="w-4 h-4" />
                                    Send to Kitchen
                                  </button>
                                )}

                                {order.status === 'sent_to_kitchen' && (
                                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 px-3 py-2 text-xs font-bold text-amber-900">
                                    <ChefHat className="w-4 h-4" />
                                    Sent to Kitchen • Waiting for Counter
                                  </span>
                                )}

                                {hasReadyItems && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      store.deliverReadyItems(order.id)
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700"
                                  >
                                    <UtensilsCrossed className="w-3.5 h-3.5" />
                                    Serve Ready Items ({readyCount})
                                  </button>
                                )}

                                {(order.status === 'preparing' ||
                                  order.status === 'ready_to_serve' ||
                                  order.status === 'sent_to_kitchen') && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const res = store.markOrderServed(
                                        order.id
                                      );
                                      if (!res.ok) {
                                        setServeWarning(
                                          res.error ??
                                            'All items must be served first.'
                                        );
                                        window.setTimeout(
                                          () => setServeWarning(null),
                                          4500
                                        );
                                      }
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-extrabold text-stone-900 hover:bg-stone-100"
                                  >
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                    Mark All Served
                                  </button>
                                )}

                                {order.status === 'served' && (
                                  <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-100 px-3 py-2 text-xs font-bold text-emerald-800">
                                    <CheckCircle2 className="w-4 h-4" />
                                    All Items Served
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Dish Readout */}
                            <div className="space-y-3">
                              {Object.entries(grouped).map(
                                ([course, courseItems]) => (
                                  <div key={course} className="space-y-2">
                                    <p className="text-[11px] font-black uppercase tracking-widest text-stone-400">
                                      {course}
                                    </p>
                                    {courseItems.map((item) => (
                                      <div
                                        key={item.id}
                                        className="rounded-xl bg-white p-3.5 border border-stone-200 shadow-2xs"
                                      >
                                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                                          <p className="text-base sm:text-lg font-black text-stone-950">
                                            {item.quantity}x {item.name}
                                          </p>
                                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                            {item.itemStatus === 'served' ? (
                                              <span className="rounded-md bg-stone-200 px-2 py-0.5 text-[11px] font-extrabold text-stone-700">
                                                SERVED
                                              </span>
                                            ) : (
                                              <>
                                                {item.itemStatus === 'ready' ? (
                                                  <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-[11px] font-extrabold text-white">
                                                    READY TO SERVE
                                                  </span>
                                                ) : (
                                                  <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-900">
                                                    COOKING
                                                  </span>
                                                )}
                                                {(order.status === 'preparing' ||
                                                  order.status ===
                                                    'ready_to_serve' ||
                                                  order.status ===
                                                    'sent_to_kitchen') && (
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      store.markOrderItemServed(
                                                        order.id,
                                                        item.id
                                                      )
                                                    }
                                                    className="rounded-md bg-stone-900 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-stone-700"
                                                  >
                                                    Mark Served
                                                  </button>
                                                )}
                                              </>
                                            )}
                                            <span
                                              className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold ${
                                                item.isVeg
                                                  ? 'bg-emerald-100 text-emerald-900'
                                                  : 'bg-rose-100 text-rose-900'
                                              }`}
                                            >
                                              {item.isVeg ? 'VEG' : 'NON-VEG'}
                                            </span>
                                            {order.status !== 'paid' && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setVoidTarget({
                                                    orderId: order.id,
                                                    itemId: item.id,
                                                    itemName: item.name,
                                                  })
                                                }
                                                title="Void / Cancel Item"
                                                className="rounded-md p-1 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                                              >
                                                <Trash2 className="w-3.5 h-3.5" />
                                              </button>
                                            )}
                                          </div>
                                        </div>
                                        <p className="mt-1 text-xs sm:text-sm font-bold text-stone-700">
                                          Portion: {item.portion} • Spice:{' '}
                                          {item.spiceLevel}
                                          {item.addons.length > 0 &&
                                            ` • Add-ons: ${item.addons
                                              .map((a) => a.name)
                                              .join(', ')}`}
                                        </p>
                                        {item.specialNotes && (
                                          <p className="mt-2 rounded-lg bg-amber-100 border border-amber-300 px-3 py-1.5 text-xs sm:text-sm font-black text-stone-950">
                                            NOTE: {item.specialNotes}
                                          </p>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                )
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Read-Only Table Details Drawer (Never auto-claims table) */}
      {inspectedTable && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between border-b border-stone-100 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-stone-900">
                  {inspectedTable.name} Details
                </h3>
                <p className="text-xs text-stone-500">
                  {inspectedTable.zone} • {inspectedTable.seats} seats •{' '}
                  {inspectedTable.assignedWaiterName
                    ? `Handled by ${inspectedTable.assignedWaiterName}`
                    : 'Unclaimed'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectedTable(null)}
                className="rounded-full p-1.5 text-stone-400 hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {inspectedTableOrders.length === 0 ? (
              <p className="text-xs text-stone-500 py-4 text-center">
                Table is currently available with no active orders.
              </p>
            ) : (
              <div className="space-y-3 max-h-72 overflow-y-auto">
                {inspectedTableOrders.map((o) => (
                  <div
                    key={o.id}
                    className="rounded-2xl border border-stone-200 bg-stone-50 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-stone-900">
                        #{o.id}
                      </span>
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                        {o.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    {o.status === 'awaiting_otp' && o.orderOtp && (
                      <div className="flex items-center justify-between rounded-xl bg-stone-900 px-3 py-2 text-white">
                        <span className="text-[11px] font-bold text-amber-300">
                          Table OTP
                        </span>
                        <span className="text-lg font-mono font-black tracking-widest">
                          {o.orderOtp}
                        </span>
                      </div>
                    )}
                    <ul className="text-xs text-stone-700 space-y-1">
                      {o.items.map((i) => (
                        <li key={i.id}>
                          {i.quantity}x {i.name} ({i.portion})
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setInspectedTable(null)}
              className="w-full rounded-xl bg-stone-900 py-2.5 text-xs font-bold text-white"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {captainModalOpen && (
        <CaptainOrderModal
          tables={state.tables}
          menuItems={state.menuItems}
          currencySymbol={state.settings.currencySymbol}
          captain={activeWaiter}
          onClose={() => setCaptainModalOpen(false)}
          onSubmitOrder={(tId, items) => {
            store.placeCaptainOrder(tId, items, activeWaiter);
            setActiveTab('my_tables');
          }}
        />
      )}

      {voidTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl space-y-4">
            <div>
              <h3 className="text-base font-bold text-stone-900">
                Void Item: {voidTarget.itemName}
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Select a reason for the loss-prevention audit log.
              </p>
            </div>
            <div className="space-y-2">
              {(
                [
                  'Customer Changed Mind',
                  'Out of Stock',
                  'Wrong Entry',
                ] as VoidReason[]
              ).map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => {
                    store.voidOrderItem(
                      voidTarget.orderId,
                      voidTarget.itemId,
                      reason,
                      activeWaiter.name
                    );
                    setVoidTarget(null);
                  }}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-left text-xs font-bold text-stone-800 hover:border-rose-400 hover:bg-rose-50"
                >
                  {reason}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setVoidTarget(null)}
              className="w-full rounded-xl border border-stone-200 py-2 text-xs font-bold text-stone-600"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
