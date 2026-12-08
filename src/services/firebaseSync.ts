import {
  GoogleAuthProvider,
  User,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut
} from 'firebase/auth';
import {
  deleteDoc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  Unsubscribe,
  writeBatch
} from 'firebase/firestore';
import {
  auth,
  db,
  privateCol,
  privateDoc,
  privatePath,
  publicCol,
  publicDoc,
  publicPath,
  sanitizeFirestoreData,
  secondaryAuth,
  secondaryDb
} from '../firebase';
import {
  ActivityLog,
  CentralActivityLog,
  CloudStaffProfile,
  CouponOffer,
  CustomerDueRecord,
  DueCollectionReceipt,
  Order,
  UserRole
} from '../types';
import { OperationType, handleFirestoreError } from '../utils/firestoreErrors';

export type NormalizedCloudRole = 'admin' | 'manager' | 'cashier' | 'kitchen' | 'rider';

export function normalizeCloudRole(role: unknown): NormalizedCloudRole | null {
  const val = String(role || '').trim().toLowerCase();
  if (val === 'admin' || val === 'manager' || val === 'cashier' || val === 'kitchen' || val === 'rider') {
    return val;
  }
  return null;
}

export function isAdminRole(role: unknown): boolean {
  return normalizeCloudRole(role) === 'admin';
}

export function isCashHandlingRole(role: unknown): boolean {
  const r = normalizeCloudRole(role);
  return r === 'admin' || r === 'manager' || r === 'cashier';
}

export function isOperationalRole(role: unknown): boolean {
  const r = normalizeCloudRole(role);
  return r === 'admin' || r === 'manager' || r === 'cashier' || r === 'kitchen' || r === 'rider';
}

export async function ensureFirebaseSessionForGuest(): Promise<User | null> {
  if (auth.currentUser) return auth.currentUser;
  try {
    const cred = await signInAnonymously(auth);
    return cred.user;
  } catch {
    return null;
  }
}

export async function fetchStaffProfileByUid(uid: string): Promise<CloudStaffProfile | null> {
  const path = privatePath('staff', uid);
  try {
    const snap = await getDoc(privateDoc('staff', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: snap.id,
      name: String(data.name || ''),
      email: String(data.email || ''),
      role: String(data.role || ''),
      branch: String(data.branch || ''),
      active: data.active === true,
      employeeId: data.employeeId ? String(data.employeeId) : undefined,
      phone: data.phone ? String(data.phone) : undefined,
      updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : undefined
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function signInStaffWithGoogle(): Promise<{ user: User; staffProfile: CloudStaffProfile | null }> {
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(auth, provider);
  const profile = await fetchStaffProfileByUid(cred.user.uid);
  return { user: cred.user, staffProfile: profile };
}

export async function signInCustomerWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signInStaffWithEmail(
  email: string,
  password: string
): Promise<{ user: User; staffProfile: CloudStaffProfile }> {
  const cleanEmail = email.trim().toLowerCase();
  const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
  const profile = await fetchStaffProfileByUid(cred.user.uid);
  if (!profile || !profile.active || !normalizeCloudRole(profile.role)) {
    await writeCloudActivityLog({
      action: 'UNAUTHORIZED_ATTEMPT',
      description: `Inactive or non-staff login attempt (${cleanEmail})`,
      category: 'Authentication',
      source: 'failed-login-client'
    });
    await signOut(auth).catch(() => {});
    throw new Error('এই অ্যাকাউন্টে সক্রিয় স্টাফ পারমিশন নেই। অ্যাডমিনের সাথে যোগাযোগ করুন।');
  }
  return { user: cred.user, staffProfile: profile };
}

export async function sendStaffResetEmail(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim().toLowerCase());
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export async function writeCloudActivityLog(params: {
  action: string;
  description: string;
  category?: string;
  actorName?: string;
  actorEmail?: string;
  actorRole?: string;
  branch?: string;
  targetType?: string;
  targetId?: string;
  ticketNumber?: string;
  changedFields?: string[];
  source?: 'client' | 'failed-login-client';
}): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) return false;

  const logId = `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const path = privatePath('activityLogs', logId);
  const isFailed = params.source === 'failed-login-client';

  // Must match firestore.rules keys().hasAll(...) and keys().hasOnly(...) exactly (14 keys)
  const payload: CentralActivityLog = {
    actorUid: user.uid,
    actorName: String(params.actorName || user.displayName || (user.isAnonymous ? 'Guest' : user.email || 'User')).slice(0, 100),
    actorEmail: isFailed ? '' : String(params.actorEmail || user.email || '').slice(0, 160),
    actorRole: String(params.actorRole || (user.isAnonymous ? 'Guest' : 'Customer')).slice(0, 40),
    branch: String(params.branch || '').slice(0, 100),
    category: String(params.category || 'POS').slice(0, 60),
    action: String(params.action || 'EVENT').slice(0, 80),
    description: String(params.description || '').slice(0, 240),
    targetType: String(params.targetType || '').slice(0, 60),
    targetId: String(params.targetId || '').slice(0, 120),
    ticketNumber: String(params.ticketNumber || '').slice(0, 60),
    changedFields: Array.isArray(params.changedFields)
      ? params.changedFields.slice(0, 30).map(x => String(x).slice(0, 80))
      : [],
    timestamp: Math.floor(Date.now()),
    source: isFailed ? 'failed-login-client' : 'client'
  };

  try {
    await setDoc(privateDoc('activityLogs', logId), payload);
    return true;
  } catch (err) {
    console.warn('Activity log write skipped:', path, err);
    return false;
  }
}

export async function syncCustomerSelfProfile(params: {
  uid: string;
  name?: string;
  phone?: string;
  email?: string;
  lastOrderAt?: number;
  lastOrderId?: string;
  createdAt?: number;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || user.uid !== params.uid) return;
  const path = privatePath('customers', params.uid);
  // Rules restrict customer writes to ONLY these 7 keys
  const payload: Record<string, unknown> = {
    uid: params.uid,
    createdAt: typeof params.createdAt === 'number' ? params.createdAt : Date.now()
  };
  if (params.name !== undefined) payload.name = params.name;
  if (params.phone !== undefined) payload.phone = params.phone;
  if (params.email !== undefined) payload.email = params.email;
  if (params.lastOrderAt !== undefined) payload.lastOrderAt = params.lastOrderAt;
  if (params.lastOrderId !== undefined) payload.lastOrderId = params.lastOrderId;

  try {
    await setDoc(privateDoc('customers', params.uid), payload, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function reserveCloudTicketNumber(baselineSeq: number): Promise<string | null> {
  if (!auth.currentUser) return null;
  const counterRef = publicDoc('config', 'ticket_sequence');
  try {
    const next = await runTransaction(db, async tx => {
      const snap = await tx.get(counterRef);
      const stored = snap.exists() ? Number(snap.data().counter || 0) : 0;
      const value = Math.max(stored, baselineSeq) + 1;
      tx.set(counterRef, { counter: value, initialized: true, updatedAt: Date.now() }, { merge: true });
      return value;
    });
    return `SNX-${String(next).padStart(4, '0')}`;
  } catch {
    return null;
  }
}

export async function persistPublicDoc(col: string, id: string, data: Record<string, unknown>): Promise<void> {
  if (!auth.currentUser) return;
  const path = publicPath(col, id);
  try {
    await setDoc(publicDoc(col, id), sanitizeFirestoreData(data), { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removePublicDoc(col: string, id: string): Promise<void> {
  if (!auth.currentUser) return;
  const path = publicPath(col, id);
  try {
    await deleteDoc(publicDoc(col, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function persistPrivateDoc(col: string, id: string, data: Record<string, unknown>): Promise<void> {
  if (!auth.currentUser) return;
  const path = privatePath(col, id);
  try {
    await setDoc(privateDoc(col, id), sanitizeFirestoreData(data), { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removePrivateDoc(col: string, id: string): Promise<void> {
  if (!auth.currentUser) return;
  const path = privatePath(col, id);
  try {
    await deleteDoc(privateDoc(col, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createCloudOrder(order: Order): Promise<void> {
  if (!auth.currentUser) return;
  const path = publicPath('orders', order.id);
  const safeStatus = order.status === 'voided' ? 'preparing' : order.status;
  const payload = sanitizeFirestoreData({
    ...order,
    status: safeStatus,
    total: order.grandTotal
  });
  try {
    await setDoc(publicDoc('orders', order.id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateCloudOrder(order: Order): Promise<void> {
  if (!auth.currentUser) return;
  const path = publicPath('orders', order.id);
  const payload = sanitizeFirestoreData({
    ...order,
    total: order.grandTotal
  });
  try {
    await setDoc(publicDoc('orders', order.id), payload, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function verifyAdminCredentialsAndCreateApproval(params: {
  adminEmail: string;
  adminPassword: string;
  approvalContext:
    | {
        type: 'void';
        orderId: string;
        managerUid: string;
        managerName: string;
        reason: string;
      }
    | {
        type: 'settlement';
        orderId: string;
        staffUid: string;
        staffRole: string;
        reason: string;
        extraDiscount: number;
        dueAmount: number;
        paidAmount: number;
        total: number;
        paymentMethod: string;
      };
}): Promise<{
  approvalId: string;
  adminUid: string;
  adminEmail: string;
  adminName: string;
}> {
  const cleanEmail = params.adminEmail.trim().toLowerCase();
  if (!cleanEmail || !params.adminPassword) {
    throw new Error('অ্যাডমিন অনুমোদনের জন্য Admin Email এবং Password দিন।');
  }

  try {
    if (secondaryAuth.currentUser) {
      await signOut(secondaryAuth);
    }
    const cred = await signInWithEmailAndPassword(secondaryAuth, cleanEmail, params.adminPassword);
    const staffSnap = await getDoc(privateDoc('staff', cred.user.uid, secondaryDb));
    if (!staffSnap.exists()) {
      throw new Error('এই অ্যাকাউন্টের কোনো Admin প্রোফাইল নেই।');
    }
    const staffData = staffSnap.data();
    if (staffData.active !== true || !isAdminRole(staffData.role)) {
      throw new Error('অনুমোদন প্রত্যাখ্যাত: এটি কোনো সক্রিয় Admin অ্যাকাউন্ট নয়।');
    }

    const adminUid = cred.user.uid;
    const adminEmail = cred.user.email || cleanEmail;
    const adminName = String(staffData.name || cred.user.displayName || 'Admin');

    if (params.approvalContext.type === 'void') {
      const approvalId = `void-${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`;
      const path = publicPath('voidApprovals', approvalId);
      try {
        await setDoc(publicDoc('voidApprovals', approvalId, secondaryDb), {
          approvalId,
          orderId: params.approvalContext.orderId,
          managerUid: params.approvalContext.managerUid,
          managerName: params.approvalContext.managerName,
          reason: params.approvalContext.reason,
          adminUid,
          adminEmail,
          adminName,
          status: 'approved',
          createdAt: Date.now()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
      return { approvalId, adminUid, adminEmail, adminName };
    } else {
      const approvalId = `settlement-${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`;
      const path = publicPath('settlementApprovals', approvalId);
      try {
        await setDoc(publicDoc('settlementApprovals', approvalId, secondaryDb), {
          approvalId,
          orderId: params.approvalContext.orderId,
          staffUid: params.approvalContext.staffUid,
          staffRole: params.approvalContext.staffRole,
          reason: params.approvalContext.reason,
          extraDiscount: Number(params.approvalContext.extraDiscount || 0),
          dueAmount: Number(params.approvalContext.dueAmount || 0),
          paidAmount: Number(params.approvalContext.paidAmount || 0),
          total: Number(params.approvalContext.total || 0),
          paymentMethod: params.approvalContext.paymentMethod,
          adminUid,
          adminEmail,
          adminName,
          status: 'approved',
          createdAt: Date.now()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
      return { approvalId, adminUid, adminEmail, adminName };
    }
  } finally {
    if (secondaryAuth.currentUser) {
      await signOut(secondaryAuth).catch(() => {});
    }
  }
}

export async function commitDueCollectionBatch(params: {
  receipt: DueCollectionReceipt;
  updatedDue: CustomerDueRecord;
  updatedOrder?: Order;
}): Promise<void> {
  if (!auth.currentUser) return;
  const path = publicPath('dueCollections', params.receipt.id);
  try {
    const batch = writeBatch(db);
    batch.set(publicDoc('dueCollections', params.receipt.id), sanitizeFirestoreData(params.receipt));
    batch.set(publicDoc('dueLedger', params.updatedDue.id), sanitizeFirestoreData(params.updatedDue), { merge: true });
    if (params.updatedOrder) {
      batch.set(
        publicDoc('orders', params.updatedOrder.id),
        sanitizeFirestoreData({ ...params.updatedOrder, total: params.updatedOrder.grandTotal }),
        { merge: true }
      );
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function lookupSingleCouponInCloud(code: string): Promise<CouponOffer | null> {
  if (!auth.currentUser) return null;
  const cleanCode = code.trim().toUpperCase();
  if (!cleanCode) return null;
  const path = privatePath('coupons', cleanCode);
  try {
    const snap = await getDoc(privateDoc('coupons', cleanCode));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      id: snap.id,
      code: String(d.code || cleanCode),
      type: d.type === 'flat' ? 'flat' : 'percent',
      value: Number(d.value || 0),
      minimum: Number(d.minimum || 0),
      from: String(d.from || ''),
      until: String(d.until || ''),
      status: d.status === 'Inactive' ? 'Inactive' : 'Active',
      createdAt: Number(d.createdAt || Date.now())
    };
  } catch (err) {
    console.warn('Coupon get failed:', path, err);
    return null;
  }
}

export function subscribePublicCollection<T>(
  colName: string,
  onData: (items: T[]) => void,
  limitCount: number = 250
): Unsubscribe {
  const path = publicPath(colName);
  const q = query(publicCol(colName), limit(limitCount));
  return onSnapshot(
    q,
    snap => {
      const rows = snap.docs.map(d => ({ ...(d.data() as Record<string, unknown>), id: d.id } as unknown as T));
      onData(rows);
    },
    error => {
      console.warn(`Public listener error (${path}):`, error);
    }
  );
}

export function subscribeDueCollectionsCloud(
  onData: (items: DueCollectionReceipt[]) => void
): Unsubscribe {
  const path = publicPath('dueCollections');
  const q = query(publicCol('dueCollections'), orderBy('createdAt', 'desc'), limit(200));
  return onSnapshot(
    q,
    snap => {
      const rows = snap.docs.map(d => ({ ...(d.data() as Record<string, unknown>), id: d.id } as DueCollectionReceipt));
      onData(rows);
    },
    error => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAdminActivityLogs(
  onData: (items: ActivityLog[]) => void
): Unsubscribe {
  const path = privatePath('activityLogs');
  const q = query(privateCol('activityLogs'), orderBy('timestamp', 'desc'), limit(200));
  return onSnapshot(
    q,
    snap => {
      const rows: ActivityLog[] = snap.docs.map(d => {
        const data = d.data();
        return {
          id: d.id,
          timestamp: Number(data.timestamp || Date.now()),
          userName: String(data.actorName || data.actorEmail || 'User'),
          role: String(data.actorRole || ''),
          action: String(data.action || ''),
          details: String(data.description || ''),
          category: String(data.category || 'POS'),
          actorUid: String(data.actorUid || ''),
          actorEmail: String(data.actorEmail || ''),
          branch: String(data.branch || ''),
          targetType: String(data.targetType || ''),
          targetId: String(data.targetId || ''),
          ticketNumber: String(data.ticketNumber || ''),
          changedFields: Array.isArray(data.changedFields) ? data.changedFields.map(String) : [],
          source: data.source === 'failed-login-client' ? 'failed-login-client' : 'client'
        };
      });
      onData(rows);
    },
    error => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAdminPrivateCollection<T>(
  colName: 'purchases' | 'coupons' | 'customers' | 'employees' | 'attendance' | 'payroll' | 'suppliers' | 'staff',
  onData: (items: T[]) => void,
  limitCount: number = 250
): Unsubscribe {
  const path = privatePath(colName);
  const q = query(privateCol(colName), limit(limitCount));
  return onSnapshot(
    q,
    snap => {
      const rows = snap.docs.map(d => ({ ...(d.data() as Record<string, unknown>), id: d.id } as unknown as T));
      onData(rows);
    },
    error => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function testLiveCloudWrite(): Promise<{ ok: boolean; message: string }> {
  if (!auth.currentUser) {
    return { ok: false, message: 'Firebase Auth সেশন চালু নেই। প্রথমে Google বা Staff অ্যাকাউন্ট দিয়ে সাইন-ইন করুন।' };
  }
  const path = publicPath('config', 'sync_ping');
  try {
    await setDoc(publicDoc('config', 'sync_ping'), { lastPing: Date.now(), uid: auth.currentUser.uid }, { merge: true });
    return { ok: true, message: 'Firebase Firestore Live Write & Rules যাচাই সফল হয়েছে!' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, message: `Sync ব্যর্থ (${path}): ${msg}` };
  }
}

export async function fetchAllAdminCollectionsForBackup(): Promise<{
  publicData: Record<string, unknown[]>;
  privateData: Record<string, unknown[]>;
}> {
  const publicCols = ['orders', 'menu', 'ingredients', 'riders', 'expenses', 'wastage', 'handovers', 'dueLedger', 'dueCollections', 'loyalty', 'config', 'voidApprovals', 'settlementApprovals'];
  const privateCols = ['purchases', 'coupons', 'customers', 'employees', 'attendance', 'payroll', 'suppliers', 'staff'];
  const publicData: Record<string, unknown[]> = {};
  const privateData: Record<string, unknown[]> = {};

  for (const col of publicCols) {
    try {
      const snap = await getDocs(query(publicCol(col), limit(500)));
      publicData[col] = snap.docs.map(d => ({ ...d.data(), id: d.id }));
    } catch {
      publicData[col] = [];
    }
  }
  for (const col of privateCols) {
    try {
      const snap = await getDocs(query(privateCol(col), limit(500)));
      privateData[col] = snap.docs.map(d => ({ ...d.data(), id: d.id }));
    } catch {
      privateData[col] = [];
    }
  }
  return { publicData, privateData };
}

export async function upsertStaffProfile(profile: {
  uid: string;
  name: string;
  email: string;
  role: UserRole | string;
  branch: string;
  active: boolean;
  employeeId?: string;
  phone?: string;
}): Promise<void> {
  const path = privatePath('staff', profile.uid);
  try {
    await setDoc(
      privateDoc('staff', profile.uid),
      sanitizeFirestoreData({
        ...profile,
        updatedAt: Date.now()
      }),
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
