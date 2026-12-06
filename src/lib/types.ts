export type OrderStatus =
  | 'awaiting_otp'
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'paid'
  | 'cancelled';

export type DietaryTag =
  | 'Veg'
  | 'Non-Veg'
  | 'Bestseller'
  | 'Chef Special'
  | 'Jain'
  | 'Spicy';

export type PortionSize = 'Half' | 'Full';
export type SpiceLevel = 'Mild' | 'Medium' | 'Spicy';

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
  isVeg: boolean;
  imageUrl: string;
  tags: DietaryTag[];
  inStock: boolean;
  prepTimeMins: number;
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
}

export interface Order {
  id: string;
  tableId: string;
  tableName: string;
  items: OrderItem[];
  status: OrderStatus;
  subtotal: number;
  taxAmount: number;
  tipAmount: number;
  totalAmount: number;
  createdAt: number;
  updatedAt: number;
  verifiedAt?: number;
  orderedAtKitchenAt?: number;
  servedAt?: number;
  paidAt?: number;
  waiterId?: string;
  waiterName?: string;
  orderOtp?: string;
  verifyingWaiterId?: string;
  verifyingWaiterName?: string;
  paymentMethod?: PaymentMethod;
  splitCount?: number;
  rating?: number;
  reviewNote?: string;
  estimatedPrepMins: number;
}

export type TableState =
  | 'available'
  | 'needs_otp'
  | 'active';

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
  currencySymbol: string;
}

export interface RestaurantState {
  settings: CafeSettings;
  categories: MenuCategory[];
  menuItems: MenuItem[];
  tables: TableConfig[];
  sessions: Record<string, TableSession>;
  orders: Order[];
  waiters: WaiterProfile[];
  lastUpdated: number;
}
