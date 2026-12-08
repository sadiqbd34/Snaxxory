import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Order } from '../types';
import {
  formatCurrency,
  getTicketDisplayNumber,
  getTodayStr,
  isOrderSettled,
  isOrderVoided
} from '../utils/calculations';
import { ReceiptModal } from './ReceiptModal';
import { SettleBillModal } from './SettleBillModal';
import { VoidOrderModal } from './OrderDetailModal';
import { ProductIconGrid } from './ProductIconGrid';
import {
  ClipboardList,
  Clock,
  Printer,
  CheckCircle2,
  AlertCircle,
  Utensils,
  ShoppingBag,
  Bike,
  User,
  Radio,
  Lock,
  Trash2,
  MessageCircle,
  Inbox
} from 'lucide-react';

type OrderFilter = 'all' | 'unsettled' | 'settled' | 'due' | 'voided' | 'merged';

export const OrdersView: React.FC = () => {
  const {
    orders,
    riders,
    handovers,
    receiveOnlineOrder,
    assignRiderToOrder,
    confirmRiderHandover,
    settings,
    isSyncing,
    currentRole,
    showToast
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<OrderFilter>('all');
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<Order | null>(null);
  const [settleTarget, setSettleTarget] = useState<Order | null>(null);
  const [voidTarget, setVoidTarget] = useState<Order | null>(null);

  const pendingHandovers = useMemo(
    () => handovers.filter(h => h.status === 'pending'),
    [handovers]
  );

  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      if (statusFilter === 'all') return true;
      if (statusFilter === 'unsettled') {
        return !isOrderSettled(o) && !isOrderVoided(o) && o.status !== 'merged';
      }
      if (statusFilter === 'settled') return isOrderSettled(o);
      if (statusFilter === 'due') return (o.dueAmount || 0) > 0;
      if (statusFilter === 'voided') return isOrderVoided(o);
      if (statusFilter === 'merged') return o.status === 'merged';
      return true;
    });
  }, [orders, statusFilter]);

  const todayStr = getTodayStr();
  const activeTodayOrders = orders.filter(
    o => (o.dateStr || getTodayStr(o.timestamp)) === todayStr && !isOrderVoided(o) && o.status !== 'merged'
  );
  const todayRevenue = activeTodayOrders.reduce((sum, o) => sum + o.grandTotal, 0);
  const todayProfit = activeTodayOrders.reduce((sum, o) => sum + o.netProfit, 0);

  const buildWhatsAppHref = (order: Order) => {
    const cleanPhone = (order.customerPhone || '').replace(/\D/g, '');
    const intl = cleanPhone.startsWith('88') ? cleanPhone : `88${cleanPhone}`;
    const msg = encodeURIComponent(
      `ধন্যবাদ ${order.customerName || 'Guest'}! আপনার SNAXXORY অর্ডার ${getTicketDisplayNumber(order)} (৳${order.grandTotal}) আপডেট: ${order.status.replace(/_/g, ' ')}.`
    );
    return `https://wa.me/${intl}?text=${msg}`;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-24">
      {/* Pending Rider Cash Handover Alert Banner */}
      {pendingHandovers.length > 0 && currentRole !== 'kitchen' && (
        <div className="rounded-2xl border border-teal-500/40 bg-teal-950/30 p-4 space-y-3">
          <div className="flex items-center gap-2 text-teal-300 text-xs font-black uppercase tracking-wider">
            <Bike className="w-4 h-4" />
            <span>রাইডার COD ক্যাশ জমা রিকোয়েস্ট ({pendingHandovers.length})</span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {pendingHandovers.map(h => (
              <div
                key={h.id}
                className="rounded-xl border border-teal-500/30 bg-[#141210] p-3 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-white">{h.riderName}</p>
                  <p className="text-xs font-mono text-amber-400 font-black">
                    {formatCurrency(h.amount, settings.currencySymbol)}
                  </p>
                </div>
                <button
                  onClick={() => {
                    confirmRiderHandover(h.id);
                    showToast(`${h.riderName} এর ৳${h.amount} ক্যাশ রিসিভ কনফার্ম হয়েছে`);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-black"
                >
                  ক্যাশ গ্রহণ করুন
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Banner KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-stone-400 block mb-1">আজকের কার্যকরী অর্ডার</span>
            <span className="text-2xl font-bold font-mono text-white">{activeTodayOrders.length}</span>
            <span className="text-xs text-stone-500 block mt-0.5">Void/Merged বাদে</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#221c17] border border-[#2d241e] flex items-center justify-center text-[#ff5722]">
            <ClipboardList className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-stone-400 block mb-1">আজকের মোট বিক্রয়</span>
            <span className="text-2xl font-bold font-mono text-[#ff5722]">
              {formatCurrency(todayRevenue, settings.currencySymbol)}
            </span>
            <span className="text-xs text-stone-500 block mt-0.5">সব চ্যানেল মিলে</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#221c17] border border-[#2d241e] flex items-center justify-center text-[#ff5722]">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-stone-400 block mb-1">আজকের গ্রস লাভ</span>
            <span className="text-2xl font-bold font-mono text-emerald-400">
              +{formatCurrency(todayProfit, settings.currencySymbol)}
            </span>
            <span className="text-xs text-stone-500 block mt-0.5">উৎপাদন খরচ বাদ দিয়ে</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#221c17] border border-[#2d241e] flex items-center justify-center text-emerald-400">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#282320] pb-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {([
            { id: 'all', label: 'সব অর্ডার' },
            { id: 'unsettled', label: 'অনিষ্পন্ন (Unsettled)' },
            { id: 'settled', label: 'সেটেল ও লকড' },
            { id: 'due', label: 'বাকি (Bokeya)' },
            { id: 'voided', label: 'বাতিল (Voided)' },
            { id: 'merged', label: 'মার্জড (Merged)' }
          ] as const).map(tab => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                statusFilter === tab.id
                  ? 'bg-[#ff5722] text-white shadow-md'
                  : 'bg-[#181614] text-stone-400 hover:text-white border border-[#282320]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs text-stone-400">
          <Radio className={`w-3.5 h-3.5 ${isSyncing ? 'text-amber-400 animate-spin' : 'text-emerald-400'}`} />
          <span className="font-mono">{filteredOrders.length} টি অর্ডার</span>
        </div>
      </div>

      {/* Orders Cards */}
      {filteredOrders.length === 0 ? (
        <div className="text-center py-16 bg-[#181614] border border-[#282320] rounded-2xl text-stone-500">
          <AlertCircle className="w-10 h-10 mx-auto text-stone-600 mb-2" />
          <p className="text-sm">কোনো অর্ডার পাওয়া যায়নি</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredOrders.map(order => {
            const settled = isOrderSettled(order);
            const isVoid = isOrderVoided(order);
            const isMerged = order.status === 'merged';
            const isPendingReceive = order.status === 'pending_receive';

            return (
              <div
                key={order.id}
                className={`bg-[#181614] border rounded-2xl p-4 flex flex-col justify-between shadow-md space-y-3 ${
                  isVoid
                    ? 'border-rose-500/40 opacity-80'
                    : isMerged
                    ? 'border-stone-700 opacity-75'
                    : settled
                    ? 'border-emerald-500/40'
                    : 'border-amber-500/40'
                }`}
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-start justify-between pb-2.5 border-b border-[#282320] gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-black text-white font-mono text-base">
                          {getTicketDisplayNumber(order)}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#221c17] text-[#ff7043] border border-[#382015] flex items-center gap-1">
                          {order.orderType === 'Dine In' && <Utensils className="w-2.5 h-2.5" />}
                          {order.orderType === 'Takeaway' && <ShoppingBag className="w-2.5 h-2.5" />}
                          {order.orderType === 'Delivery' && <Bike className="w-2.5 h-2.5" />}
                          {order.tableNumber ? `${order.orderType} (${order.tableNumber})` : order.orderType}
                        </span>
                        {order.source === 'storefront' && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300">
                            ONLINE
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-stone-500 font-mono mt-0.5">
                        <span>{new Date(order.timestamp).toLocaleTimeString()}</span>
                        <span>·</span>
                        <span className="flex items-center gap-1 text-stone-400">
                          <User className="w-2.5 h-2.5" />
                          {order.customerName || order.cashierName || 'Guest'}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2 py-1 rounded-lg uppercase shrink-0 ${
                        isVoid
                          ? 'bg-rose-500/15 text-rose-400'
                          : settled
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : isPendingReceive
                          ? 'bg-sky-500/15 text-sky-300'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {order.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  {/* Items */}
                  <div className="py-2.5 space-y-1.5 text-xs">
                    {order.items.map((it, idx) => (
                      <div key={idx} className="flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-6 h-6 rounded-lg overflow-hidden bg-[#221e1a] border border-[#2c2622] shrink-0">
                            <ProductIconGrid
                              itemId={it.itemId}
                              category={it.category}
                              name={it.name}
                              imageUrl={it.imageUrl}
                              imageEmoji={it.imageEmoji}
                              className="w-full h-full"
                            />
                          </div>
                          <span className="text-stone-200 font-medium truncate">{it.name}</span>
                        </div>
                        <span className="font-mono text-[#ff5722] font-black text-sm shrink-0">
                          x{it.quantity}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Metadata / Delivery / Online Payment Verification / Void Reason */}
                  {(order.deliveryAddress || order.trxId || order.voidReason || order.mergedInto) && (
                    <div className="rounded-xl bg-[#12100e] border border-[#26211e] p-2.5 text-[11px] space-y-1 text-stone-400">
                      {order.deliveryAddress && <p>ঠিকানা: <strong className="text-stone-200">{order.deliveryAddress}</strong></p>}
                      {order.trxId && (
                        <p className="text-amber-300">
                          TrxID: <strong className="font-mono">{order.trxId}</strong> ({order.senderPhone})
                        </p>
                      )}
                      {order.voidReason && <p className="text-rose-400">Void: {order.voidReason}</p>}
                      {order.mergedInto && <p className="text-sky-400">Merged into: {order.mergedInto}</p>}
                    </div>
                  )}
                </div>

                {/* Footer Totals & Actions */}
                <div className="pt-2.5 border-t border-[#282320] space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-stone-400">
                      {order.paymentMethod}
                      {(order.dueAmount || 0) > 0 && (
                        <strong className="text-rose-400 ml-1.5">
                          (Due: {formatCurrency(order.dueAmount || 0, settings.currencySymbol)})
                        </strong>
                      )}
                    </span>
                    <span className="font-mono font-black text-base text-[#ff5722]">
                      {formatCurrency(order.grandTotal, settings.currencySymbol)}
                    </span>
                  </div>

                  {/* Assign Rider for Delivery Orders */}
                  {order.orderType === 'Delivery' && !isVoid && !isMerged && (
                    <div className="flex items-center gap-2 text-xs">
                      <Bike className="w-4 h-4 text-teal-400 shrink-0" />
                      <select
                        value={order.riderId || ''}
                        onChange={e => {
                          if (e.target.value) {
                            assignRiderToOrder(order.id, e.target.value);
                            showToast(`রাইডার অ্যাসাইন করা হয়েছে`);
                          }
                        }}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#12100e] border border-[#2c2622] text-xs text-stone-200"
                      >
                        <option value="">রাইডার নির্বাচন করুন...</option>
                        {riders.map(r => (
                          <option key={r.id} value={r.id}>{r.name}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    {isPendingReceive && (
                      <button
                        onClick={() => {
                          receiveOnlineOrder(order.id);
                          showToast(`${getTicketDisplayNumber(order)} রিসিভ করে কিচেনে পাঠানো হয়েছে`);
                        }}
                        className="flex-1 py-2 px-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black flex items-center justify-center gap-1"
                      >
                        <Inbox className="w-3.5 h-3.5" />
                        <span>Receive</span>
                      </button>
                    )}

                    {currentRole !== 'kitchen' && (
                      <button
                        onClick={() => setSelectedReceiptOrder(order)}
                        className="py-2 px-2.5 rounded-xl bg-[#221e1a] hover:bg-[#2c2722] text-stone-300 border border-[#2e2823] text-xs font-bold flex items-center gap-1"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print</span>
                      </button>
                    )}

                    {order.customerPhone && (
                      <a
                        href={buildWhatsAppHref(order)}
                        target="_blank"
                        rel="noreferrer"
                        className="py-2 px-2.5 rounded-xl bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 hover:text-emerald-300 text-xs font-bold flex items-center gap-1"
                        title="Send WhatsApp Update"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </a>
                    )}

                    {!settled && !isVoid && !isMerged && (
                      <>
                        <button
                          onClick={() => setSettleTarget(order)}
                          className="flex-1 py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center justify-center gap-1"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Settle Bill</span>
                        </button>

                        <button
                          onClick={() => setVoidTarget(order)}
                          className="py-2 px-2.5 rounded-xl bg-rose-600/20 hover:bg-rose-600 text-rose-400 hover:text-white border border-rose-500/30 text-xs font-bold flex items-center gap-1"
                          title="Void Order"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Void</span>
                        </button>
                      </>
                    )}

                    {settled && (
                      <span className="ml-auto text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                        <Lock className="w-3 h-3" /> Locked
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <ReceiptModal order={selectedReceiptOrder} onClose={() => setSelectedReceiptOrder(null)} />
      <SettleBillModal order={settleTarget} onClose={() => setSettleTarget(null)} />
      <VoidOrderModal order={voidTarget} onClose={() => setVoidTarget(null)} />
    </div>
  );
};
