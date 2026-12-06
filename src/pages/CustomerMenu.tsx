import React, { useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Clock,
  Receipt,
  Search,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { useRestaurantStore } from '../lib/RestaurantStore';
import { mergeCartItem } from '../lib/cartUtils';
import type { DietaryTag, MenuItem, OrderItem } from '../lib/types';
import { NoWaveLampBanner } from '../components/customer/NoWaveLampBanner';
import { ItemCustomizationModal } from '../components/customer/ItemCustomizationModal';
import { TableShortlistDrawer } from '../components/customer/TableShortlistDrawer';
import { TableOrderVerificationModal } from '../components/customer/TableOrderVerificationModal';
import { SmartWaitScreen } from '../components/customer/SmartWaitScreen';
import { BillSplitPaymentModal } from '../components/customer/BillSplitPaymentModal';

const FILTER_TAGS: Array<'All' | DietaryTag> = [
  'All',
  'Veg',
  'Non-Veg',
  'Bestseller',
  'Chef Special',
  'Jain',
  'Spicy',
];

export const CustomerMenu: React.FC = () => {
  const { tableId: paramTableId } = useParams<{ tableId?: string }>();
  const {
    state,
    placeOrder,
    confirmOrderWithOtp,
    payTableBill,
  } = useRestaurantStore();

  const resolvedTable =
    state.tables.find((t) => t.id === paramTableId) ?? state.tables[0];
  const tableId = resolvedTable?.id ?? 'T1';
  const tableName = resolvedTable?.name ?? 'Table 1';

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<'All' | DietaryTag>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [pendingOtpOrderId, setPendingOtpOrderId] = useState<string | null>(
    null
  );
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'menu' | 'tracker'>('menu');

  const tableOrders = useMemo(
    () =>
      state.orders.filter(
        (o) =>
          o.tableId === tableId &&
          o.status !== 'paid' &&
          o.status !== 'cancelled'
      ),
    [state.orders, tableId]
  );

  const session = state.sessions[tableId];
  const isRepeatSession = Boolean(session?.otpVerified);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.menuItems.filter((item) => {
      if (selectedCategory !== 'all' && item.categoryId !== selectedCategory) {
        return false;
      }
      if (selectedTag !== 'All' && !item.tags.includes(selectedTag)) {
        return false;
      }
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.menuItems, selectedCategory, selectedTag, searchQuery]);

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const cartTotal = cart.reduce(
    (s, i) =>
      s +
      (i.unitPrice + i.addons.reduce((a, b) => a + b.price, 0)) * i.quantity,
    0
  );

  const handleAddToCart = (orderItem: OrderItem) => {
    setCart((prev) => mergeCartItem(prev, orderItem));
  };

  const handleUpdateQty = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === itemId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (itemId: string) => {
    setCart((prev) => prev.filter((i) => i.id !== itemId));
  };

  const awaitingOtpOrders = useMemo(
    () => tableOrders.filter((o) => o.status === 'awaiting_otp'),
    [tableOrders]
  );

  const pendingOtpOrder = useMemo(
    () =>
      awaitingOtpOrders.find((o) => o.id === pendingOtpOrderId) ??
      null,
    [awaitingOtpOrders, pendingOtpOrderId]
  );

  const handlePlaceOrder = () => {
    const res = placeOrder(tableId, cart);
    if (res.ok && res.order) {
      setCart([]);
      setCartOpen(false);
      setPendingOtpOrderId(res.order.id);
    }
  };

  const handleConfirmOtp = (
    orderId: string,
    otp: string,
    waiter?: import('../lib/types').WaiterProfile
  ) => {
    const res = confirmOrderWithOtp(orderId, otp, waiter);
    if (res.ok) {
      setPendingOtpOrderId(null);
      setViewMode('tracker');
    }
    return res;
  };

  return (
    <div className="min-h-screen bg-stone-50 pb-28">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-stone-900 text-amber-300 text-xs font-black">
                NW
              </span>
              <h1 className="font-display text-base sm:text-lg font-bold text-stone-900 leading-tight">
                {state.settings.restaurantName}
              </h1>
            </div>
            <p className="text-[11px] text-stone-500 mt-0.5">
              {tableName} • {resolvedTable?.zone ?? 'Main Floor'}
              {session?.assignedWaiterName &&
                ` • Waiter: ${session.assignedWaiterName}`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {tableOrders.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setViewMode((v) => (v === 'menu' ? 'tracker' : 'menu'))
                  }
                  className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${
                    viewMode === 'tracker'
                      ? 'bg-stone-900 text-amber-300'
                      : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  {viewMode === 'tracker' ? 'Menu' : 'Track'}
                </button>
                <button
                  type="button"
                  onClick={() => setBillModalOpen(true)}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-xs font-bold text-emerald-800"
                >
                  <Receipt className="w-3.5 h-3.5" />
                  Bill
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 pt-4 space-y-5">
        {/* NoWave Lamp Banner (Purely Informational) */}
        <NoWaveLampBanner hasLamp={resolvedTable?.hasLamp ?? true} />

        {/* Awaiting Server OTP Banner */}
        {awaitingOtpOrders.length > 0 && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 shadow-xs">
            <div>
              <p className="text-xs font-extrabold text-amber-950">
                Waiting to confirm your order by OTP (#{awaitingOtpOrders[0].id})
              </p>
              <p className="text-[11px] text-amber-800">
                Your server will share the 4-digit code at your table — or tilt your NoWave lamp for service.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPendingOtpOrderId(awaitingOtpOrders[0].id)}
              className="shrink-0 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-amber-300"
            >
              Enter OTP
            </button>
          </div>
        )}

        {viewMode === 'tracker' && tableOrders.length > 0 ? (
          <SmartWaitScreen
            orders={tableOrders}
            settings={state.settings}
            onBackToMenu={() => setViewMode('menu')}
            onOpenBill={() => setBillModalOpen(true)}
          />
        ) : (
          <>
            {/* Search & Dietary Tags */}
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search truffle broccoli, filter coffee, jain..."
                  className="w-full rounded-2xl border border-stone-200 bg-white py-2.5 pl-10 pr-4 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:outline-none"
                />
              </div>

              {/* Category Tabs */}
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    selectedCategory === 'all'
                      ? 'bg-stone-900 text-white'
                      : 'bg-white border border-stone-200 text-stone-700'
                  }`}
                >
                  All Courses
                </button>
                {state.categories
                  .slice()
                  .sort((a, b) => a.sortOrder - b.sortOrder)
                  .map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                        selectedCategory === cat.id
                          ? 'bg-stone-900 text-white'
                          : 'bg-white border border-stone-200 text-stone-700'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
              </div>

              {/* Dietary / Tag Filter Pills */}
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                {FILTER_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedTag(tag)}
                    className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-semibold transition ${
                      selectedTag === tag
                        ? 'bg-amber-400 text-stone-950'
                        : 'bg-stone-200/70 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Menu Grid */}
            <div className="space-y-3">
              {filteredItems.length === 0 ? (
                <div className="rounded-3xl bg-white p-10 text-center border border-stone-200">
                  <UtensilsCrossed className="w-8 h-8 text-stone-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-stone-700">
                    No dishes match your filter
                  </p>
                </div>
              ) : (
                filteredItems.map((item) => (
                  <div
                    key={item.id}
                    className={`flex gap-3.5 rounded-3xl bg-white p-3.5 shadow-xs border border-stone-200/80 transition ${
                      !item.inStock ? 'opacity-60' : ''
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded-xs border ${
                            item.isVeg
                              ? 'border-emerald-600'
                              : 'border-rose-600'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              item.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                            }`}
                          />
                        </span>
                        {item.tags.includes('Bestseller') && (
                          <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                            <Sparkles className="w-2.5 h-2.5" />
                            Bestseller
                          </span>
                        )}
                        {item.tags.includes('Jain') && (
                          <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                            Jain
                          </span>
                        )}
                      </div>

                      <h3 className="mt-1.5 text-sm sm:text-base font-bold text-stone-900">
                        {item.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-stone-500 line-clamp-2">
                        {item.description}
                      </p>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <div className="text-sm font-extrabold text-stone-900">
                          {item.portionPrices ? (
                            <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm">
                              {typeof item.portionPrices.qtr === 'number' && (
                                <span>
                                  Qtr {state.settings.currencySymbol}
                                  {item.portionPrices.qtr}
                                </span>
                              )}
                              {typeof item.portionPrices.half === 'number' && (
                                <span>
                                  Half {state.settings.currencySymbol}
                                  {item.portionPrices.half}
                                </span>
                              )}
                              {typeof item.portionPrices.full === 'number' && (
                                <span>
                                  Full {state.settings.currencySymbol}
                                  {item.portionPrices.full}
                                </span>
                              )}
                            </span>
                          ) : (
                            <span>
                              {state.settings.currencySymbol}
                              {item.price}
                            </span>
                          )}
                        </div>

                        {item.inStock ? (
                          <button
                            type="button"
                            onClick={() => setCustomizingItem(item)}
                            className="rounded-xl bg-stone-900 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-stone-800 active:scale-[0.97]"
                          >
                            + Add
                          </button>
                        ) : (
                          <span className="rounded-xl bg-stone-200 px-3 py-1.5 text-[11px] font-bold text-stone-600">
                            Sold Out
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="h-24 w-24 sm:h-28 sm:w-28 shrink-0 overflow-hidden rounded-2xl bg-stone-100">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {/* Subtle Staff / Admin Portal Footer */}
        <footer className="pt-6 pb-4 text-center text-[11px] text-stone-400 flex items-center justify-center gap-4">
          <Link to="/waiter" className="hover:text-stone-700 underline-offset-2 hover:underline">
            Waiter Floor Pad
          </Link>
          <span>•</span>
          <Link to="/admin" className="hover:text-stone-700 underline-offset-2 hover:underline">
            Manager Admin
          </Link>
        </footer>
      </main>

      {/* Sticky Bottom Cart Bar */}
      {cartCount > 0 && (
        <div className="fixed bottom-4 left-0 right-0 z-40 px-4">
          <div className="mx-auto max-w-2xl">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex w-full items-center justify-between rounded-2xl bg-stone-900 px-5 py-3.5 text-white shadow-2xl transition hover:bg-stone-800"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400 text-stone-950 font-extrabold text-xs">
                  {cartCount}
                </span>
                <div className="text-left">
                  <p className="text-xs font-bold">
                    {tableName} Cart • {state.settings.currencySymbol}
                    {cartTotal}
                  </p>
                  <p className="text-[11px] text-stone-300">
                    Tap to verify OTP & place order
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <ShoppingBag className="w-4 h-4" />
                View Cart
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Modals & Drawers */}
      {customizingItem && (
        <ItemCustomizationModal
          item={customizingItem}
          categoryName={
            state.categories.find((c) => c.id === customizingItem.categoryId)
              ?.name
          }
          currencySymbol={state.settings.currencySymbol}
          onClose={() => setCustomizingItem(null)}
          onAddToCart={handleAddToCart}
        />
      )}

      <TableShortlistDrawer
        open={cartOpen}
        tableName={tableName}
        items={cart}
        gstPercent={state.settings.gstPercent}
        currencySymbol={state.settings.currencySymbol}
        isRepeatSession={isRepeatSession}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onPlaceOrder={handlePlaceOrder}
      />

      {pendingOtpOrder && (
        <TableOrderVerificationModal
          tableName={tableName}
          orderId={pendingOtpOrder.id}
          waiters={state.waiters}
          onClose={() => setPendingOtpOrderId(null)}
          onConfirmOtp={handleConfirmOtp}
        />
      )}

      {billModalOpen && (
        <BillSplitPaymentModal
          tableName={tableName}
          orders={tableOrders}
          cgstPercent={state.settings.cgstPercent}
          sgstPercent={state.settings.sgstPercent}
          currencySymbol={state.settings.currencySymbol}
          onClose={() => setBillModalOpen(false)}
          onPayBill={(method, tip, split, rating, review) =>
            payTableBill(tableId, method, tip, split, rating, review)
          }
        />
      )}
    </div>
  );
};
