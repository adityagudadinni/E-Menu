import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ChefHat, Clock, Flame } from 'lucide-react';
import { useRestaurantStore } from '../lib/RestaurantStore';
import {
  KITCHEN_COUNTER_LABELS,
  type KitchenCounter,
  type OrderStatus,
} from '../lib/types';

const KITCHEN_STATUSES: OrderStatus[] = [
  'sent_to_kitchen',
  'preparing',
  'ready_to_serve',
];

const COUNTER_TABS: Array<{ id: 'all' | KitchenCounter; label: string }> = [
  { id: 'all', label: 'All Counters' },
  { id: 'tandoor_grill', label: KITCHEN_COUNTER_LABELS.tandoor_grill },
  { id: 'main_kitchen', label: KITCHEN_COUNTER_LABELS.main_kitchen },
  { id: 'chinese', label: KITCHEN_COUNTER_LABELS.chinese },
  { id: 'beverages_desserts', label: KITCHEN_COUNTER_LABELS.beverages_desserts },
];

export const KitchenCounterBoard: React.FC = () => {
  const { state, store } = useRestaurantStore();
  const [counterFilter, setCounterFilter] = useState<'all' | KitchenCounter>(
    'all'
  );

  const activeOrders = useMemo(
    () => state.orders.filter((o) => KITCHEN_STATUSES.includes(o.status)),
    [state.orders]
  );

  const filteredOrders = useMemo(() => {
    return activeOrders
      .map((order) => {
        const matchingItems =
          counterFilter === 'all'
            ? order.items
            : order.items.filter(
                (i) => (i.kitchenCounter ?? 'main_kitchen') === counterFilter
              );
        return { order, matchingItems };
      })
      .filter((entry) => entry.matchingItems.length > 0);
  }, [activeOrders, counterFilter]);

  return (
    <div className="min-h-screen bg-stone-950 text-white pb-16">
      <header className="sticky top-0 z-30 bg-stone-950/95 backdrop-blur-md border-b border-stone-800">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400 text-stone-950">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold">
                Multi-Counter Kitchen Board
              </h1>
              <p className="text-[11px] text-stone-400">
                {state.settings.restaurantName} • Dispatch Mode:{' '}
                <span className="text-amber-300 font-bold">
                  {state.settings.kitchenDispatchMode === 'auto_counter'
                    ? 'Auto-Counter Routing'
                    : 'Waiter Walk-Up'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Link
              to="/waiter"
              className="rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 font-bold text-stone-200 hover:bg-stone-800"
            >
              Waiter Pad
            </Link>
            <Link
              to="/admin"
              className="rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 font-bold text-stone-200 hover:bg-stone-800"
            >
              Admin
            </Link>
          </div>
        </div>

        {/* Counter Filter Tabs */}
        <div className="mx-auto flex max-w-6xl gap-2 px-4 pb-3 overflow-x-auto no-scrollbar">
          {COUNTER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCounterFilter(tab.id)}
              className={`shrink-0 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                counterFilter === tab.id
                  ? 'bg-amber-400 text-stone-950'
                  : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6">
        {filteredOrders.length === 0 ? (
          <div className="rounded-3xl border border-stone-800 bg-stone-900/70 p-12 text-center">
            <Flame className="w-10 h-10 text-stone-600 mx-auto mb-3" />
            <h2 className="text-base font-bold text-stone-200">
              No active tickets for this counter
            </h2>
            <p className="text-xs text-stone-400 mt-1">
              Confirmed guest orders and Captain Pad orders appear here in real time.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredOrders.map(({ order, matchingItems }) => {
              const elapsedMins = Math.max(
                0,
                Math.floor((Date.now() - order.createdAt) / 60000)
              );
              return (
                <div
                  key={order.id}
                  className="rounded-3xl border border-stone-800 bg-stone-900 p-4 flex flex-col justify-between space-y-4 shadow-lg"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 pb-3 border-b border-stone-800">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-black text-white">
                            {order.tableName}
                          </span>
                          <span className="rounded-lg bg-stone-800 px-2 py-0.5 text-[11px] font-mono text-amber-300">
                            #{order.id}
                          </span>
                        </div>
                        <p className="text-xs text-stone-400 mt-0.5">
                          Captain: {order.waiterName ?? 'Unassigned'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {order.status === 'sent_to_kitchen' && (
                          <button
                            type="button"
                            onClick={() => store.startPreparingOrder(order.id)}
                            className="rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-stone-950 hover:bg-amber-300"
                          >
                            Start Preparing
                          </button>
                        )}
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                          <Clock className="w-3 h-3" />
                          {elapsedMins}m
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 space-y-2.5">
                      {matchingItems.map((item) => {
                        const isReady = item.itemStatus === 'ready';
                        const isServed = item.itemStatus === 'served';
                        return (
                          <div
                            key={item.id}
                            className={`rounded-2xl p-3 border transition ${
                              isServed
                                ? 'border-stone-700 bg-stone-950/40 opacity-60'
                                : isReady
                                ? 'border-emerald-500/50 bg-emerald-950/40'
                                : 'border-stone-800 bg-stone-950/80'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-sm font-black text-white">
                                  {item.quantity}x {item.name}
                                </p>
                                <p className="text-[11px] text-stone-400 mt-0.5">
                                  {KITCHEN_COUNTER_LABELS[item.kitchenCounter ?? 'main_kitchen']} •{' '}
                                  {item.portion} • {item.spiceLevel}
                                </p>
                                {item.specialNotes && (
                                  <p className="mt-1.5 rounded-lg bg-amber-400/20 px-2 py-1 text-[11px] font-bold text-amber-200">
                                    NOTE: {item.specialNotes}
                                  </p>
                                )}
                              </div>

                              {isServed ? (
                                <span className="shrink-0 rounded-xl bg-stone-800 px-3 py-2 text-xs font-bold text-stone-400">
                                  Served
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    store.toggleOrderItemReady(order.id, item.id)
                                  }
                                  className={`shrink-0 inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                                    isReady
                                      ? 'bg-emerald-500 text-stone-950 hover:bg-emerald-400'
                                      : 'bg-stone-800 text-stone-200 hover:bg-stone-700'
                                  }`}
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  {isReady
                                    ? 'Ready to Serve'
                                    : 'Mark Done (Ready to Serve)'}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {matchingItems.some((i) => i.itemStatus === 'cooking') && (
                    <button
                      type="button"
                      onClick={() =>
                        store.markAllKitchenItemsDone(
                          order.id,
                          counterFilter === 'all' ? undefined : counterFilter
                        )
                      }
                      className="w-full rounded-xl bg-emerald-500 py-2.5 text-xs font-extrabold text-stone-950 hover:bg-emerald-400 transition"
                    >
                      Mark All Items Done
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
