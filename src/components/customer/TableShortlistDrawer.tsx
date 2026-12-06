import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Minus, Plus, ShoppingBag, Trash2, X, ShieldCheck } from 'lucide-react';
import type { OrderItem } from '../../lib/types';

interface TableShortlistDrawerProps {
  open: boolean;
  tableName: string;
  items: OrderItem[];
  gstPercent: number;
  currencySymbol: string;
  isRepeatSession: boolean;
  onClose: () => void;
  onUpdateQty: (itemId: string, delta: number) => void;
  onRemoveItem: (itemId: string) => void;
  onPlaceOrder: () => void;
}

export const TableShortlistDrawer: React.FC<TableShortlistDrawerProps> = ({
  open,
  tableName,
  items,
  gstPercent,
  currencySymbol,
  isRepeatSession,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
}) => {
  const subtotal = items.reduce(
    (sum, item) =>
      sum +
      (item.unitPrice + item.addons.reduce((a, b) => a + b.price, 0)) *
        item.quantity,
    0
  );
  const tax = Math.round((subtotal * gstPercent) / 100);
  const total = subtotal + tax;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-stone-900">
                    {tableName} Cart
                  </h3>
                  <p className="text-xs text-stone-500">
                    {isRepeatSession
                      ? 'Repeat order on active table session'
                      : 'Review dishes before OTP confirmation'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center py-12">
                  <ShoppingBag className="w-12 h-12 text-stone-300 mb-3" />
                  <p className="text-sm font-semibold text-stone-700">
                    Your table cart is empty
                  </p>
                  <p className="text-xs text-stone-500 mt-1">
                    Add dishes from the menu to start your order.
                  </p>
                </div>
              ) : (
                items.map((item) => {
                  const unitFull =
                    item.unitPrice +
                    item.addons.reduce((a, b) => a + b.price, 0);
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`h-2.5 w-2.5 rounded-full ${
                                item.isVeg ? 'bg-emerald-600' : 'bg-rose-600'
                              }`}
                            />
                            <h4 className="text-sm font-bold text-stone-900">
                              {item.name}
                            </h4>
                          </div>
                          <p className="mt-0.5 text-xs text-stone-500">
                            {item.portion} • {item.spiceLevel}
                            {item.addons.length > 0 &&
                              ` • +${item.addons.map((a) => a.name).join(', ')}`}
                          </p>
                          {item.specialNotes && (
                            <p className="mt-1 rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-900 border border-amber-200/70">
                              Note: {item.specialNotes}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          className="text-stone-400 hover:text-rose-600 p-1"
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center rounded-xl border border-stone-200 bg-white">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.id, -1)}
                            className="p-1.5 text-stone-600 hover:text-stone-900"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-bold text-stone-900">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.id, 1)}
                            className="p-1.5 text-stone-600 hover:text-stone-900"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="text-sm font-bold text-stone-900">
                          {currencySymbol}
                          {unitFull * item.quantity}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-stone-200 bg-stone-50 p-5 space-y-3">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-stone-600">
                    <span>Subtotal</span>
                    <span>
                      {currencySymbol}
                      {subtotal}
                    </span>
                  </div>
                  <div className="flex justify-between text-stone-600">
                    <span>GST ({gstPercent}%)</span>
                    <span>
                      {currencySymbol}
                      {tax}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-stone-900 pt-1.5 border-t border-stone-200">
                    <span>Estimated Total</span>
                    <span>
                      {currencySymbol}
                      {total}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onPlaceOrder}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-stone-900 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-stone-800 active:scale-[0.99]"
                >
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  Place Order
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
