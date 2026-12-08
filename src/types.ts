export type UnitType = 'kg' | 'pcs' | 'L' | 'g' | 'ml';

export type UserRole = 'admin' | 'manager' | 'cashier' | 'kitchen' | 'waiter' | 'rider';

export type ActiveTab =
  | 'pos'
  | 'kitchen'
  | 'tables'
  | 'orders'
  | 'inventory'
  | 'recipes'
  | 'suppliers'
  | 'wastage'
  | 'accounts'
  | 'analytics'
  | 'qr'
  | 'business'
  | 'riders'
  | 'settings';

export type AppMode = 'pos' | 'storefront' | 'rider';

export interface Ingredient {
  id: string;
  name: string;
  unit: UnitType;
  currentStock: number;
  minLevel: number;
  unitCost: number;
  supplierId?: string;
}

export interface RecipeItem {
  ingredientId: string;
  amount: number;
}

export interface MenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  wholesalePrice?: number;
  imageEmoji: string;
  imageUrl?: string;
  unconfirmedPrice?: boolean;
  recipe: RecipeItem[];
}

export interface OrderItem {
  id: string;
  itemId: string;
  name: string;
  category: string;
  price: number;
  cost: number;
  quantity: number;
  imageEmoji: string;
  imageUrl?: string;
  notes?: string;
}

export type OrderType = 'Dine In' | 'Takeaway' | 'Delivery';

export type PaymentMethod =
  | 'Cash'
  | 'bKash'
  | 'Nagad'
  | 'Card'
  | 'Due'
  | 'Cash on Delivery'
  | 'Bangla QR / bKash'
  | 'Nagad Prepaid';

export type OrderStatus =
  | 'pending_receive'
  | 'preparing'
  | 'ready'
  | 'ready_for_rider'
  | 'assigned_to_rider'
  | 'out_for_delivery'
  | 'delivered'
  | 'settled_locked'
  | 'completed'
  | 'voided'
  | 'cancelled'
  | 'merged';

export type KitchenState =
  | 'waiting_receive'
  | 'ringing'
  | 'accepted'
  | 'cooking'
  | 'done'
  | 'voided';

export interface Order {
  id: string;
  ticketNo?: string;
  orderNumber: number;
  timestamp: number;
  dateStr?: string;
  branchName?: string;
  source?: 'pos' | 'storefront';
  items: OrderItem[];
  orderType: OrderType;
  paymentMethod: PaymentMethod;
  subtotal: number;
  discount: number;
  discountType: 'fixed' | 'percent';
  tax: number;
  deliveryCharge?: number;
  grandTotal: number;
  total?: number;
  totalCost: number;
  netProfit: number;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  notes?: string;
  promoCode?: string;
  senderPhone?: string;
  trxId?: string;
  tableNumber?: string;
  cashReceived?: number;
  cashChange?: number;
  status: OrderStatus;
  kitchenState?: KitchenState;
  isSettled?: boolean;
  settledAt?: number;
  settledDateStr?: string;
  paidAmount?: number;
  settledPaidAmount?: number;
  dueAmount?: number;
  initialDueAmount?: number;
  adjustmentNote?: string;
  settlementApprovedBy?: string;
  settlementApprovedByUid?: string;
  settlementApprovedByEmail?: string;
  settlementApprovedByName?: string;
  settlementApprovedAt?: number;
  settlementApprovalId?: string;
  settlementStaffUid?: string;
  settlementExtraDiscount?: number;
  settlementApprovalReason?: string;
  voidReason?: string;
  voidedBy?: string;
  voidedByUid?: string;
  voidedByRole?: string;
  voidApprovedBy?: string;
  voidApprovedByUid?: string;
  voidApprovedByEmail?: string;
  voidApprovalId?: string;
  voidedAt?: number;
  stockRestored?: boolean;
  mergedInto?: string;
  riderId?: string;
  riderName?: string;
  riderAssignedAt?: number;
  pickedUpAt?: number;
  deliveredAt?: number;
  cashierRole: UserRole;
  cashierName?: string;
  cashierEmail?: string;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  address: string;
  dueAmount: number;
  itemsSupplied: string;
}

export interface WastageRecord {
  id: string;
  timestamp: number;
  itemName: string;
  quantity: number;
  unit: string;
  costValue: number;
  reason: string;
  recordedBy: string;
}

export type ExpenseCategory =
  | 'Rent'
  | 'Utility'
  | 'Salary'
  | 'Market'
  | 'Maintenance'
  | 'Other'
  | 'Raw Material / Bazar'
  | 'Charcoal & Gas'
  | 'Packaging'
  | 'Staff / Utility'
  | 'Interior & Asset (CAPEX)';

export interface ExpenseRecord {
  id: string;
  timestamp: number;
  dateStr?: string;
  branchName?: string;
  category: ExpenseCategory;
  amount: number;
  note: string;
  recordedBy: string;
}

export interface CustomerDueRecord {
  id: string;
  orderId?: string;
  branchName?: string;
  customerName: string;
  phone: string;
  totalDue: number;
  paidAmount: number;
  lastOrderDate: number;
  dateStr?: string;
  lastPaymentAt?: number;
  paymentMethod?: string;
  status: 'Unpaid' | 'Partial' | 'Paid';
}

export interface DueCollectionReceipt {
  id: string;
  dueLedgerId: string;
  orderId: string;
  ticketNo: string;
  customerName: string;
  customerPhone: string;
  branchName: string;
  amount: number;
  paymentMethod: string;
  dateStr: string;
  createdAt: number;
  collectedAt?: number;
  collectedByUid?: string;
  collectedByName: string;
  collectedByRole: string;
}

export interface RiderProfile {
  id: string;
  name: string;
  phone: string;
  pin: string;
  vehicle: string;
  branchName?: string;
  active: boolean;
}

export interface RiderHandover {
  id: string;
  riderId: string;
  riderName: string;
  branchName: string;
  amount: number;
  status: 'pending' | 'received';
  createdAt: number;
  confirmedAt?: number;
  dateStr: string;
}

export interface VipLoyaltyRecord {
  phone: string;
  name: string;
  visits: number;
  claimedRewards: number;
  lastVisitAt: number;
}

export interface CustomerSession {
  uid?: string;
  name: string;
  phone: string;
  email?: string;
  provider: 'google' | 'WhatsApp' | 'Telegram' | 'SMS';
  createdAt: number;
}

export interface CouponOffer {
  id: string;
  code: string;
  type: 'percent' | 'flat';
  value: number;
  minimum: number;
  from: string;
  until: string;
  status: 'Active' | 'Inactive';
  createdAt: number;
}

export interface BazarPurchaseRecord {
  id: string;
  date: string;
  item: string;
  qty: number;
  unit: string;
  unitPrice: number;
  total: number;
  supplier: string;
  status: 'Paid' | 'Due' | 'Partial';
  invoice: string;
  note: string;
  branchName: string;
  createdAt: number;
  createdBy: string;
}

export interface CustomerProfile {
  id: string;
  name: string;
  phone: string;
  email?: string;
  createdAt: number;
  lastOrderAt?: number;
  orderCount: number;
  totalSpent: number;
}

export interface EmployeeRecord {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  phone: string;
  designation: string;
  department: string;
  role: UserRole;
  nidNumber: string;
  dob: string;
  joiningDate: string;
  salary: number;
  branch: string;
  emergencyContact: string;
  bloodGroup: string;
  photoDataUrl?: string;
  active: boolean;
  createdAt: number;
}

export type AttendanceStatus = 'present' | 'late' | 'half_day' | 'leave' | 'absent';

export interface StaffAttendanceRecord {
  id: string;
  date: string;
  month: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  branch: string;
  status: AttendanceStatus;
  checkIn?: string;
  checkOut?: string;
  overtimeHours: number;
  note?: string;
  markedBy: string;
  updatedAt: number;
}

export interface SalaryPayrollRecord {
  id: string;
  month: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  designation: string;
  branch: string;
  baseSalary: number;
  workingDaysInMonth: number;
  presentDays: number;
  lateDays: number;
  halfDays: number;
  leaveDays: number;
  absentDays: number;
  overtimeHours: number;
  overtimePay: number;
  bonus: number;
  advanceOrDeduction: number;
  absenceDeduction: number;
  netPayable: number;
  status: 'Pending' | 'Paid';
  paidAt?: number;
  paidBy?: string;
  paymentMethod?: 'Cash' | 'bKash' | 'Nagad' | 'Bank';
}

export interface ActivityLog {
  id: string;
  timestamp: number;
  userName: string;
  role: string;
  action: string;
  details: string;
  category?: string;
  actorUid?: string;
  actorEmail?: string;
  branch?: string;
  targetType?: string;
  targetId?: string;
  ticketNumber?: string;
  changedFields?: string[];
  source?: 'client' | 'failed-login-client';
}

export interface CentralActivityLog {
  actorUid: string;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  branch: string;
  category: string;
  action: string;
  description: string;
  targetType: string;
  targetId: string;
  ticketNumber: string;
  changedFields: string[];
  timestamp: number;
  source: 'client' | 'failed-login-client';
}

export interface CloudStaffProfile {
  uid: string;
  name: string;
  email: string;
  role: string;
  branch: string;
  active: boolean;
  employeeId?: string;
  phone?: string;
  updatedAt?: number;
}

export interface AssignedUser {
  id: string;
  firebaseUid?: string;
  name: string;
  email: string;
  role: UserRole;
  pin: string;
  branch?: string;
  active?: boolean;
  avatarColor?: string;
}

export interface AppSettings {
  adminPin: string;
  managerPin: string;
  cashierPin: string;
  restaurantName: string;
  restaurantSubtitle: string;
  tagline?: string;
  ownerEmail: string;
  assignedUsers: AssignedUser[];
  activeUserId?: string;
  restaurantPhone: string;
  banglaQrPhone?: string;
  whatsappPhone?: string;
  restaurantEmail?: string;
  restaurantAddress: string;
  facebookUrl?: string;
  mapsUrl?: string;
  gasUrl?: string;
  branches?: string[];
  activeBranch?: string;
  deliveryFee?: number;
  vatRegNo?: string;
  taxRatePercent: number;
  currencySymbol: string;
  language: 'bn' | 'en';
  darkMode: boolean;
  autoDriveSync: boolean;
  openingCashDrawer: number;
  dailyOpenings?: Record<string, number>;
  lastBackupTimestamp?: number;
  posVisualMode?: 'photo' | 'icon';
  soundEnabled?: boolean;
}

export interface AppBackupData {
  version: string;
  appName: string;
  timestamp: number;
  ownerEmail?: string;
  data: {
    menuItems: MenuItem[];
    ingredients: Ingredient[];
    orders: Order[];
    suppliers?: Supplier[];
    wastage?: WastageRecord[];
    expenses?: ExpenseRecord[];
    customerDues?: CustomerDueRecord[];
    dueCollections?: DueCollectionReceipt[];
    riders?: RiderProfile[];
    handovers?: RiderHandover[];
    loyaltyMap?: Record<string, VipLoyaltyRecord>;
    purchases?: BazarPurchaseRecord[];
    coupons?: CouponOffer[];
    customers?: CustomerProfile[];
    employees?: EmployeeRecord[];
    attendanceRecords?: StaffAttendanceRecord[];
    payrollRecords?: SalaryPayrollRecord[];
    activityLogs?: ActivityLog[];
    settings?: Partial<AppSettings>;
  };
}
