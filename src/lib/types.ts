export type OrderStatus =
  | 'awaiting_otp'
  | 'otp_verified'
  | 'in_kitchen'
  | 'ready_to_serve'
  | 'served'
  | 'bill_requested'
  | 'bill_printed'
  | 'bill_presented'
  | 'paid'
  | 'cancelled';

export type DietaryTag =
  | 'Veg'
  | 'Non-Veg'
  | 'Bestseller'
  | 'Chef Special'
  | 'Jain'
  | 'Spicy';

export type PortionSize = 'Qtr' | 'Half' | 'Full' | 'Regular';
export type SpiceLevel = 'Mild' | 'Medium' | 'Spicy';

export interface PortionPrices {
  qtr?: number;
  half?: number;
  full?: number;
}

export type KitchenCounter =
  | 'tandoor_grill'
  | 'main_kitchen'
  | 'chinese'
  | 'beverages_desserts';

export const KITCHEN_COUNTER_LABELS: Record<KitchenCounter, string> = {
  tandoor_grill: 'Tandoor & Grill',
  main_kitchen: 'Main Kitchen / Biryani',
  chinese: 'Chinese',
  beverages_desserts: 'Beverages & Desserts',
};

export type KitchenDispatchMode = 'auto_counter' | 'waiter_walkup';

export type VoidReason =
  | 'Customer Changed Mind'
  | 'Out of Stock'
  | 'Wrong Entry';

export interface VoidLogEntry {
  id: string;
  orderId: string;
  tableId: string;
  tableName: string;
  itemName: string;
  quantity: number;
  amount: number;
  reason: VoidReason;
  actorName: string;
  createdAt: number;
}

export interface AddonOption {
  id: string;
  name: string;
  price: number;
}

export interface MenuCategory {
  id: string;
  name: string;
  sortOrder: number;
  icon?: string;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  halfPrice?: number;
  portionPrices?: PortionPrices;
  isSeasonal?: boolean;
  isVeg: boolean;
  imageUrl: string;
  tags: DietaryTag[];
  inStock: boolean;
  prepTimeMins: number;
  kitchenCounter: KitchenCounter;
  supportsHalfPortion?: boolean;
  supportsSpiceLevel?: boolean;
  addons?: AddonOption[];
}

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  portion: PortionSize;
  spiceLevel: SpiceLevel;
  addons: AddonOption[];
  specialNotes?: string;
  isVeg: boolean;
  categoryName?: string;
  kitchenCounter: KitchenCounter;
  itemStatus?: 'queued' | 'cooking' | 'ready' | 'served';
}

export interface Order {
  id: string;
  tableId: string;
  tableName: string;
  items: OrderItem[];
  status: OrderStatus;
  subtotal: number;
  taxAmount: number;
  cgstAmount?: number;
  sgstAmount?: number;
  tipAmount: number;
  totalAmount: number;
  createdAt: number;
  updatedAt: number;
  verifiedAt?: number;
  sentToKitchenAt?: number;
  orderedAtKitchenAt?: number;
  servedAt?: number;
  billRequestedAt?: number;
  billPrintedAt?: number;
  billPresentedAt?: number;
  paidAt?: number;
  settledByCashier?: boolean;
  settledAt?: number;
  waiterId?: string;
  waiterName?: string;
  orderOtp?: string;
  waiterOtps?: Record<string, string>;
  paymentMethod?: PaymentMethod;
  splitCount?: number;
  rating?: number;
  reviewNote?: string;
  estimatedPrepMins: number;
}

export type TableState = 'available' | 'needs_otp' | 'active';

export interface TableConfig {
  id: string;
  name: string;
  seats: number;
  zone: string;
  hasLamp: boolean;
  assignedWaiterId?: string;
  assignedWaiterName?: string;
}

export interface TableSession {
  tableId: string;
  tableName: string;
  otpVerified: boolean;
  assignedWaiterId?: string;
  assignedWaiterName?: string;
  activeOrderIds: string[];
  startedAt: number;
  lastActivityAt: number;
  guestCount?: number;
}

export interface WaiterProfile {
  id: string;
  name: string;
  role: string;
  active: boolean;
  tablesHandledToday: number;
}

export type PaymentMethod = 'UPI' | 'Card' | 'Cash at Counter';

export interface CafeSettings {
  restaurantName: string;
  tagline: string;
  logoUrl?: string;
  wifiSsid: string;
  wifiPassword: string;
  gstPercent: number;
  cgstPercent: number;
  sgstPercent: number;
  kitchenDispatchMode: KitchenDispatchMode;
  currencySymbol: string;
}

export interface RestaurantState {
  settings: CafeSettings;
  categories: MenuCategory[];
  menuItems: MenuItem[];
  tables: TableConfig[];
  sessions: Record<string, TableSession>;
  orders: Order[];
  voidLogs: VoidLogEntry[];
  waiters: WaiterProfile[];
  lastUpdated: number;
}
