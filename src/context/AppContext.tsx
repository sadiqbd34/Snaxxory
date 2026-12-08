import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  INITIAL_INGREDIENTS,
  INITIAL_MENU_ITEMS,
  INITIAL_SETTINGS,
  INITIAL_SUPPLIERS,
  INITIAL_WASTAGE,
  INITIAL_EXPENSES,
  INITIAL_CUSTOMER_DUES,
  INITIAL_ACTIVITY_LOGS,
  INITIAL_RIDERS,
  INITIAL_COUPONS
} from '../initialData';
import {
  ActiveTab,
  ActivityLog,
  AppBackupData,
  AppMode,
  AppSettings,
  AssignedUser,
  BazarPurchaseRecord,
  CloudStaffProfile,
  CouponOffer,
  CustomerDueRecord,
  CustomerProfile,
  CustomerSession,
  DueCollectionReceipt,
  EmployeeRecord,
  ExpenseRecord,
  Ingredient,
  MenuItem,
  Order,
  OrderItem,
  OrderStatus,
  OrderType,
  PaymentMethod,
  RiderHandover,
  RiderProfile,
  SalaryPayrollRecord,
  StaffAttendanceRecord,
  AttendanceStatus,
  Supplier,
  UserRole,
  VipLoyaltyRecord,
  WastageRecord
} from '../types';
import {
  calculateRecipeCost,
  deductStockForOrder,
  restoreStockForOrder,
  playTone,
  formatCurrency,
  getTodayStr,
  getTicketDisplayNumber,
  isOrderSettled,
  isOrderVoided
} from '../utils/calculations';
import { getProductImageFile } from '../utils/imageMapping';
import { auth } from '../firebase';
import {
  commitDueCollectionBatch,
  createCloudOrder,
  ensureFirebaseSessionForGuest,
  fetchAllAdminCollectionsForBackup,
  fetchStaffProfileByUid,
  isAdminRole,
  isCashHandlingRole,
  lookupSingleCouponInCloud,
  normalizeCloudRole,
  persistPrivateDoc,
  persistPublicDoc,
  removePrivateDoc,
  removePublicDoc,
  sendStaffResetEmail,
  signInCustomerWithGoogle,
  signInStaffWithEmail,
  signInStaffWithGoogle,
  signOutFirebase,
  subscribeAdminActivityLogs,
  subscribeAdminPrivateCollection,
  subscribeDueCollectionsCloud,
  subscribePublicCollection,
  syncCustomerSelfProfile,
  testLiveCloudWrite,
  updateCloudOrder,
  upsertStaffProfile,
  verifyAdminCredentialsAndCreateApproval,
  writeCloudActivityLog
} from '../services/firebaseSync';

interface StorefrontOrderInput {
  orderType: OrderType;
  tableNumber?: string;
  paymentMethod: PaymentMethod;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  notes?: string;
  promoCode?: string;
  senderPhone?: string;
  trxId?: string;
  items: OrderItem[];
}

interface AppContextType {
  menuItems: MenuItem[];
  ingredients: Ingredient[];
  orders: Order[];
  suppliers: Supplier[];
  wastage: WastageRecord[];
  expenses: ExpenseRecord[];
  customerDues: CustomerDueRecord[];
  dueCollections: DueCollectionReceipt[];
  riders: RiderProfile[];
  handovers: RiderHandover[];
  loyaltyMap: Record<string, VipLoyaltyRecord>;
  purchases: BazarPurchaseRecord[];
  coupons: CouponOffer[];
  customers: CustomerProfile[];
  employees: EmployeeRecord[];
  attendanceRecords: StaffAttendanceRecord[];
  payrollRecords: SalaryPayrollRecord[];
  storefrontCustomer: CustomerSession | null;
  activityLogs: ActivityLog[];
  settings: AppSettings;
  currentRole: UserRole;
  activeUser: AssignedUser;
  isLocked: boolean;
  appMode: AppMode;
  activeTab: ActiveTab;
  selectedPosTable: string;
  cart: OrderItem[];
  cartSubtotal: number;
  cartTotalCost: number;
  isSyncing: boolean;
  toastMessage: string | null;
  lowStockCount: number;

  // Firebase Auth & RBAC Cloud Sync State
  firebaseUser: User | null;
  authReady: boolean;
  cloudStaffProfile: CloudStaffProfile | null;
  cloudStaffList: CloudStaffProfile[];
  cloudAuthError: string | null;
  isCloudConnected: boolean;

  // Global notifications & mode
  showToast: (msg: string) => void;
  setAppMode: (mode: AppMode) => void;
  setActiveTab: (tab: ActiveTab) => void;
  setSelectedPosTable: (table: string) => void;
  setCurrentRole: (role: UserRole) => void;
  setIsLocked: (locked: boolean) => void;
  unlockWithPin: (pin: string) => { success: boolean; user?: AssignedUser; error?: string };
  verifyAdminPin: (pin: string) => { success: boolean; approver?: AssignedUser; error?: string };
  switchUser: (userId: string, pin: string) => { success: boolean; error?: string };

  // Firebase Cloud Auth & Sync Actions
  signInCloudWithGoogle: () => Promise<{ success: boolean; error?: string }>;
  signInCloudStaffWithEmail: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  sendStaffPasswordReset: (email: string) => Promise<{ success: boolean; error?: string }>;
  signOutCloud: () => Promise<void>;
  signInCustomerGoogle: () => Promise<{ success: boolean; error?: string }>;
  testCloudSync: () => Promise<{ ok: boolean; message: string }>;
  seedInitialCatalogToCloud: () => Promise<{ success: boolean; message: string }>;
  saveCloudStaffMember: (profile: Omit<CloudStaffProfile, 'updatedAt'>) => Promise<{ success: boolean; error?: string }>;
  deleteCloudStaffMember: (uid: string) => Promise<{ success: boolean; error?: string }>;
  lookupCouponAsync: (code: string, subtotal: number) => Promise<{ valid: boolean; coupon?: CouponOffer; discountAmount: number; message: string }>;
  downloadCloudAdminBackup: () => Promise<{ success: boolean; filename?: string; error?: string }>;

  // User Management & Personalization
  addAssignedUser: (user: Omit<AssignedUser, 'id'>) => void;
  updateAssignedUser: (user: AssignedUser) => void;
  deleteAssignedUser: (id: string) => void;

  // Cart Actions (POS)
  addToCart: (item: MenuItem, isWholesale?: boolean) => void;
  removeFromCart: (itemId: string) => void;
  updateCartQuantity: (itemId: string, delta: number) => void;
  setCartQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;

  // Checkout, Tables, Settlement & Voiding
  getActiveTableOrder: (tableName: string) => Order | undefined;
  processOrder: (details: {
    orderType: OrderType;
    paymentMethod: PaymentMethod;
    discount: number;
    discountType: 'fixed' | 'percent';
    customerName?: string;
    customerPhone?: string;
    tableNumber?: string;
    cashReceived?: number;
    sendToKitchenOnly?: boolean;
    notes?: string;
  }) => { success: boolean; order?: Order; error?: string; merged?: boolean };
  submitStorefrontOrder: (details: StorefrontOrderInput) => { success: boolean; order?: Order; error?: string };
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  transferOrMergeTableOrder: (orderId: string, targetTable: string) => { success: boolean; message: string };
  settleOrder: (params: {
    orderId: string;
    extraDiscount: number;
    adjustmentNote?: string;
    givenAmount: number;
    paymentMethod: PaymentMethod;
    markDue: boolean;
    dueCustomerName?: string;
    dueCustomerPhone?: string;
    adminPin?: string;
    adminEmail?: string;
    adminPassword?: string;
  }) => Promise<{ success: boolean; order?: Order; error?: string }>;
  voidOrder: (params: {
    orderId: string;
    reason: string;
    adminPin?: string;
    adminEmail?: string;
    adminPassword?: string;
  }) => Promise<{ success: boolean; error?: string }>;

  // KDS Actions
  receiveOnlineOrder: (orderId: string) => void;
  kitchenAcceptOrder: (orderId: string) => void;
  kitchenStartCookingOrder: (orderId: string) => void;
  kitchenMarkReady: (orderId: string) => void;

  // Storefront VIP & Session
  setStorefrontCustomer: (session: CustomerSession | null) => void;
  claimVipReward: (phone: string) => { success: boolean; message: string };
  validateCoupon: (code: string, subtotal: number) => { valid: boolean; coupon?: CouponOffer; discountAmount: number; message: string };

  // Riders & Cash Handovers
  addRider: (rider: Omit<RiderProfile, 'id'>) => void;
  deleteRider: (id: string) => void;
  assignRiderToOrder: (orderId: string, riderId: string) => void;
  riderPickUpOrder: (orderId: string) => void;
  riderCompleteDelivery: (orderId: string) => void;
  submitRiderHandover: (riderId: string, amount: number) => { success: boolean; error?: string };
  confirmRiderHandover: (handoverId: string) => void;

  // Business Modules
  addPurchase: (purchase: Omit<BazarPurchaseRecord, 'id' | 'total' | 'createdAt' | 'createdBy' | 'branchName'>) => void;
  addCoupon: (coupon: Omit<CouponOffer, 'id' | 'createdAt'>) => { success: boolean; error?: string };
  toggleCouponStatus: (id: string) => void;
  addEmployee: (emp: Omit<EmployeeRecord, 'id' | 'employeeId' | 'createdAt' | 'active'> & { pin?: string }) => EmployeeRecord;
  updateEmployee: (emp: EmployeeRecord) => void;
  toggleEmployeeActive: (id: string) => void;
  markStaffAttendance: (params: {
    employeeId: string;
    date: string;
    status: AttendanceStatus;
    checkIn?: string;
    checkOut?: string;
    overtimeHours?: number;
    note?: string;
  }) => void;
  markAllStaffPresent: (date: string) => void;
  recordSalaryPayment: (record: SalaryPayrollRecord, alsoRecordExpense: boolean) => void;
  importAssignedUsersToHr: () => number;

  // Inventory Management
  restockIngredient: (id: string, addedStock: number, newUnitCost?: number) => void;
  updateIngredient: (ingredient: Ingredient) => void;
  addIngredient: (ingredient: Omit<Ingredient, 'id'>) => void;
  deleteIngredient: (id: string) => void;

  // Menu & Recipes
  updateMenuItem: (item: MenuItem) => void;
  addMenuItem: (item: Omit<MenuItem, 'id'>) => void;
  deleteMenuItem: (id: string) => void;

  // Supplier Management
  addSupplier: (supplier: Omit<Supplier, 'id'>) => void;
  updateSupplier: (supplier: Supplier) => void;
  deleteSupplier: (id: string) => void;

  // Wastage Tracking
  addWastage: (record: Omit<WastageRecord, 'id' | 'timestamp' | 'recordedBy'>) => void;
  deleteWastage: (id: string) => void;

  // Expense Management & Cash Drawer
  addExpense: (record: Omit<ExpenseRecord, 'id' | 'timestamp' | 'recordedBy'>) => void;
  deleteExpense: (id: string) => void;
  setDailyOpeningCash: (dateStr: string, amount: number) => void;

  // Customer Due Management
  addCustomerDue: (record: Omit<CustomerDueRecord, 'id' | 'lastOrderDate' | 'status'>) => void;
  payCustomerDue: (id: string, amount: number, method?: string) => void;

  // Activity Logging
  logActivity: (action: string, details: string, category?: string) => void;

  // Settings, Backup & Safe Operational Reset
  updateSettings: (newSettings: Partial<AppSettings>) => void;
  toggleDarkMode: () => void;
  resetToFactoryDefaults: () => void;
  resetOperationalTestData: (confirmationText: string, adminPin: string) => { success: boolean; error?: string };
  getBackupJson: () => string;
  restoreFromBackupJson: (jsonString: string) => { success: boolean; message: string };
  exportToGoogleDrive: () => { success: boolean; filename: string };
}

const STORAGE_KEYS = {
  MENU: 'snaxxory_menu_items_v4',
  INGREDIENTS: 'snaxxory_ingredients_v4',
  ORDERS: 'snaxxory_orders_v4',
  SUPPLIERS: 'snaxxory_suppliers_v4',
  WASTAGE: 'snaxxory_wastage_v4',
  EXPENSES: 'snaxxory_expenses_v4',
  CUSTOMER_DUES: 'snaxxory_customer_dues_v4',
  DUE_COLLECTIONS: 'snaxxory_due_collections_v5',
  RIDERS: 'snaxxory_riders_v5',
  HANDOVERS: 'snaxxory_handovers_v5',
  LOYALTY: 'snaxxory_loyalty_v5',
  PURCHASES: 'snaxxory_purchases_v5',
  COUPONS: 'snaxxory_coupons_v5',
  CUSTOMERS: 'snaxxory_customers_v5',
  EMPLOYEES: 'snaxxory_employees_v5',
  ATTENDANCE: 'snaxxory_attendance_v5',
  PAYROLL: 'snaxxory_payroll_v5',
  STOREFRONT_CUST: 'snaxxory_storefront_customer_v5',
  ACTIVITY_LOGS: 'snaxxory_activity_logs_v4',
  SETTINGS: 'snaxxory_settings_v4'
};

const AppContext = createContext<AppContextType | null>(null);

const syncChannel = typeof window !== 'undefined' && 'BroadcastChannel' in window
  ? new BroadcastChannel('snaxxory_pos_sync_v4')
  : null;

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [menuItems, setMenuItems] = useState<MenuItem[]>(() => {
    try {
      const mappedInitial = INITIAL_MENU_ITEMS.map(i => ({
        ...i,
        imageUrl: getProductImageFile(i.id)
      }));

      const saved = localStorage.getItem(STORAGE_KEYS.MENU);
      if (saved) {
        const parsed = JSON.parse(saved) as MenuItem[];
        const parsedMap = new Map(parsed.map(i => [i.id, i]));
        mappedInitial.forEach(item => {
          if (!parsedMap.has(item.id)) {
            parsedMap.set(item.id, item);
          } else {
            const existing = parsedMap.get(item.id)!;
            if (!existing.imageUrl || existing.imageUrl.startsWith('/images/') || existing.imageUrl.includes('IMG-20261109') || existing.imageUrl.includes('file_00000000') || existing.imageUrl.includes('/products/product_')) {
              existing.imageUrl = item.imageUrl;
            }
          }
        });
        return Array.from(parsedMap.values());
      }
      return mappedInitial;
    } catch {
      return INITIAL_MENU_ITEMS.map(i => ({ ...i, imageUrl: getProductImageFile(i.id) }));
    }
  });

  const [ingredients, setIngredients] = useState<Ingredient[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.INGREDIENTS);
      if (saved) {
        const parsed = JSON.parse(saved) as Ingredient[];
        const parsedMap = new Map(parsed.map(i => [i.id, i]));
        INITIAL_INGREDIENTS.forEach(item => {
          if (!parsedMap.has(item.id)) parsedMap.set(item.id, item);
        });
        return Array.from(parsedMap.values());
      }
      return INITIAL_INGREDIENTS;
    } catch {
      return INITIAL_INGREDIENTS;
    }
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ORDERS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [suppliers, setSuppliers] = useState<Supplier[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SUPPLIERS);
      return saved ? JSON.parse(saved) : INITIAL_SUPPLIERS;
    } catch {
      return INITIAL_SUPPLIERS;
    }
  });

  const [wastage, setWastage] = useState<WastageRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.WASTAGE);
      return saved ? JSON.parse(saved) : INITIAL_WASTAGE;
    } catch {
      return INITIAL_WASTAGE;
    }
  });

  const [expenses, setExpenses] = useState<ExpenseRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.EXPENSES);
      return saved ? JSON.parse(saved) : INITIAL_EXPENSES;
    } catch {
      return INITIAL_EXPENSES;
    }
  });

  const [customerDues, setCustomerDues] = useState<CustomerDueRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CUSTOMER_DUES);
      return saved ? JSON.parse(saved) : INITIAL_CUSTOMER_DUES;
    } catch {
      return INITIAL_CUSTOMER_DUES;
    }
  });

  const [dueCollections, setDueCollections] = useState<DueCollectionReceipt[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DUE_COLLECTIONS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [riders, setRiders] = useState<RiderProfile[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.RIDERS);
      return saved ? JSON.parse(saved) : INITIAL_RIDERS;
    } catch {
      return INITIAL_RIDERS;
    }
  });

  const [handovers, setHandovers] = useState<RiderHandover[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.HANDOVERS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [loyaltyMap, setLoyaltyMap] = useState<Record<string, VipLoyaltyRecord>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LOYALTY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [purchases, setPurchases] = useState<BazarPurchaseRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PURCHASES);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [coupons, setCoupons] = useState<CouponOffer[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.COUPONS);
      return saved ? JSON.parse(saved) : INITIAL_COUPONS;
    } catch {
      return INITIAL_COUPONS;
    }
  });

  const [customers, setCustomers] = useState<CustomerProfile[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CUSTOMERS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [employees, setEmployees] = useState<EmployeeRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.EMPLOYEES);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [attendanceRecords, setAttendanceRecords] = useState<StaffAttendanceRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ATTENDANCE);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [payrollRecords, setPayrollRecords] = useState<SalaryPayrollRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PAYROLL);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [storefrontCustomer, setStorefrontCustomerState] = useState<CustomerSession | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.STOREFRONT_CUST);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ACTIVITY_LOGS);
      return saved ? JSON.parse(saved) : INITIAL_ACTIVITY_LOGS;
    } catch {
      return INITIAL_ACTIVITY_LOGS;
    }
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...INITIAL_SETTINGS,
          ...parsed,
          assignedUsers: parsed.assignedUsers && parsed.assignedUsers.length > 0
            ? parsed.assignedUsers
            : INITIAL_SETTINGS.assignedUsers
        };
      }
      return INITIAL_SETTINGS;
    } catch {
      return INITIAL_SETTINGS;
    }
  });

  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [appMode, setAppMode] = useState<AppMode>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const modeParam = params.get('mode');
      if (modeParam === 'pos') return 'pos';
      if (modeParam === 'rider') return 'rider';
    }
    return 'storefront';
  });
  const [activeTab, setActiveTab] = useState<ActiveTab>('pos');
  const [selectedPosTable, setSelectedPosTable] = useState<string>('Table 01');
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Firebase Auth & RBAC Cloud Sync State
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [cloudStaffProfile, setCloudStaffProfile] = useState<CloudStaffProfile | null>(null);
  const [cloudStaffList, setCloudStaffList] = useState<CloudStaffProfile[]>([]);
  const [cloudAuthError, setCloudAuthError] = useState<string | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const isCloudConnected = Boolean(firebaseUser && !firebaseUser.isAnonymous && cloudStaffProfile?.active);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(prev => (prev === msg ? null : prev));
    }, 3600);
  }, []);

  const activeUser = settings.assignedUsers.find(u => u.id === settings.activeUserId) || settings.assignedUsers[0];
  const currentRole = activeUser.role;

  // Sync verified cloud staff role into active POS user when a non-anonymous staff profile resolves
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async user => {
      setFirebaseUser(user);
      if (user && !user.isAnonymous) {
        try {
          const profile = await fetchStaffProfileByUid(user.uid);
          if (profile && profile.active && normalizeCloudRole(profile.role)) {
            setCloudStaffProfile(profile);
            setCloudAuthError(null);
            const normalized = normalizeCloudRole(profile.role)!;
            const currentSettings = settingsRef.current;
            const matchedLocal =
              currentSettings.assignedUsers.find(u => u.firebaseUid === user.uid) ||
              currentSettings.assignedUsers.find(
                u => u.email.toLowerCase() === (profile.email || user.email || '').toLowerCase()
              ) ||
              currentSettings.assignedUsers.find(u => u.role === normalized);
            if (matchedLocal && matchedLocal.id !== currentSettings.activeUserId) {
              setSettings(prev => ({ ...prev, activeUserId: matchedLocal.id }));
            }
          } else {
            setCloudStaffProfile(null);
          }
        } catch (err) {
          setCloudStaffProfile(null);
          setCloudAuthError(err instanceof Error ? err.message : 'Staff profile lookup failed');
        }
      } else {
        setCloudStaffProfile(null);
        setCloudAuthError(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Automatically enable anonymous Firebase session for Storefront customers so orders & menu sync
  useEffect(() => {
    if (authReady && !firebaseUser && appMode === 'storefront') {
      void ensureFirebaseSessionForGuest();
    }
  }, [authReady, firebaseUser, appMode]);

  // Scoped Public Firestore Listeners (gated on authReady && firebaseUser)
  useEffect(() => {
    if (!authReady || !firebaseUser) return;

    const unsubs: Array<() => void> = [];

    unsubs.push(
      subscribePublicCollection<MenuItem>('menu', items => {
        if (items.length > 0) {
          setMenuItems(
            items.map(it => ({
              ...it,
              imageUrl: it.imageUrl && !it.imageUrl.startsWith('/images/') ? it.imageUrl : getProductImageFile(it.id)
            }))
          );
        }
      })
    );

    unsubs.push(
      subscribePublicCollection<Ingredient>('ingredients', items => {
        if (items.length > 0) setIngredients(items);
      })
    );

    unsubs.push(
      subscribePublicCollection<Order>(
        'orders',
        items => {
          if (items.length > 0) {
            const sorted = [...items].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
            setOrders(sorted);
          }
        },
        300
      )
    );

    unsubs.push(
      subscribePublicCollection<ExpenseRecord>('expenses', items => {
        if (items.length > 0) {
          setExpenses([...items].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)));
        }
      })
    );

    unsubs.push(
      subscribePublicCollection<WastageRecord>('wastage', items => {
        if (items.length > 0) {
          setWastage([...items].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)));
        }
      })
    );

    unsubs.push(
      subscribePublicCollection<RiderProfile>('riders', items => {
        if (items.length > 0) setRiders(items);
      })
    );

    unsubs.push(
      subscribePublicCollection<RiderHandover>('handovers', items => {
        if (items.length > 0) {
          setHandovers([...items].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
        }
      })
    );

    unsubs.push(
      subscribePublicCollection<CustomerDueRecord>('dueLedger', items => {
        if (items.length > 0) {
          setCustomerDues([...items].sort((a, b) => (b.lastOrderDate || 0) - (a.lastOrderDate || 0)));
        }
      })
    );

    unsubs.push(
      subscribePublicCollection<VipLoyaltyRecord & { id?: string }>('loyalty', items => {
        if (items.length > 0) {
          const map: Record<string, VipLoyaltyRecord> = {};
          items.forEach(rec => {
            const key = rec.phone || rec.id;
            if (key) {
              map[key] = {
                phone: key,
                name: rec.name,
                visits: rec.visits || 0,
                claimedRewards: rec.claimedRewards || 0,
                lastVisitAt: rec.lastVisitAt || Date.now()
              };
            }
          });
          setLoyaltyMap(map);
        }
      })
    );

    return () => {
      unsubs.forEach(fn => fn());
    };
  }, [authReady, firebaseUser]);

  // Cash-handling staff & Admin only listener for dueCollections (enforced by firestore.rules)
  useEffect(() => {
    if (!authReady || !firebaseUser || firebaseUser.isAnonymous || !isCashHandlingRole(cloudStaffProfile?.role)) {
      return;
    }
    return subscribeDueCollectionsCloud(items => {
      setDueCollections(items);
    });
  }, [authReady, firebaseUser, cloudStaffProfile?.role]);

  // Admin-only listeners for private collections (enforced by firestore.rules)
  useEffect(() => {
    if (!authReady || !firebaseUser || firebaseUser.isAnonymous || !isAdminRole(cloudStaffProfile?.role)) {
      setCloudStaffList([]);
      return;
    }

    const unsubs: Array<() => void> = [
      subscribeAdminActivityLogs(logs => setActivityLogs(logs)),
      subscribeAdminPrivateCollection<BazarPurchaseRecord>('purchases', items => {
        setPurchases([...items].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
      }),
      subscribeAdminPrivateCollection<CouponOffer>('coupons', items => {
        if (items.length > 0) setCoupons(items);
      }),
      subscribeAdminPrivateCollection<CustomerProfile>('customers', items => {
        setCustomers(items);
      }),
      subscribeAdminPrivateCollection<EmployeeRecord>('employees', items => {
        setEmployees([...items].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
      }),
      subscribeAdminPrivateCollection<StaffAttendanceRecord>('attendance', items => {
        setAttendanceRecords([...items].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)));
      }),
      subscribeAdminPrivateCollection<SalaryPayrollRecord>('payroll', items => {
        setPayrollRecords([...items].sort((a, b) => (b.paidAt || 0) - (a.paidAt || 0)));
      }),
      subscribeAdminPrivateCollection<Supplier>('suppliers', items => {
        if (items.length > 0) setSuppliers(items);
      }),
      subscribeAdminPrivateCollection<CloudStaffProfile>('staff', items => {
        setCloudStaffList(items);
      })
    ];

    return () => {
      unsubs.forEach(fn => fn());
    };
  }, [authReady, firebaseUser, cloudStaffProfile?.role]);

  useEffect(() => {
    if (currentRole === 'rider' && appMode === 'pos') {
      setAppMode('rider');
    } else if (currentRole === 'kitchen' && !['kitchen', 'orders'].includes(activeTab)) {
      setActiveTab('kitchen');
    } else if (currentRole === 'cashier' && !['pos', 'orders', 'tables', 'kitchen', 'inventory'].includes(activeTab)) {
      setActiveTab('pos');
    }
  }, [currentRole, activeTab, appMode]);

  const broadcastSync = useCallback((type: string, payload: unknown) => {
    if (syncChannel) {
      syncChannel.postMessage({ type, payload, timestamp: Date.now() });
    }
  }, []);

  const pushToGas = useCallback((type: string, payload: unknown) => {
    if (!settings.gasUrl) return;
    try {
      fetch(settings.gasUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, payload, branch: settings.activeBranch })
      }).catch(() => {});
    } catch {
      // ignore webhook error offline
    }
  }, [settings.gasUrl, settings.activeBranch]);

  const logActivity = useCallback((action: string, details: string, category: string = 'POS') => {
    const newLog: ActivityLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      userName: cloudStaffProfile?.name || activeUser.name,
      role: cloudStaffProfile?.role || activeUser.role,
      action,
      details,
      category
    };
    setActivityLogs(prev => [newLog, ...prev.slice(0, 200)]);

    if (auth.currentUser) {
      void writeCloudActivityLog({
        action,
        description: details,
        category,
        actorName: cloudStaffProfile?.name || activeUser.name,
        actorEmail: firebaseUser?.email || activeUser.email || '',
        actorRole: cloudStaffProfile?.role || activeUser.role,
        branch: cloudStaffProfile?.branch || settings.activeBranch || 'Rupnagar Mirpur Main'
      });
    }
  }, [activeUser, cloudStaffProfile, firebaseUser?.email, settings.activeBranch]);

  useEffect(() => {
    if (!syncChannel) return;

    const handleMessage = (event: MessageEvent) => {
      const { type, payload } = event.data || {};
      setIsSyncing(true);
      setTimeout(() => setIsSyncing(false), 800);

      if (type === 'order' && payload) {
        const incoming = payload as Order;
        setOrders(prev => {
          const exists = prev.some(o => o.id === incoming.id);
          if (exists) return prev.map(o => (o.id === incoming.id ? incoming : o));
          playTone('bell');
          return [incoming, ...prev];
        });
      } else if (type === 'orders_list' && payload) {
        setOrders(payload as Order[]);
      } else if (type === 'inventory' && payload) {
        setIngredients(payload as Ingredient[]);
      } else if (type === 'menu' && payload) {
        setMenuItems(payload as MenuItem[]);
      } else if (type === 'suppliers' && payload) {
        setSuppliers(payload as Supplier[]);
      } else if (type === 'wastage' && payload) {
        setWastage(payload as WastageRecord[]);
      } else if (type === 'expenses' && payload) {
        setExpenses(payload as ExpenseRecord[]);
      } else if (type === 'customer_dues' && payload) {
        setCustomerDues(payload as CustomerDueRecord[]);
      } else if (type === 'due_collections' && payload) {
        setDueCollections(payload as DueCollectionReceipt[]);
      } else if (type === 'riders' && payload) {
        setRiders(payload as RiderProfile[]);
      } else if (type === 'handovers' && payload) {
        setHandovers(payload as RiderHandover[]);
      } else if (type === 'loyalty' && payload) {
        setLoyaltyMap(payload as Record<string, VipLoyaltyRecord>);
      } else if (type === 'purchases' && payload) {
        setPurchases(payload as BazarPurchaseRecord[]);
      } else if (type === 'coupons' && payload) {
        setCoupons(payload as CouponOffer[]);
      } else if (type === 'customers' && payload) {
        setCustomers(payload as CustomerProfile[]);
      } else if (type === 'employees' && payload) {
        setEmployees(payload as EmployeeRecord[]);
      } else if (type === 'attendance' && payload) {
        setAttendanceRecords(payload as StaffAttendanceRecord[]);
      } else if (type === 'payroll' && payload) {
        setPayrollRecords(payload as SalaryPayrollRecord[]);
      } else if (type === 'settings' && payload) {
        setSettings(payload as AppSettings);
      }
    };

    syncChannel.addEventListener('message', handleMessage);
    return () => syncChannel.removeEventListener('message', handleMessage);
  }, []);

  useEffect(() => { localStorage.setItem(STORAGE_KEYS.MENU, JSON.stringify(menuItems)); }, [menuItems]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.INGREDIENTS, JSON.stringify(ingredients)); }, [ingredients]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders)); }, [orders]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(suppliers)); }, [suppliers]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.WASTAGE, JSON.stringify(wastage)); }, [wastage]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses)); }, [expenses]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.CUSTOMER_DUES, JSON.stringify(customerDues)); }, [customerDues]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.DUE_COLLECTIONS, JSON.stringify(dueCollections)); }, [dueCollections]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.RIDERS, JSON.stringify(riders)); }, [riders]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.HANDOVERS, JSON.stringify(handovers)); }, [handovers]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.LOYALTY, JSON.stringify(loyaltyMap)); }, [loyaltyMap]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.PURCHASES, JSON.stringify(purchases)); }, [purchases]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.COUPONS, JSON.stringify(coupons)); }, [coupons]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers)); }, [customers]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(employees)); }, [employees]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(attendanceRecords)); }, [attendanceRecords]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.PAYROLL, JSON.stringify(payrollRecords)); }, [payrollRecords]);
  useEffect(() => {
    if (storefrontCustomer) localStorage.setItem(STORAGE_KEYS.STOREFRONT_CUST, JSON.stringify(storefrontCustomer));
    else localStorage.removeItem(STORAGE_KEYS.STOREFRONT_CUST);
  }, [storefrontCustomer]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.ACTIVITY_LOGS, JSON.stringify(activityLogs)); }, [activityLogs]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    if (settings.darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings]);

  const cartSubtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const cartTotalCost = cart.reduce((acc, item) => acc + item.cost * item.quantity, 0);
  const lowStockCount = ingredients.filter(i => i.currentStock <= i.minLevel).length;

  const generateNextTicket = useCallback(() => {
    let maxSeq = 0;
    for (const o of orders) {
      const m = getTicketDisplayNumber(o).match(/^SNX-(\d+)$/i);
      if (m) maxSeq = Math.max(maxSeq, Number(m[1]) || 0);
      if (o.orderNumber > maxSeq && o.orderNumber < 1000) maxSeq = Math.max(maxSeq, o.orderNumber);
    }
    const next = maxSeq + 1;
    const ticketNo = `SNX-${String(next).padStart(4, '0')}`;
    return { nextNumber: next, ticketNo };
  }, [orders]);

  const getActiveTableOrder = useCallback((tableName: string): Order | undefined => {
    if (!tableName || !tableName.startsWith('Table')) return undefined;
    const activeBranch = settings.activeBranch || 'Rupnagar Mirpur Main';
    return orders.find(
      o =>
        o.tableNumber === tableName &&
        (o.branchName || activeBranch) === activeBranch &&
        !isOrderSettled(o) &&
        !isOrderVoided(o) &&
        o.status !== 'merged' &&
        o.status !== 'delivered'
    );
  }, [orders, settings.activeBranch]);

  const recordVipAndCustomer = useCallback((phone: string, name: string, totalSpentAdd: number, email?: string) => {
    const cleanPhone = phone.trim();
    if (!/^01[3-9]\d{8}$/.test(cleanPhone) && !cleanPhone.startsWith('+88')) return;
    const now = Date.now();
    setLoyaltyMap(prev => {
      const existing = prev[cleanPhone] || { phone: cleanPhone, name, visits: 0, claimedRewards: 0, lastVisitAt: now };
      const nextRec: VipLoyaltyRecord = {
        ...existing,
        name: name || existing.name,
        visits: existing.visits + 1,
        lastVisitAt: now
      };
      const updated = {
        ...prev,
        [cleanPhone]: nextRec
      };
      broadcastSync('loyalty', updated);
      if (auth.currentUser) {
        void persistPublicDoc('loyalty', cleanPhone, nextRec as unknown as Record<string, unknown>);
      }
      return updated;
    });

    setCustomers(prev => {
      const idx = prev.findIndex(c => c.phone === cleanPhone);
      let nextList: CustomerProfile[];
      let savedProfile: CustomerProfile;
      if (idx >= 0) {
        savedProfile = {
          ...prev[idx],
          name: name || prev[idx].name,
          email: email || prev[idx].email,
          lastOrderAt: now,
          orderCount: prev[idx].orderCount + 1,
          totalSpent: prev[idx].totalSpent + totalSpentAdd
        };
        nextList = prev.map((c, i) => (i === idx ? savedProfile : c));
      } else {
        savedProfile = {
          id: `cust_${now}`,
          name,
          phone: cleanPhone,
          email,
          createdAt: now,
          lastOrderAt: now,
          orderCount: 1,
          totalSpent: totalSpentAdd
        };
        nextList = [savedProfile, ...prev];
      }
      broadcastSync('customers', nextList);
      if (auth.currentUser && !auth.currentUser.isAnonymous && isAdminRole(cloudStaffProfile?.role)) {
        void persistPrivateDoc('customers', savedProfile.id, savedProfile as unknown as Record<string, unknown>);
      }
      return nextList;
    });
  }, [broadcastSync, cloudStaffProfile?.role]);

  const addToCart = (item: MenuItem, isWholesale?: boolean) => {
    const cost = calculateRecipeCost(item.recipe, ingredients);
    const itemPrice = isWholesale && item.wholesalePrice ? item.wholesalePrice : item.price;
    const nameSuffix = isWholesale ? ' (Wholesale)' : '';

    setCart(prev => {
      const existing = prev.find(p => p.itemId === item.id && p.price === itemPrice);
      if (existing) {
        return prev.map(p =>
          p.itemId === item.id && p.price === itemPrice ? { ...p, quantity: p.quantity + 1 } : p
        );
      }
      return [
        ...prev,
        {
          id: `cart_${Date.now()}_${item.id}`,
          itemId: item.id,
          name: item.name + nameSuffix,
          category: item.category,
          price: itemPrice,
          cost: cost,
          quantity: 1,
          imageEmoji: item.imageEmoji,
          imageUrl: item.imageUrl
        }
      ];
    });
  };

  const removeFromCart = (itemId: string) => {
    setCart(prev => prev.filter(p => p.itemId !== itemId));
  };

  const updateCartQuantity = (itemId: string, delta: number) => {
    setCart(prev =>
      prev
        .map(item => {
          if (item.itemId === itemId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as OrderItem[]
    );
  };

  const setCartQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
      return;
    }
    setCart(prev => prev.map(item => (item.itemId === itemId ? { ...item, quantity } : item)));
  };

  const clearCart = () => setCart([]);

  const processOrder: AppContextType['processOrder'] = (details) => {
    if (cart.length === 0) {
      return { success: false, error: 'কার্ট খালি!' };
    }

    const { updatedIngredients, insufficientIngredients } = deductStockForOrder(ingredients, cart, menuItems);
    if (insufficientIngredients.length > 0) {
      const names = insufficientIngredients
        .map(i => `${i.name} (প্রয়োজন: ${i.required} ${i.unit}, আছে: ${i.available} ${i.unit})`)
        .join(', ');
      return { success: false, error: `পর্যাপ্ত কাঁচামাল নেই: ${names}` };
    }

    const prevIngMap = new Map(ingredients.map(i => [i.id, i.currentStock]));
    setIngredients(updatedIngredients);
    broadcastSync('inventory', updatedIngredients);
    if (auth.currentUser) {
      updatedIngredients.forEach(ing => {
        if (prevIngMap.get(ing.id) !== ing.currentStock) {
          void persistPublicDoc('ingredients', ing.id, ing as unknown as Record<string, unknown>);
        }
      });
    }

    const subtotal = cartSubtotal;
    let discountAmount = 0;
    if (details.discountType === 'percent') {
      discountAmount = Math.round(subtotal * (details.discount / 100) * 100) / 100;
    } else {
      discountAmount = Math.min(subtotal, details.discount);
    }

    const discountedSubtotal = Math.max(0, subtotal - discountAmount);
    const tax = settings.taxRatePercent > 0
      ? Math.round(discountedSubtotal * (settings.taxRatePercent / 100) * 100) / 100
      : 0;
    const grandTotal = Math.round((discountedSubtotal + tax) * 100) / 100;
    const totalCost = cartTotalCost;
    const netProfit = Math.round((grandTotal - totalCost) * 100) / 100;
    const branchName = settings.activeBranch || 'Rupnagar Mirpur Main';
    const now = Date.now();
    const dateStr = getTodayStr(now);

    // Check if merging into an active Dine-In Table ticket
    if (details.orderType === 'Dine In' && details.tableNumber && details.tableNumber.startsWith('Table')) {
      const activeTableOrder = getActiveTableOrder(details.tableNumber);
      if (activeTableOrder) {
        const mergedItems = activeTableOrder.items.map(i => ({ ...i }));
        cart.forEach(ci => {
          const found = mergedItems.find(x => x.itemId === ci.itemId && x.price === ci.price);
          if (found) found.quantity += ci.quantity;
          else mergedItems.push({ ...ci });
        });

        const nextGrandTotal = activeTableOrder.grandTotal + grandTotal;
        const updatedOrder: Order = {
          ...activeTableOrder,
          items: mergedItems,
          subtotal: activeTableOrder.subtotal + subtotal,
          discount: activeTableOrder.discount + discountAmount,
          tax: activeTableOrder.tax + tax,
          grandTotal: nextGrandTotal,
          total: nextGrandTotal,
          totalCost: activeTableOrder.totalCost + totalCost,
          netProfit: activeTableOrder.netProfit + netProfit,
          notes: details.notes
            ? activeTableOrder.notes
              ? `${activeTableOrder.notes} | ${details.notes}`
              : details.notes
            : activeTableOrder.notes,
          status: 'preparing',
          kitchenState: 'ringing'
        };

        setOrders(prev => prev.map(o => (o.id === activeTableOrder.id ? updatedOrder : o)));
        broadcastSync('order', updatedOrder);
        pushToGas('orders', updatedOrder);
        if (auth.currentUser) {
          void updateCloudOrder(updatedOrder);
        }
        logActivity('Table Order Merged', `Added items to ${details.tableNumber} (${getTicketDisplayNumber(updatedOrder)})`, 'Table');
        clearCart();
        return { success: true, order: updatedOrder, merged: true };
      }
    }

    const { nextNumber, ticketNo } = generateNextTicket();
    const isSendToKitchen = Boolean(details.sendToKitchenOnly);
    const isDue = details.paymentMethod === 'Due';

    const newOrder: Order = {
      id: ticketNo,
      ticketNo,
      orderNumber: nextNumber,
      timestamp: now,
      dateStr,
      branchName,
      source: 'pos',
      items: [...cart],
      orderType: details.orderType,
      paymentMethod: details.paymentMethod,
      subtotal,
      discount: discountAmount,
      discountType: details.discountType,
      tax,
      deliveryCharge: 0,
      grandTotal,
      total: grandTotal,
      totalCost,
      netProfit,
      customerName: details.customerName || (details.tableNumber ? `${details.tableNumber} Guest` : 'Walk-in Guest'),
      customerPhone: details.customerPhone,
      tableNumber: details.tableNumber,
      notes: details.notes,
      cashReceived: details.cashReceived,
      cashChange: details.cashReceived ? Math.max(0, details.cashReceived - grandTotal) : undefined,
      status: isSendToKitchen ? 'preparing' : 'settled_locked',
      kitchenState: 'ringing',
      isSettled: !isSendToKitchen,
      settledAt: isSendToKitchen ? undefined : now,
      settledDateStr: isSendToKitchen ? undefined : dateStr,
      paidAmount: isSendToKitchen ? 0 : isDue ? 0 : grandTotal,
      settledPaidAmount: isSendToKitchen ? 0 : isDue ? 0 : grandTotal,
      dueAmount: isDue ? grandTotal : 0,
      initialDueAmount: isDue ? grandTotal : 0,
      cashierRole: activeUser.role,
      cashierName: cloudStaffProfile?.name || activeUser.name,
      cashierEmail: firebaseUser?.email || activeUser.email
    };

    if (!isSendToKitchen && isDue && details.customerName) {
      const existingDue = customerDues.find(d => d.customerName.toLowerCase() === details.customerName?.toLowerCase());
      if (existingDue) {
        const updatedDueRec: CustomerDueRecord = {
          ...existingDue,
          totalDue: existingDue.totalDue + grandTotal,
          status: 'Partial'
        };
        const updated = customerDues.map(d => (d.id === existingDue.id ? updatedDueRec : d));
        setCustomerDues(updated);
        broadcastSync('customer_dues', updated);
        if (auth.currentUser) {
          void persistPublicDoc('dueLedger', updatedDueRec.id, updatedDueRec as unknown as Record<string, unknown>);
        }
      } else {
        const newDue: CustomerDueRecord = {
          id: `due_${now}`,
          orderId: newOrder.id,
          branchName,
          customerName: details.customerName,
          phone: details.customerPhone || 'N/A',
          totalDue: grandTotal,
          paidAmount: 0,
          lastOrderDate: now,
          dateStr,
          status: 'Unpaid'
        };
        const updated = [newDue, ...customerDues];
        setCustomerDues(updated);
        broadcastSync('customer_dues', updated);
        if (auth.currentUser) {
          void persistPublicDoc('dueLedger', newDue.id, newDue as unknown as Record<string, unknown>);
        }
      }
    }

    if (details.customerPhone) {
      recordVipAndCustomer(details.customerPhone, details.customerName || 'Guest', grandTotal);
    }

    setOrders(prev => [newOrder, ...prev]);
    broadcastSync('order', newOrder);
    pushToGas('orders', newOrder);
    if (auth.currentUser) {
      void createCloudOrder(newOrder);
    }
    logActivity(
      'New Order',
      `Order ${ticketNo} (${formatCurrency(grandTotal, settings.currencySymbol)}) via ${isSendToKitchen ? 'Kitchen Queue' : details.paymentMethod}`,
      'POS'
    );
    clearCart();

    return { success: true, order: newOrder };
  };

  const validateCoupon = useCallback(
    (rawCode: string, subtotal: number) => {
      const code = rawCode.trim().toUpperCase();
      if (!code) return { valid: false, discountAmount: 0, message: 'Enter a promo code' };
      const today = getTodayStr();
      const found = coupons.find(c => c.code.toUpperCase() === code && c.status === 'Active');
      if (!found) {
        return { valid: false, discountAmount: 0, message: 'Invalid or inactive promo code' };
      }
      if (found.from && today < found.from) {
        return { valid: false, discountAmount: 0, message: `Valid starting ${found.from}` };
      }
      if (found.until && today > found.until) {
        return { valid: false, discountAmount: 0, message: 'Promo code has expired' };
      }
      if (found.minimum > 0 && subtotal < found.minimum) {
        return { valid: false, discountAmount: 0, message: `Minimum order ৳${found.minimum} required` };
      }
      const discountAmount =
        found.type === 'percent'
          ? Math.round((subtotal * found.value) / 100)
          : Math.min(subtotal, found.value);
      return {
        valid: true,
        coupon: found,
        discountAmount,
        message: `${found.code} applied (-৳${discountAmount})`
      };
    },
    [coupons]
  );

  const submitStorefrontOrder: AppContextType['submitStorefrontOrder'] = (details) => {
    if (!details.items.length) return { success: false, error: 'Your food tray is empty.' };
    if (!details.customerName.trim() || !/^01[3-9]\d{8}$/.test(details.customerPhone.trim())) {
      return { success: false, error: 'Enter Name & valid 11-digit BD mobile (01XXXXXXXXX).' };
    }
    if (details.orderType === 'Delivery' && !details.deliveryAddress.trim()) {
      return { success: false, error: 'Enter delivery address.' };
    }

    const isOnlinePay =
      details.paymentMethod.includes('bKash') ||
      details.paymentMethod.includes('Nagad') ||
      details.paymentMethod.includes('QR');

    if (
      isOnlinePay &&
      (!/^01[3-9]\d{8}$/.test((details.senderPhone || '').trim()) ||
        !/^[A-Z0-9]{6,}$/i.test((details.trxId || '').trim()))
    ) {
      return { success: false, error: 'Enter valid Sender Phone & 6+ char TrxID.' };
    }

    const { updatedIngredients, insufficientIngredients } = deductStockForOrder(ingredients, details.items, menuItems);
    if (insufficientIngredients.length > 0) {
      const names = insufficientIngredients.map(i => i.name).join(', ');
      return { success: false, error: `Insufficient stock for: ${names}` };
    }

    const prevIngMap = new Map(ingredients.map(i => [i.id, i.currentStock]));
    setIngredients(updatedIngredients);
    broadcastSync('inventory', updatedIngredients);

    const subtotal = details.items.reduce((s, i) => s + i.price * i.quantity, 0);
    const totalCost = details.items.reduce((s, i) => s + i.cost * i.quantity, 0);
    let discount = 0;
    if (details.promoCode) {
      const check = validateCoupon(details.promoCode, subtotal);
      if (check.valid) discount = check.discountAmount;
    }
    const taxable = Math.max(0, subtotal - discount);
    const vatRate = settings.taxRatePercent || 0;
    const tax = vatRate > 0 ? Math.round((taxable * vatRate) / 100) : 0;
    const deliveryCharge = details.orderType === 'Delivery' ? Number(settings.deliveryFee ?? 50) : 0;
    const grandTotal = taxable + tax + deliveryCharge;
    const netProfit = Math.round((grandTotal - totalCost) * 100) / 100;

    const now = Date.now();
    const dateStr = getTodayStr(now);
    const { nextNumber, ticketNo } = generateNextTicket();
    const isTable = details.orderType === 'Dine In' && Boolean(details.tableNumber);

    const newOrder: Order = {
      id: ticketNo,
      ticketNo,
      orderNumber: nextNumber,
      timestamp: now,
      dateStr,
      branchName: settings.activeBranch || 'Rupnagar Mirpur Main',
      source: 'storefront',
      items: details.items,
      orderType: details.orderType,
      tableNumber: details.tableNumber,
      paymentMethod: details.paymentMethod,
      senderPhone: isOnlinePay ? details.senderPhone?.trim() : undefined,
      trxId: isOnlinePay ? details.trxId?.trim().toUpperCase() : undefined,
      subtotal,
      discount,
      discountType: 'fixed',
      tax,
      deliveryCharge,
      grandTotal,
      total: grandTotal,
      totalCost,
      netProfit,
      customerName: details.customerName.trim(),
      customerPhone: details.customerPhone.trim(),
      deliveryAddress: details.orderType === 'Delivery' ? details.deliveryAddress.trim() : details.tableNumber || details.orderType,
      notes: details.notes?.trim(),
      promoCode: details.promoCode?.trim().toUpperCase(),
      status: isTable ? 'preparing' : 'pending_receive',
      kitchenState: isTable ? 'ringing' : 'waiting_receive',
      isSettled: false,
      paidAmount: 0,
      dueAmount: 0,
      cashierRole: 'cashier',
      cashierName: 'Online Storefront'
    };

    setOrders(prev => [newOrder, ...prev]);
    broadcastSync('order', newOrder);
    pushToGas('orders', newOrder);
    recordVipAndCustomer(
      details.customerPhone.trim(),
      details.customerName.trim(),
      grandTotal,
      storefrontCustomer?.email
    );

    void (async () => {
      const sessionUser = auth.currentUser || (await ensureFirebaseSessionForGuest());
      if (sessionUser) {
        await createCloudOrder(newOrder);
        updatedIngredients.forEach(ing => {
          if (prevIngMap.get(ing.id) !== ing.currentStock) {
            void persistPublicDoc('ingredients', ing.id, ing as unknown as Record<string, unknown>);
          }
        });
        if (storefrontCustomer?.uid && sessionUser.uid === storefrontCustomer.uid) {
          await syncCustomerSelfProfile({
            uid: sessionUser.uid,
            name: details.customerName.trim(),
            phone: details.customerPhone.trim(),
            email: storefrontCustomer.email || sessionUser.email || '',
            lastOrderAt: now,
            lastOrderId: newOrder.id,
            createdAt: storefrontCustomer.createdAt
          });
        }
      }
    })();

    logActivity('Storefront Order', `Online order ${ticketNo} (${details.orderType}) for ৳${grandTotal}`, 'Customer');
    playTone('bell');

    return { success: true, order: newOrder };
  };

  const updateOrderStatus = (orderId: string, status: OrderStatus) => {
    let targetOrder: Order | undefined;
    setOrders(prev => {
      const updated = prev.map(o => {
        if (o.id === orderId) {
          targetOrder = { ...o, status };
          return targetOrder;
        }
        return o;
      });
      broadcastSync('orders_list', updated);
      return updated;
    });
    if (targetOrder && auth.currentUser) {
      void updateCloudOrder(targetOrder);
    }
    logActivity('Update Order Status', `Order ${orderId} status changed to ${status}`, 'Kitchen');
  };

  const transferOrMergeTableOrder = (orderId: string, targetTable: string): { success: boolean; message: string } => {
    const source = orders.find(o => o.id === orderId);
    if (!source || isOrderSettled(source) || isOrderVoided(source) || ['merged', 'delivered'].includes(source.status)) {
      return { success: false, message: 'এই অর্ডারটি ট্রান্সফার করা সম্ভব নয়।' };
    }
    const existingTarget = getActiveTableOrder(targetTable);
    if (existingTarget) {
      const mergedItems = existingTarget.items.map(i => ({ ...i }));
      source.items.forEach(s => {
        const found = mergedItems.find(x => x.itemId === s.itemId && x.price === s.price);
        if (found) found.quantity += s.quantity;
        else mergedItems.push({ ...s });
      });

      const mergedTotal = existingTarget.grandTotal + source.grandTotal;
      const updatedTarget: Order = {
        ...existingTarget,
        items: mergedItems,
        subtotal: existingTarget.subtotal + source.subtotal,
        discount: existingTarget.discount + source.discount,
        tax: existingTarget.tax + source.tax,
        grandTotal: mergedTotal,
        total: mergedTotal,
        totalCost: existingTarget.totalCost + source.totalCost,
        netProfit: existingTarget.netProfit + source.netProfit
      };
      const updatedSource: Order = {
        ...source,
        status: 'merged',
        kitchenState: 'done',
        mergedInto: getTicketDisplayNumber(existingTarget)
      };

      const nextList = orders.map(o =>
        o.id === existingTarget.id ? updatedTarget : o.id === source.id ? updatedSource : o
      );
      setOrders(nextList);
      broadcastSync('orders_list', nextList);
      if (auth.currentUser) {
        void updateCloudOrder(updatedTarget);
        void updateCloudOrder(updatedSource);
      }
      logActivity('Table Merged', `Merged ${getTicketDisplayNumber(source)} into ${targetTable} (${getTicketDisplayNumber(existingTarget)})`, 'Table');
      return { success: true, message: `${targetTable} এ মার্জ করা হয়েছে!` };
    } else {
      const updatedSource: Order = {
        ...source,
        tableNumber: targetTable,
        customerName: source.customerName?.includes('Guest') ? `${targetTable} Guest` : source.customerName
      };
      const nextList = orders.map(o => (o.id === source.id ? updatedSource : o));
      setOrders(nextList);
      broadcastSync('orders_list', nextList);
      if (auth.currentUser) {
        void updateCloudOrder(updatedSource);
      }
      logActivity('Table Transfer', `Moved ${getTicketDisplayNumber(source)} to ${targetTable}`, 'Table');
      return { success: true, message: `${targetTable} এ স্থানান্তর করা হয়েছে!` };
    }
  };

  const verifyAdminPin = (pin: string) => {
    const trimmed = pin.trim();
    const adminUser = settings.assignedUsers.find(u => u.role === 'admin' && u.pin === trimmed);
    if (adminUser) return { success: true, approver: adminUser };
    if (trimmed === settings.adminPin) {
      const fallbackAdmin = settings.assignedUsers.find(u => u.role === 'admin') || activeUser;
      return { success: true, approver: fallbackAdmin };
    }
    return { success: false, error: 'ভুল অ্যাডমিন পিন! অনুগ্রহ করে সঠিক Admin PIN দিন।' };
  };

  const settleOrder: AppContextType['settleOrder'] = async (params) => {
    const order = orders.find(o => o.id === params.orderId);
    if (!order) return { success: false, error: 'অর্ডার পাওয়া যায়নি।' };
    if (isOrderSettled(order)) return { success: false, error: 'এই বিলটি ইতোমধ্যেই সেটেল ও লক করা হয়েছে!' };
    if (isOrderVoided(order)) return { success: false, error: 'বাতিল (Void) করা অর্ডার সেটেল করা যাবে না।' };

    const extraDiscount = Math.max(0, params.extraDiscount || 0);
    const netPayable = Math.max(0, order.grandTotal - extraDiscount);
    const given = Math.max(0, params.givenAmount || 0);
    const shortfall = Math.max(0, netPayable - given);

    if (shortfall > 0 && !params.markDue) {
      return {
        success: false,
        error: 'প্রাপ্ত টাকা মোট বিলের চেয়ে কম! সম্পূর্ণ টাকা সংগ্রহ করুন অথবা বাকি (Bokeya) হিসেবে মার্ক করুন।'
      };
    }

    if (shortfall > 0 && params.markDue) {
      if (!params.dueCustomerName?.trim() || !/^01[3-9]\d{8}$/.test((params.dueCustomerPhone || '').trim())) {
        return {
          success: false,
          error: 'বাকি (Bokeya) রাখতে কাস্টমারের নাম ও সঠিক ১১ ডিজিটের মোবাইল (01XXXXXXXXX) দিন।'
        };
      }
    }

    const now = Date.now();
    const today = getTodayStr(now);
    const actualCollected = Math.min(netPayable, given);
    const dueRecorded = params.markDue ? shortfall : 0;
    const requiresApproval = extraDiscount > 0 || shortfall > 0;
    const approvalReason = (params.adjustmentNote || '').trim() || (shortfall > 0 ? 'Partial Due Settlement' : 'Extra Discount');

    const cloudRole = normalizeCloudRole(cloudStaffProfile?.role);
    const isCloudStaff = Boolean(firebaseUser && !firebaseUser.isAnonymous && cloudRole);

    let approvedByName = cloudStaffProfile?.name || activeUser.name;
    let approvalMeta: Partial<Order> = {};

    if (requiresApproval) {
      if (isCloudStaff && cloudRole !== 'admin') {
        if (!params.adminEmail?.trim() || !params.adminPassword) {
          return {
            success: false,
            error: 'ক্লাউড রুল অনুযায়ী ডিসকাউন্ট বা বাকি অনুমোদনের জন্য Admin Email ও Password দিন।'
          };
        }
        try {
          const approval = await verifyAdminCredentialsAndCreateApproval({
            adminEmail: params.adminEmail,
            adminPassword: params.adminPassword,
            approvalContext: {
              type: 'settlement',
              orderId: order.id,
              staffUid: firebaseUser!.uid,
              staffRole: cloudStaffProfile!.role,
              reason: approvalReason,
              extraDiscount,
              dueAmount: dueRecorded,
              paidAmount: actualCollected,
              total: netPayable,
              paymentMethod: params.paymentMethod
            }
          });
          approvedByName = approval.adminName;
          approvalMeta = {
            settlementApprovalId: approval.approvalId,
            settlementStaffUid: firebaseUser!.uid,
            settlementApprovedByUid: approval.adminUid,
            settlementApprovedByEmail: approval.adminEmail,
            settlementApprovedByName: approval.adminName,
            settlementApprovedAt: now,
            settlementExtraDiscount: extraDiscount,
            settlementApprovalReason: approvalReason
          };
        } catch (err) {
          return {
            success: false,
            error: err instanceof Error ? err.message : 'Admin অনুমোদন যাচাই ব্যর্থ হয়েছে।'
          };
        }
      } else if (!isCloudStaff && currentRole !== 'admin') {
        const pinCheck = verifyAdminPin(params.adminPin || '');
        if (!pinCheck.success) {
          return { success: false, error: 'ডিসকাউন্ট বা বাকি অনুমোদনের জন্য সঠিক Admin PIN প্রয়োজন।' };
        }
        approvedByName = pinCheck.approver?.name || 'Admin';
      }
    }

    const settledOrder: Order = {
      ...order,
      ...approvalMeta,
      discount: order.discount + extraDiscount,
      grandTotal: netPayable,
      total: netPayable,
      netProfit: Math.round((netPayable - order.totalCost) * 100) / 100,
      paymentMethod: params.paymentMethod,
      cashReceived: given,
      cashChange: Math.max(0, given - netPayable),
      paidAmount: actualCollected,
      settledPaidAmount: actualCollected,
      dueAmount: dueRecorded,
      initialDueAmount: dueRecorded,
      adjustmentNote: extraDiscount > 0 ? params.adjustmentNote || `Adj (-৳${extraDiscount})` : order.adjustmentNote,
      settlementApprovedBy: requiresApproval ? approvedByName : undefined,
      customerName: params.markDue && params.dueCustomerName ? params.dueCustomerName.trim() : order.customerName,
      customerPhone: params.markDue && params.dueCustomerPhone ? params.dueCustomerPhone.trim() : order.customerPhone,
      isSettled: true,
      settledAt: now,
      settledDateStr: today,
      dateStr: order.dateStr || today,
      status: 'settled_locked',
      kitchenState: 'done'
    };

    if (auth.currentUser) {
      await updateCloudOrder(settledOrder);
    }

    if (params.markDue && dueRecorded > 0) {
      const dueEntry: CustomerDueRecord = {
        id: `DUE-${order.id}-${now}`,
        orderId: order.id,
        branchName: order.branchName || settings.activeBranch,
        customerName: params.dueCustomerName!.trim(),
        phone: params.dueCustomerPhone!.trim(),
        totalDue: dueRecorded,
        paidAmount: 0,
        lastOrderDate: now,
        dateStr: today,
        status: 'Unpaid'
      };
      const nextDues = [dueEntry, ...customerDues];
      setCustomerDues(nextDues);
      broadcastSync('customer_dues', nextDues);
      if (auth.currentUser) {
        await persistPublicDoc('dueLedger', dueEntry.id, dueEntry as unknown as Record<string, unknown>);
      }
    }

    const nextOrders = orders.map(o => (o.id === order.id ? settledOrder : o));
    setOrders(nextOrders);
    broadcastSync('orders_list', nextOrders);
    pushToGas('orders', settledOrder);
    logActivity(
      'Bill Settled',
      `Ticket ${getTicketDisplayNumber(settledOrder)} settled: Paid ৳${actualCollected}${dueRecorded > 0 ? `, Due ৳${dueRecorded}` : ''}`,
      'Payment'
    );

    return { success: true, order: settledOrder };
  };

  const voidOrder: AppContextType['voidOrder'] = async ({ orderId, reason, adminPin, adminEmail, adminPassword }) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return { success: false, error: 'অর্ডার পাওয়া যায়নি।' };
    if (
      isOrderVoided(order) ||
      isOrderSettled(order) ||
      (order.paidAmount || 0) > 0 ||
      (order.dueAmount || 0) > 0 ||
      ['delivered', 'completed'].includes(order.status)
    ) {
      return { success: false, error: 'সেটেল করা, পরিশোধিত, ডেলিভার্ড বা বাতিলকৃত অর্ডার Void করা যাবে না।' };
    }
    if (!reason || reason.trim().length < 4) {
      return { success: false, error: 'অনুগ্রহ করে Void করার সুস্পষ্ট কারণ লিখুন (কমপক্ষে ৪ অক্ষর)।' };
    }

    const cleanReason = reason.trim();
    const cloudRole = normalizeCloudRole(cloudStaffProfile?.role);
    const isCloudStaff = Boolean(firebaseUser && !firebaseUser.isAnonymous && cloudRole);

    let approverName = cloudStaffProfile?.name || activeUser.name;
    let voidMeta: Partial<Order> = {};

    if (isCloudStaff) {
      if (cloudRole !== 'admin' && cloudRole !== 'manager') {
        return {
          success: false,
          error: 'ফায়ারস্টোর নিরাপত্তা নিয়ম অনুযায়ী শুধুমাত্র Admin অথবা Manager (Admin অনুমোদনসহ) অর্ডার Void করতে পারবেন।'
        };
      }
      if (cloudRole === 'manager') {
        if (!adminEmail?.trim() || !adminPassword) {
          return {
            success: false,
            error: 'ম্যানেজার হিসেবে অর্ডার Void করতে Admin Email এবং Password দিয়ে অনুমোদন নিন।'
          };
        }
        try {
          const approval = await verifyAdminCredentialsAndCreateApproval({
            adminEmail,
            adminPassword,
            approvalContext: {
              type: 'void',
              orderId: order.id,
              managerUid: firebaseUser!.uid,
              managerName: cloudStaffProfile?.name || activeUser.name,
              reason: cleanReason
            }
          });
          approverName = approval.adminName;
          voidMeta = {
            voidApprovalId: approval.approvalId,
            voidApprovedByUid: approval.adminUid,
            voidApprovedByEmail: approval.adminEmail,
            voidedByUid: firebaseUser!.uid,
            voidedByRole: cloudStaffProfile!.role
          };
        } catch (err) {
          return {
            success: false,
            error: err instanceof Error ? err.message : 'Admin Void অনুমোদন ব্যর্থ হয়েছে।'
          };
        }
      } else {
        voidMeta = {
          voidApprovedByUid: firebaseUser!.uid,
          voidApprovedByEmail: firebaseUser!.email || undefined,
          voidedByUid: firebaseUser!.uid,
          voidedByRole: cloudStaffProfile!.role
        };
      }
    } else if (currentRole !== 'admin') {
      const pinCheck = verifyAdminPin(adminPin || '');
      if (!pinCheck.success) {
        return { success: false, error: pinCheck.error || 'অর্ডার Void করতে Admin PIN প্রয়োজন।' };
      }
      approverName = pinCheck.approver?.name || 'Admin';
    }

    const prevIngMap = new Map(ingredients.map(i => [i.id, i.currentStock]));
    const restoredIngredients = restoreStockForOrder(ingredients, order.items, menuItems);

    const voidedOrder: Order = {
      ...order,
      ...voidMeta,
      status: 'voided',
      kitchenState: 'voided',
      voidReason: cleanReason,
      voidedBy: cloudStaffProfile?.name || activeUser.name,
      voidApprovedBy: approverName,
      voidedAt: Date.now(),
      stockRestored: true
    };

    if (auth.currentUser) {
      await updateCloudOrder(voidedOrder);
      restoredIngredients.forEach(ing => {
        if (prevIngMap.get(ing.id) !== ing.currentStock) {
          void persistPublicDoc('ingredients', ing.id, ing as unknown as Record<string, unknown>);
        }
      });
    }

    setIngredients(restoredIngredients);
    broadcastSync('inventory', restoredIngredients);

    const nextOrders = orders.map(o => (o.id === order.id ? voidedOrder : o));
    setOrders(nextOrders);
    broadcastSync('orders_list', nextOrders);
    pushToGas('orders', voidedOrder);
    logActivity('Order Voided', `${getTicketDisplayNumber(order)} voided (${cleanReason}) • Approved by ${approverName}`, 'Void');

    return { success: true };
  };

  // KDS Actions
  const receiveOnlineOrder = (orderId: string) => {
    const order = orders.find(o => o.id === orderId);
    if (!order || isOrderSettled(order)) return;
    const updated: Order = { ...order, status: 'preparing', kitchenState: 'ringing' };
    const next = orders.map(o => (o.id === orderId ? updated : o));
    setOrders(next);
    broadcastSync('orders_list', next);
    if (auth.currentUser) void updateCloudOrder(updated);
    logActivity('Order Received', `Received online order ${getTicketDisplayNumber(order)} into KDS`, 'Kitchen');
  };

  const kitchenAcceptOrder = (orderId: string) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    const updated: Order = { ...order, status: 'preparing', kitchenState: 'accepted' };
    const next = orders.map(o => (o.id === orderId ? updated : o));
    setOrders(next);
    broadcastSync('orders_list', next);
    if (auth.currentUser) void updateCloudOrder(updated);
    logActivity('Kitchen Accepted', `${getTicketDisplayNumber(order)} accepted in kitchen`, 'Kitchen');
  };

  const kitchenStartCookingOrder = (orderId: string) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    const updated: Order = { ...order, status: 'preparing', kitchenState: 'cooking' };
    const next = orders.map(o => (o.id === orderId ? updated : o));
    setOrders(next);
    broadcastSync('orders_list', next);
    if (auth.currentUser) void updateCloudOrder(updated);
  };

  const kitchenMarkReady = (orderId: string) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    const nextStatus: OrderStatus = isOrderSettled(order)
      ? order.status
      : order.orderType === 'Delivery'
      ? 'ready_for_rider'
      : 'ready';
    const updated: Order = { ...order, status: nextStatus, kitchenState: 'done' };
    const next = orders.map(o => (o.id === orderId ? updated : o));
    setOrders(next);
    broadcastSync('orders_list', next);
    if (auth.currentUser) void updateCloudOrder(updated);
    playTone('success');
    logActivity('Kitchen Ready', `${getTicketDisplayNumber(order)} marked ready`, 'Kitchen');
  };

  // Storefront VIP & Session
  const setStorefrontCustomer = (session: CustomerSession | null) => {
    setStorefrontCustomerState(session);
  };

  const claimVipReward = (phone: string) => {
    const cleanPhone = phone.trim();
    const vip = loyaltyMap[cleanPhone];
    if (!vip || vip.visits < 8) {
      return { success: false, message: 'Complete 8 visits to claim Free Signature Platter!' };
    }
    const nextRec: VipLoyaltyRecord = {
      ...vip,
      visits: vip.visits - 8,
      claimedRewards: (vip.claimedRewards || 0) + 1
    };
    const nextMap = {
      ...loyaltyMap,
      [cleanPhone]: nextRec
    };
    setLoyaltyMap(nextMap);
    broadcastSync('loyalty', nextMap);
    if (auth.currentUser) {
      void persistPublicDoc('loyalty', cleanPhone, nextRec as unknown as Record<string, unknown>);
    }
    logActivity('VIP Reward Claimed', `${vip.name} (${cleanPhone}) claimed Free Platter`, 'Customer');
    return { success: true, message: 'Free Signature Platter reward claimed!' };
  };

  // Rider Management & Portal
  const addRider = (rider: Omit<RiderProfile, 'id'>) => {
    const newRider: RiderProfile = { ...rider, id: `rider_${Date.now()}` };
    const next = [...riders, newRider];
    setRiders(next);
    broadcastSync('riders', next);
    if (auth.currentUser) {
      void persistPublicDoc('riders', newRider.id, newRider as unknown as Record<string, unknown>);
    }
    addAssignedUser({
      name: rider.name,
      email: `${rider.name.toLowerCase().replace(/\s+/g, '')}@snaxxory.com`,
      role: 'rider',
      pin: rider.pin,
      branch: rider.branchName || settings.activeBranch,
      active: true,
      avatarColor: 'bg-teal-600'
    });
    logActivity('Rider Added', `Registered delivery rider ${rider.name}`, 'Delivery');
  };

  const deleteRider = (id: string) => {
    const next = riders.filter(r => r.id !== id);
    setRiders(next);
    broadcastSync('riders', next);
    if (auth.currentUser) {
      void removePublicDoc('riders', id);
    }
    logActivity('Rider Removed', `Removed rider ID ${id}`, 'Delivery');
  };

  const assignRiderToOrder = (orderId: string, riderId: string) => {
    const rider = riders.find(r => r.id === riderId);
    if (!rider) return;
    let updatedOrder: Order | undefined;
    const next = orders.map(o => {
      if (o.id === orderId) {
        updatedOrder = {
          ...o,
          riderId: rider.id,
          riderName: rider.name,
          status: 'assigned_to_rider' as const,
          riderAssignedAt: Date.now()
        };
        return updatedOrder;
      }
      return o;
    });
    setOrders(next);
    broadcastSync('orders_list', next);
    if (updatedOrder && auth.currentUser) void updateCloudOrder(updatedOrder);
    logActivity('Rider Assigned', `Assigned ${rider.name} to ${orderId}`, 'Delivery');
  };

  const riderPickUpOrder = (orderId: string) => {
    let updatedOrder: Order | undefined;
    const next = orders.map(o => {
      if (o.id === orderId) {
        updatedOrder = { ...o, status: 'out_for_delivery' as const, pickedUpAt: Date.now() };
        return updatedOrder;
      }
      return o;
    });
    setOrders(next);
    broadcastSync('orders_list', next);
    if (updatedOrder && auth.currentUser) void updateCloudOrder(updatedOrder);
    logActivity('Rider Pickup', `Rider picked up order ${orderId}`, 'Delivery');
  };

  const riderCompleteDelivery = (orderId: string) => {
    let updatedOrder: Order | undefined;
    const next = orders.map(o => {
      if (o.id === orderId) {
        updatedOrder = { ...o, status: 'delivered' as const, deliveredAt: Date.now() };
        return updatedOrder;
      }
      return o;
    });
    setOrders(next);
    broadcastSync('orders_list', next);
    if (updatedOrder && auth.currentUser) void updateCloudOrder(updatedOrder);
    playTone('success');
    logActivity('Rider Delivered', `Order ${orderId} delivered to customer`, 'Delivery');
  };

  const submitRiderHandover = (riderId: string, amount: number) => {
    const rider = riders.find(r => r.id === riderId);
    if (!rider || amount <= 0) return { success: false, error: 'সঠিক টাকার পরিমাণ লিখুন।' };
    const now = Date.now();
    const hov: RiderHandover = {
      id: `hov_${now}`,
      riderId: rider.id,
      riderName: rider.name,
      branchName: settings.activeBranch || 'Rupnagar Mirpur Main',
      amount,
      status: 'pending',
      createdAt: now,
      dateStr: getTodayStr(now)
    };
    const next = [hov, ...handovers];
    setHandovers(next);
    broadcastSync('handovers', next);
    if (auth.currentUser) {
      void persistPublicDoc('handovers', hov.id, hov as unknown as Record<string, unknown>);
    }
    logActivity('Rider Handover Sent', `${rider.name} submitted COD deposit of ৳${amount}`, 'Delivery');
    return { success: true };
  };

  const confirmRiderHandover = (handoverId: string) => {
    let updatedHov: RiderHandover | undefined;
    const next = handovers.map(h => {
      if (h.id === handoverId) {
        updatedHov = { ...h, status: 'received' as const, confirmedAt: Date.now() };
        return updatedHov;
      }
      return h;
    });
    setHandovers(next);
    broadcastSync('handovers', next);
    if (updatedHov && auth.currentUser) {
      void persistPublicDoc('handovers', updatedHov.id, updatedHov as unknown as Record<string, unknown>);
    }
    playTone('success');
    logActivity('Handover Confirmed', `Cashier confirmed COD handover ${handoverId}`, 'Finance');
  };

  // Business Modules CRUD
  const addPurchase: AppContextType['addPurchase'] = (pur) => {
    const now = Date.now();
    const rec: BazarPurchaseRecord = {
      ...pur,
      id: `pur_${now}`,
      total: Math.round(pur.qty * pur.unitPrice * 100) / 100,
      branchName: settings.activeBranch || 'Rupnagar Mirpur Main',
      createdAt: now,
      createdBy: cloudStaffProfile?.name || activeUser.name
    };
    const next = [rec, ...purchases];
    setPurchases(next);
    broadcastSync('purchases', next);
    if (firebaseUser && !firebaseUser.isAnonymous && isAdminRole(cloudStaffProfile?.role)) {
      void persistPrivateDoc('purchases', rec.id, rec as unknown as Record<string, unknown>);
    }
    logActivity('Purchase Entry', `${rec.item} (${rec.qty} ${rec.unit}) — ৳${rec.total}`, 'Purchase');
  };

  const addCoupon: AppContextType['addCoupon'] = (cp) => {
    const cleanCode = cp.code.trim().toUpperCase();
    if (!cleanCode || cp.value <= 0) {
      return { success: false, error: 'Valid coupon code and discount value required.' };
    }
    const newCp: CouponOffer = { ...cp, id: cleanCode, code: cleanCode, createdAt: Date.now() };
    const next = [newCp, ...coupons.filter(c => c.code.toUpperCase() !== cleanCode)];
    setCoupons(next);
    broadcastSync('coupons', next);
    if (firebaseUser && !firebaseUser.isAnonymous && isAdminRole(cloudStaffProfile?.role)) {
      void persistPrivateDoc('coupons', cleanCode, newCp as unknown as Record<string, unknown>);
    }
    logActivity('Coupon Saved', `Coupon ${cleanCode} created/updated`, 'CRM');
    return { success: true };
  };

  const toggleCouponStatus = (id: string) => {
    let targetCoupon: CouponOffer | undefined;
    const next = coupons.map(c => {
      if (c.id === id || c.code.toUpperCase() === id.toUpperCase()) {
        targetCoupon = { ...c, status: c.status === 'Active' ? ('Inactive' as const) : ('Active' as const) };
        return targetCoupon;
      }
      return c;
    });
    setCoupons(next);
    broadcastSync('coupons', next);
    if (targetCoupon && firebaseUser && !firebaseUser.isAnonymous && isAdminRole(cloudStaffProfile?.role)) {
      void persistPrivateDoc('coupons', targetCoupon.code.toUpperCase(), targetCoupon as unknown as Record<string, unknown>);
    }
  };

  const addEmployee: AppContextType['addEmployee'] = (empData) => {
    const now = Date.now();
    const employeeId = 'SNX-EMP-' + String(now).slice(-6);
    const { pin, ...rest } = empData;
    const newEmp: EmployeeRecord = {
      ...rest,
      id: `emp_${now}`,
      employeeId,
      active: true,
      createdAt: now
    };
    const next = [newEmp, ...employees];
    setEmployees(next);
    broadcastSync('employees', next);
    if (firebaseUser && !firebaseUser.isAnonymous && isAdminRole(cloudStaffProfile?.role)) {
      void persistPrivateDoc('employees', newEmp.id, newEmp as unknown as Record<string, unknown>);
    }
    if (pin && empData.email) {
      addAssignedUser({
        name: empData.name,
        email: empData.email,
        role: empData.role,
        pin,
        branch: empData.branch,
        active: true,
        avatarColor: empData.role === 'admin' ? 'bg-amber-500' : empData.role === 'rider' ? 'bg-teal-600' : 'bg-blue-500'
      });
    }
    logActivity('Employee Created', `${empData.name} (${employeeId})`, 'Employee');
    return newEmp;
  };

  const updateEmployee = (emp: EmployeeRecord) => {
    const next = employees.map(e => (e.id === emp.id ? emp : e));
    setEmployees(next);
    broadcastSync('employees', next);
    if (firebaseUser && !firebaseUser.isAnonymous && isAdminRole(cloudStaffProfile?.role)) {
      void persistPrivateDoc('employees', emp.id, emp as unknown as Record<string, unknown>);
    }
    logActivity('Employee Updated', `Updated ${emp.name} (${emp.employeeId})`, 'Employee');
  };

  const toggleEmployeeActive = (id: string) => {
    let targetEmp: EmployeeRecord | undefined;
    const next = employees.map(e => {
      if (e.id === id) {
        targetEmp = { ...e, active: !e.active };
        return targetEmp;
      }
      return e;
    });
    setEmployees(next);
    broadcastSync('employees', next);
    if (targetEmp && firebaseUser && !firebaseUser.isAnonymous && isAdminRole(cloudStaffProfile?.role)) {
      void persistPrivateDoc('employees', targetEmp.id, targetEmp as unknown as Record<string, unknown>);
    }
  };

  const markStaffAttendance: AppContextType['markStaffAttendance'] = ({
    employeeId,
    date,
    status,
    checkIn,
    checkOut,
    overtimeHours,
    note
  }) => {
    const emp = employees.find(e => e.id === employeeId);
    if (!emp) return;
    const month = date.slice(0, 7);
    const id = `${date}_${employeeId}`;
    const existing = attendanceRecords.find(a => a.id === id);
    const record: StaffAttendanceRecord = {
      id,
      date,
      month,
      employeeId,
      employeeCode: emp.employeeId,
      employeeName: emp.name,
      branch: emp.branch || settings.activeBranch || 'Rupnagar Mirpur Main',
      status,
      checkIn: checkIn !== undefined ? checkIn : existing?.checkIn || (status === 'absent' || status === 'leave' ? '' : '10:00'),
      checkOut: checkOut !== undefined ? checkOut : existing?.checkOut || (status === 'absent' || status === 'leave' ? '' : '22:00'),
      overtimeHours: overtimeHours !== undefined ? Math.max(0, overtimeHours) : existing?.overtimeHours ?? 0,
      note: note !== undefined ? note : existing?.note || '',
      markedBy: cloudStaffProfile?.name || activeUser.name,
      updatedAt: Date.now()
    };

    setAttendanceRecords(prev => {
      const next = [record, ...prev.filter(a => a.id !== id)];
      broadcastSync('attendance', next);
      return next;
    });

    if (firebaseUser && !firebaseUser.isAnonymous && isAdminRole(cloudStaffProfile?.role)) {
      void persistPrivateDoc('attendance', id, record as unknown as Record<string, unknown>);
    }
    logActivity('Staff Attendance', `${emp.name}: ${status.toUpperCase()} on ${date}`, 'HR');
  };

  const markAllStaffPresent = (date: string) => {
    const activeEmps = employees.filter(e => e.active);
    if (activeEmps.length === 0) return;
    const month = date.slice(0, 7);
    const now = Date.now();
    const markedBy = cloudStaffProfile?.name || activeUser.name;

    setAttendanceRecords(prev => {
      const map = new Map(prev.map(a => [a.id, a]));
      activeEmps.forEach(emp => {
        const id = `${date}_${emp.id}`;
        const existing = map.get(id);
        const rec: StaffAttendanceRecord = {
          id,
          date,
          month,
          employeeId: emp.id,
          employeeCode: emp.employeeId,
          employeeName: emp.name,
          branch: emp.branch || settings.activeBranch || 'Rupnagar Mirpur Main',
          status: 'present',
          checkIn: existing?.checkIn || '10:00',
          checkOut: existing?.checkOut || '22:00',
          overtimeHours: existing?.overtimeHours ?? 0,
          note: existing?.note || '',
          markedBy,
          updatedAt: now
        };
        map.set(id, rec);
        if (firebaseUser && !firebaseUser.isAnonymous && isAdminRole(cloudStaffProfile?.role)) {
          void persistPrivateDoc('attendance', id, rec as unknown as Record<string, unknown>);
        }
      });
      const next = Array.from(map.values()).sort((a, b) => b.updatedAt - a.updatedAt);
      broadcastSync('attendance', next);
      return next;
    });

    logActivity('Bulk Attendance', `Marked ${activeEmps.length} staff present for ${date}`, 'HR');
  };

  const recordSalaryPayment = (record: SalaryPayrollRecord, alsoRecordExpense: boolean) => {
    const now = Date.now();
    const savedRecord: SalaryPayrollRecord = {
      ...record,
      status: 'Paid',
      paidAt: now,
      paidBy: cloudStaffProfile?.name || activeUser.name
    };

    setPayrollRecords(prev => {
      const next = [savedRecord, ...prev.filter(p => p.id !== savedRecord.id)];
      broadcastSync('payroll', next);
      return next;
    });

    if (firebaseUser && !firebaseUser.isAnonymous && isAdminRole(cloudStaffProfile?.role)) {
      void persistPrivateDoc('payroll', savedRecord.id, savedRecord as unknown as Record<string, unknown>);
    }

    if (alsoRecordExpense && savedRecord.netPayable > 0) {
      addExpense({
        category: 'Salary',
        amount: savedRecord.netPayable,
        note: `Salary (${savedRecord.month}) - ${savedRecord.employeeName} [${savedRecord.employeeCode}]`,
        branchName: savedRecord.branch
      });
    }

    logActivity(
      'Salary Paid',
      `Paid ৳${savedRecord.netPayable} to ${savedRecord.employeeName} for ${savedRecord.month}`,
      'HR'
    );
  };

  const importAssignedUsersToHr = (): number => {
    const existingEmails = new Set(employees.map(e => e.email.toLowerCase()));
    const existingNames = new Set(employees.map(e => e.name.toLowerCase()));
    const today = getTodayStr();
    const now = Date.now();
    const toCreate: EmployeeRecord[] = [];

    const roleDefaultSalary: Record<UserRole, number> = {
      admin: 35000,
      manager: 25000,
      cashier: 16000,
      kitchen: 18000,
      waiter: 12000,
      rider: 14000
    };

    settings.assignedUsers.forEach((u, idx) => {
      if (u.active === false) return;
      if (existingEmails.has(u.email.toLowerCase()) || existingNames.has(u.name.toLowerCase())) return;
      toCreate.push({
        id: `emp_${now}_${idx}`,
        employeeId: `SNX-EMP-${String(now + idx).slice(-6)}`,
        name: u.name,
        email: u.email,
        phone: '01700-000000',
        designation: u.role.toUpperCase(),
        department: u.role === 'kitchen' ? 'Kitchen' : u.role === 'rider' ? 'Delivery' : 'Operations',
        role: u.role,
        nidNumber: 'N/A',
        dob: '1996-01-01',
        joiningDate: today,
        salary: roleDefaultSalary[u.role] || 15000,
        branch: u.branch || settings.activeBranch || 'Rupnagar Mirpur Main',
        emergencyContact: '01700-000000',
        bloodGroup: 'O+',
        active: true,
        createdAt: now + idx
      });
    });

    if (toCreate.length > 0) {
      const next = [...toCreate, ...employees];
      setEmployees(next);
      broadcastSync('employees', next);
      if (firebaseUser && !firebaseUser.isAnonymous && isAdminRole(cloudStaffProfile?.role)) {
        toCreate.forEach(emp => {
          void persistPrivateDoc('employees', emp.id, emp as unknown as Record<string, unknown>);
        });
      }
      logActivity('HR Staff Import', `Imported ${toCreate.length} active POS staff into HR`, 'HR');
    }

    return toCreate.length;
  };

  // Inventory
  const restockIngredient = (id: string, addedStock: number, newUnitCost?: number) => {
    let updatedIng: Ingredient | undefined;
    setIngredients(prev => {
      const updated = prev.map(ing => {
        if (ing.id === id) {
          updatedIng = {
            ...ing,
            currentStock: Math.round((ing.currentStock + addedStock) * 1000) / 1000,
            unitCost: newUnitCost !== undefined ? newUnitCost : ing.unitCost
          };
          return updatedIng;
        }
        return ing;
      });
      broadcastSync('inventory', updated);
      return updated;
    });
    if (updatedIng && auth.currentUser) {
      void persistPublicDoc('ingredients', updatedIng.id, updatedIng as unknown as Record<string, unknown>);
    }
    logActivity('Restock', `Restocked ingredient ID ${id} by ${addedStock}`, 'Inventory');
  };

  const updateIngredient = (updated: Ingredient) => {
    setIngredients(prev => {
      const list = prev.map(i => (i.id === updated.id ? updated : i));
      broadcastSync('inventory', list);
      return list;
    });
    if (auth.currentUser) {
      void persistPublicDoc('ingredients', updated.id, updated as unknown as Record<string, unknown>);
    }
    logActivity('Update Ingredient', `Updated ingredient ${updated.name}`, 'Inventory');
  };

  const addIngredient = (ingData: Omit<Ingredient, 'id'>) => {
    const id = `ing_${Date.now()}`;
    const newIng: Ingredient = { ...ingData, id };
    setIngredients(prev => {
      const list = [...prev, newIng];
      broadcastSync('inventory', list);
      return list;
    });
    if (auth.currentUser) {
      void persistPublicDoc('ingredients', id, newIng as unknown as Record<string, unknown>);
    }
    logActivity('Add Ingredient', `Added new raw material ${ingData.name}`, 'Inventory');
  };

  const deleteIngredient = (id: string) => {
    setIngredients(prev => {
      const list = prev.filter(i => i.id !== id);
      broadcastSync('inventory', list);
      return list;
    });
    if (auth.currentUser) {
      void removePublicDoc('ingredients', id);
    }
    logActivity('Delete Ingredient', `Deleted raw material ID ${id}`, 'Inventory');
  };

  // Menu & Recipes
  const updateMenuItem = (item: MenuItem) => {
    setMenuItems(prev => {
      const list = prev.map(m => (m.id === item.id ? item : m));
      broadcastSync('menu', list);
      return list;
    });
    if (auth.currentUser) {
      void persistPublicDoc('menu', item.id, item as unknown as Record<string, unknown>);
    }
    logActivity('Update Menu', `Updated menu item ${item.name}`, 'Catalog');
  };

  const addMenuItem = (itemData: Omit<MenuItem, 'id'>) => {
    const id = `item_${Date.now()}`;
    const newItem: MenuItem = { ...itemData, id };
    setMenuItems(prev => {
      const list = [...prev, newItem];
      broadcastSync('menu', list);
      return list;
    });
    if (auth.currentUser) {
      void persistPublicDoc('menu', id, newItem as unknown as Record<string, unknown>);
    }
    logActivity('Add Menu Item', `Created new menu item ${itemData.name}`, 'Catalog');
  };

  const deleteMenuItem = (id: string) => {
    setMenuItems(prev => {
      const list = prev.filter(m => m.id !== id);
      broadcastSync('menu', list);
      return list;
    });
    if (auth.currentUser) {
      void removePublicDoc('menu', id);
    }
    logActivity('Delete Menu Item', `Deleted menu item ID ${id}`, 'Catalog');
  };

  // Suppliers
  const addSupplier = (supData: Omit<Supplier, 'id'>) => {
    const newSup: Supplier = { ...supData, id: `sup_${Date.now()}` };
    const list = [...suppliers, newSup];
    setSuppliers(list);
    broadcastSync('suppliers', list);
    if (firebaseUser && !firebaseUser.isAnonymous && isAdminRole(cloudStaffProfile?.role)) {
      void persistPrivateDoc('suppliers', newSup.id, newSup as unknown as Record<string, unknown>);
    }
    logActivity('Add Supplier', `Added supplier ${supData.name}`, 'Purchase');
  };

  const updateSupplier = (updated: Supplier) => {
    const list = suppliers.map(s => (s.id === updated.id ? updated : s));
    setSuppliers(list);
    broadcastSync('suppliers', list);
    if (firebaseUser && !firebaseUser.isAnonymous && isAdminRole(cloudStaffProfile?.role)) {
      void persistPrivateDoc('suppliers', updated.id, updated as unknown as Record<string, unknown>);
    }
    logActivity('Update Supplier', `Updated supplier ${updated.name}`, 'Purchase');
  };

  const deleteSupplier = (id: string) => {
    const list = suppliers.filter(s => s.id !== id);
    setSuppliers(list);
    broadcastSync('suppliers', list);
    if (firebaseUser && !firebaseUser.isAnonymous && isAdminRole(cloudStaffProfile?.role)) {
      void removePrivateDoc('suppliers', id);
    }
    logActivity('Delete Supplier', `Deleted supplier ID ${id}`, 'Purchase');
  };

  // Wastage
  const addWastage = (record: Omit<WastageRecord, 'id' | 'timestamp' | 'recordedBy'>) => {
    const newWastage: WastageRecord = {
      ...record,
      id: `w_${Date.now()}`,
      timestamp: Date.now(),
      recordedBy: cloudStaffProfile?.name || activeUser.name
    };
    const list = [newWastage, ...wastage];
    setWastage(list);
    broadcastSync('wastage', list);
    if (auth.currentUser) {
      void persistPublicDoc('wastage', newWastage.id, newWastage as unknown as Record<string, unknown>);
    }
    logActivity('Wastage Recorded', `Recorded wastage of ${record.quantity} ${record.unit} ${record.itemName}`, 'Inventory');
  };

  const deleteWastage = (id: string) => {
    const list = wastage.filter(w => w.id !== id);
    setWastage(list);
    broadcastSync('wastage', list);
    if (auth.currentUser) {
      void removePublicDoc('wastage', id);
    }
  };

  // Expenses & Cash Drawer
  const addExpense = (record: Omit<ExpenseRecord, 'id' | 'timestamp' | 'recordedBy'>) => {
    const now = Date.now();
    const newExp: ExpenseRecord = {
      ...record,
      id: `exp_${now}`,
      timestamp: now,
      dateStr: record.dateStr || getTodayStr(now),
      branchName: record.branchName || settings.activeBranch || 'Rupnagar Mirpur Main',
      recordedBy: cloudStaffProfile?.name || activeUser.name
    };
    const list = [newExp, ...expenses];
    setExpenses(list);
    broadcastSync('expenses', list);
    if (auth.currentUser) {
      void persistPublicDoc('expenses', newExp.id, newExp as unknown as Record<string, unknown>);
    }
    logActivity('Expense Recorded', `Added expense ${record.category} - ৳${record.amount}`, 'Finance');
  };

  const deleteExpense = (id: string) => {
    const list = expenses.filter(e => e.id !== id);
    setExpenses(list);
    broadcastSync('expenses', list);
    if (auth.currentUser) {
      void removePublicDoc('expenses', id);
    }
  };

  const setDailyOpeningCash = (dateStr: string, amount: number) => {
    const val = Math.max(0, amount);
    const nextOpenings = { ...(settings.dailyOpenings || {}), [dateStr]: val };
    updateSettings({ openingCashDrawer: val, dailyOpenings: nextOpenings });
    logActivity('Opening Cash Set', `Set Opening Cash to ৳${val} for ${dateStr}`, 'Finance');
  };

  // Customer Due
  const addCustomerDue = (record: Omit<CustomerDueRecord, 'id' | 'lastOrderDate' | 'status'>) => {
    const now = Date.now();
    const newDue: CustomerDueRecord = {
      ...record,
      id: `due_${now}`,
      lastOrderDate: now,
      dateStr: getTodayStr(now),
      branchName: record.branchName || settings.activeBranch,
      status: record.paidAmount >= record.totalDue ? 'Paid' : record.paidAmount > 0 ? 'Partial' : 'Unpaid'
    };
    const list = [newDue, ...customerDues];
    setCustomerDues(list);
    broadcastSync('customer_dues', list);
    if (auth.currentUser) {
      void persistPublicDoc('dueLedger', newDue.id, newDue as unknown as Record<string, unknown>);
    }
    logActivity('Customer Due Added', `Added due for ${record.customerName}: ৳${record.totalDue}`, 'Finance');
  };

  const payCustomerDue = (id: string, amount: number, method: string = 'Cash') => {
    const dueRecord = customerDues.find(d => d.id === id);
    if (!dueRecord || amount <= 0) return;

    const remaining = Math.max(0, dueRecord.totalDue - dueRecord.paidAmount);
    const actualPay = Math.min(remaining, amount);
    if (actualPay <= 0) return;

    const now = Date.now();
    const today = getTodayStr(now);

    let updatedDueRec: CustomerDueRecord = dueRecord;
    const list = customerDues.map(d => {
      if (d.id === id) {
        const newPaid = d.paidAmount + actualPay;
        const status = newPaid >= d.totalDue ? ('Paid' as const) : ('Partial' as const);
        updatedDueRec = { ...d, paidAmount: newPaid, status, lastPaymentAt: now, paymentMethod: method };
        return updatedDueRec;
      }
      return d;
    });
    setCustomerDues(list);
    broadcastSync('customer_dues', list);

    let updatedOrderRec: Order | undefined;
    if (dueRecord.orderId) {
      const nextOrders = orders.map(o => {
        if (o.id === dueRecord.orderId) {
          const nextDue = Math.max(0, (o.dueAmount || 0) - actualPay);
          updatedOrderRec = {
            ...o,
            paidAmount: (o.paidAmount || 0) + actualPay,
            dueAmount: nextDue,
            total: o.total ?? o.grandTotal
          };
          return updatedOrderRec;
        }
        return o;
      });
      setOrders(nextOrders);
      broadcastSync('orders_list', nextOrders);
    }

    const linkedOrder = orders.find(o => o.id === dueRecord.orderId);
    const receipt: DueCollectionReceipt = {
      id: `DUECOL-${now}`,
      dueLedgerId: dueRecord.id,
      orderId: dueRecord.orderId || '',
      ticketNo: linkedOrder ? getTicketDisplayNumber(linkedOrder) : dueRecord.orderId || 'DIRECT',
      customerName: dueRecord.customerName,
      customerPhone: dueRecord.phone,
      branchName: dueRecord.branchName || settings.activeBranch || 'Rupnagar Mirpur Main',
      amount: actualPay,
      paymentMethod: method,
      dateStr: today,
      createdAt: now,
      collectedAt: now,
      collectedByUid: firebaseUser?.uid,
      collectedByName: cloudStaffProfile?.name || activeUser.name,
      collectedByRole: cloudStaffProfile?.role || activeUser.role
    };
    const nextReceipts = [receipt, ...dueCollections];
    setDueCollections(nextReceipts);
    broadcastSync('due_collections', nextReceipts);

    if (firebaseUser && !firebaseUser.isAnonymous && isCashHandlingRole(cloudStaffProfile?.role)) {
      void commitDueCollectionBatch({
        receipt,
        updatedDue: updatedDueRec,
        updatedOrder: updatedOrderRec
      });
    }

    logActivity('Due Payment', `Collected ৳${actualPay} (${method}) from ${dueRecord.customerName}`, 'Finance');
  };

  const updateSettings = (newSettings: Partial<AppSettings>) => {
    setSettings(prev => {
      const updated = { ...prev, ...newSettings };
      broadcastSync('settings', updated);
      return updated;
    });
  };

  const toggleDarkMode = () => {
    setSettings(prev => ({ ...prev, darkMode: !prev.darkMode }));
  };

  const addAssignedUser = (userData: Omit<AssignedUser, 'id'>) => {
    const newUser: AssignedUser = { ...userData, id: `usr_${Date.now()}`, active: userData.active ?? true };
    updateSettings({ assignedUsers: [...settings.assignedUsers, newUser] });
    logActivity('Add User', `Created user account for ${userData.name} (${userData.role})`, 'Staff');
  };

  const updateAssignedUser = (user: AssignedUser) => {
    updateSettings({
      assignedUsers: settings.assignedUsers.map(u => (u.id === user.id ? user : u))
    });
    logActivity('Update User', `Updated user ${user.name}`, 'Staff');
  };

  const deleteAssignedUser = (id: string) => {
    if (settings.assignedUsers.length <= 1) {
      showToast('কমপক্ষে একজন অ্যাডমিন আবশ্যক!');
      return;
    }
    updateSettings({
      assignedUsers: settings.assignedUsers.filter(u => u.id !== id)
    });
    logActivity('Delete User', `Deleted user ID ${id}`, 'Staff');
  };

  const switchUser = (userId: string, pin: string): { success: boolean; error?: string } => {
    const user = settings.assignedUsers.find(u => u.id === userId);
    if (!user) return { success: false, error: 'ইউজার পাওয়া যায়নি' };
    if (user.active === false) return { success: false, error: 'এই অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে!' };
    if (user.pin !== pin) return { success: false, error: 'ভুল পিন নম্বর!' };

    updateSettings({ activeUserId: user.id });
    setIsLocked(false);
    if (user.role === 'rider') setAppMode('rider');
    else setAppMode('pos');
    logActivity('User Switch', `Switched active user to ${user.name}`, 'Authentication');
    return { success: true };
  };

  const setCurrentRole = (role: UserRole) => {
    const userWithRole = settings.assignedUsers.find(u => u.role === role);
    if (userWithRole) {
      updateSettings({ activeUserId: userWithRole.id });
    }
  };

  const unlockWithPin = (pin: string): { success: boolean; user?: AssignedUser; error?: string } => {
    const matchedUser = settings.assignedUsers.find(u => u.pin === pin && u.active !== false);
    if (matchedUser) {
      updateSettings({ activeUserId: matchedUser.id });
      setIsLocked(false);
      if (matchedUser.role === 'rider') setAppMode('rider');
      else setAppMode('pos');
      logActivity('Terminal Unlock', `${matchedUser.name} unlocked terminal`, 'Authentication');
      return { success: true, user: matchedUser };
    }
    if (pin === settings.adminPin) {
      const adminUser = settings.assignedUsers.find(u => u.role === 'admin') || settings.assignedUsers[0];
      updateSettings({ activeUserId: adminUser.id });
      setIsLocked(false);
      setAppMode('pos');
      return { success: true, user: adminUser };
    }
    if (pin === settings.managerPin) {
      const mgrUser = settings.assignedUsers.find(u => u.role === 'manager') || settings.assignedUsers[0];
      updateSettings({ activeUserId: mgrUser.id });
      setIsLocked(false);
      setAppMode('pos');
      return { success: true, user: mgrUser };
    }
    if (pin === settings.cashierPin) {
      const cashierUser = settings.assignedUsers.find(u => u.role === 'cashier') || settings.assignedUsers[0];
      updateSettings({ activeUserId: cashierUser.id });
      setIsLocked(false);
      setAppMode('pos');
      return { success: true, user: cashierUser };
    }
    return { success: false, error: 'ভুল পিন নম্বর! আবার চেষ্টা করুন।' };
  };

  const resetToFactoryDefaults = () => {
    const mappedMenu = INITIAL_MENU_ITEMS.map(i => ({ ...i, imageUrl: getProductImageFile(i.id) }));
    setMenuItems(mappedMenu);
    setIngredients(INITIAL_INGREDIENTS);
    setOrders([]);
    setSuppliers(INITIAL_SUPPLIERS);
    setWastage(INITIAL_WASTAGE);
    setExpenses(INITIAL_EXPENSES);
    setCustomerDues(INITIAL_CUSTOMER_DUES);
    setDueCollections([]);
    setRiders(INITIAL_RIDERS);
    setHandovers([]);
    setLoyaltyMap({});
    setPurchases([]);
    setCoupons(INITIAL_COUPONS);
    setCustomers([]);
    setEmployees([]);
    setActivityLogs(INITIAL_ACTIVITY_LOGS);
    setSettings(INITIAL_SETTINGS);
    setCart([]);
    localStorage.clear();
  };

  const resetOperationalTestData = (confirmationText: string, adminPin: string) => {
    if (currentRole !== 'admin') return { success: false, error: 'Only Admin can reset operational test data.' };
    if (confirmationText.trim() !== 'RESET POS DATA') {
      return { success: false, error: 'Type RESET POS DATA exactly to confirm.' };
    }
    const pinCheck = verifyAdminPin(adminPin);
    if (!pinCheck.success) return { success: false, error: pinCheck.error };

    // Keep menu, ingredients, suppliers, staff, employees, customers, coupons, settings, and activity log; clear operational transactions
    setOrders([]);
    setExpenses([]);
    setHandovers([]);
    setCustomerDues([]);
    setDueCollections([]);
    setLoyaltyMap({});
    setPurchases([]);
    setCart([]);
    logActivity('POS Operational Reset', 'Cleared test orders, expenses, handovers, dues, loyalty and purchases (Audit log & master catalog preserved)', 'Maintenance');
    return { success: true };
  };

  const getBackupJson = (): string => {
    const backup: AppBackupData = {
      version: '5.5',
      appName: settings.restaurantName,
      timestamp: Date.now(),
      ownerEmail: settings.ownerEmail,
      data: {
        menuItems,
        ingredients,
        orders,
        suppliers,
        wastage,
        expenses,
        customerDues,
        dueCollections,
        riders,
        handovers,
        loyaltyMap,
        purchases,
        coupons,
        customers,
        employees,
        attendanceRecords,
        payrollRecords,
        activityLogs,
        settings
      }
    };
    return JSON.stringify(backup, null, 2);
  };

  const exportToGoogleDrive = (): { success: boolean; filename: string } => {
    const jsonStr = getBackupJson();
    const filename = `${settings.restaurantName.replace(/\s+/g, '_')}_ERP_Backup_${new Date().toISOString().slice(0, 10)}.json`;

    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    updateSettings({ lastBackupTimestamp: Date.now() });
    logActivity('Cloud Backup', 'Generated full JSON backup for Google Drive', 'Maintenance');
    return { success: true, filename };
  };

  const restoreFromBackupJson = (jsonString: string): { success: boolean; message: string } => {
    try {
      const parsed = JSON.parse(jsonString);
      if (!parsed || !parsed.data) {
        return { success: false, message: 'অকার্যকর ব্যাকআপ ফরম্যাট!' };
      }

      if (Array.isArray(parsed.data.menuItems)) setMenuItems(parsed.data.menuItems);
      if (Array.isArray(parsed.data.ingredients)) setIngredients(parsed.data.ingredients);
      if (Array.isArray(parsed.data.orders)) setOrders(parsed.data.orders);
      if (Array.isArray(parsed.data.suppliers)) setSuppliers(parsed.data.suppliers);
      if (Array.isArray(parsed.data.wastage)) setWastage(parsed.data.wastage);
      if (Array.isArray(parsed.data.expenses)) setExpenses(parsed.data.expenses);
      if (Array.isArray(parsed.data.customerDues)) setCustomerDues(parsed.data.customerDues);
      if (Array.isArray(parsed.data.dueCollections)) setDueCollections(parsed.data.dueCollections);
      if (Array.isArray(parsed.data.riders)) setRiders(parsed.data.riders);
      if (Array.isArray(parsed.data.handovers)) setHandovers(parsed.data.handovers);
      if (parsed.data.loyaltyMap) setLoyaltyMap(parsed.data.loyaltyMap);
      if (Array.isArray(parsed.data.purchases)) setPurchases(parsed.data.purchases);
      if (Array.isArray(parsed.data.coupons)) setCoupons(parsed.data.coupons);
      if (Array.isArray(parsed.data.customers)) setCustomers(parsed.data.customers);
      if (Array.isArray(parsed.data.employees)) setEmployees(parsed.data.employees);
      if (Array.isArray(parsed.data.attendanceRecords)) setAttendanceRecords(parsed.data.attendanceRecords);
      if (Array.isArray(parsed.data.payrollRecords)) setPayrollRecords(parsed.data.payrollRecords);
      if (Array.isArray(parsed.data.activityLogs)) setActivityLogs(parsed.data.activityLogs);
      if (parsed.data.settings) setSettings(prev => ({ ...prev, ...parsed.data.settings }));

      logActivity('Data Restore', 'Successfully restored database from JSON backup', 'Maintenance');
      return { success: true, message: 'সম্পূর্ণ ডাটা সফলভাবে রিস্টোর হয়েছে!' };
    } catch (e: unknown) {
      const err = e instanceof Error ? e.message : 'Invalid JSON';
      return { success: false, message: `JSON পার্স করতে ব্যর্থ: ${err}` };
    }
  };

  // Firebase Cloud Auth & Sync Actions
  const signInCloudWithGoogle = async (): Promise<{ success: boolean; error?: string }> => {
    try {
      const { user, staffProfile } = await signInStaffWithGoogle();
      setFirebaseUser(user);
      if (staffProfile && staffProfile.active && normalizeCloudRole(staffProfile.role)) {
        setCloudStaffProfile(staffProfile);
        setCloudAuthError(null);
        showToast(`Cloud Connected: ${staffProfile.name} (${staffProfile.role})`);
      } else {
        setCloudStaffProfile(null);
        setCloudAuthError(
          `Signed in as ${user.email || user.uid}, তবে Firestore 'staff' কালেকশনে আপনার UID যোগ করা নেই।`
        );
      }
      return { success: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In ব্যর্থ হয়েছে';
      setCloudAuthError(msg);
      return { success: false, error: msg };
    }
  };

  const signInCloudStaffWithEmail = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const { user, staffProfile } = await signInStaffWithEmail(email, password);
      setFirebaseUser(user);
      setCloudStaffProfile(staffProfile);
      setCloudAuthError(null);
      logActivity('Cloud Staff Login', `${staffProfile.name} (${staffProfile.role}) signed into Firebase`, 'Authentication');
      return { success: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Staff ইমেইল লগইন ব্যর্থ হয়েছে';
      setCloudAuthError(msg);
      return { success: false, error: msg };
    }
  };

  const sendStaffPasswordReset = async (email: string): Promise<{ success: boolean; error?: string }> => {
    if (!email.trim()) return { success: false, error: 'প্রথমে ইমেইল ঠিকানা লিখুন।' };
    try {
      await sendStaffResetEmail(email);
      return { success: true };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : 'রিসেট লিংক পাঠানো যায়নি' };
    }
  };

  const signOutCloud = async (): Promise<void> => {
    await signOutFirebase();
    setFirebaseUser(null);
    setCloudStaffProfile(null);
    setCloudStaffList([]);
    setCloudAuthError(null);
    showToast('Firebase ক্লাউড সেশন থেকে সাইন আউট হয়েছে');
  };

  const signInCustomerGoogle = async (): Promise<{ success: boolean; error?: string }> => {
    try {
      const user = await signInCustomerWithGoogle();
      const now = Date.now();
      const session: CustomerSession = {
        uid: user.uid,
        name: user.displayName || 'Snaxxory Guest',
        phone: storefrontCustomer?.phone || '',
        email: user.email || undefined,
        provider: 'google',
        createdAt: now
      };
      setStorefrontCustomerState(session);
      await syncCustomerSelfProfile({
        uid: user.uid,
        name: session.name,
        phone: session.phone,
        email: session.email || '',
        createdAt: now
      });
      return { success: true };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : 'Google Sign-In ব্যর্থ হয়েছে' };
    }
  };

  const testCloudSync = async () => {
    setIsSyncing(true);
    try {
      const res = await testLiveCloudWrite();
      return res;
    } finally {
      setIsSyncing(false);
    }
  };

  const seedInitialCatalogToCloud = async (): Promise<{ success: boolean; message: string }> => {
    if (!firebaseUser || firebaseUser.isAnonymous || !isAdminRole(cloudStaffProfile?.role)) {
      return { success: false, message: 'Firestore এ ক্যাটালগ সিড করতে সক্রিয় Cloud Admin সেশন প্রয়োজন।' };
    }
    setIsSyncing(true);
    try {
      await Promise.all([
        ...menuItems.map(m => persistPublicDoc('menu', m.id, m as unknown as Record<string, unknown>)),
        ...ingredients.map(i => persistPublicDoc('ingredients', i.id, i as unknown as Record<string, unknown>)),
        ...riders.map(r => persistPublicDoc('riders', r.id, r as unknown as Record<string, unknown>)),
        ...suppliers.map(s => persistPrivateDoc('suppliers', s.id, s as unknown as Record<string, unknown>)),
        ...coupons.map(c =>
          persistPrivateDoc('coupons', c.code.toUpperCase(), {
            ...c,
            id: c.code.toUpperCase(),
            code: c.code.toUpperCase()
          } as unknown as Record<string, unknown>)
        )
      ]);
      logActivity('Cloud Catalog Seed', 'Synced menu, ingredients, riders, suppliers & coupons to Firestore', 'Maintenance');
      return { success: true, message: 'মেনু, ইনভেন্টরি, রাইডার, সাপ্লায়ার এবং কুপন Firestore এ সিঙ্ক হয়েছে!' };
    } catch (err) {
      return { success: false, message: err instanceof Error ? err.message : 'সিড ব্যর্থ হয়েছে' };
    } finally {
      setIsSyncing(false);
    }
  };

  const saveCloudStaffMember = async (profile: Omit<CloudStaffProfile, 'updatedAt'>): Promise<{ success: boolean; error?: string }> => {
    if (!profile.uid.trim() || !profile.name.trim()) {
      return { success: false, error: 'Firebase UID এবং স্টাফের নাম আবশ্যক।' };
    }
    try {
      await upsertStaffProfile({
        ...profile,
        uid: profile.uid.trim(),
        email: profile.email.trim().toLowerCase()
      });
      if (firebaseUser && profile.uid.trim() === firebaseUser.uid) {
        const refreshed = await fetchStaffProfileByUid(firebaseUser.uid);
        setCloudStaffProfile(refreshed);
      }
      logActivity('Cloud Staff Saved', `Updated Firestore staff/${profile.uid} (${profile.role})`, 'Staff');
      return { success: true };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : 'Staff সংরক্ষণ ব্যর্থ হয়েছে' };
    }
  };

  const deleteCloudStaffMember = async (uid: string): Promise<{ success: boolean; error?: string }> => {
    try {
      await removePrivateDoc('staff', uid);
      logActivity('Cloud Staff Removed', `Removed Firestore staff/${uid}`, 'Staff');
      return { success: true };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : 'Staff মুছা যায়নি' };
    }
  };

  const lookupCouponAsync = async (rawCode: string, subtotal: number) => {
    const localCheck = validateCoupon(rawCode, subtotal);
    if (localCheck.valid) return localCheck;
    const code = rawCode.trim().toUpperCase();
    if (!code) return localCheck;

    const sessionUser = auth.currentUser || (await ensureFirebaseSessionForGuest());
    if (!sessionUser) return localCheck;

    const cloudCoupon = await lookupSingleCouponInCloud(code);
    if (!cloudCoupon) return localCheck;

    const today = getTodayStr();
    if (cloudCoupon.status !== 'Active') {
      return { valid: false, discountAmount: 0, message: 'Invalid or inactive promo code' };
    }
    if (cloudCoupon.from && today < cloudCoupon.from) {
      return { valid: false, discountAmount: 0, message: `Valid starting ${cloudCoupon.from}` };
    }
    if (cloudCoupon.until && today > cloudCoupon.until) {
      return { valid: false, discountAmount: 0, message: 'Promo code has expired' };
    }
    if (cloudCoupon.minimum > 0 && subtotal < cloudCoupon.minimum) {
      return { valid: false, discountAmount: 0, message: `Minimum order ৳${cloudCoupon.minimum} required` };
    }
    const discountAmount =
      cloudCoupon.type === 'percent'
        ? Math.round((subtotal * cloudCoupon.value) / 100)
        : Math.min(subtotal, cloudCoupon.value);
    return {
      valid: true,
      coupon: cloudCoupon,
      discountAmount,
      message: `${cloudCoupon.code} applied (-৳${discountAmount})`
    };
  };

  const downloadCloudAdminBackup = async (): Promise<{ success: boolean; filename?: string; error?: string }> => {
    if (!firebaseUser || firebaseUser.isAnonymous || !isAdminRole(cloudStaffProfile?.role)) {
      return { success: false, error: 'ক্লাউড ফুল ব্যাকআপ নিতে Active Cloud Admin হিসেবে লগইন করুন।' };
    }
    setIsSyncing(true);
    try {
      const cloudDump = await fetchAllAdminCollectionsForBackup();
      const payload = {
        version: '6.0-cloud',
        appName: settings.restaurantName,
        timestamp: Date.now(),
        ownerEmail: firebaseUser.email || settings.ownerEmail,
        cloud: cloudDump
      };
      const filename = `${settings.restaurantName.replace(/\s+/g, '_')}_Firestore_Backup_${new Date().toISOString().slice(0, 10)}.json`;
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      logActivity('Cloud Full Backup', `Exported Firestore backup (${filename})`, 'Maintenance');
      return { success: true, filename };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : 'ক্লাউড ব্যাকআপ ব্যর্থ' };
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <AppContext.Provider
      value={{
        menuItems,
        ingredients,
        orders,
        suppliers,
        wastage,
        expenses,
        customerDues,
        dueCollections,
        riders,
        handovers,
        loyaltyMap,
        purchases,
        coupons,
        customers,
        employees,
        attendanceRecords,
        payrollRecords,
        storefrontCustomer,
        activityLogs,
        settings,
        currentRole,
        activeUser,
        isLocked,
        appMode,
        activeTab,
        selectedPosTable,
        cart,
        cartSubtotal,
        cartTotalCost,
        isSyncing,
        toastMessage,
        lowStockCount,
        firebaseUser,
        authReady,
        cloudStaffProfile,
        cloudStaffList,
        cloudAuthError,
        isCloudConnected,
        showToast,
        setAppMode,
        setActiveTab,
        setSelectedPosTable,
        setCurrentRole,
        setIsLocked,
        unlockWithPin,
        verifyAdminPin,
        switchUser,
        signInCloudWithGoogle,
        signInCloudStaffWithEmail,
        sendStaffPasswordReset,
        signOutCloud,
        signInCustomerGoogle,
        testCloudSync,
        seedInitialCatalogToCloud,
        saveCloudStaffMember,
        deleteCloudStaffMember,
        lookupCouponAsync,
        downloadCloudAdminBackup,
        addAssignedUser,
        updateAssignedUser,
        deleteAssignedUser,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        setCartQuantity,
        clearCart,
        getActiveTableOrder,
        processOrder,
        submitStorefrontOrder,
        updateOrderStatus,
        transferOrMergeTableOrder,
        settleOrder,
        voidOrder,
        receiveOnlineOrder,
        kitchenAcceptOrder,
        kitchenStartCookingOrder,
        kitchenMarkReady,
        setStorefrontCustomer,
        claimVipReward,
        validateCoupon,
        addRider,
        deleteRider,
        assignRiderToOrder,
        riderPickUpOrder,
        riderCompleteDelivery,
        submitRiderHandover,
        confirmRiderHandover,
        addPurchase,
        addCoupon,
        toggleCouponStatus,
        addEmployee,
        updateEmployee,
        toggleEmployeeActive,
        markStaffAttendance,
        markAllStaffPresent,
        recordSalaryPayment,
        importAssignedUsersToHr,
        restockIngredient,
        updateIngredient,
        addIngredient,
        deleteIngredient,
        updateMenuItem,
        addMenuItem,
        deleteMenuItem,
        addSupplier,
        updateSupplier,
        deleteSupplier,
        addWastage,
        deleteWastage,
        addExpense,
        deleteExpense,
        setDailyOpeningCash,
        addCustomerDue,
        payCustomerDue,
        logActivity,
        updateSettings,
        toggleDarkMode,
        resetToFactoryDefaults,
        resetOperationalTestData,
        getBackupJson,
        restoreFromBackupJson,
        exportToGoogleDrive
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
