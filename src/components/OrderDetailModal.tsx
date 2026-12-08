import React, { useState } from 'react';
import {
  X,
  Printer,
  Trash2,
  ShieldAlert,
  ArrowRightLeft,
  CheckCircle2,
  Receipt
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TABLE_LIST } from '../initialData';
import { Order } from '../types';
import { formatCurrency, getTicketDisplayNumber, isOrderSettled, isOrderVoided } from '../utils/calculations';

/* ================= ORDER DETAIL MODAL ================= */
export const OrderDetailModal: React.FC<{
  order: Order | null;
  onClose: () => void;
}> = ({ order, onClose }) => {
  const { settings } = useApp();
  if (!order) return null;

  const handlePrint = () => {
    document.body.dataset.printMode = 'full';
    setTimeout(() => {
      window.print();
      setTimeout(() => {
        delete document.body.dataset.printMode;
      }, 600);
    }, 100);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div
        id="printable-full-report"
        className="w-full max-w-2xl rounded-3xl border border-stone-800 bg-[#161412] text-stone-100 p-6 space-y-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-stone-800 pb-4">
          <div>
            <p className="text-xs font-bold text-[#ff7043] uppercase tracking-wider flex items-center gap-1.5">
              <Receipt className="w-4 h-4" />
              <span>Order Invoice &amp; Audit Sheet</span>
            </p>
            <h2 className="text-2xl font-black text-white font-mono mt-1">{getTicketDisplayNumber(order)}</h2>
            <p className="text-xs text-stone-400">
              {new Date(order.timestamp).toLocaleString()} • {order.branchName || settings.activeBranch}
            </p>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl bg-stone-900 text-stone-400 hover:text-white print:hidden">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 text-xs">
          <div className="rounded-2xl border border-stone-800 bg-stone-900/50 p-4 space-y-1">
            <p className="text-stone-400 font-bold uppercase">Customer Info</p>
            <p className="text-sm font-bold text-white">{order.customerName || 'Walk-in Guest'}</p>
            {order.customerPhone && <p className="text-stone-300">Phone: {order.customerPhone}</p>}
            {order.deliveryAddress && <p className="text-stone-400">Address: {order.deliveryAddress}</p>}
            {order.notes && <p className="text-amber-300">Note: {order.notes}</p>}
          </div>

          <div className="rounded-2xl border border-stone-800 bg-stone-900/50 p-4 space-y-1">
            <p className="text-stone-400 font-bold uppercase">Status &amp; Settlement</p>
            <p className="text-sm font-bold text-white uppercase">{order.status.replace(/_/g, ' ')}</p>
            <p className="text-stone-300">
              Type: {order.orderType} {order.tableNumber ? `(${order.tableNumber})` : ''}
            </p>
            <p className="text-stone-300">Method: {order.paymentMethod}</p>
            {order.settlementApprovedBy && <p className="text-amber-300">Approved by: {order.settlementApprovedBy}</p>}
            {order.voidReason && <p className="text-rose-400">Void Reason: {order.voidReason}</p>}
          </div>
        </div>

        <div className="rounded-2xl border border-stone-800 overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-stone-900 text-stone-400 font-bold uppercase">
              <tr>
                <th className="px-4 py-2.5">Item</th>
                <th className="px-4 py-2.5 text-center">Qty</th>
                <th className="px-4 py-2.5 text-right">Price</th>
                <th className="px-4 py-2.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-800">
              {order.items.map(it => (
                <tr key={it.id}>
                  <td className="px-4 py-2.5 font-semibold text-white">{it.name}</td>
                  <td className="px-4 py-2.5 text-center font-mono">{it.quantity}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{formatCurrency(it.price, settings.currencySymbol)}</td>
                  <td className="px-4 py-2.5 text-right font-mono font-bold">
                    {formatCurrency(it.price * it.quantity, settings.currencySymbol)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-2xl border border-stone-800 bg-stone-900/50 p-4 space-y-1.5 text-xs">
          <div className="flex justify-between text-stone-400">
            <span>Subtotal</span>
            <span className="font-mono">{formatCurrency(order.subtotal, settings.currencySymbol)}</span>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-emerald-400">
              <span>Discount {order.adjustmentNote ? `(${order.adjustmentNote})` : ''}</span>
              <span className="font-mono">-{formatCurrency(order.discount, settings.currencySymbol)}</span>
            </div>
          )}
          {order.tax > 0 && (
            <div className="flex justify-between text-stone-400">
              <span>VAT</span>
              <span className="font-mono">{formatCurrency(order.tax, settings.currencySymbol)}</span>
            </div>
          )}
          {(order.deliveryCharge || 0) > 0 && (
            <div className="flex justify-between text-stone-400">
              <span>Delivery Fee</span>
              <span className="font-mono">{formatCurrency(order.deliveryCharge || 0, settings.currencySymbol)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-black text-white pt-2 border-t border-stone-800">
            <span>Grand Total</span>
            <span className="font-mono text-[#ff7043]">{formatCurrency(order.grandTotal, settings.currencySymbol)}</span>
          </div>
          <div className="flex justify-between text-emerald-400 font-bold">
            <span>Paid Collected</span>
            <span className="font-mono">
              {formatCurrency(order.paidAmount ?? (isOrderSettled(order) ? order.grandTotal : 0), settings.currencySymbol)}
            </span>
          </div>
          {(order.dueAmount || 0) > 0 && (
            <div className="flex justify-between text-rose-400 font-bold">
              <span>Remaining Due (Bokeya)</span>
              <span className="font-mono">{formatCurrency(order.dueAmount || 0, settings.currencySymbol)}</span>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 print:hidden">
          <button
            onClick={handlePrint}
            className="px-4 py-2 rounded-xl bg-[#ff7043] hover:bg-[#ff5722] text-white text-xs font-black flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            <span>প্রিন্ট করুন</span>
          </button>
          <button onClick={onClose} className="px-4 py-2 rounded-xl bg-stone-800 text-stone-200 text-xs font-bold">
            বন্ধ করুন
          </button>
        </div>
      </div>
    </div>
  );
};

/* ================= VOID ORDER MODAL ================= */
export const VoidOrderModal: React.FC<{
  order: Order | null;
  onClose: () => void;
}> = ({ order, onClose }) => {
  const { currentRole, voidOrder, showToast, firebaseUser, cloudStaffProfile } = useApp();
  const [reason, setReason] = useState('');
  const [adminPin, setAdminPin] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!order) return null;

  const isCloudStaff = Boolean(firebaseUser && !firebaseUser.isAnonymous && cloudStaffProfile?.active);
  const cloudRoleLower = (cloudStaffProfile?.role || '').toLowerCase();
  const isCloudAdmin = cloudRoleLower === 'admin';
  const isCloudManager = cloudRoleLower === 'manager';

  const isVoidEligible = !(
    isOrderVoided(order) ||
    isOrderSettled(order) ||
    (order.paidAmount || 0) > 0 ||
    (order.dueAmount || 0) > 0 ||
    ['delivered', 'completed'].includes(order.status)
  );

  const cloudRoleBlocked = isCloudStaff && !isCloudAdmin && !isCloudManager;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !isVoidEligible || cloudRoleBlocked) return;
    setErrorMsg('');
    setIsSubmitting(true);

    try {
      const res = await voidOrder({
        orderId: order.id,
        reason,
        adminPin,
        adminEmail,
        adminPassword
      });
      if (!res.success) {
        setErrorMsg(res.error || 'Void করা যায়নি');
        return;
      }
      showToast(`${getTicketDisplayNumber(order)} বাতিল (Void) এবং কাঁচামাল স্টকে ফেরত দেওয়া হয়েছে`);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-3xl border border-rose-500/40 bg-[#161412] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-black text-rose-400 flex items-center gap-2">
            <Trash2 className="w-5 h-5" />
            <span>অর্ডার বাতিল (Void {getTicketDisplayNumber(order)})</span>
          </h3>
          <button onClick={onClose} className="p-1 text-stone-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-stone-400">
          এই অর্ডারটি Void করলে রেসিপি অনুযায়ী ব্যবহৃত কাঁচামাল স্বয়ংক্রিয়ভাবে ইনভেন্টরি স্টকে ফেরত যোগ হবে।
        </p>

        {!isVoidEligible && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 text-xs font-bold text-rose-300">
            সেটেল করা, আংশিক/পূর্ণ পরিশোধিত, বাকি থাকা অথবা ডেলিভারি সম্পন্ন অর্ডার Void করা যাবে না।
          </div>
        )}

        {cloudRoleBlocked && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-3 text-xs font-bold text-amber-300">
            ক্লাউড রুল অনুযায়ী শুধুমাত্র Admin অথবা Manager (Admin অনুমোদনসহ) অর্ডার Void করতে পারবেন।
          </div>
        )}

        <form onSubmit={handleConfirm} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-bold text-stone-300 mb-1">বাতিলের সুস্পষ্ট কারণ *</label>
            <textarea
              required
              minLength={4}
              rows={2}
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder="যেমন: কাস্টমার অর্ডার পরিবর্তন করেছে..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-stone-900 border border-stone-800 text-white"
            />
          </div>

          {isCloudStaff && isCloudManager && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-950/20 p-3 space-y-2">
              <label className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>Manager Void এর জন্য Admin Email ও Password দিন *</span>
              </label>
              <input
                type="email"
                required
                value={adminEmail}
                onChange={e => setAdminEmail(e.target.value)}
                placeholder="Admin Email *"
                className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-amber-500/40 text-xs text-white font-mono"
              />
              <input
                type="password"
                required
                value={adminPassword}
                onChange={e => setAdminPassword(e.target.value)}
                placeholder="Admin Password *"
                className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-amber-500/40 text-xs text-white"
              />
            </div>
          )}

          {!isCloudStaff && currentRole !== 'admin' && (
            <div>
              <label className="text-xs font-bold text-amber-300 flex items-center gap-1.5 mb-1">
                <ShieldAlert className="w-4 h-4" />
                <span>Admin PIN অনুমোদন প্রয়োজন *</span>
              </label>
              <input
                type="password"
                required
                value={adminPin}
                onChange={e => setAdminPin(e.target.value)}
                placeholder="Admin PIN দিন"
                className="w-full px-3.5 py-2.5 rounded-xl bg-stone-900 border border-amber-500/40 text-white font-mono"
              />
            </div>
          )}

          {errorMsg && <p className="text-xs font-bold text-rose-400">{errorMsg}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-stone-800 text-xs font-bold">
              থাক
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !isVoidEligible || cloudRoleBlocked}
              className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-black"
            >
              {isSubmitting ? 'প্রসেস হচ্ছে...' : 'Void কনফার্ম করুন'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ================= TRANSFER / MERGE TABLE MODAL ================= */
export const TransferTableModal: React.FC<{
  order: Order | null;
  onClose: () => void;
}> = ({ order, onClose }) => {
  const { getActiveTableOrder, transferOrMergeTableOrder, showToast } = useApp();
  const [selectedTable, setSelectedTable] = useState<string>('');

  if (!order) return null;

  const availableTargets = TABLE_LIST.filter(t => t !== order.tableNumber);
  const effectiveTarget = selectedTable || availableTargets[0];
  const targetActive = getActiveTableOrder(effectiveTarget);

  const handleConfirm = () => {
    const res = transferOrMergeTableOrder(order.id, effectiveTarget);
    showToast(res.message);
    if (res.success) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-3xl border border-stone-800 bg-[#161412] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-black text-white flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5 text-[#ff7043]" />
            <span>টেবিল ট্রান্সফার / মার্জ</span>
          </h3>
          <button onClick={onClose} className="p-1 text-stone-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-stone-400">
          বর্তমান টিকেট <strong className="text-white font-mono">{getTicketDisplayNumber(order)}</strong> ({order.tableNumber}) কোন টেবিলে পাঠাবেন?
        </p>

        <div className="grid grid-cols-3 gap-2">
          {availableTargets.map(tbl => {
            const occupied = Boolean(getActiveTableOrder(tbl));
            const selected = effectiveTarget === tbl;
            return (
              <button
                type="button"
                key={tbl}
                onClick={() => setSelectedTable(tbl)}
                className={`p-2.5 rounded-xl border text-xs font-bold text-left transition-all ${
                  selected
                    ? 'bg-[#ff7043] border-[#ff7043] text-white'
                    : occupied
                    ? 'bg-amber-950/30 border-amber-500/40 text-amber-300'
                    : 'bg-stone-900 border-stone-800 text-stone-300'
                }`}
              >
                <div>{tbl}</div>
                <div className="text-[10px] opacity-80">{occupied ? 'Occupied (Merge)' : 'Free (Move)'}</div>
              </button>
            );
          })}
        </div>

        {targetActive && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-950/20 p-3 text-xs text-amber-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              {effectiveTarget} এ ইতোমধ্যে টিকেট <strong>{getTicketDisplayNumber(targetActive)}</strong> চলছে — দুটি অর্ডার একসাথে মার্জ হবে।
            </span>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl bg-stone-800 text-xs font-bold">
            বাতিল
          </button>
          <button
            onClick={handleConfirm}
            className="px-5 py-2 rounded-xl bg-[#ff7043] hover:bg-[#ff5722] text-white text-xs font-black"
          >
            {targetActive ? `${effectiveTarget} এ মার্জ করুন` : `${effectiveTarget} এ ট্রান্সফার করুন`}
          </button>
        </div>
      </div>
    </div>
  );
};
