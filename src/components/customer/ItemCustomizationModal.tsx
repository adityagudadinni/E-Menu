import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Flame, Minus, Plus, X } from 'lucide-react';
import type {
  AddonOption,
  MenuItem,
  OrderItem,
  PortionSize,
  SpiceLevel,
} from '../../lib/types';

interface ItemCustomizationModalProps {
  item: MenuItem;
  categoryName?: string;
  currencySymbol: string;
  onClose: () => void;
  onAddToCart: (orderItem: OrderItem) => void;
}

export const ItemCustomizationModal: React.FC<ItemCustomizationModalProps> = ({
  item,
  categoryName,
  currencySymbol,
  onClose,
  onAddToCart,
}) => {
  const portionOptions = useMemo<Array<{ label: PortionSize; price: number }>>(
    () => {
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
    },
    [item]
  );

  const [portion, setPortion] = useState<PortionSize>(portionOptions[0].label);
  const [spiceLevel, setSpiceLevel] = useState<SpiceLevel>('Medium');
  const [selectedAddons, setSelectedAddons] = useState<AddonOption[]>([]);
  const [specialNotes, setSpecialNotes] = useState('');
  const [quantity, setQuantity] = useState(1);

  const selectedPortionObj =
    portionOptions.find((p) => p.label === portion) ?? portionOptions[0];
  const basePrice = selectedPortionObj.price;
  const addonsTotal = selectedAddons.reduce((sum, a) => sum + a.price, 0);
  const unitTotal = basePrice + addonsTotal;

  const toggleAddon = (addon: AddonOption) => {
    setSelectedAddons((prev) =>
      prev.some((a) => a.id === addon.id)
        ? prev.filter((a) => a.id !== addon.id)
        : [...prev, addon]
    );
  };

  const handleConfirm = () => {
    onAddToCart({
      id: `oi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      menuItemId: item.id,
      name: item.name,
      quantity,
      unitPrice: basePrice,
      portion: selectedPortionObj.label,
      spiceLevel: item.supportsSpiceLevel ? spiceLevel : 'Mild',
      addons: selectedAddons,
      specialNotes: specialNotes.trim() || undefined,
      isVeg: item.isVeg,
      categoryName,
      kitchenCounter: item.kitchenCounter,
      itemStatus: 'cooking',
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4">
      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 80, opacity: 0 }}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl"
      >
        <div className="relative h-44 w-full overflow-hidden bg-stone-200">
          <img
            src={item.imageUrl}
            alt={item.name}
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 rounded-full bg-white/90 p-2 text-stone-800 shadow-md hover:bg-white"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="absolute bottom-3 left-3 flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-xs ${
                item.isVeg
                  ? 'bg-emerald-600 text-white'
                  : 'bg-rose-600 text-white'
              }`}
            >
              {item.isVeg ? 'Pure Veg' : 'Non-Veg'}
            </span>
            <span className="rounded-full bg-stone-900/80 px-2.5 py-0.5 text-[11px] font-medium text-white">
              ~{item.prepTimeMins} min
            </span>
          </div>
        </div>

        <div className="p-5 space-y-5">
          <div>
            <h3 className="text-xl font-bold text-stone-900">{item.name}</h3>
            <p className="mt-1 text-sm text-stone-600">{item.description}</p>
          </div>

          {/* Dynamic Portion Size (Qtr / Half / Full / Regular) */}
          {portionOptions.length > 1 && (
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Portion Size
              </label>
              <div
                className={`mt-2 grid gap-2.5 ${
                  portionOptions.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
                }`}
              >
                {portionOptions.map((opt) => {
                  const active = selectedPortionObj.label === opt.label;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setPortion(opt.label)}
                      className={`flex flex-col items-center justify-center rounded-2xl border px-3 py-2.5 text-sm font-semibold transition ${
                        active
                          ? 'border-stone-900 bg-stone-900 text-white'
                          : 'border-stone-200 bg-stone-50 text-stone-800 hover:border-stone-300'
                      }`}
                    >
                      <span className="text-xs uppercase">{opt.label}</span>
                      <span className="font-extrabold">
                        {currencySymbol}
                        {opt.price}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Spice Level */}
          {item.supportsSpiceLevel && (
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Spice Level
              </label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(['Mild', 'Medium', 'Spicy'] as SpiceLevel[]).map((level) => {
                  const active = spiceLevel === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setSpiceLevel(level)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition ${
                        active
                          ? 'border-amber-500 bg-amber-50 text-amber-900'
                          : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                      }`}
                    >
                      {level === 'Spicy' && (
                        <Flame className="w-3.5 h-3.5 text-rose-500" />
                      )}
                      {level}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Add-on Combos */}
          {item.addons && item.addons.length > 0 && (
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Add-ons & Combos
              </label>
              <div className="mt-2 space-y-2">
                {item.addons.map((addon) => {
                  const checked = selectedAddons.some((a) => a.id === addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => toggleAddon(addon)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm transition ${
                        checked
                          ? 'border-emerald-600 bg-emerald-50/70 text-stone-900'
                          : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                      }`}
                    >
                      <span className="flex items-center gap-2 font-medium">
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded border ${
                            checked
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-stone-300'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3" />}
                        </span>
                        {addon.name}
                      </span>
                      <span className="text-xs font-semibold text-stone-600">
                        +{currencySymbol}
                        {addon.price}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Allergy & Prep Notes */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Allergy & Prep Notes
            </label>
            <textarea
              rows={2}
              value={specialNotes}
              onChange={(e) => setSpecialNotes(e.target.value)}
              placeholder="e.g., Extra spicy, less oil, no onion/garlic..."
              className="mt-2 w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Quantity + Add CTA */}
          <div className="flex items-center gap-3 pt-2 border-t border-stone-100">
            <div className="flex items-center rounded-2xl border border-stone-200 bg-stone-50 p-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="rounded-xl p-2 text-stone-700 hover:bg-white"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-8 text-center text-sm font-bold text-stone-900">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="rounded-xl p-2 text-stone-700 hover:bg-white"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleConfirm}
              className="flex-1 rounded-2xl bg-stone-900 py-3.5 px-4 text-sm font-bold text-white shadow-lg transition hover:bg-stone-800 active:scale-[0.99]"
            >
              Add to Table Cart • {currencySymbol}
              {unitTotal * quantity}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
