import React, { useMemo, useState } from 'react';
import {
  Bike,
  Phone,
  MapPin,
  PackageCheck,
  Navigation,
  Wallet,
  CheckCircle2,
  Clock,
  Lock,
  Monitor,
  ArrowRight,
  Globe
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency, getTicketDisplayNumber, isOrderVoided } from '../utils/calculations';

export const RiderPortalView: React.FC = () => {
  const {
    riders,
    orders,
    handovers,
    activeUser,
    currentRole,
    settings,
    setAppMode,
    setIsLocked,
    riderPickUpOrder,
    riderCompleteDelivery,
    submitRiderHandover,
    showToast
  } = useApp();

  const matchedRider =
    riders.find(r => r.name.toLowerCase() === activeUser.name.toLowerCase()) || riders[0];

  const [selectedRiderId, setSelectedRiderId] = useState<string>(matchedRider?.id || '');
  const activeRider = riders.find(r => r.id === selectedRiderId) || matchedRider;

  const [depositAmount, setDepositAmount] = useState<string>('');

  const riderOrders = useMemo(() => {
    if (!activeRider) return [];
    return orders.filter(
      o =>
        o.orderType === 'Delivery' &&
        (o.riderId === activeRider.id || o.riderName === activeRider.name) &&
        !isOrderVoided(o) &&
        o.status !== 'merged'
    );
  }, [orders, activeRider]);

  const activeDeliveries = useMemo(
    () => riderOrders.filter(o => o.status === 'assigned_to_rider' || o.status === 'out_for_delivery'),
    [riderOrders]
  );

  const completedDeliveries = useMemo(
    () => riderOrders.filter(o => o.status === 'delivered' || o.status === 'settled_locked'),
    [riderOrders]
  );

  const codCollected = useMemo(
    () =>
      completedDeliveries
        .filter(o => o.paymentMethod === 'Cash on Delivery' || o.paymentMethod === 'Cash')
        .reduce((sum, o) => sum + o.grandTotal, 0),
    [completedDeliveries]
  );

  const riderHandovers = useMemo(
    () => (activeRider ? handovers.filter(h => h.riderId === activeRider.id) : []),
    [handovers, activeRider]
  );

  const depositedTotal = useMemo(
    () =>
      riderHandovers
        .filter(h => h.status === 'received')
        .reduce((sum, h) => sum + h.amount, 0),
    [riderHandovers]
  );

  const pendingHandoverTotal = useMemo(
    () =>
      riderHandovers
        .filter(h => h.status === 'pending')
        .reduce((sum, h) => sum + h.amount, 0),
    [riderHandovers]
  );

  const cashDueToHandover = Math.max(0, codCollected - depositedTotal);

  const handleHandoverSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRider) return;
    const amt = Number(depositAmount);
    const res = submitRiderHandover(activeRider.id, amt);
    if (!res.success) {
      showToast(res.error || 'সঠিক পরিমাণ দিন');
      return;
    }
    setDepositAmount('');
    showToast(`৳${amt} ক্যাশ জমা রিকোয়েস্ট পাঠানো হয়েছে`);
  };

  return (
    <div className="min-h-screen bg-[#0c0a09] text-stone-100 p-4 sm:p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Rider Portal Header */}
        <div className="rounded-2xl border border-stone-800 bg-[#161412] p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-teal-600/20 border border-teal-500/40 flex items-center justify-center text-teal-400">
              <Bike className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-white">
                {activeRider ? activeRider.name : 'Rider Portal'}
              </h1>
              <p className="text-xs text-stone-400">
                {activeRider ? `${activeRider.vehicle} • ${activeRider.phone}` : 'No rider profile configured'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {currentRole !== 'rider' && riders.length > 0 && (
              <select
                value={activeRider?.id || ''}
                onChange={e => setSelectedRiderId(e.target.value)}
                className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-700 text-xs font-bold text-white"
              >
                {riders.map(r => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            )}

            {currentRole !== 'rider' && (
              <button
                onClick={() => setAppMode('pos')}
                className="px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-bold text-stone-200 flex items-center gap-1.5"
              >
                <Monitor className="w-3.5 h-3.5 text-[#ff7043]" />
                <span>POS টার্মিনাল</span>
              </button>
            )}

            <button
              onClick={() => setAppMode('storefront')}
              className="px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-bold text-amber-300 flex items-center gap-1.5"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Storefront</span>
            </button>

            <button
              onClick={() => setIsLocked(true)}
              className="px-3.5 py-2 rounded-xl bg-[#ff7043]/15 hover:bg-[#ff7043]/25 border border-[#ff7043]/40 text-[#ff8a65] text-xs font-bold flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>রোল / পিন পরিবর্তন</span>
            </button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-stone-800 bg-[#161412] p-4">
            <p className="text-xs font-bold text-stone-400">চলমান ডেলিভারি</p>
            <p className="text-2xl font-black text-white mt-1 font-mono">{activeDeliveries.length}</p>
          </div>
          <div className="rounded-2xl border border-stone-800 bg-[#161412] p-4">
            <p className="text-xs font-bold text-stone-400">মোট COD সংগ্রহ</p>
            <p className="text-2xl font-black text-emerald-400 mt-1 font-mono">
              {formatCurrency(codCollected, settings.currencySymbol)}
            </p>
          </div>
          <div className="rounded-2xl border border-stone-800 bg-[#161412] p-4">
            <p className="text-xs font-bold text-stone-400">জমাকৃত (Confirmed)</p>
            <p className="text-2xl font-black text-sky-400 mt-1 font-mono">
              {formatCurrency(depositedTotal, settings.currencySymbol)}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-500/40 bg-amber-950/20 p-4">
            <p className="text-xs font-bold text-amber-300">ক্যাশে জমা বাকি (Due)</p>
            <p className="text-2xl font-black text-amber-400 mt-1 font-mono">
              {formatCurrency(cashDueToHandover, settings.currencySymbol)}
            </p>
            {pendingHandoverTotal > 0 && (
              <p className="text-[11px] text-amber-300/80 mt-0.5">
                পেন্ডিং কনফার্ম: {formatCurrency(pendingHandoverTotal, settings.currencySymbol)}
              </p>
            )}
          </div>
        </div>

        {/* Active Delivery Queue + Cash Handover Form */}
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Active Delivery Cards */}
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Navigation className="w-5 h-5 text-[#ff7043]" />
              <span>অ্যাসাইনকৃত ডেলিভারি তালিকা</span>
            </h2>

            {activeDeliveries.length === 0 ? (
              <div className="rounded-2xl border border-stone-800 bg-[#161412] p-8 text-center text-stone-500 text-sm">
                এই মুহূর্তে আপনার কোনো অ্যাসাইনকৃত ডেলিভারি নেই।
              </div>
            ) : (
              activeDeliveries.map(order => {
                const isPicked = order.status === 'out_for_delivery';
                const isCod = order.paymentMethod === 'Cash on Delivery' || order.paymentMethod === 'Cash';
                return (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-stone-800 bg-[#161412] p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="font-mono font-black text-base text-white">
                          {getTicketDisplayNumber(order)}
                        </span>
                        <p className="text-sm font-bold text-stone-200 mt-0.5">{order.customerName}</p>
                      </div>
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg uppercase ${
                          isPicked
                            ? 'bg-sky-500/15 text-sky-300'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {isPicked ? 'পথে আছে (Out)' : 'পিকআপের অপেক্ষায়'}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs text-stone-300">
                      <p className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-[#ff7043] shrink-0 mt-0.5" />
                        <span>{order.deliveryAddress || 'Address not provided'}</span>
                      </p>
                      {order.customerPhone && (
                        <p className="flex items-center gap-2">
                          <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                          <a href={`tel:${order.customerPhone}`} className="text-emerald-300 font-bold hover:underline">
                            {order.customerPhone}
                          </a>
                        </p>
                      )}
                    </div>

                    <div className="rounded-xl bg-stone-900/70 border border-stone-800 p-3 flex items-center justify-between">
                      <div>
                        <p className="text-[11px] text-stone-400">পেমেন্ট ধরন</p>
                        <p className={`text-xs font-black ${isCod ? 'text-amber-400' : 'text-emerald-400'}`}>
                          {isCod ? `ক্যাশ সংগ্রহ করুন (COD)` : `অগ্রিম পরিশোধিত (${order.paymentMethod})`}
                        </p>
                      </div>
                      <span className="text-lg font-black font-mono text-white">
                        {formatCurrency(order.grandTotal, settings.currencySymbol)}
                      </span>
                    </div>

                    <div className="flex justify-end">
                      {!isPicked ? (
                        <button
                          onClick={() => {
                            riderPickUpOrder(order.id);
                            showToast(`${getTicketDisplayNumber(order)} পিকআপ সম্পন্ন হয়েছে`);
                          }}
                          className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                        >
                          <PackageCheck className="w-4 h-4" />
                          <span>Mark Picked Up (পিকআপ করুন)</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            riderCompleteDelivery(order.id);
                            showToast(`${getTicketDisplayNumber(order)} ডেলিভারি সম্পন্ন!`);
                          }}
                          className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Mark Delivered (ডেলিভারি সম্পন্ন)</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Submit Cash Deposit Handover */}
          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Wallet className="w-5 h-5 text-amber-400" />
              <span>ক্যাশিয়ারের কাছে COD জমা</span>
            </h2>

            <form
              onSubmit={handleHandoverSubmit}
              className="rounded-2xl border border-stone-800 bg-[#161412] p-5 space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-stone-400 mb-1.5">
                  জমা টাকার পরিমাণ ({settings.currencySymbol})
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={1}
                    required
                    value={depositAmount}
                    onChange={e => setDepositAmount(e.target.value)}
                    placeholder={cashDueToHandover > 0 ? String(cashDueToHandover) : '500'}
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-stone-900 border border-stone-800 text-sm text-white font-mono"
                  />
                  {cashDueToHandover > 0 && (
                    <button
                      type="button"
                      onClick={() => setDepositAmount(String(cashDueToHandover))}
                      className="px-3 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-bold text-amber-300"
                    >
                      সব ({cashDueToHandover})
                    </button>
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#ff7043] hover:bg-[#ff5722] text-white text-xs font-black flex items-center justify-center gap-2 transition-colors"
              >
                <span>ক্যাশ জমা রিকোয়েস্ট পাঠান</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Handover History */}
            <div className="rounded-2xl border border-stone-800 bg-[#161412] p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400">জমা প্রদানের ইতিহাস</h3>
              {riderHandovers.length === 0 ? (
                <p className="text-xs text-stone-500 py-4 text-center">কোনো ক্যাশ জমা রেকর্ড নেই।</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {riderHandovers.map(h => (
                    <div
                      key={h.id}
                      className="flex items-center justify-between rounded-xl border border-stone-800 bg-stone-900/60 px-3 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-white font-mono">
                          {formatCurrency(h.amount, settings.currencySymbol)}
                        </p>
                        <p className="text-[11px] text-stone-500">
                          {h.dateStr} • {new Date(h.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-1 rounded-lg font-bold flex items-center gap-1 ${
                          h.status === 'received'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {h.status === 'received' ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Confirmed</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5" />
                            <span>Pending</span>
                          </>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
