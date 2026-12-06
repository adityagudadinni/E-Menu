import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  LogOut,
  Plus,
  Printer,
  QrCode,
  RotateCcw,
  Settings,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import {
  isFirebaseConfigured,
  useRestaurantStore,
} from '../lib/RestaurantStore';
import type { DietaryTag, MenuItem, WaiterProfile } from '../lib/types';
import { ExecutiveDashboardView } from '../components/admin/ExecutiveDashboardView';
import { QRGenerator } from '../components/admin/QRGenerator';
import { ADMIN_AUTH_KEY } from './AdminLogin';

export type AdminTab = 'overview' | 'menu' | 'qr' | 'settings';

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
  const [newItemCategory, setNewItemCategory] = useState(
    state.categories[0]?.id ?? 'cat-starters'
  );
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
    if (!newItemName.trim() || !newItemPrice) return;
    const tags: DietaryTag[] = [newItemVeg ? 'Veg' : 'Non-Veg'];
    const item: MenuItem = {
      id: `item-${Date.now().toString(36)}`,
      categoryId: newItemCategory,
      name: newItemName.trim(),
      description:
        newItemDesc.trim() || 'Freshly prepared to order in our kitchen.',
      price: Number(newItemPrice) || 250,
      isVeg: newItemVeg,
      imageUrl:
        newItemImg.trim() ||
        'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=600&q=80',
      tags,
      inStock: true,
      prepTimeMins: 15,
      supportsHalfPortion: false,
      supportsSpiceLevel: true,
      addons: [],
    };
    store.upsertMenuItem(item);
    setNewItemName('');
    setNewItemDesc('');
    setNewItemPrice('');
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
                Zero-Hardware Operations • {state.settings.tagline}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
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
              id: 'menu',
              label: 'Menu & Rush-Hour Stock',
              icon: UtensilsCrossed,
            },
            { id: 'qr', label: 'Table QR Studio', icon: QrCode },
            { id: 'settings', label: 'Café Settings & Staff', icon: Settings },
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
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6">
        {tab === 'overview' && <ExecutiveDashboardView state={state} />}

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
                Add New Menu Item
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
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
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-stone-700">
                    <input
                      type="checkbox"
                      checked={newItemVeg}
                      onChange={(e) => setNewItemVeg(e.target.checked)}
                    />
                    Pure Veg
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
                1-Tap Rush-Hour Stock Toggles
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
                          {state.settings.currencySymbol}
                          {item.price} • {item.isVeg ? 'Veg' : 'Non-Veg'}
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

            {/* Add Table Form */}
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

            {/* QR Cards Grid */}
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
            {/* Café Settings */}
            <div className="rounded-3xl bg-white p-5 border border-stone-200 shadow-2xs space-y-4">
              <h3 className="text-sm font-bold text-stone-900">
                Café & Guest Wi-Fi Settings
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

                <div>
                  <label className="text-xs font-semibold text-stone-600">
                    GST Percentage (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={28}
                    value={state.settings.gstPercent}
                    onChange={(e) =>
                      store.updateSettings({
                        gstPercent: Number(e.target.value) || 0,
                      })
                    }
                    className="mt-1 w-32 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm"
                  />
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
    </div>
  );
};
