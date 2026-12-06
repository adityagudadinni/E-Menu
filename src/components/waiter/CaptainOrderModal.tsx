import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Minus, Plus, Search, Trash2, Utensils, X } from 'lucide-react';
import { mergeCartItem } from '../../lib/cartUtils';
import type {
  MenuItem,
  OrderItem,
  PortionSize,
  SpiceLevel,
  TableConfig,
  WaiterProfile,
} from '../../lib/types';

interface CaptainOrderModalProps {
  tables: TableConfig[];
  menuItems: MenuItem[];
  currencySymbol: string;
  captain: WaiterProfile;
  onClose: () => void;
  onSubmitOrder: (tableId: string, items: OrderItem[]) => void;
}

export const CaptainOrderModal: React.FC<CaptainOrderModalProps> = ({
  tables,
  menuItems,
  currencySymbol,
  captain,
  onClose,
  onSubmitOrder,
}) => {
  const [selectedTableId, setSelectedTableId] = useState(tables[0]?.id ?? '');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [portionMap, setPortionMap] = useState<Record<string, PortionSize>>({});
  const [spiceMap, setSpiceMap] = useState<Record<string, SpiceLevel>>({});
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems.filter(
      (m) => m.inStock && (!q || m.name.toLowerCase().includes(q))
    );
  }, [menuItems, search]);

  const getPortionOptions = (
    item: MenuItem
  ): Array<{ label: PortionSize; price: number }> => {
    const opts: Array<{ label: PortionSize; price: number }> = [];
    if (item.portionPrices) {
      if (typeof item.portionPrices.qtr === 'number') {
        opts.push({ label: 'Qtr', price: item.portionPrices.qtr });
      }
      if (typeof item.portionPrices.half === 'number') {
        opts.push({ label: 'Half', price: item.portionPrices.half });
      }
      if (typeof item.portionPrices.full === 'number') {
        opts.push({ label: 'Full', price: item.portionPrices.full });
      }
    } else if (item.supportsHalfPortion && item.halfPrice) {
      opts.push({ label: 'Half', price: item.halfPrice });
      opts.push({ label: 'Full', price: item.price });
    }
    if (opts.length === 0) {
      opts.push({ label: 'Regular', price: item.price });
    }
    return opts;
  };

  const addDish = (item: MenuItem) => {
    const opts = getPortionOptions(item);
    const chosenPortion = portionMap[item.id] ?? opts[0].label;
    const matched = opts.find((o) => o.label === chosenPortion) ?? opts[0];
    const spice = spiceMap[item.id] ?? 'Medium';
    const notes = notesMap[item.id]?.trim();

    setCart((prev) =>
      mergeCartItem(prev, {
        id: `cap-${Date.now().toString(36)}-${Math.random()
          .toString(36)
          .slice(2, 5)}`,
        menuItemId: item.id,
        name: item.name,
        quantity: 1,
        unitPrice: matched.price,
        portion: matched.label,
        spiceLevel: item.supportsSpiceLevel ? spice : 'Mild',
        addons: [],
        specialNotes: notes || undefined,
        isVeg: item.isVeg,
        kitchenCounter: item.kitchenCounter,
        itemStatus: 'cooking',
      })
    );
    setNotesMap((p) => ({ ...p, [item.id]: '' }));
  };

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const total = cart.reduce((s, c) => s + c.unitPrice * c.quantity, 0);

  const handleConfirm = () => {
    if (!selectedTableId || cart.length === 0) return;
    onSubmitOrder(selectedTableId, cart);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4">
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="flex h-[92vh] w-full max-w-4xl flex-col rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-stone-950 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Utensils className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-base font-bold">
                Take Table Order (Captain Pad)
              </h3>
              <p className="text-[11px] text-stone-400">
                Captain: {captain.name} • Direct fire without guest OTP
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-stone-400 hover:bg-stone-800 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 grid grid-cols-1 md:grid-cols-5 overflow-hidden">
          {/* Menu Picker */}
          <div className="md:col-span-3 flex flex-col border-r border-stone-200 overflow-hidden">
            <div className="p-4 border-b border-stone-100 space-y-3 bg-stone-50">
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-xs font-bold text-stone-600">
                  Table:
                </label>
                <select
                  value={selectedTableId}
                  onChange={(e) => setSelectedTableId(e.target.value)}
                  className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-900"
                >
                  {tables.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.zone})
                    </option>
                  ))}
                </select>

                <div className="relative flex-1 min-w-[160px]">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search dishes..."
                    className="w-full rounded-xl border border-stone-200 bg-white py-1.5 pl-8 pr-3 text-xs focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {filteredMenu.map((item) => {
                const opts = getPortionOptions(item);
                const portion = portionMap[item.id] ?? opts[0].label;
                const matched =
                  opts.find((o) => o.label === portion) ?? opts[0];
                const spice = spiceMap[item.id] ?? 'Medium';
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-stone-200 bg-white p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-stone-900">
                          {item.name}
                        </p>
                        <p className="text-xs text-stone-500">
                          {currencySymbol}
                          {matched.price} • {item.isVeg ? 'Veg' : 'Non-Veg'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => addDish(item)}
                        className="rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-stone-800"
                      >
                        + Add
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {opts.length > 1 && (
                        <select
                          value={matched.label}
                          onChange={(e) =>
                            setPortionMap((p) => ({
                              ...p,
                              [item.id]: e.target.value as PortionSize,
                            }))
                          }
                          className="rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-[11px] font-semibold"
                        >
                          {opts.map((o) => (
                            <option key={o.label} value={o.label}>
                              {o.label} ({currencySymbol}
                              {o.price})
                            </option>
                          ))}
                        </select>
                      )}
                      {item.supportsSpiceLevel && (
                        <select
                          value={spice}
                          onChange={(e) =>
                            setSpiceMap((p) => ({
                              ...p,
                              [item.id]: e.target.value as SpiceLevel,
                            }))
                          }
                          className="rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-[11px] font-semibold"
                        >
                          <option value="Mild">Mild</option>
                          <option value="Medium">Medium</option>
                          <option value="Spicy">Spicy</option>
                        </select>
                      )}
                      <input
                        type="text"
                        value={notesMap[item.id] ?? ''}
                        onChange={(e) =>
                          setNotesMap((p) => ({
                            ...p,
                            [item.id]: e.target.value,
                          }))
                        }
                        placeholder="Prep note..."
                        className="flex-1 min-w-[100px] rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-[11px]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Current Captain Order Pad */}
          <div className="md:col-span-2 flex flex-col bg-stone-50 overflow-hidden">
            <div className="p-4 border-b border-stone-200">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-stone-600">
                Order Pad ({cart.reduce((s, c) => s + c.quantity, 0)} items)
              </h4>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {cart.length === 0 ? (
                <p className="text-xs text-stone-400 text-center py-8">
                  Tap dishes on the left to build the table order.
                </p>
              ) : (
                cart.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl bg-white p-3 border border-stone-200 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-stone-900 truncate">
                        {c.name}
                      </p>
                      <p className="text-[11px] text-stone-500">
                        {c.portion} • {c.spiceLevel}
                        {c.specialNotes ? ` • ${c.specialNotes}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateQty(c.id, -1)}
                        className="rounded-lg border border-stone-200 p-1"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-bold w-4 text-center">
                        {c.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(c.id, 1)}
                        className="rounded-lg border border-stone-200 p-1"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateQty(c.id, -c.quantity)}
                        className="p-1 text-stone-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-4 border-t border-stone-200 bg-white space-y-3">
              <div className="flex justify-between text-sm font-extrabold text-stone-900">
                <span>Subtotal</span>
                <span>
                  {currencySymbol}
                  {total}
                </span>
              </div>
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={handleConfirm}
                className="w-full rounded-2xl bg-emerald-600 py-3 text-sm font-extrabold text-white shadow-md hover:bg-emerald-700 disabled:opacity-40"
              >
                Confirm & Fire Order
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
