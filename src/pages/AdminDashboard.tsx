import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertOctagon,
  BarChart3,
  BellRing,
  CheckCircle2,
  LogOut,
  Plus,
  Printer,
  QrCode,
  Receipt,
  RotateCcw,
  Settings,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  isFirebaseConfigured,
  useRestaurantStore,
} from '../lib/RestaurantStore';
import {
  KITCHEN_COUNTER_LABELS,
  type DietaryTag,
  type KitchenCounter,
  type KitchenDispatchMode,
  type MenuItem,
  type Order,
  type PaymentMethod,
  type WaiterProfile,
} from '../lib/types';
import { ExecutiveDashboardView } from '../components/admin/ExecutiveDashboardView';
import { QRGenerator } from '../components/admin/QRGenerator';
import { ADMIN_AUTH_KEY } from './AdminLogin';

export type AdminTab = 'overview' | 'menu' | 'cashier' | 'qr' | 'settings';

interface AdminDashboardProps {
  initialTab?: AdminTab;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  initialTab,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { state, store } = useRestaurantStore();

  const resolvedInitialTab: AdminTab =
    initialTab ?? (location.pathname === '/admin/qr' ? 'qr' : 'overview');
  const [tab, setTab] = useState<AdminTab>(resolvedInitialTab);

  useEffect(() => {
    if (location.pathname === '/admin/qr') {
      setTab('qr');
    }
  }, [location.pathname]);

  // Menu Item Form State
  const [newItemName, setNewItemName] = useState('');
  const [newItemDesc, setNewItemDesc] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [newItemQtrPrice, setNewItemQtrPrice] = useState('');
  const [newItemHalfPrice, setNewItemHalfPrice] = useState('');
  const [newItemFullPrice, setNewItemFullPrice] = useState('');
  const [newItemCategory, setNewItemCategory] = useState(
    state.categories[0]?.id ?? 'cat-soups'
  );
  const [newItemCounter, setNewItemCounter] =
    useState<KitchenCounter>('main_kitchen');
  const [newItemVeg, setNewItemVeg] = useState(true);
  const [newItemImg, setNewItemImg] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');

  // Table QR Studio Form State
  const [tableName, setTableName] = useState('');
  const [tableSeats, setTableSeats] = useState(4);
  const [tableZone, setTableZone] = useState('Main Floor');
  const [tableHasLamp, setTableHasLamp] = useState(true);

  // Waiter Add State (Name + optional Role/Shift)
  const [waiterName, setWaiterName] = useState('');
  const [waiterRole, setWaiterRole] = useState('Waiter');

  // Cashier Receipt Modal & Payment Mode overrides
  const [receiptTableId, setReceiptTableId] = useState<string | null>(null);
  const [cashierPayMode, setCashierPayMode] = useState<
    Record<string, PaymentMethod>
  >({});

  const pendingBillTables = state.tables.filter((t) =>
    state.orders.some(
      (o) => o.tableId === t.id && o.status === 'bill_requested'
    )
  );
  const prevBillReqRef = useRef<number>(0);

  useEffect(() => {
    if (pendingBillTables.length > prevBillReqRef.current) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(740, ctx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(980, ctx.currentTime + 0.14);
          gain.gain.setValueAtTime(0.08, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.36);
        }
      } catch {
        // ignore autoplay restrictions
      }
    }
    prevBillReqRef.current = pendingBillTables.length;
  }, [pendingBillTables.length]);

  useEffect(() => {
    const authed = window.sessionStorage.getItem(ADMIN_AUTH_KEY) === 'true';
    if (!authed) {
      navigate('/admin/login');
    }
  }, [navigate]);

  const handleLogout = () => {
    window.sessionStorage.removeItem(ADMIN_AUTH_KEY);
    if (isFirebaseConfigured) {
      window.localStorage.removeItem('nowave_firebase_uid');
    }
    navigate('/admin/login');
  };

  const handleAddMenuItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    const qtr = newItemQtrPrice ? Number(newItemQtrPrice) : undefined;
    const half = newItemHalfPrice ? Number(newItemHalfPrice) : undefined;
    const full = newItemFullPrice ? Number(newItemFullPrice) : undefined;
    const hasPortions =
      typeof qtr === 'number' ||
      typeof half === 'number' ||
      typeof full === 'number';
    const basePrice =
      Number(newItemPrice) || qtr || half || full || 0;
    if (!basePrice) return;

    const tags: DietaryTag[] = [newItemVeg ? 'Veg' : 'Non-Veg'];
    const item: MenuItem = {
      id: `item-${Date.now().toString(36)}`,
      categoryId: newItemCategory,
      name: newItemName.trim(),
      description:
        newItemDesc.trim() || 'Freshly prepared to order in our kitchen.',
      price: basePrice,
      portionPrices: hasPortions ? { qtr, half, full } : undefined,
      isVeg: newItemVeg,
      imageUrl:
        newItemImg.trim() ||
        'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=600&q=80',
      tags,
      inStock: true,
      prepTimeMins: 15,
      kitchenCounter: newItemCounter,
      supportsHalfPortion: false,
      supportsSpiceLevel: true,
      addons: [],
    };
    store.upsertMenuItem(item);
    setNewItemName('');
    setNewItemDesc('');
    setNewItemPrice('');
    setNewItemQtrPrice('');
    setNewItemHalfPrice('');
    setNewItemFullPrice('');
    setNewItemImg('');
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    store.upsertCategory({
      id: `cat-${Date.now().toString(36)}`,
      name: newCategoryName.trim(),
      sortOrder: state.categories.length + 1,
    });
    setNewCategoryName('');
  };

  const handleAddTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableName.trim()) return;
    store.addTable(
      tableName.trim(),
      tableSeats,
      tableZone.trim() || 'Main Floor',
      tableHasLamp
    );
    setTableName('');
  };

  const handleAddWaiter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!waiterName.trim()) return;
    const w: WaiterProfile = {
      id: `w-${Date.now().toString(36)}`,
      name: waiterName.trim(),
      role: waiterRole.trim() || 'Waiter',
      active: true,
      tablesHandledToday: 0,
    };
    store.upsertWaiter(w);
    setWaiterName('');
    setWaiterRole('Waiter');
  };

  const receiptOrders: Order[] = receiptTableId
    ? state.orders.filter(
        (o) => o.tableId === receiptTableId && o.status !== 'cancelled'
      )
    : [];
  const receiptTableName =
    state.tables.find((t) => t.id === receiptTableId)?.name ?? '';

  return (
    <div className="min-h-screen bg-stone-100 pb-16">
      <header className="no-print sticky top-0 z-30 bg-stone-950 text-white border-b border-stone-800">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400 text-stone-950 font-black text-xs">
              NW
            </span>
            <div>
              <h1 className="text-base font-bold">
                {state.settings.restaurantName} — Admin
              </h1>
              <p className="text-[11px] text-stone-400">
                {state.settings.kitchenDispatchMode === 'auto_counter'
                  ? 'Multi-Counter Auto Dispatch'
                  : 'Zero-Hardware Café Mode'}{' '}
                • {state.settings.tagline}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/kitchen"
              className="rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-xs font-semibold text-amber-300 hover:bg-stone-800"
            >
              Kitchen Board
            </Link>
            <Link
              to="/waiter"
              className="rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-xs font-semibold text-stone-200 hover:bg-stone-800"
            >
              Waiter Pad
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-xs font-semibold text-stone-300 hover:text-white"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>

        <div className="mx-auto flex max-w-6xl gap-2 px-4 pb-3 overflow-x-auto no-scrollbar">
          {[
            { id: 'overview', label: 'Executive Overview', icon: BarChart3 },
            {
              id: 'cashier',
              label: 'Cashier & Audit Desk',
              icon: Receipt,
            },
            {
              id: 'menu',
              label: 'Menu & Kitchen Counters',
              icon: UtensilsCrossed,
            },
            { id: 'qr', label: 'Table QR Studio', icon: QrCode },
            { id: 'settings', label: 'Outlet Settings & Staff', icon: Settings },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id as AdminTab)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === id
                  ? 'bg-white text-stone-950'
                  : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
              {id === 'cashier' && pendingBillTables.length > 0 && (
                <span className="ml-1 rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] text-white">
                  {pendingBillTables.length}
                </span>
              )}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 space-y-6">
        {/* Pending Bill Print Requests Alert Queue */}
        {pendingBillTables.length > 0 && (
          <div className="no-print rounded-3xl border-2 border-amber-400 bg-amber-50 p-4 space-y-3 shadow-sm">
            <div className="flex items-center gap-2 text-amber-950 font-extrabold text-sm">
              <BellRing className="w-4 h-4 text-amber-700 animate-bounce" />
              <span>
                Pending Bill Print Requests ({pendingBillTables.length})
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {pendingBillTables.map((t) => {
                const tOrders = state.orders.filter(
                  (o) => o.tableId === t.id && o.status === 'bill_requested'
                );
                const sub = tOrders.reduce((s, o) => s + o.subtotal, 0);
                const cgst = Number(
                  ((sub * state.settings.cgstPercent) / 100).toFixed(2)
                );
                const sgst = Number(
                  ((sub * state.settings.sgstPercent) / 100).toFixed(2)
                );
                const grand = sub + Math.round(cgst + sgst);

                return (
                  <div
                    key={t.id}
                    className="rounded-2xl bg-white p-3.5 border border-amber-200 flex items-center justify-between gap-2 shadow-xs"
                  >
                    <div>
                      <p className="text-sm font-extrabold text-stone-900">
                        {t.name} • {state.settings.currencySymbol}
                        {grand}
                      </p>
                      <p className="text-[11px] text-stone-500">
                        Captain: {t.assignedWaiterName ?? 'Unassigned'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        store.printBillForTable(t.id);
                        setReceiptTableId(t.id);
                      }}
                      className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-stone-900 px-3 py-2 text-xs font-extrabold text-amber-300 hover:bg-stone-800"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Print Bill & Send to Waiter
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'overview' && <ExecutiveDashboardView state={state} />}

        {tab === 'cashier' && (
          <div className="space-y-6">
            {/* Live Billing & Cashier Desk */}
            <div className="rounded-3xl bg-white p-5 border border-stone-200 shadow-2xs space-y-4">
              <div>
                <h2 className="text-base font-extrabold text-stone-900">
                  Live Billing & Cashier Settlement Desk
                </h2>
                <p className="text-xs text-stone-500">
                  Itemized CGST ({state.settings.cgstPercent}%) + SGST (
                  {state.settings.sgstPercent}%), captain transfer, settlement,
                  and GST receipt printing
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 text-stone-500">
                      <th className="pb-2 font-semibold">Table</th>
                      <th className="pb-2 font-semibold">Assigned Captain</th>
                      <th className="pb-2 font-semibold">Transfer</th>
                      <th className="pb-2 font-semibold">Subtotal</th>
                      <th className="pb-2 font-semibold">CGST / SGST</th>
                      <th className="pb-2 font-semibold">Total</th>
                      <th className="pb-2 font-semibold">Mode</th>
                      <th className="pb-2 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {state.tables.map((t) => {
                      const tOrders = state.orders.filter(
                        (o) => o.tableId === t.id && o.status !== 'cancelled'
                      );
                      const subtotal = tOrders.reduce(
                        (s, o) => s + o.subtotal,
                        0
                      );
                      const cgst = Number(
                        (
                          (subtotal * state.settings.cgstPercent) /
                          100
                        ).toFixed(2)
                      );
                      const sgst = Number(
                        (
                          (subtotal * state.settings.sgstPercent) /
                          100
                        ).toFixed(2)
                      );
                      const grand = subtotal + Math.round(cgst + sgst);
                      const isSettled =
                        tOrders.length > 0 &&
                        tOrders.every((o) => o.settledByCashier);
                      const selectedMode =
                        cashierPayMode[t.id] ??
                        tOrders[0]?.paymentMethod ??
                        'UPI';

                      return (
                        <tr key={t.id}>
                          <td className="py-3 font-bold text-stone-900">
                            {t.name}
                          </td>
                          <td className="py-3 font-semibold text-stone-700">
                            {t.assignedWaiterName ?? '—'}
                          </td>
                          <td className="py-3">
                            <select
                              value=""
                              onChange={(e) => {
                                if (e.target.value) {
                                  store.transferTable(t.id, e.target.value);
                                }
                              }}
                              className="rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-[11px]"
                            >
                              <option value="">Reassign...</option>
                              {state.waiters.map((w) => (
                                <option key={w.id} value={w.id}>
                                  → {w.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3">
                            {state.settings.currencySymbol}
                            {subtotal}
                          </td>
                          <td className="py-3 text-stone-600">
                            {state.settings.currencySymbol}
                            {cgst} / {state.settings.currencySymbol}
                            {sgst}
                          </td>
                          <td className="py-3 font-extrabold text-stone-900">
                            {state.settings.currencySymbol}
                            {grand}
                          </td>
                          <td className="py-3">
                            <select
                              value={selectedMode}
                              onChange={(e) =>
                                setCashierPayMode((p) => ({
                                  ...p,
                                  [t.id]: e.target.value as PaymentMethod,
                                }))
                              }
                              className="rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-[11px] font-semibold"
                            >
                              <option value="UPI">UPI</option>
                              <option value="Card">Card</option>
                              <option value="Cash at Counter">
                                Cash at Counter
                              </option>
                            </select>
                          </td>
                          <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                            {tOrders.length > 0 && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setReceiptTableId(t.id)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-stone-700 hover:bg-stone-50"
                                >
                                  <Printer className="w-3 h-3" />
                                  GST Receipt
                                </button>
                                {isSettled ? (
                                  <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800">
                                    <CheckCircle2 className="w-3 h-3" />
                                    Settled
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      store.verifyAndSettleBill(
                                        t.id,
                                        selectedMode
                                      )
                                    }
                                    className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                                  >
                                    Verify & Settle
                                  </button>
                                )}
                              </>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Voided Items Audit Log */}
            <div className="rounded-3xl bg-white p-5 border border-stone-200 shadow-2xs space-y-3">
              <div className="flex items-center gap-2">
                <AlertOctagon className="w-4 h-4 text-rose-600" />
                <h3 className="text-sm font-bold text-stone-900">
                  Voided Items Audit Log ({state.voidLogs.length})
                </h3>
              </div>

              {state.voidLogs.length === 0 ? (
                <p className="text-xs text-stone-500 py-4 text-center">
                  No voided or cancelled items recorded in this shift.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-stone-200 text-stone-500">
                        <th className="pb-2 font-semibold">Time</th>
                        <th className="pb-2 font-semibold">Table / Order</th>
                        <th className="pb-2 font-semibold">Item</th>
                        <th className="pb-2 font-semibold">Reason</th>
                        <th className="pb-2 font-semibold">Staff</th>
                        <th className="pb-2 font-semibold text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {state.voidLogs.map((v) => (
                        <tr key={v.id}>
                          <td className="py-2.5 text-stone-500">
                            {new Date(v.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                          <td className="py-2.5 font-semibold text-stone-800">
                            {v.tableName} (#{v.orderId})
                          </td>
                          <td className="py-2.5 font-bold text-stone-900">
                            {v.quantity}x {v.itemName}
                          </td>
                          <td className="py-2.5">
                            <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold text-rose-800">
                              {v.reason}
                            </span>
                          </td>
                          <td className="py-2.5 text-stone-700">
                            {v.actorName}
                          </td>
                          <td className="py-2.5 text-right font-bold text-rose-700">
                            -{state.settings.currencySymbol}
                            {v.amount}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'menu' && (
          <div className="space-y-6">
            {/* Categories Quick Add */}
            <div className="rounded-3xl bg-white p-5 border border-stone-200 shadow-2xs">
              <h3 className="text-sm font-bold text-stone-900 mb-3">
                Menu Categories
              </h3>
              <div className="flex flex-wrap gap-2 mb-4">
                {state.categories.map((cat) => (
                  <span
                    key={cat.id}
                    className="inline-flex items-center gap-2 rounded-full bg-stone-100 px-3 py-1.5 text-xs font-bold text-stone-800"
                  >
                    {cat.name}
                    <button
                      type="button"
                      onClick={() => store.deleteCategory(cat.id)}
                      className="text-stone-400 hover:text-rose-600"
                      title="Delete category"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <form onSubmit={handleAddCategory} className="flex gap-2 max-w-sm">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="New category name..."
                  className="flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs focus:border-stone-900 focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-white"
                >
                  Add
                </button>
              </form>
            </div>

            {/* Add Dish Form */}
            <form
              onSubmit={handleAddMenuItem}
              className="rounded-3xl bg-white p-5 border border-stone-200 shadow-2xs space-y-3"
            >
              <h3 className="text-sm font-bold text-stone-900">
                Add New Menu Item & Assign Kitchen Counter
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                <input
                  type="text"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  placeholder="Dish name"
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs focus:outline-none"
                />
                <input
                  type="number"
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(e.target.value)}
                  placeholder="Price (₹)"
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs focus:outline-none"
                />
                <select
                  value={newItemCategory}
                  onChange={(e) => setNewItemCategory(e.target.value)}
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs focus:outline-none"
                >
                  {state.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={newItemCounter}
                  onChange={(e) =>
                    setNewItemCounter(e.target.value as KitchenCounter)
                  }
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs focus:outline-none"
                >
                  {Object.entries(KITCHEN_COUNTER_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-stone-700">
                    <input
                      type="checkbox"
                      checked={newItemVeg}
                      onChange={(e) => setNewItemVeg(e.target.checked)}
                    />
                    Veg
                  </label>
                  <button
                    type="submit"
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-stone-900 px-3 py-2 text-xs font-bold text-white"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Dish
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="number"
                  value={newItemQtrPrice}
                  onChange={(e) => setNewItemQtrPrice(e.target.value)}
                  placeholder="Qtr Price (optional ₹)"
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs focus:outline-none"
                />
                <input
                  type="number"
                  value={newItemHalfPrice}
                  onChange={(e) => setNewItemHalfPrice(e.target.value)}
                  placeholder="Half Price (optional ₹)"
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs focus:outline-none"
                />
                <input
                  type="number"
                  value={newItemFullPrice}
                  onChange={(e) => setNewItemFullPrice(e.target.value)}
                  placeholder="Full Price (optional ₹)"
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={newItemDesc}
                  onChange={(e) => setNewItemDesc(e.target.value)}
                  placeholder="Short description..."
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs focus:outline-none"
                />
                <input
                  type="url"
                  value={newItemImg}
                  onChange={(e) => setNewItemImg(e.target.value)}
                  placeholder="Image URL (optional)"
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs focus:outline-none"
                />
              </div>
            </form>

            {/* 1-Tap Rush-Hour Availability List */}
            <div className="rounded-3xl bg-white p-5 border border-stone-200 shadow-2xs">
              <h3 className="text-sm font-bold text-stone-900 mb-4">
                1-Tap Rush-Hour Stock Toggles & Counter Routing
              </h3>
              <div className="divide-y divide-stone-100">
                {state.menuItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-11 w-11 rounded-xl object-cover bg-stone-100"
                      />
                      <div>
                        <p className="text-sm font-bold text-stone-900">
                          {item.name}
                        </p>
                        <p className="text-xs text-stone-500">
                          {item.portionPrices
                            ? [
                                typeof item.portionPrices.qtr === 'number'
                                  ? `Qtr ${state.settings.currencySymbol}${item.portionPrices.qtr}`
                                  : null,
                                typeof item.portionPrices.half === 'number'
                                  ? `Half ${state.settings.currencySymbol}${item.portionPrices.half}`
                                  : null,
                                typeof item.portionPrices.full === 'number'
                                  ? `Full ${state.settings.currencySymbol}${item.portionPrices.full}`
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(' / ')
                            : `${state.settings.currencySymbol}${item.price}`}{' '}
                          • {item.isVeg ? 'Veg' : 'Non-Veg'} •{' '}
                          <span className="font-semibold text-stone-700">
                            {KITCHEN_COUNTER_LABELS[item.kitchenCounter]}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => store.toggleItemStock(item.id)}
                        className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                          item.inStock
                            ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200'
                            : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                        }`}
                      >
                        {item.inStock ? 'In Stock' : 'Sold Out'}
                      </button>
                      <button
                        type="button"
                        onClick={() => store.deleteMenuItem(item.id)}
                        className="rounded-xl p-2 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete dish"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'qr' && (
          <div className="space-y-6">
            <div className="no-print flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-stone-900">
                  Table QR Studio
                </h2>
                <p className="text-xs text-stone-500">
                  Manage dining tables & print NoWave tent cards (“No Wave. Just Tilt.”)
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-stone-950 shadow-xs hover:bg-amber-300"
              >
                <Printer className="w-4 h-4" />
                Print All QR Cards
              </button>
            </div>

            <form
              onSubmit={handleAddTable}
              className="no-print rounded-3xl bg-white p-5 border border-stone-200 shadow-2xs grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
            >
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-stone-600">
                  Table Name
                </label>
                <input
                  type="text"
                  value={tableName}
                  onChange={(e) => setTableName(e.target.value)}
                  placeholder="e.g., Table 7 or Rooftop Booth 1"
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm focus:border-stone-900 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-stone-600">Zone</label>
                <input
                  type="text"
                  value={tableZone}
                  onChange={(e) => setTableZone(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm focus:border-stone-900 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-stone-600">Seats</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={tableSeats}
                  onChange={(e) => setTableSeats(Number(e.target.value) || 2)}
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm focus:border-stone-900 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tableHasLamp}
                    onChange={(e) => setTableHasLamp(e.target.checked)}
                    className="rounded border-stone-300"
                  />
                  Lamp
                </label>
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-stone-900 px-3 py-2.5 text-xs font-bold text-white hover:bg-stone-800"
                >
                  <Plus className="w-4 h-4" />
                  Add Table
                </button>
              </div>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {state.tables.map((table) => (
                <QRGenerator
                  key={table.id}
                  table={table}
                  restaurantName={state.settings.restaurantName}
                  onRemoveTable={(id) => store.removeTable(id)}
                />
              ))}
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Outlet & Dispatch Settings */}
            <div className="rounded-3xl bg-white p-5 border border-stone-200 shadow-2xs space-y-4">
              <h3 className="text-sm font-bold text-stone-900">
                Outlet, GST & Kitchen Dispatch Settings
              </h3>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-stone-600">
                    Restaurant Name
                  </label>
                  <input
                    type="text"
                    value={state.settings.restaurantName}
                    onChange={(e) =>
                      store.updateSettings({ restaurantName: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-stone-600">
                    Kitchen Dispatch Mode
                  </label>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {(
                      [
                        {
                          id: 'auto_counter',
                          title: 'Auto-Counter Routing',
                          desc: 'Splits confirmed orders live to /kitchen counters',
                        },
                        {
                          id: 'waiter_walkup',
                          title: 'Waiter Walk-Up (Zero-HW)',
                          desc: 'Waiters use Kitchen Pass View at counter',
                        },
                      ] as Array<{
                        id: KitchenDispatchMode;
                        title: string;
                        desc: string;
                      }>
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          store.updateSettings({ kitchenDispatchMode: m.id })
                        }
                        className={`rounded-2xl border p-3 text-left transition ${
                          state.settings.kitchenDispatchMode === m.id
                            ? 'border-stone-900 bg-stone-900 text-white'
                            : 'border-stone-200 bg-stone-50 text-stone-800'
                        }`}
                      >
                        <p className="text-xs font-bold">{m.title}</p>
                        <p className="text-[10px] opacity-75 mt-0.5">
                          {m.desc}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-stone-600">
                      Guest Wi-Fi SSID
                    </label>
                    <input
                      type="text"
                      value={state.settings.wifiSsid}
                      onChange={(e) =>
                        store.updateSettings({ wifiSsid: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600">
                      Wi-Fi Password
                    </label>
                    <input
                      type="text"
                      value={state.settings.wifiPassword}
                      onChange={(e) =>
                        store.updateSettings({ wifiPassword: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-stone-600">
                      CGST (%)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={14}
                      value={state.settings.cgstPercent}
                      onChange={(e) => {
                        const cgst = Number(e.target.value) || 0;
                        store.updateSettings({
                          cgstPercent: cgst,
                          gstPercent: cgst + state.settings.sgstPercent,
                        });
                      }}
                      className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-stone-600">
                      SGST (%)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={14}
                      value={state.settings.sgstPercent}
                      onChange={(e) => {
                        const sgst = Number(e.target.value) || 0;
                        store.updateSettings({
                          sgstPercent: sgst,
                          gstPercent: state.settings.cgstPercent + sgst,
                        });
                      }}
                      className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => store.resetDemoData()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Demo Store Data
                </button>
              </div>
            </div>

            {/* Floor Staff Management (No PINs) */}
            <div className="rounded-3xl bg-white p-5 border border-stone-200 shadow-2xs space-y-4">
              <div>
                <h3 className="text-sm font-bold text-stone-900">
                  Floor Staff Roster
                </h3>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Staff tap their name on the Waiter Pad to start their shift—no PIN required.
                </p>
              </div>

              <div className="space-y-2">
                {state.waiters.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between rounded-2xl bg-stone-50 px-3.5 py-2.5 border border-stone-200/70"
                  >
                    <div>
                      <p className="text-sm font-bold text-stone-900">
                        {w.name}
                      </p>
                      <p className="text-[11px] text-stone-500">{w.role}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => store.deleteWaiter(w.id)}
                      className="text-stone-400 hover:text-rose-600 p-1"
                      title="Remove staff member"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddWaiter} className="flex gap-2">
                <input
                  type="text"
                  value={waiterName}
                  onChange={(e) => setWaiterName(e.target.value)}
                  placeholder="Staff name"
                  className="flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={waiterRole}
                  onChange={(e) => setWaiterRole(e.target.value)}
                  placeholder="Role / Shift (e.g. Captain)"
                  className="w-36 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-white"
                >
                  Add
                </button>
              </form>
            </div>
          </div>
        )}
      </main>

      {/* Print GST Receipt Modal */}
      {receiptTableId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="no-print flex items-center justify-between">
              <h3 className="text-base font-bold text-stone-900">
                GST Tax Invoice — {receiptTableName}
              </h3>
              <button
                type="button"
                onClick={() => setReceiptTableId(null)}
                className="rounded-full p-1 text-stone-400 hover:bg-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl border border-dashed border-stone-300 p-4 text-xs font-mono space-y-2">
              <div className="text-center border-b border-dashed border-stone-300 pb-2">
                <p className="font-bold text-sm">
                  {state.settings.restaurantName}
                </p>
                <p className="text-[10px] text-stone-500">
                  {receiptTableName} • {new Date().toLocaleString()}
                </p>
              </div>
              {receiptOrders
                .flatMap((o) => o.items)
                .map((i) => (
                  <div key={i.id} className="flex justify-between">
                    <span>
                      {i.quantity}x {i.name}
                    </span>
                    <span>
                      {state.settings.currencySymbol}
                      {(i.unitPrice +
                        i.addons.reduce((a, b) => a + b.price, 0)) *
                        i.quantity}
                    </span>
                  </div>
                ))}
              {(() => {
                const sub = receiptOrders.reduce((s, o) => s + o.subtotal, 0);
                const cgst = Number(
                  ((sub * state.settings.cgstPercent) / 100).toFixed(2)
                );
                const sgst = Number(
                  ((sub * state.settings.sgstPercent) / 100).toFixed(2)
                );
                return (
                  <div className="border-t border-dashed border-stone-300 pt-2 space-y-1">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>
                        {state.settings.currencySymbol}
                        {sub}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>CGST ({state.settings.cgstPercent}%)</span>
                      <span>
                        {state.settings.currencySymbol}
                        {cgst}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>SGST ({state.settings.sgstPercent}%)</span>
                      <span>
                        {state.settings.currencySymbol}
                        {sgst}
                      </span>
                    </div>
                    <div className="flex justify-between font-bold text-sm pt-1 border-t border-dashed border-stone-300">
                      <span>GRAND TOTAL</span>
                      <span>
                        {state.settings.currencySymbol}
                        {sub + Math.round(cgst + sgst)}
                      </span>
                    </div>
                  </div>
                );
              })()}
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="no-print w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-stone-900 py-2.5 text-xs font-bold text-white"
            >
              <Printer className="w-4 h-4" />
              Print GST Receipt
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
