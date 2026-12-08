import React, { useEffect, useState } from 'react';
import {
  X,
  Lock,
  Printer,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Banknote
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Order, PaymentMethod } from '../types';
import { formatCurrency, getTicketDisplayNumber, isOrderSettled } from '../utils/calculations';

interface SettleBillModalProps {
  order: Order | null;
  onClose: () => void;
  onSettled?: (settledOrder: Order) => void;
}

export const SettleBillModal: React.FC<SettleBillModalProps> = ({ order, onClose, onSettled }) => {
  const { settings, currentRole, settleOrder, showToast, firebaseUser, cloudStaffProfile } = useApp();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [extraDiscount, setExtraDiscount] = useState<string>('0');
  const [adjustmentNote, setAdjustmentNote] = useState<string>('');
  const [givenAmount, setGivenAmount] = useState<string>('0');
  const [markDue, setMarkDue] = useState<boolean>(false);
  const [dueCustomerName, setDueCustomerName] = useState<string>('');
  const [dueCustomerPhone, setDueCustomerPhone] = useState<string>('');
  const [adminPin, setAdminPin] = useState<string>('');
  const [adminEmail, setAdminEmail] = useState<string>('');
  const [adminPassword, setAdminPassword] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [settledSnapshot, setSettledSnapshot] = useState<Order | null>(null);

  useEffect(() => {
    if (order) {
      const initialPayMethod: PaymentMethod =
        order.paymentMethod === 'Bangla QR / bKash'
          ? 'bKash'
          : order.paymentMethod === 'Nagad Prepaid'
          ? 'Nagad'
          : order.paymentMethod === 'Due'
          ? 'Cash'
          : order.paymentMethod || 'Cash';
      setPaymentMethod(initialPayMethod);
      setExtraDiscount('0');
      setAdjustmentNote('');
      setGivenAmount(String(Math.round(order.grandTotal)));
      setMarkDue(false);
      setDueCustomerName(order.customerName || '');
      setDueCustomerPhone(order.customerPhone || '');
      setAdminPin('');
      setAdminEmail('');
      setAdminPassword('');
      setIsSubmitting(false);
      setErrorMsg('');
      setSettledSnapshot(isOrderSettled(order) ? order : null);
    }
  }, [order]);

  if (!order) return null;

  const activeOrder = settledSnapshot || order;
  const discNum = Math.max(0, Number(extraDiscount) || 0);
  const netPayable = Math.max(0, Math.round((order.grandTotal - discNum) * 100) / 100);
  const givenNum = Math.max(0, Number(givenAmount) || 0);
  const shortfall = Math.max(0, Math.round((netPayable - givenNum) * 100) / 100);
  const changeReturn = Math.max(0, Math.round((givenNum - netPayable) * 100) / 100);

  const isCloudStaff = Boolean(firebaseUser && !firebaseUser.isAnonymous && cloudStaffProfile?.active);
  const isCloudAdmin = cloudStaffProfile?.role?.toLowerCase() === 'admin';
  const needsAdminApproval =
    (discNum > 0 || shortfall > 0) && (isCloudStaff ? !isCloudAdmin : currentRole !== 'admin');

  const handleSettle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg('');
    setIsSubmitting(true);

    try {
      const res = await settleOrder({
        orderId: order.id,
        extraDiscount: discNum,
        adjustmentNote,
        givenAmount: givenNum,
        paymentMethod,
        markDue,
        dueCustomerName,
        dueCustomerPhone,
        adminPin,
        adminEmail,
        adminPassword
      });

      if (!res.success || !res.order) {
        setErrorMsg(res.error || 'বিল সেটেল করা যায়নি');
        return;
      }

      setSettledSnapshot(res.order);
      showToast(`টিকেট ${getTicketDisplayNumber(res.order)} সেটেল ও লক হয়েছে!`);
      if (onSettled) onSettled(res.order);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrint80mm = () => {
    document.body.dataset.printMode = 'receipt';
    setTimeout(() => {
      window.print();
      setTimeout(() => {
        delete document.body.dataset.printMode;
      }, 600);
    }, 100);
  };

  const ticketId = getTicketDisplayNumber(activeOrder);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-4xl rounded-3xl border border-stone-800 bg-[#141210] overflow-hidden shadow-2xl grid md:grid-cols-12 my-auto">
        {/* Left: Settlement Form */}
        <div className="md:col-span-7 p-6 space-y-5 border-b md:border-b-0 md:border-r border-stone-800">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#ff7043]">Strict Bill Settlement</span>
              <h2 className="text-xl font-black text-white flex items-center gap-2 mt-0.5">
                <span>{ticketId}</span>
                {activeOrder.tableNumber && (
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-stone-800 text-amber-300">
                    {activeOrder.tableNumber}
                  </span>
                )}
              </h2>
              <p className="text-xs text-stone-400">
                {activeOrder.customerName || 'Walk-in Guest'} • {activeOrder.orderType}
              </p>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-xl bg-stone-900 text-stone-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>

          {settledSnapshot ? (
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/25 p-5 space-y-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-7 h-7 text-emerald-400 shrink-0" />
                <div>
                  <h3 className="text-base font-black text-emerald-200">বিলটি সফলভাবে সেটেল ও লক হয়েছে</h3>
                  <p className="text-xs text-emerald-300/80">
                    পরিশোধিত: {formatCurrency(settledSnapshot.paidAmount || 0, settings.currencySymbol)}
                    {(settledSnapshot.dueAmount || 0) > 0 &&
                      ` • বাকি (Bokeya): ${formatCurrency(settledSnapshot.dueAmount || 0, settings.currencySymbol)}`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={handlePrint80mm}
                  className="px-5 py-2.5 rounded-xl bg-[#ff7043] hover:bg-[#ff5722] text-white text-xs font-black flex items-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print 80mm Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-white text-xs font-bold"
                >
                  বন্ধ করুন
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSettle} className="space-y-4 text-sm">
              {/* Payment Method */}
              <div>
                <label className="block text-xs font-bold text-stone-400 mb-1.5">পেমেন্ট মাধ্যম</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['Cash', 'bKash', 'Nagad', 'Card'] as PaymentMethod[]).map(method => (
                    <button
                      type="button"
                      key={method}
                      onClick={() => setPaymentMethod(method)}
                      className={`py-2.5 rounded-xl text-xs font-bold border transition-colors ${
                        paymentMethod === method
                          ? 'bg-[#ff7043] border-[#ff7043] text-white'
                          : 'bg-stone-900 border-stone-800 text-stone-300 hover:bg-stone-800'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              {/* Extra Discount + Reason */}
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-400 mb-1">
                    কাস্টম অতিরিক্ত ছাড় ({settings.currencySymbol})
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={order.grandTotal}
                    value={extraDiscount}
                    onChange={e => setExtraDiscount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-stone-900 border border-stone-800 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-400 mb-1">ছাড়ের কারণ / নোট</label>
                  <input
                    type="text"
                    value={adjustmentNote}
                    onChange={e => setAdjustmentNote(e.target.value)}
                    placeholder="যেমন: VIP ছাড় / সার্ভিস সমন্বয়"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-stone-900 border border-stone-800 text-white"
                  />
                </div>
              </div>

              {/* Net Payable + Given Amount */}
              <div className="rounded-2xl border border-stone-800 bg-stone-900/60 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-stone-400">পরিশোধযোগ্য নিট বিল</span>
                  <span className="text-2xl font-black font-mono text-amber-400">
                    {formatCurrency(netPayable, settings.currencySymbol)}
                  </span>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-stone-300 flex items-center gap-1.5">
                      <Banknote className="w-4 h-4 text-emerald-400" />
                      <span>প্রাপ্ত টাকা (Given Amount)</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setGivenAmount(String(netPayable))}
                      className="text-[11px] font-bold text-amber-400 hover:underline"
                    >
                      Exact ({netPayable})
                    </button>
                  </div>
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={givenAmount}
                    onChange={e => setGivenAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-stone-700 text-lg font-black text-white font-mono"
                  />
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  {changeReturn > 0 ? (
                    <span className="text-emerald-400 font-bold">
                      ফেরত দিন (Change): <strong className="font-mono text-sm">{formatCurrency(changeReturn, settings.currencySymbol)}</strong>
                    </span>
                  ) : shortfall > 0 ? (
                    <span className="text-rose-400 font-bold">
                      ঘাটতি / বাকি (Shortfall): <strong className="font-mono text-sm">{formatCurrency(shortfall, settings.currencySymbol)}</strong>
                    </span>
                  ) : (
                    <span className="text-emerald-400 font-bold">সঠিক পরিমাণ পরিশোধিত</span>
                  )}
                </div>
              </div>

              {/* Shortfall / Due Handling */}
              {shortfall > 0 && (
                <div className="rounded-2xl border border-rose-500/40 bg-rose-950/20 p-4 space-y-3">
                  <div className="flex items-start gap-2.5 text-rose-300 text-xs">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <p>
                      প্রাপ্ত টাকা মোট বিলের চেয়ে <strong>{formatCurrency(shortfall, settings.currencySymbol)}</strong> কম! সম্পূর্ণ টাকা নিন অথবা নিচে বকেয়া (Bokeya) হিসেবে মার্ক করুন।
                    </p>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={markDue}
                      onChange={e => setMarkDue(e.target.checked)}
                      className="w-4 h-4 accent-[#ff7043]"
                    />
                    <span>অবশিষ্ট টাকা বাকি (Due / Bokeya) লেজারে যোগ করুন</span>
                  </label>

                  {markDue && (
                    <div className="grid sm:grid-cols-2 gap-2.5 pt-1">
                      <input
                        type="text"
                        required
                        value={dueCustomerName}
                        onChange={e => setDueCustomerName(e.target.value)}
                        placeholder="গ্রাহকের নাম *"
                        className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-700 text-xs text-white"
                      />
                      <input
                        type="tel"
                        required
                        value={dueCustomerPhone}
                        onChange={e => setDueCustomerPhone(e.target.value)}
                        placeholder="১১ ডিজিট মোবাইল (01XXXXXXXXX) *"
                        className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-700 text-xs text-white"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Admin Approval if discount or due by non-admin */}
              {needsAdminApproval && (
                <div className="rounded-2xl border border-amber-500/40 bg-amber-950/20 p-3.5 space-y-2.5">
                  <label className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>
                      {isCloudStaff
                        ? 'ফায়ারস্টোর ডিসকাউন্ট বা বাকি অনুমোদনের জন্য Admin Email ও Password দিন'
                        : 'ডিসকাউন্ট বা বাকি অনুমোদনের জন্য Admin PIN দিন'}
                    </span>
                  </label>
                  {isCloudStaff ? (
                    <div className="grid sm:grid-cols-2 gap-2.5">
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
                  ) : (
                    <input
                      type="password"
                      required
                      value={adminPin}
                      onChange={e => setAdminPin(e.target.value)}
                      placeholder="Admin PIN (যেমন 1234)"
                      className="w-full px-3.5 py-2 rounded-xl bg-stone-900 border border-amber-500/40 text-sm text-white font-mono"
                    />
                  )}
                </div>
              )}

              {errorMsg && (
                <p className="text-xs font-bold text-rose-400 bg-rose-950/40 border border-rose-500/30 rounded-xl px-3 py-2">
                  {errorMsg}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handlePrint80mm}
                  className="px-4 py-2.5 rounded-xl border border-stone-700 bg-stone-900 hover:bg-stone-800 text-xs font-bold text-stone-200 flex items-center gap-1.5"
                >
                  <Printer className="w-4 h-4" />
                  <span>প্রিভিউ প্রিন্ট</span>
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 disabled:opacity-50 text-white text-xs font-black flex items-center gap-2 shadow-lg shadow-emerald-600/20"
                >
                  <Lock className="w-4 h-4" />
                  <span>{isSubmitting ? 'যাচাই ও সেটেল হচ্ছে...' : 'Settle & Lock Bill'}</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Right: Live 80mm Thermal Receipt Preview */}
        <div className="md:col-span-5 bg-stone-950 p-6 flex flex-col items-center justify-center">
          <div
            id="printable-receipt"
            className="w-full max-w-[300px] bg-white text-stone-900 p-4 rounded-xl shadow-lg font-mono text-[11px] leading-snug"
          >
            <div className="text-center border-b border-dashed border-stone-400 pb-2.5 mb-2.5">
              <p className="text-sm font-black tracking-tight">{settings.restaurantName}</p>
              <p className="text-[10px] text-stone-600">{settings.activeBranch || settings.restaurantAddress}</p>
              <p className="text-[10px] text-stone-600">Tel: {settings.restaurantPhone}</p>
              {settings.vatRegNo && <p className="text-[10px] text-stone-600">VAT: {settings.vatRegNo}</p>}
            </div>

            <div className="space-y-0.5 border-b border-dashed border-stone-400 pb-2 mb-2 text-[10px]">
              <div className="flex justify-between">
                <span>Ticket:</span>
                <strong>{ticketId}</strong>
              </div>
              <div className="flex justify-between">
                <span>Date:</span>
                <span>{new Date(activeOrder.timestamp).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Type:</span>
                <span>
                  {activeOrder.orderType}
                  {activeOrder.tableNumber ? ` (${activeOrder.tableNumber})` : ''}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Guest:</span>
                <span>{activeOrder.customerName || 'Walk-in'}</span>
              </div>
            </div>

            <div className="space-y-1 border-b border-dashed border-stone-400 pb-2 mb-2">
              {activeOrder.items.map(it => (
                <div key={it.id} className="flex justify-between gap-2">
                  <span className="truncate">
                    {it.quantity}x {it.name}
                  </span>
                  <span className="shrink-0">৳{(it.price * it.quantity).toFixed(0)}</span>
                </div>
              ))}
            </div>

            <div className="space-y-0.5 text-[10px]">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>৳{activeOrder.subtotal.toFixed(0)}</span>
              </div>
              {(activeOrder.discount + (!settledSnapshot ? discNum : 0)) > 0 && (
                <div className="flex justify-between">
                  <span>Discount:</span>
                  <span>-৳{(activeOrder.discount + (!settledSnapshot ? discNum : 0)).toFixed(0)}</span>
                </div>
              )}
              {activeOrder.tax > 0 && (
                <div className="flex justify-between">
                  <span>VAT:</span>
                  <span>৳{activeOrder.tax.toFixed(0)}</span>
                </div>
              )}
              {(activeOrder.deliveryCharge || 0) > 0 && (
                <div className="flex justify-between">
                  <span>Delivery:</span>
                  <span>৳{(activeOrder.deliveryCharge || 0).toFixed(0)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs font-black border-t border-dashed border-stone-400 pt-1 mt-1">
                <span>NET TOTAL:</span>
                <span>৳{(settledSnapshot ? settledSnapshot.grandTotal : netPayable).toFixed(0)}</span>
              </div>
              <div className="flex justify-between">
                <span>Paid ({paymentMethod}):</span>
                <span>৳{(settledSnapshot ? settledSnapshot.paidAmount || 0 : Math.min(netPayable, givenNum)).toFixed(0)}</span>
              </div>
              {(settledSnapshot ? settledSnapshot.dueAmount || 0 : markDue ? shortfall : 0) > 0 && (
                <div className="flex justify-between font-bold text-rose-700">
                  <span>DUE (Bokeya):</span>
                  <span>৳{(settledSnapshot ? settledSnapshot.dueAmount || 0 : shortfall).toFixed(0)}</span>
                </div>
              )}
            </div>

            <div className="text-center border-t border-dashed border-stone-400 pt-2 mt-3 text-[10px] text-stone-600">
              <p className="font-bold">Thank you for dining with SNAXXORY!</p>
              <p>Powered by SNAXXORY OrderFlame OS</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
