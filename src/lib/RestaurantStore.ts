import { useEffect, useState, useCallback } from 'react';
import type {
  CafeSettings,
  MenuCategory,
  MenuItem,
  Order,
  OrderItem,
  PaymentMethod,
  RestaurantState,
  TableConfig,
  TableSession,
  VoidLogEntry,
  VoidReason,
  WaiterProfile,
} from './types';
import { INITIAL_RESTAURANT_STATE, generateOtp } from './seedData';

const STORAGE_KEY = 'nowave_emenu_state_v2';
const REALTIME_CHANNEL = 'nowave_restaurant_realtime_bus';

export const isSupabaseConfigured = Boolean(
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
);

export const isFirebaseConfigured = Boolean(
  import.meta.env.VITE_FIREBASE_API_KEY &&
    import.meta.env.VITE_FIREBASE_PROJECT_ID
);

type Listener = (state: RestaurantState) => void;

class RestaurantStoreEngine {
  private state: RestaurantState;
  private listeners = new Set<Listener>();
  private channel: BroadcastChannel | null = null;
  private supabaseSyncTimer: number | null = null;

  constructor() {
    this.state = this.loadInitialState();

    if (typeof window !== 'undefined') {
      if ('BroadcastChannel' in window) {
        this.channel = new BroadcastChannel(REALTIME_CHANNEL);
        this.channel.onmessage = (event) => {
          if (event.data?.type === 'STATE_SYNC' && event.data.payload) {
            const incoming = event.data.payload as RestaurantState;
            if (incoming.lastUpdated > this.state.lastUpdated) {
              this.state = incoming;
              this.persistLocalOnly(incoming);
              this.emit();
            }
          }
        };
      }

      window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEY && e.newValue) {
          try {
            const parsed = JSON.parse(e.newValue) as RestaurantState;
            if (parsed.lastUpdated > this.state.lastUpdated) {
              this.state = parsed;
              this.emit();
            }
          } catch {
            // ignore malformed storage
          }
        }
      });

      if (isSupabaseConfigured) {
        this.initSupabaseSync();
      } else if (isFirebaseConfigured) {
        this.initFirebaseSync();
      }
    }
  }

  private loadInitialState(): RestaurantState {
    if (typeof window === 'undefined') return INITIAL_RESTAURANT_STATE;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(INITIAL_RESTAURANT_STATE)
        );
        return INITIAL_RESTAURANT_STATE;
      }
      const parsed = JSON.parse(raw) as RestaurantState;
      const normalizeStatus = (s: string): Order['status'] => {
        if (s === 'confirmed') return 'otp_verified';
        if (s === 'sent_to_kitchen' || s === 'preparing') return 'in_kitchen';
        if (s === 'ready') return 'ready_to_serve';
        if (s === 'pending') return 'awaiting_otp';
        return s as Order['status'];
      };

      const normalizedOrders: Order[] = Array.isArray(parsed.orders)
        ? parsed.orders.map((o) => {
            const normStatus = normalizeStatus(o.status);
            return {
              ...o,
              status: normStatus,
              items: Array.isArray(o.items)
                ? o.items.map((item, idx) => ({
                    ...item,
                    id:
                      item.id ||
                      `oi-mig-${o.id}-${idx}-${Math.random()
                        .toString(36)
                        .slice(2, 5)}`,
                    kitchenCounter: item.kitchenCounter ?? 'main_kitchen',
                    itemStatus:
                      item.itemStatus === 'ready' ||
                      item.itemStatus === 'served' ||
                      item.itemStatus === 'queued' ||
                      item.itemStatus === 'cooking'
                        ? item.itemStatus
                        : normStatus === 'otp_verified' ||
                          normStatus === 'awaiting_otp'
                        ? 'queued'
                        : 'cooking',
                  }))
                : [],
            };
          })
        : [];

      return {
        ...INITIAL_RESTAURANT_STATE,
        ...parsed,
        settings: {
          ...INITIAL_RESTAURANT_STATE.settings,
          ...(parsed.settings ?? {}),
        },
        orders: normalizedOrders,
        voidLogs: Array.isArray(parsed.voidLogs) ? parsed.voidLogs : [],
        menuItems: Array.isArray(parsed.menuItems)
          ? parsed.menuItems.map((m) => ({
              ...m,
              kitchenCounter: m.kitchenCounter ?? 'main_kitchen',
            }))
          : INITIAL_RESTAURANT_STATE.menuItems,
      };
    } catch {
      return INITIAL_RESTAURANT_STATE;
    }
  }

  private persistLocalOnly(next: RestaurantState) {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // storage quota fallback
      }
    }
  }

  private commit(updater: (prev: RestaurantState) => RestaurantState) {
    const next = updater(this.state);
    const stamped: RestaurantState = {
      ...next,
      lastUpdated: Date.now(),
    };
    this.state = stamped;
    this.persistLocalOnly(stamped);
    this.channel?.postMessage({ type: 'STATE_SYNC', payload: stamped });
    this.emit();

    if (isSupabaseConfigured) {
      this.pushSupabaseState(stamped);
    } else if (isFirebaseConfigured) {
      this.pushFirebaseState(stamped);
    }
  }

  private emit() {
    this.listeners.forEach((fn) => fn(this.state));
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  getState(): RestaurantState {
    return this.state;
  }

  // --- Optional Cloud Sync (Supabase REST & Firebase Firestore REST) ---
  private async initSupabaseSync() {
    const url = import.meta.env.VITE_SUPABASE_URL as string;
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
    const pull = async () => {
      try {
        const res = await fetch(
          `${url}/rest/v1/nowave_state?id=eq.default&select=payload,updated_at`,
          {
            headers: {
              apikey: key,
              Authorization: `Bearer ${key}`,
            },
          }
        );
        if (!res.ok) return;
        const rows = (await res.json()) as Array<{ payload?: RestaurantState }>;
        const remote = rows?.[0]?.payload;
        if (remote && remote.lastUpdated > this.state.lastUpdated) {
          this.state = remote;
          this.persistLocalOnly(remote);
          this.emit();
        }
      } catch {
        // fallback silently to local/BroadcastChannel
      }
    };
    await pull();
    this.supabaseSyncTimer = window.setInterval(pull, 4000);
  }

  private async pushSupabaseState(state: RestaurantState) {
    const url = import.meta.env.VITE_SUPABASE_URL as string;
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
    try {
      await fetch(`${url}/rest/v1/nowave_state`, {
        method: 'POST',
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates',
        },
        body: JSON.stringify({
          id: 'default',
          payload: state,
          updated_at: new Date(state.lastUpdated).toISOString(),
        }),
      });
    } catch {
      // silent fallback
    }
  }

  private async initFirebaseSync() {
    const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID as string;
    const apiKey = import.meta.env.VITE_FIREBASE_API_KEY as string;
    const pull = async () => {
      try {
        const res = await fetch(
          `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/nowave/default?key=${apiKey}`
        );
        if (!res.ok) return;
        const doc = (await res.json()) as {
          fields?: { payload?: { stringValue?: string } };
        };
        const raw = doc?.fields?.payload?.stringValue;
        if (!raw) return;
        const remote = JSON.parse(raw) as RestaurantState;
        if (remote.lastUpdated > this.state.lastUpdated) {
          this.state = remote;
          this.persistLocalOnly(remote);
          this.emit();
        }
      } catch {
        // silent fallback
      }
    };
    await pull();
    if (!this.supabaseSyncTimer) {
      this.supabaseSyncTimer = window.setInterval(pull, 4000);
    }
  }

  private async pushFirebaseState(state: RestaurantState) {
    const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID as string;
    const apiKey = import.meta.env.VITE_FIREBASE_API_KEY as string;
    try {
      await fetch(
        `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/nowave/default?key=${apiKey}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fields: {
              payload: { stringValue: JSON.stringify(state) },
            },
          }),
        }
      );
    } catch {
      // silent fallback
    }
  }

  // --- Customer Actions ---
  placeOrder(
    tableId: string,
    items: OrderItem[]
  ): { ok: boolean; error?: string; order?: Order } {
    const table = this.state.tables.find((t) => t.id === tableId);
    if (!table) {
      return { ok: false, error: 'Table not found. Please scan a valid QR.' };
    }

    const subtotal = items.reduce(
      (sum, item) =>
        sum +
        (item.unitPrice +
          item.addons.reduce((aSum, a) => aSum + a.price, 0)) *
          item.quantity,
      0
    );
    const cgstAmount = Number(
      ((subtotal * (this.state.settings.cgstPercent ?? 2.5)) / 100).toFixed(2)
    );
    const sgstAmount = Number(
      ((subtotal * (this.state.settings.sgstPercent ?? 2.5)) / 100).toFixed(2)
    );
    const taxAmount = Math.round(cgstAmount + sgstAmount);
    const totalAmount = subtotal + taxAmount;

    const maxPrep = items.reduce((max, item) => {
      const menu = this.state.menuItems.find((m) => m.id === item.menuItemId);
      return Math.max(max, menu?.prepTimeMins ?? 12);
    }, 10);

    const now = Date.now();
    const usedOtps = new Set<string>();
    const waiterOtps: Record<string, string> = {};
    this.state.waiters
      .filter((w) => w.active)
      .forEach((w) => {
        let code = generateOtp();
        while (usedOtps.has(code)) {
          code = generateOtp();
        }
        usedOtps.add(code);
        waiterOtps[w.id] = code;
      });
    const fallbackOtp = generateOtp();

    const newOrder: Order = {
      id: `ORD-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      tableId: table.id,
      tableName: table.name,
      items: items.map((i) => ({ ...i, itemStatus: 'queued' })),
      status: 'awaiting_otp',
      orderOtp: Object.values(waiterOtps)[0] ?? fallbackOtp,
      waiterOtps,
      subtotal,
      taxAmount,
      cgstAmount,
      sgstAmount,
      tipAmount: 0,
      totalAmount,
      createdAt: now,
      updatedAt: now,
      estimatedPrepMins: maxPrep,
    };

    this.commit((prev) => {
      const prevSession: TableSession = prev.sessions[tableId] ?? {
        tableId: table.id,
        tableName: table.name,
        otpVerified: false,
        assignedWaiterId: table.assignedWaiterId,
        assignedWaiterName: table.assignedWaiterName,
        activeOrderIds: [],
        startedAt: now,
        lastActivityAt: now,
      };
      return {
        ...prev,
        orders: [newOrder, ...prev.orders],
        sessions: {
          ...prev.sessions,
          [tableId]: {
            ...prevSession,
            activeOrderIds: [...prevSession.activeOrderIds, newOrder.id],
            lastActivityAt: now,
          },
        },
      };
    });

    return { ok: true, order: newOrder };
  }

  confirmOrderWithOtp(
    orderId: string,
    enteredOtp: string,
    explicitWaiter?: WaiterProfile
  ): { ok: boolean; error?: string } {
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!order) {
      return { ok: false, error: 'Order not found.' };
    }
    if (order.status !== 'awaiting_otp') {
      return { ok: false, error: 'This order is already confirmed.' };
    }

    const code = enteredOtp.trim();
    const matchedEntry = Object.entries(order.waiterOtps ?? {}).find(
      ([, otp]) => otp === code
    );
    const matchedWaiter = matchedEntry
      ? this.state.waiters.find((w) => w.id === matchedEntry[0])
      : undefined;

    const isValid =
      Boolean(matchedEntry) ||
      (Boolean(order.orderOtp) && code === order.orderOtp);

    if (!isValid) {
      return {
        ok: false,
        error: 'Invalid OTP. Please ask your server for the 4-digit code.',
      };
    }

    const now = Date.now();
    const existingTable = this.state.tables.find((t) => t.id === order.tableId);
    const resolvedWaiter = explicitWaiter ?? matchedWaiter;
    const waiterId =
      resolvedWaiter?.id ?? order.waiterId ?? existingTable?.assignedWaiterId;
    const waiterName =
      resolvedWaiter?.name ??
      order.waiterName ??
      existingTable?.assignedWaiterName;

    this.commit((prev) => ({
      ...prev,
      tables: prev.tables.map((t) =>
        t.id === order.tableId && waiterId
          ? {
              ...t,
              assignedWaiterId: waiterId,
              assignedWaiterName: waiterName,
            }
          : t
      ),
      sessions: {
        ...prev.sessions,
        [order.tableId]: {
          ...(prev.sessions[order.tableId] ?? {
            tableId: order.tableId,
            tableName: order.tableName,
            activeOrderIds: [order.id],
            startedAt: now,
          }),
          otpVerified: true,
          assignedWaiterId:
            waiterId ?? prev.sessions[order.tableId]?.assignedWaiterId,
          assignedWaiterName:
            waiterName ?? prev.sessions[order.tableId]?.assignedWaiterName,
          lastActivityAt: now,
        },
      },
      orders: prev.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'otp_verified',
              orderOtp: undefined,
              waiterOtps: undefined,
              verifiedAt: now,
              updatedAt: now,
              waiterId,
              waiterName,
            }
          : o
      ),
    }));

    return { ok: true };
  }

  confirmOrderByWaiter(
    orderId: string,
    waiter: WaiterProfile
  ): { ok: boolean; error?: string } {
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!order) return { ok: false, error: 'Order not found.' };
    if (order.status !== 'awaiting_otp') {
      return { ok: false, error: 'Order is already confirmed.' };
    }
    const waiterCode = order.waiterOtps?.[waiter.id] ?? order.orderOtp ?? '';
    return this.confirmOrderWithOtp(orderId, waiterCode, waiter);
  }

  placeCaptainOrder(
    tableId: string,
    items: OrderItem[],
    captain: WaiterProfile
  ): { ok: boolean; error?: string; order?: Order } {
    const table = this.state.tables.find((t) => t.id === tableId);
    if (!table) return { ok: false, error: 'Table not found.' };
    if (items.length === 0) return { ok: false, error: 'Add at least 1 dish.' };

    const subtotal = items.reduce(
      (sum, item) =>
        sum +
        (item.unitPrice +
          item.addons.reduce((aSum, a) => aSum + a.price, 0)) *
          item.quantity,
      0
    );
    const cgstAmount = Number(
      ((subtotal * (this.state.settings.cgstPercent ?? 2.5)) / 100).toFixed(2)
    );
    const sgstAmount = Number(
      ((subtotal * (this.state.settings.sgstPercent ?? 2.5)) / 100).toFixed(2)
    );
    const taxAmount = Math.round(cgstAmount + sgstAmount);
    const totalAmount = subtotal + taxAmount;
    const maxPrep = items.reduce((max, item) => {
      const menu = this.state.menuItems.find((m) => m.id === item.menuItemId);
      return Math.max(max, menu?.prepTimeMins ?? 12);
    }, 10);

    const now = Date.now();

    const newOrder: Order = {
      id: `ORD-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      tableId: table.id,
      tableName: table.name,
      items: items.map((i) => ({ ...i, itemStatus: 'queued' })),
      status: 'otp_verified',
      subtotal,
      taxAmount,
      cgstAmount,
      sgstAmount,
      tipAmount: 0,
      totalAmount,
      createdAt: now,
      updatedAt: now,
      verifiedAt: now,
      waiterId: captain.id,
      waiterName: captain.name,
      estimatedPrepMins: maxPrep,
    };

    this.commit((prev) => {
      const prevSession: TableSession = prev.sessions[tableId] ?? {
        tableId: table.id,
        tableName: table.name,
        otpVerified: true,
        assignedWaiterId: captain.id,
        assignedWaiterName: captain.name,
        activeOrderIds: [],
        startedAt: now,
        lastActivityAt: now,
      };
      return {
        ...prev,
        tables: prev.tables.map((t) =>
          t.id === tableId
            ? {
                ...t,
                assignedWaiterId: t.assignedWaiterId ?? captain.id,
                assignedWaiterName: t.assignedWaiterName ?? captain.name,
              }
            : t
        ),
        orders: [newOrder, ...prev.orders],
        sessions: {
          ...prev.sessions,
          [tableId]: {
            ...prevSession,
            otpVerified: true,
            assignedWaiterId: prevSession.assignedWaiterId ?? captain.id,
            assignedWaiterName: prevSession.assignedWaiterName ?? captain.name,
            activeOrderIds: [...prevSession.activeOrderIds, newOrder.id],
            lastActivityAt: now,
          },
        },
      };
    });

    return { ok: true, order: newOrder };
  }

  approveRepeatOrder(orderId: string, captain: WaiterProfile) {
    const now = Date.now();
    this.commit((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId && o.status === 'awaiting_otp'
          ? {
              ...o,
              status: 'otp_verified',
              orderOtp: undefined,
              waiterOtps: undefined,
              verifiedAt: now,
              updatedAt: now,
              waiterId: captain.id,
              waiterName: captain.name,
            }
          : o
      ),
    }));
  }

  sendOrderToKitchen(orderId: string) {
    const now = Date.now();
    this.commit((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId && o.status === 'otp_verified'
          ? {
              ...o,
              status: 'in_kitchen',
              sentToKitchenAt: now,
              orderedAtKitchenAt: now,
              updatedAt: now,
              items: o.items.map((item) => ({
                ...item,
                itemStatus:
                  item.itemStatus === 'ready' || item.itemStatus === 'served'
                    ? item.itemStatus
                    : 'cooking',
              })),
            }
          : o
      ),
    }));
  }

  toggleOrderItemReady(orderId: string, orderItemId: string) {
    const now = Date.now();
    this.commit((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== orderId) return o;
        const nextItems = o.items.map((item) => {
          if (item.id !== orderItemId || item.itemStatus === 'served') {
            return item;
          }
          const nextItemStatus: 'cooking' | 'ready' =
            item.itemStatus === 'ready' ? 'cooking' : 'ready';
          return { ...item, itemStatus: nextItemStatus };
        });
        const anyReady = nextItems.some((i) => i.itemStatus === 'ready');
        const allServed = nextItems.every((i) => i.itemStatus === 'served');
        const nextStatus: Order['status'] = allServed
          ? 'served'
          : anyReady
          ? 'ready_to_serve'
          : 'in_kitchen';
        return {
          ...o,
          items: nextItems,
          status: nextStatus,
          updatedAt: now,
        };
      }),
    }));
  }

  deliverReadyItems(orderId: string) {
    const now = Date.now();
    this.commit((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== orderId) return o;
        const nextItems = o.items.map((item) =>
          item.itemStatus === 'ready'
            ? { ...item, itemStatus: 'served' as const }
            : item
        );
        const allServed = nextItems.every((i) => i.itemStatus === 'served');
        return {
          ...o,
          items: nextItems,
          status: allServed ? 'served' : 'in_kitchen',
          servedAt: allServed ? now : o.servedAt,
          updatedAt: now,
        };
      }),
    }));
  }

  markAllKitchenItemsDone(orderId: string, counterFilter?: string) {
    const now = Date.now();
    this.commit((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== orderId) return o;
        const nextItems = o.items.map((item) => {
          if (item.itemStatus === 'served') return item;
          if (
            counterFilter &&
            (item.kitchenCounter ?? 'main_kitchen') !== counterFilter
          ) {
            return item;
          }
          return { ...item, itemStatus: 'ready' as const };
        });
        const anyReady = nextItems.some((i) => i.itemStatus === 'ready');
        return {
          ...o,
          items: nextItems,
          status: anyReady ? 'ready_to_serve' : o.status,
          updatedAt: now,
        };
      }),
    }));
  }

  markOrderItemServed(orderId: string, orderItemId: string) {
    const now = Date.now();
    this.commit((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== orderId) return o;
        const nextItems = o.items.map((item) =>
          item.id === orderItemId
            ? { ...item, itemStatus: 'served' as const }
            : item
        );
        const allServed = nextItems.every((i) => i.itemStatus === 'served');
        return {
          ...o,
          items: nextItems,
          status: allServed ? 'served' : o.status,
          servedAt: allServed ? now : o.servedAt,
          updatedAt: now,
        };
      }),
    }));
  }

  voidOrderItem(
    orderId: string,
    orderItemId: string,
    reason: VoidReason,
    actorName: string
  ) {
    const now = Date.now();
    this.commit((prev) => {
      const targetOrder = prev.orders.find((o) => o.id === orderId);
      const targetItem = targetOrder?.items.find((i) => i.id === orderItemId);
      if (!targetOrder || !targetItem) return prev;

      const itemAmount =
        (targetItem.unitPrice +
          targetItem.addons.reduce((a, b) => a + b.price, 0)) *
        targetItem.quantity;

      const logEntry: VoidLogEntry = {
        id: `VOID-${now.toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        orderId: targetOrder.id,
        tableId: targetOrder.tableId,
        tableName: targetOrder.tableName,
        itemName: targetItem.name,
        quantity: targetItem.quantity,
        amount: itemAmount,
        reason,
        actorName,
        createdAt: now,
      };

      const remainingItems = targetOrder.items.filter(
        (i) => i.id !== orderItemId
      );
      const nextSubtotal = remainingItems.reduce(
        (sum, item) =>
          sum +
          (item.unitPrice + item.addons.reduce((a, b) => a + b.price, 0)) *
            item.quantity,
        0
      );
      const cgstAmount = Number(
        ((nextSubtotal * (prev.settings.cgstPercent ?? 2.5)) / 100).toFixed(2)
      );
      const sgstAmount = Number(
        ((nextSubtotal * (prev.settings.sgstPercent ?? 2.5)) / 100).toFixed(2)
      );
      const taxAmount = Math.round(cgstAmount + sgstAmount);

      return {
        ...prev,
        voidLogs: [logEntry, ...(prev.voidLogs ?? [])],
        orders: prev.orders.map((o) => {
          if (o.id !== orderId) return o;
          if (remainingItems.length === 0) {
            return {
              ...o,
              items: [],
              status: 'cancelled',
              subtotal: 0,
              taxAmount: 0,
              cgstAmount: 0,
              sgstAmount: 0,
              totalAmount: 0,
              updatedAt: now,
            };
          }
          return {
            ...o,
            items: remainingItems,
            subtotal: nextSubtotal,
            taxAmount,
            cgstAmount,
            sgstAmount,
            totalAmount: nextSubtotal + taxAmount + o.tipAmount,
            updatedAt: now,
          };
        }),
      };
    });
  }

  verifyAndSettleBill(tableId: string, paymentMethod: PaymentMethod = 'Cash at Counter') {
    const now = Date.now();
    this.commit((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.tableId === tableId && o.status !== 'cancelled'
          ? {
              ...o,
              status: 'paid',
              paymentMethod: o.paymentMethod ?? paymentMethod,
              settledByCashier: true,
              settledAt: now,
              paidAt: o.paidAt ?? now,
              updatedAt: now,
            }
          : o
      ),
    }));
  }

  payTableBill(
    tableId: string,
    paymentMethod: PaymentMethod,
    tipAmount: number,
    splitCount: number,
    rating?: number,
    reviewNote?: string
  ) {
    const now = Date.now();
    this.commit((prev) => ({
      ...prev,
      orders: prev.orders.map((order) => {
        if (
          order.tableId === tableId &&
          order.status !== 'paid' &&
          order.status !== 'cancelled'
        ) {
          return {
            ...order,
            status: 'paid',
            paymentMethod,
            tipAmount: Math.round(tipAmount),
            totalAmount: order.subtotal + order.taxAmount + Math.round(tipAmount),
            splitCount,
            rating,
            reviewNote,
            paidAt: now,
            updatedAt: now,
          };
        }
        return order;
      }),
    }));
  }

  // --- Waiter Actions ---
  markOrderedAtKitchen(orderId: string, waiter: WaiterProfile) {
    const now = Date.now();
    this.commit((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'in_kitchen',
              orderedAtKitchenAt: now,
              updatedAt: now,
              waiterId: o.waiterId ?? waiter.id,
              waiterName: o.waiterName ?? waiter.name,
            }
          : o
      ),
    }));
  }

  requestBillFromManager(tableId: string) {
    const now = Date.now();
    this.commit((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.tableId === tableId && o.status === 'served'
          ? {
              ...o,
              status: 'bill_requested',
              billRequestedAt: now,
              updatedAt: now,
            }
          : o
      ),
    }));
  }

  printBillForTable(tableId: string) {
    const now = Date.now();
    this.commit((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.tableId === tableId &&
        (o.status === 'bill_requested' || o.status === 'served')
          ? {
              ...o,
              status: 'bill_printed',
              billPrintedAt: now,
              updatedAt: now,
            }
          : o
      ),
    }));
  }

  markBillDeliveredToCustomer(tableId: string) {
    const now = Date.now();
    this.commit((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.tableId === tableId && o.status === 'bill_printed'
          ? {
              ...o,
              status: 'bill_presented',
              billPresentedAt: now,
              updatedAt: now,
            }
          : o
      ),
    }));
  }

  markOrderServed(orderId: string): { ok: boolean; error?: string } {
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!order) return { ok: false, error: 'Order not found.' };
    const unservedCount = order.items.filter(
      (i) => i.itemStatus !== 'served'
    ).length;
    if (unservedCount > 0) {
      return {
        ok: false,
        error: `Still ${unservedCount} item(s) not served yet — wait for kitchen to finish and serve all items first.`,
      };
    }

    const now = Date.now();
    this.commit((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'served',
              servedAt: now,
              updatedAt: now,
            }
          : o
      ),
    }));
    return { ok: true };
  }

  transferTable(tableId: string, targetWaiterId: string) {
    const target = this.state.waiters.find((w) => w.id === targetWaiterId);
    if (!target) return;
    const now = Date.now();
    this.commit((prev) => ({
      ...prev,
      tables: prev.tables.map((t) =>
        t.id === tableId
          ? { ...t, assignedWaiterId: target.id, assignedWaiterName: target.name }
          : t
      ),
      sessions: prev.sessions[tableId]
        ? {
            ...prev.sessions,
            [tableId]: {
              ...prev.sessions[tableId],
              assignedWaiterId: target.id,
              assignedWaiterName: target.name,
              lastActivityAt: now,
            },
          }
        : prev.sessions,
      orders: prev.orders.map((o) =>
        o.tableId === tableId && o.status !== 'paid' && o.status !== 'cancelled'
          ? {
              ...o,
              waiterId: target.id,
              waiterName: target.name,
              updatedAt: now,
            }
          : o
      ),
    }));
  }

  settleAndCloseTable(tableId: string) {
    const table = this.state.tables.find((t) => t.id === tableId);
    const assignedWaiterId = table?.assignedWaiterId;

    this.commit((prev) => {
      const nextSessions = { ...prev.sessions };
      delete nextSessions[tableId];

      return {
        ...prev,
        tables: prev.tables.map((t) =>
          t.id === tableId
            ? {
                ...t,
                assignedWaiterId: undefined,
                assignedWaiterName: undefined,
              }
            : t
        ),
        sessions: nextSessions,
        waiters: prev.waiters.map((w) =>
          w.id === assignedWaiterId
            ? { ...w, tablesHandledToday: w.tablesHandledToday + 1 }
            : w
        ),
      };
    });
  }

  // --- Admin Actions ---
  toggleItemStock(itemId: string) {
    this.commit((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((m) =>
        m.id === itemId ? { ...m, inStock: !m.inStock } : m
      ),
    }));
  }

  upsertMenuItem(item: MenuItem) {
    this.commit((prev) => {
      const exists = prev.menuItems.some((m) => m.id === item.id);
      return {
        ...prev,
        menuItems: exists
          ? prev.menuItems.map((m) => (m.id === item.id ? item : m))
          : [...prev.menuItems, item],
      };
    });
  }

  deleteMenuItem(itemId: string) {
    this.commit((prev) => ({
      ...prev,
      menuItems: prev.menuItems.filter((m) => m.id !== itemId),
    }));
  }

  upsertCategory(category: MenuCategory) {
    this.commit((prev) => {
      const exists = prev.categories.some((c) => c.id === category.id);
      return {
        ...prev,
        categories: exists
          ? prev.categories.map((c) => (c.id === category.id ? category : c))
          : [...prev.categories, category],
      };
    });
  }

  deleteCategory(categoryId: string) {
    this.commit((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== categoryId),
    }));
  }

  addTable(name: string, seats: number, zone: string, hasLamp: boolean) {
    const id = `T${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const newTable: TableConfig = {
      id,
      name,
      seats,
      zone,
      hasLamp,
    };
    this.commit((prev) => ({
      ...prev,
      tables: [...prev.tables, newTable],
    }));
    return newTable;
  }

  updateTable(table: TableConfig) {
    this.commit((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => (t.id === table.id ? table : t)),
    }));
  }

  removeTable(tableId: string) {
    this.commit((prev) => {
      const nextSessions = { ...prev.sessions };
      delete nextSessions[tableId];
      return {
        ...prev,
        tables: prev.tables.filter((t) => t.id !== tableId),
        sessions: nextSessions,
      };
    });
  }

  updateSettings(partial: Partial<CafeSettings>) {
    this.commit((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  }

  upsertWaiter(waiter: WaiterProfile) {
    this.commit((prev) => {
      const exists = prev.waiters.some((w) => w.id === waiter.id);
      return {
        ...prev,
        waiters: exists
          ? prev.waiters.map((w) => (w.id === waiter.id ? waiter : w))
          : [...prev.waiters, waiter],
      };
    });
  }

  deleteWaiter(waiterId: string) {
    this.commit((prev) => ({
      ...prev,
      waiters: prev.waiters.filter((w) => w.id !== waiterId),
    }));
  }

  resetDemoData() {
    this.commit(() => ({
      ...INITIAL_RESTAURANT_STATE,
      lastUpdated: Date.now(),
    }));
  }
}

export const restaurantStore = new RestaurantStoreEngine();

export function useRestaurantStore() {
  const [state, setState] = useState<RestaurantState>(() =>
    restaurantStore.getState()
  );

  useEffect(() => {
    setState(restaurantStore.getState());
    return restaurantStore.subscribe(setState);
  }, []);

  const placeOrder = useCallback(
    (tableId: string, items: OrderItem[]) =>
      restaurantStore.placeOrder(tableId, items),
    []
  );

  const confirmOrderWithOtp = useCallback(
    (orderId: string, otp: string) =>
      restaurantStore.confirmOrderWithOtp(orderId, otp),
    []
  );

  const payTableBill = useCallback(
    (
      tableId: string,
      paymentMethod: PaymentMethod,
      tipAmount: number,
      splitCount: number,
      rating?: number,
      reviewNote?: string
    ) =>
      restaurantStore.payTableBill(
        tableId,
        paymentMethod,
        tipAmount,
        splitCount,
        rating,
        reviewNote
      ),
    []
  );

  return {
    state,
    store: restaurantStore,
    placeOrder,
    confirmOrderWithOtp,
    payTableBill,
  };
}
