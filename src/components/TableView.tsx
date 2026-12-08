import React, { useState } from 'react';
import { Utensils, Plus, ArrowRightLeft, Lock, Clock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TABLE_LIST } from '../initialData';
import { Order } from '../types';
import { formatCurrency, getTicketDisplayNumber } from '../utils/calculations';
import { SettleBillModal } from './SettleBillModal';
import { TransferTableModal } from './OrderDetailModal';

export const TableView: React.FC = () => {
  const {
    getActiveTableOrder,
    setSelectedPosTable,
    setActiveTab,
    settings
  } = useApp();

  const [settleOrderTarget, setSettleOrderTarget] = useState<Order | null>(null);
  const [transferOrderTarget, setTransferOrderTarget] = useState<Order | null>(null);

  const activeCount = TABLE_LIST.filter(tbl => Boolean(getActiveTableOrder(tbl))).length;
  const freeCount = TABLE_LIST.length - activeCount;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-[#1a1714] border border-[#2e2822] p-5 rounded-2xl shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-orange-600/20 border border-orange-500/30 text-orange-500">
            <Utensils className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-black text-stone-100">
              ডাইন-ইন টেবিল ম্যানেজমেন্ট (Table 01 – 10)
            </h1>
            <p className="text-xs text-stone-400">
              {settings.activeBranch || 'Rupnagar Mirpur Main'} • লাইভ টেবিল সিঙ্ক, অর্ডার মার্জ ও বিল সেটেলমেন্ট
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 bg-[#12100e] border border-[#2e2822] px-4 py-2.5 rounded-xl text-xs font-bold">
          <span className="text-emerald-400">খালি (Free): {freeCount}</span>
          <span className="text-stone-600">|</span>
          <span className="text-amber-400">চলমান (Occupied): {activeCount}</span>
        </div>
      </div>

      {/* Live 10-Table Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {TABLE_LIST.map(tbl => {
          const activeOrder = getActiveTableOrder(tbl);
          const isOccupied = Boolean(activeOrder);
          const elapsedMin = activeOrder ? Math.floor((Date.now() - activeOrder.timestamp) / 60000) : 0;

          return (
            <div
              key={tbl}
              className={`bg-[#161310] border rounded-2xl p-4 shadow-xl flex flex-col justify-between gap-4 transition-all ${
                isOccupied
                  ? 'border-amber-500/60 shadow-amber-950/20'
                  : 'border-emerald-500/30 hover:border-emerald-500/60'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-base font-black text-white">{tbl}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase ${
                      isOccupied
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-emerald-500/15 text-emerald-400'
                    }`}
                  >
                    {isOccupied ? 'Occupied' : 'Free'}
                  </span>
                </div>

                {activeOrder ? (
                  <div className="rounded-xl bg-[#1f1a15] border border-[#322921] p-3 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-black text-[#ff7043]">
                        {getTicketDisplayNumber(activeOrder)}
                      </span>
                      <span className="text-[11px] text-stone-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {elapsedMin}m
                      </span>
                    </div>
                    <p className="text-stone-300 truncate">{activeOrder.customerName || `${tbl} Guest`}</p>
                    <p className="text-stone-400 text-[11px]">
                      {activeOrder.items.reduce((s, i) => s + i.quantity, 0)} আইটেম • {activeOrder.status}
                    </p>
                    <p className="text-lg font-black font-mono text-amber-400 pt-1">
                      {formatCurrency(activeOrder.grandTotal, settings.currencySymbol)}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#12100e] border border-[#24201c] p-4 text-center text-xs text-stone-500">
                    অর্ডারের জন্য প্রস্তুত
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-2 border-t border-[#26201a]">
                <button
                  onClick={() => {
                    setSelectedPosTable(tbl);
                    setActiveTab('pos');
                  }}
                  className="w-full py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isOccupied ? 'আরও আইটেম যোগ (+ Add Food)' : 'নতুন অর্ডার নিন'}</span>
                </button>

                {activeOrder && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      onClick={() => setSettleOrderTarget(activeOrder)}
                      className="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1"
                    >
                      <Lock className="w-3 h-3" />
                      <span>Settle Bill</span>
                    </button>
                    <button
                      onClick={() => setTransferOrderTarget(activeOrder)}
                      className="py-2 rounded-xl bg-[#24201b] hover:bg-[#302a24] text-stone-200 font-bold text-xs flex items-center justify-center gap-1"
                    >
                      <ArrowRightLeft className="w-3 h-3" />
                      <span>Transfer</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Strict Settlement & Transfer Modals */}
      <SettleBillModal
        order={settleOrderTarget}
        onClose={() => setSettleOrderTarget(null)}
      />

      <TransferTableModal
        order={transferOrderTarget}
        onClose={() => setTransferOrderTarget(null)}
      />
    </div>
  );
};
