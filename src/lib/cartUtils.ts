import type { OrderItem } from './types';

function addonSignature(item: OrderItem): string {
  return item.addons
    .map((a) => a.id)
    .sort()
    .join(',');
}

/**
 * Merges an incoming OrderItem into an existing cart array by incrementing
 * quantity when menuItemId, portion, spiceLevel, trimmed specialNotes, and
 * add-ons match identically.
 */
export function mergeCartItem(
  cart: OrderItem[],
  incoming: OrderItem
): OrderItem[] {
  const incomingNotes = (incoming.specialNotes ?? '').trim();
  const incomingAddons = addonSignature(incoming);

  const matchIndex = cart.findIndex(
    (existing) =>
      existing.menuItemId === incoming.menuItemId &&
      existing.portion === incoming.portion &&
      existing.spiceLevel === incoming.spiceLevel &&
      (existing.specialNotes ?? '').trim() === incomingNotes &&
      addonSignature(existing) === incomingAddons
  );

  if (matchIndex === -1) {
    return [...cart, { ...incoming, specialNotes: incomingNotes || undefined }];
  }

  return cart.map((item, idx) =>
    idx === matchIndex
      ? { ...item, quantity: item.quantity + incoming.quantity }
      : item
  );
}
