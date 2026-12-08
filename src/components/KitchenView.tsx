import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  ChefHat,
  Clock,
  CheckCircle2,
  Flame,
  Volume2,
  VolumeX,
  Utensils,
  BellRing
} from 'lucide-react';
import { getTicketDisplayNumber, isOrderVoided, playTone } from '../utils/calculations';
import { ProductIconGrid } from './ProductIconGrid';

export const KitchenView: React.FC = () => {
  const {
    orders,
    kitchenAcceptOrder,
    kitchenStartCookingOrder,
    kitchenMarkReady,
    settings,
    updateSettings
  } = useApp();

  const soundEnabled = settings.soundEnabled !== false;
  const [filter, setFilter] = useState<'active' | 'ready' | 'all'>('active');

  const kdsOrders = useMemo(
    () =>
      orders.filter(
        o =>
          !isOrderVoided(o) &&
          o.status !== 'merged' &&
          o.status !== 'pending_receive' &&
          o.status !== 'delivered' &&
          o.status !== 'completed' &&
          o.status !== 'settled_locked'
      ),
    [orders]
  );

  const activeKitchenQueue = useMemo(
    () => kdsOrders.filter(o => o.kitchenState !== 'done' && o.status !== 'ready' && o.status !== 'ready_for_rider'),
    [kdsOrders]
  );

  const readyQueue = useMemo(
    () => kdsOrders.filter(o => o.kitchenState === 'done' || o.status === 'ready' || o.status === 'ready_for_rider'),
    [kdsOrders]
  );

  const ringingOrders = useMemo(
    () => activeKitchenQueue.filter(o => !o.kitchenState || o.kitchenState === 'ringing'),
    [activeKitchenQueue]
  );

  // Repeating Web Audio bell chime for incoming ringing tickets
  useEffect(() => {
    if (!soundEnabled || ringingOrders.length === 0) return;
    playTone('bell');
    const timer = setInterval(() => {
      playTone('bell');
    }, 3500);
    return () => clearInterval(timer);
  }, [soundEnabled, ringingOrders.length]);

  // Live Production Report aggregating active item counts
  const productionSummary = useMemo(() => {
    const map = new Map<string, { name: string; qty: number }>();
    activeKitchenQueue.forEach(o => {
      o.items.forEach(it => {
        const cur = map.get(it.itemId) || { name: it.name, qty: 0 };
        cur.qty += it.quantity;
        map.set(it.itemId, cur);
      });
    });
    return Array.from(map.values()).sort((a, b) => b.qty - a.qty);
  }, [activeKitchenQueue]);

  const displayedOrders =
    filter === 'active' ? activeKitchenQueue : filter === 'ready' ? readyQueue : kdsOrders;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-[#1a1714] border border-[#2e2822] p-5 rounded-2xl shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-orange-600/20 border border-orange-500/30 text-orange-500">
            <ChefHat className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-black text-stone-100">
              কিচেন ডিসপ্লে সিস্টেম (KDS)
            </h1>
            <p className="text-xs text-stone-400">
              অটো বেল অ্যালার্ট • লাইভ প্রোডাকশন কিউ • গ্রিল ও প্যাকেজিং ট্র্যাকিং
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-between">
          <div className="flex items-center bg-[#12100e] border border-[#2e2822] rounded-xl p-1">
            <button
              onClick={() => setFilter('active')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                filter === 'active' ? 'bg-orange-600 text-white shadow' : 'text-stone-400 hover:text-white'
              }`}
            >
              চলমান ({activeKitchenQueue.length})
            </button>
            <button
              onClick={() => setFilter('ready')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                filter === 'ready' ? 'bg-orange-600 text-white shadow' : 'text-stone-400 hover:text-white'
              }`}
            >
              প্রস্তুত ({readyQueue.length})
            </button>
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                filter === 'all' ? 'bg-orange-600 text-white shadow' : 'text-stone-400 hover:text-white'
              }`}
            >
              সব ({kdsOrders.length})
            </button>
          </div>

          <button
            onClick={() => playTone('bell')}
            className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center gap-1.5 hover:bg-amber-500/25"
          >
            <BellRing className="w-4 h-4" />
            <span>Test Bell</span>
          </button>

          <button
            onClick={() => updateSettings({ soundEnabled: !soundEnabled })}
            className="p-2.5 rounded-xl bg-[#24201b] border border-[#3a332b] text-stone-300 hover:text-white"
            title={soundEnabled ? 'Mute Bell' : 'Enable Bell'}
          >
            {soundEnabled ? <Volume2 className="w-5 h-5 text-orange-500" /> : <VolumeX className="w-5 h-5 text-stone-500" />}
          </button>
        </div>
      </div>

      {/* Live Production Report */}
      {productionSummary.length > 0 && (
        <div className="rounded-2xl border border-amber-500/30 bg-[#1a1510] p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-black text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
              <Flame className="w-4 h-4" />
              <span>লাইভ কিচেন প্রোডাকশন সামারি (সব পেন্ডিং আইটেম)</span>
            </span>
            <span className="text-stone-400 font-mono">
              মোট {productionSummary.reduce((s, p) => s + p.qty, 0)} আইটেম রান্না বাকি
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {productionSummary.map((item, idx) => (
              <div
                key={idx}
                className="px-3 py-1.5 rounded-xl bg-[#120f0c] border border-[#2f261d] text-xs flex items-center gap-2"
              >
                <span className="font-mono font-black text-[#ff7043]">{item.qty}x</span>
                <span className="text-stone-200 font-semibold">{item.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Orders Grid */}
      {displayedOrders.length === 0 ? (
        <div className="bg-[#161310] border border-[#28221c] rounded-2xl p-12 text-center">
          <ChefHat className="w-16 h-16 text-stone-600 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-stone-300">কিচেন কিউ ফাঁকা আছে</h3>
          <p className="text-xs text-stone-500 mt-1">
            POS বা স্টোরফ্রন্ট থেকে নতুন অর্ডার এলে বেল বেজে এখানে প্রদর্শিত হবে।
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayedOrders.map(order => {
            const timeAgo = Math.floor((Date.now() - order.timestamp) / 60000);
            const kState = order.kitchenState || 'ringing';
            const isRinging = kState === 'ringing';
            const isAccepted = kState === 'accepted';
            const isCooking = kState === 'cooking';
            const isDone = kState === 'done' || order.status === 'ready' || order.status === 'ready_for_rider';

            return (
              <div
                key={order.id}
                className={`bg-[#161310] border rounded-2xl p-5 shadow-xl flex flex-col justify-between transition-all ${
                  isRinging
                    ? 'border-[#ff7043] shadow-orange-950/30'
                    : isCooking
                    ? 'border-blue-500/50'
                    : isDone
                    ? 'border-emerald-500/50'
                    : 'border-amber-500/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-[#26201a] mb-4">
                    <div>
                      <span className="text-sm font-mono font-black text-orange-500">
                        {getTicketDisplayNumber(order)} • {order.orderType}
                      </span>
                      <h3 className="text-base font-black text-stone-100">
                        {order.customerName || 'Walk-in Guest'}
                      </h3>
                      {order.tableNumber && (
                        <p className="text-[11px] text-orange-400 font-bold flex items-center gap-1 mt-0.5">
                          <Utensils className="w-3 h-3" /> {order.tableNumber}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <span
                        className={`px-2.5 py-0.5 rounded-lg text-xs font-bold uppercase ${
                          isRinging
                            ? 'bg-orange-500/20 text-orange-300'
                            : isAccepted
                            ? 'bg-amber-500/20 text-amber-300'
                            : isCooking
                            ? 'bg-blue-500/20 text-blue-300'
                            : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {isDone ? 'READY' : kState}
                      </span>
                      <span className="text-[10px] text-stone-500 flex items-center justify-end gap-1 mt-1 font-mono">
                        <Clock className="w-3 h-3" /> {timeAgo}m ago
                      </span>
                    </div>
                  </div>

                  {order.notes && (
                    <div className="mb-3 rounded-xl bg-amber-950/30 border border-amber-500/30 px-3 py-2 text-xs text-amber-200 font-semibold">
                      নোট: {order.notes}
                    </div>
                  )}

                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1 mb-4">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-[#1f1a16] px-3 py-2 rounded-xl text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-7 h-7 rounded-lg overflow-hidden bg-[#26201b] shrink-0 border border-[#382f27]">
                            <ProductIconGrid
                              itemId={item.itemId}
                              category={item.category}
                              name={item.name}
                              imageUrl={item.imageUrl}
                              imageEmoji={item.imageEmoji}
                              className="w-full h-full"
                            />
                          </div>
                          <span className="font-bold text-stone-200 truncate">
                            <span className="text-orange-500 font-mono mr-1.5">{item.quantity}x</span>
                            {item.name}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#26201a]">
                  {isRinging && (
                    <button
                      onClick={() => kitchenAcceptOrder(order.id)}
                      className="w-full py-2.5 rounded-xl bg-[#ff7043] hover:bg-[#ff5722] text-white font-black text-xs shadow-lg transition flex items-center justify-center gap-2"
                    >
                      <BellRing className="w-4 h-4" />
                      <span>Accept Order (বেল বন্ধ ও গ্রহণ)</span>
                    </button>
                  )}

                  {isAccepted && (
                    <button
                      onClick={() => kitchenStartCookingOrder(order.id)}
                      className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs shadow-lg transition flex items-center justify-center gap-2"
                    >
                      <Flame className="w-4 h-4" />
                      <span>Start Cooking (রান্না শুরু করুন)</span>
                    </button>
                  )}

                  {isCooking && (
                    <button
                      onClick={() => kitchenMarkReady(order.id)}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-lg transition flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Mark Ready (পরিবেশনে প্রস্তুত)</span>
                    </button>
                  )}

                  {isDone && (
                    <div className="w-full py-2 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-emerald-300 font-bold text-xs text-center">
                      প্রস্তুত — পরিবেশন / ডেলিভারির জন্য অপেক্ষমাণ
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
