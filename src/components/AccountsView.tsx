import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { ExpenseCategory } from '../types';
import { formatCurrency, getTodayStr, isOrderVoided, playTone } from '../utils/calculations';
import {
  TrendingUp,
  Wallet,
  Receipt,
  Users,
  FileText,
  Plus,
  Trash2,
  Activity,
  X
} from 'lucide-react';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Raw Material / Bazar',
  'Charcoal & Gas',
  'Packaging',
  'Staff / Utility',
  'Market',
  'Rent',
  'Utility',
  'Salary',
  'Maintenance',
  'Interior & Asset (CAPEX)',
  'Other'
];

export const AccountsView: React.FC = () => {
  const {
    orders,
    expenses,
    addExpense,
    deleteExpense,
    customerDues,
    dueCollections,
    handovers,
    payCustomerDue,
    activityLogs,
    settings,
    setDailyOpeningCash,
    showToast
  } = useApp();

  const [activeTab, setActiveTab] = useState<'pnl' | 'cash' | 'expenses' | 'dues' | 'staff' | 'logs'>('pnl');

  // Expense modal
  const [isExpModalOpen, setIsExpModalOpen] = useState(false);
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Raw Material / Bazar');
  const [expAmount, setExpAmount] = useState<number>(1000);
  const [expNote, setExpNote] = useState('');

  // Cash drawer per-date opening balance
  const [cashDate, setCashDate] = useState<string>(getTodayStr());
  const currentDayOpening = settings.dailyOpenings?.[cashDate] ?? settings.openingCashDrawer ?? 0;
  const [isEditingCash, setIsEditingCash] = useState(false);
  const [cashDrawerInput, setCashDrawerInput] = useState(String(currentDayOpening));

  // Non-blocking Collect Due modal state
  const [collectDueId, setCollectDueId] = useState<string | null>(null);
  const [collectDueAmt, setCollectDueAmt] = useState<string>('');
  const [collectDueMethod, setCollectDueMethod] = useState<string>('Cash');

  const validOrders = useMemo(
    () => orders.filter(o => !isOrderVoided(o) && o.status !== 'merged'),
    [orders]
  );

  // Calculations excluding voided/merged and splitting OPEX vs CAPEX
  const totalRevenue = validOrders.reduce((sum, o) => sum + o.grandTotal, 0);
  const totalCOGS = validOrders.reduce((sum, o) => sum + o.totalCost, 0);
  const grossProfit = totalRevenue - totalCOGS;
  const totalOpex = expenses
    .filter(e => e.category !== 'Interior & Asset (CAPEX)')
    .reduce((sum, e) => sum + e.amount, 0);
  const totalCapex = expenses
    .filter(e => e.category === 'Interior & Asset (CAPEX)')
    .reduce((sum, e) => sum + e.amount, 0);
  const netOperatingProfit = grossProfit - totalOpex;

  // Cash register stats for selected cashDate
  const dayCashSales = validOrders
    .filter(
      o =>
        (o.settledDateStr || o.dateStr || getTodayStr(o.timestamp)) === cashDate &&
        (o.paymentMethod === 'Cash' || o.paymentMethod === 'Cash on Delivery')
    )
    .reduce((sum, o) => sum + (o.paidAmount ?? o.grandTotal), 0);

  const dayDigitalSales = validOrders
    .filter(
      o =>
        (o.settledDateStr || o.dateStr || getTodayStr(o.timestamp)) === cashDate &&
        o.paymentMethod !== 'Cash' &&
        o.paymentMethod !== 'Cash on Delivery' &&
        o.paymentMethod !== 'Due'
    )
    .reduce((sum, o) => sum + (o.paidAmount ?? o.grandTotal), 0);

  const dayDueCash = dueCollections
    .filter(c => c.dateStr === cashDate && c.paymentMethod === 'Cash')
    .reduce((sum, c) => sum + c.amount, 0);

  const dayRiderCash = handovers
    .filter(h => h.dateStr === cashDate && h.status === 'received')
    .reduce((sum, h) => sum + h.amount, 0);

  const dayOpexOut = expenses
    .filter(
      e =>
        (e.dateStr || getTodayStr(e.timestamp)) === cashDate &&
        e.category !== 'Interior & Asset (CAPEX)'
    )
    .reduce((sum, e) => sum + e.amount, 0);

  const totalCashInDrawer = currentDayOpening + dayCashSales + dayDueCash + dayRiderCash - dayOpexOut;

  const handleSaveExpense = () => {
    if (expAmount <= 0) return;
    addExpense({
      category: expCategory,
      amount: expAmount,
      note: expNote.trim() || `${expCategory} expense`
    });
    playTone('success');
    setIsExpModalOpen(false);
    setExpAmount(1000);
    setExpNote('');
    showToast('খরচ সংরক্ষিত হয়েছে');
  };

  // Staff sales map
  const staffSalesMap = new Map<string, { name: string; role: string; count: number; total: number }>();
  validOrders.forEach(o => {
    const key = o.cashierName || 'Staff';
    const existing = staffSalesMap.get(key) || {
      name: key,
      role: o.cashierRole,
      count: 0,
      total: 0
    };
    existing.count += 1;
    existing.total += o.grandTotal;
    staffSalesMap.set(key, existing);
  });
  const staffStats = Array.from(staffSalesMap.values());

  const activeCollectDue = customerDues.find(d => d.id === collectDueId);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-24">
      {/* Sub-tabs navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2 border-b border-[#282320]">
        {[
          { id: 'pnl' as const, label: 'লাভ ও ক্ষতি (P&L)', icon: TrendingUp },
          { id: 'cash' as const, label: 'ক্যাশবুক (Cash Drawer)', icon: Wallet },
          { id: 'expenses' as const, label: 'OPEX & CAPEX খরচ', icon: Receipt },
          { id: 'dues' as const, label: 'কাস্টমার বাকি (Bokeya)', icon: Users },
          { id: 'staff' as const, label: 'স্টাফ রিপোর্ট', icon: FileText },
          { id: 'logs' as const, label: 'অ্যাক্টিভিটি লগ', icon: Activity }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-[#ff5722] text-white shadow-md'
                  : 'bg-[#181614] text-stone-400 hover:text-white border border-[#282320]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. Profit & Loss Statement */}
      {activeTab === 'pnl' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4">
              <span className="text-xs text-stone-400 block mb-1">মোট বিক্রয় (Revenue)</span>
              <span className="text-xl font-bold font-mono text-white">{formatCurrency(totalRevenue, settings.currencySymbol)}</span>
            </div>
            <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4">
              <span className="text-xs text-stone-400 block mb-1">কাঁচামাল (COGS)</span>
              <span className="text-xl font-bold font-mono text-stone-300">{formatCurrency(totalCOGS, settings.currencySymbol)}</span>
            </div>
            <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4">
              <span className="text-xs text-stone-400 block mb-1">অপারেটিং খরচ (OPEX)</span>
              <span className="text-xl font-bold font-mono text-red-400">{formatCurrency(totalOpex, settings.currencySymbol)}</span>
            </div>
            <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4">
              <span className="text-xs text-stone-400 block mb-1">সম্পদ ও ডেকোর (CAPEX)</span>
              <span className="text-xl font-bold font-mono text-sky-400">{formatCurrency(totalCapex, settings.currencySymbol)}</span>
            </div>
            <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4">
              <span className="text-xs text-stone-400 block mb-1">নিট অপারেটিং লাভ</span>
              <span className={`text-xl font-black font-mono ${netOperatingProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {formatCurrency(netOperatingProfit, settings.currencySymbol)}
              </span>
            </div>
          </div>

          <div className="bg-[#181614] border border-[#282320] rounded-2xl p-6 space-y-4 shadow-lg">
            <h3 className="font-bold text-white text-base border-b border-[#26211e] pb-3">
              প্রফিট অ্যান্ড লস স্টেটমেন্ট (P&amp;L Statement)
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between items-center py-2 border-b border-[#201c19]">
                <span className="text-stone-300 font-semibold">1. মোট বিক্রয় আয় (Void/Merged বাদে)</span>
                <span className="font-mono font-bold text-white">{formatCurrency(totalRevenue, settings.currencySymbol)}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-[#201c19]">
                <span className="text-stone-300">(-) রেসিপি ও কাঁচামাল খরচ (COGS)</span>
                <span className="font-mono text-stone-400">-{formatCurrency(totalCOGS, settings.currencySymbol)}</span>
              </div>
              <div className="flex justify-between items-center py-2.5 border-b border-[#26211e] bg-[#12100e] px-3 rounded-xl font-bold">
                <span className="text-emerald-400">গ্রস প্রফিট (Gross Profit)</span>
                <span className="font-mono text-emerald-400">{formatCurrency(grossProfit, settings.currencySymbol)}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-[#201c19]">
                <span className="text-stone-300">(-) দৈনিক অপারেটিং খরচ (OPEX)</span>
                <span className="font-mono text-red-400">-{formatCurrency(totalOpex, settings.currencySymbol)}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-t border-[#26211e] bg-[#221c17] px-4 rounded-xl text-sm font-black">
                <span className="text-white">নিট অপারেটিং লাভ (Net Operating Profit)</span>
                <span className={`font-mono ${netOperatingProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {formatCurrency(netOperatingProfit, settings.currencySymbol)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Cash Management / Per-Date Cashbook */}
      {activeTab === 'cash' && (
        <div className="space-y-5">
          <div className="flex items-center gap-3 text-xs">
            <span className="text-stone-400 font-bold">তারিখ নির্বাচন করুন:</span>
            <input
              type="date"
              value={cashDate}
              onChange={e => {
                setCashDate(e.target.value);
                const val = settings.dailyOpenings?.[e.target.value] ?? settings.openingCashDrawer ?? 0;
                setCashDrawerInput(String(val));
              }}
              className="px-3 py-1.5 rounded-xl bg-[#181614] border border-[#282320] text-white font-mono"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-stone-400">ওপেনিং ক্যাশ ({cashDate})</span>
                <button
                  onClick={() => {
                    setCashDrawerInput(String(currentDayOpening));
                    setIsEditingCash(!isEditingCash);
                  }}
                  className="text-xs text-[#ff5722] hover:underline font-bold"
                >
                  {isEditingCash ? 'বাতিল' : 'পরিবর্তন'}
                </button>
              </div>
              {isEditingCash ? (
                <div className="flex gap-2 mt-2">
                  <input
                    type="number"
                    value={cashDrawerInput}
                    onChange={e => setCashDrawerInput(e.target.value)}
                    className="w-full bg-[#12100e] border border-[#2b2622] rounded-lg px-2 py-1 text-white font-mono text-sm"
                  />
                  <button
                    onClick={() => {
                      setDailyOpeningCash(cashDate, parseFloat(cashDrawerInput) || 0);
                      setIsEditingCash(false);
                      playTone('success');
                      showToast(`${cashDate} এর ওপেনিং ক্যাশ সংরক্ষিত হয়েছে`);
                    }}
                    className="px-3 bg-[#ff5722] text-white text-xs font-bold rounded-lg"
                  >
                    সেভ
                  </button>
                </div>
              ) : (
                <span className="text-2xl font-bold font-mono text-white">
                  {formatCurrency(currentDayOpening, settings.currencySymbol)}
                </span>
              )}
            </div>

            <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4">
              <span className="text-xs text-stone-400 block mb-1">নগদ আয় (Sales + Due + COD)</span>
              <span className="text-2xl font-bold font-mono text-emerald-400">
                +{formatCurrency(dayCashSales + dayDueCash + dayRiderCash, settings.currencySymbol)}
              </span>
              <span className="text-xs text-stone-500 block mt-0.5">
                ডিজিটাল: {formatCurrency(dayDigitalSales, settings.currencySymbol)} • খরচ: -{formatCurrency(dayOpexOut, settings.currencySymbol)}
              </span>
            </div>

            <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4">
              <span className="text-xs text-stone-400 block mb-1">ড্রয়ারে নিট ক্যাশ (Closing)</span>
              <span className="text-2xl font-black font-mono text-[#ff5722]">
                {formatCurrency(totalCashInDrawer, settings.currencySymbol)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 3. Expense Management */}
      {activeTab === 'expenses' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white text-base">OPEX ও CAPEX খরচ ব্যবস্থাপনা</h3>
            <button
              onClick={() => setIsExpModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-[#ff5722] hover:bg-[#f4511e] text-white font-bold text-xs flex items-center gap-1.5 shadow-md"
            >
              <Plus className="w-4 h-4" />
              <span>খরচ যোগ করুন</span>
            </button>
          </div>

          <div className="bg-[#181614] border border-[#282320] rounded-2xl overflow-hidden shadow-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#12100e] text-stone-400 border-b border-[#282320] uppercase font-semibold text-[11px]">
                <tr>
                  <th className="py-3 px-4">তারিখ</th>
                  <th className="py-3 px-4">ক্যাটাগরি</th>
                  <th className="py-3 px-4">বিবরণ / নোট</th>
                  <th className="py-3 px-4">পরিমাণ</th>
                  <th className="py-3 px-4">এন্ট্রি করেছেন</th>
                  <th className="py-3 px-4 text-right">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#201c19]">
                {expenses.map(e => (
                  <tr key={e.id} className="hover:bg-[#201c19]/50">
                    <td className="py-3.5 px-4 font-mono text-stone-400">
                      {e.dateStr || getTodayStr(e.timestamp)}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-amber-400">
                      {e.category}
                    </td>
                    <td className="py-3.5 px-4 text-stone-200">{e.note}</td>
                    <td className="py-3.5 px-4 font-mono font-bold text-red-400">
                      -{formatCurrency(e.amount, settings.currencySymbol)}
                    </td>
                    <td className="py-3.5 px-4 text-stone-400">{e.recordedBy}</td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => {
                          deleteExpense(e.id);
                          playTone('alert');
                          showToast('খরচ মুছে ফেলা হয়েছে');
                        }}
                        className="p-1.5 rounded-lg hover:bg-red-950/40 text-stone-500 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Customer Due & Collection Receipts */}
      {activeTab === 'dues' && (
        <div className="space-y-6">
          <h3 className="font-bold text-white text-base">কাস্টমার বাকি খাতা (Due / Bokeya Ledger)</h3>

          <div className="bg-[#181614] border border-[#282320] rounded-2xl overflow-hidden shadow-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#12100e] text-stone-400 border-b border-[#282320] uppercase font-semibold text-[11px]">
                <tr>
                  <th className="py-3 px-4">গ্রাহকের নাম</th>
                  <th className="py-3 px-4">মোবাইল</th>
                  <th className="py-3 px-4">মোট বাকী</th>
                  <th className="py-3 px-4">পরিশোধিত</th>
                  <th className="py-3 px-4">স্ট্যাটাস</th>
                  <th className="py-3 px-4 text-right">কালেকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#201c19]">
                {customerDues.map(d => {
                  const remainingDue = d.totalDue - d.paidAmount;
                  return (
                    <tr key={d.id} className="hover:bg-[#201c19]/50">
                      <td className="py-3.5 px-4 font-bold text-white">{d.customerName}</td>
                      <td className="py-3.5 px-4 font-mono text-stone-300">{d.phone}</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-red-400">{formatCurrency(d.totalDue, settings.currencySymbol)}</td>
                      <td className="py-3.5 px-4 font-mono text-emerald-400">{formatCurrency(d.paidAmount, settings.currencySymbol)}</td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          d.status === 'Paid' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                        }`}>
                          {remainingDue <= 0 ? 'Paid' : `Due: ${formatCurrency(remainingDue, settings.currencySymbol)}`}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {remainingDue > 0 && (
                          <button
                            onClick={() => {
                              setCollectDueId(d.id);
                              setCollectDueAmt(String(remainingDue));
                              setCollectDueMethod('Cash');
                            }}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs"
                          >
                            টাকা জমা নিন
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {dueCollections.length > 0 && (
            <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4 space-y-2">
              <h4 className="font-bold text-xs text-stone-300 uppercase">বাকি আদায় রসিদ ইতিহাস</h4>
              <div className="space-y-1.5 text-xs">
                {dueCollections.map(c => (
                  <div key={c.id} className="flex items-center justify-between py-1.5 border-b border-[#24201c] last:border-0">
                    <span className="text-stone-300">
                      <strong className="text-white">{c.customerName}</strong> ({c.ticketNo}) • {c.dateStr}
                    </span>
                    <span className="font-mono font-bold text-emerald-400">
                      +{formatCurrency(c.amount, settings.currencySymbol)} ({c.paymentMethod})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. Staff-wise Sales Report */}
      {activeTab === 'staff' && (
        <div className="space-y-4">
          <h3 className="font-bold text-white text-base">স্টাফ ও ক্যাশিয়ার অনুযায়ী বিক্রয় রিপোর্ট</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {staffStats.map((st, idx) => (
              <div key={idx} className="bg-[#181614] border border-[#282320] rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-sm">{st.name}</span>
                  <span className="text-[10px] bg-[#ff5722]/20 text-[#ff5722] px-2 py-0.5 rounded font-mono uppercase">
                    {st.role}
                  </span>
                </div>
                <div className="pt-2 border-t border-[#26211e] flex justify-between text-xs">
                  <span className="text-stone-400">সম্পন্ন অর্ডার:</span>
                  <span className="font-mono font-bold text-white">{st.count} টি</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-stone-400">মোট বিক্রয়:</span>
                  <span className="font-mono font-bold text-[#ff5722]">{formatCurrency(st.total, settings.currencySymbol)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. Activity Log */}
      {activeTab === 'logs' && (
        <div className="space-y-3">
          <h3 className="font-bold text-white text-base">সিস্টেম অ্যাক্টিভিটি লগ</h3>
          <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4 space-y-2 font-mono text-xs">
            {activityLogs.map(log => (
              <div key={log.id} className="py-2 border-b border-[#201c19] last:border-0 flex items-start justify-between gap-4">
                <div>
                  <span className="text-amber-400 font-bold">[{log.action}]</span>{' '}
                  <span className="text-stone-200">{log.details}</span>
                  <div className="text-[10px] text-stone-500 mt-0.5">
                    By {log.userName} ({log.role})
                  </div>
                </div>
                <span className="text-[10px] text-stone-500 shrink-0">
                  {new Date(log.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Expense Modal */}
      {isExpModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#181614] border border-[#2c2622] rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <h3 className="font-bold text-white text-base">নতুন খরচ যোগ করুন</h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-stone-300 block mb-1">খরচের ক্যাটাগরি:</label>
                <select
                  value={expCategory}
                  onChange={e => setExpCategory(e.target.value as ExpenseCategory)}
                  className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-white"
                >
                  {EXPENSE_CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-stone-300 block mb-1">পরিমাণ (৳):</label>
                <input
                  type="number"
                  value={expAmount}
                  onChange={e => setExpAmount(parseFloat(e.target.value) || 0)}
                  className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="text-stone-300 block mb-1">নোট / বিবরণ:</label>
                <input
                  type="text"
                  value={expNote}
                  onChange={e => setExpNote(e.target.value)}
                  placeholder="যেমন: কয়লা ও মশলা ক্রয়"
                  className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setIsExpModalOpen(false)} className="px-4 py-2 text-xs text-stone-400 hover:text-white">
                বাতিল
              </button>
              <button onClick={handleSaveExpense} className="px-5 py-2.5 bg-[#ff5722] hover:bg-[#f4511e] text-white font-bold rounded-xl text-xs">
                সংরক্ষণ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Collect Due Payment Modal */}
      {activeCollectDue && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#181614] border border-[#2c2622] rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white text-base">বাকি (Bokeya) টাকা সংগ্রহ</h3>
              <button onClick={() => setCollectDueId(null)} className="text-stone-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-stone-400">
              কাস্টমার: <strong className="text-white">{activeCollectDue.customerName}</strong> • অবশিষ্ট বাকি:{' '}
              <strong className="text-rose-400 font-mono">
                {formatCurrency(activeCollectDue.totalDue - activeCollectDue.paidAmount, settings.currencySymbol)}
              </strong>
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-stone-300 block mb-1">প্রাপ্ত টাকা (৳):</label>
                <input
                  type="number"
                  min={1}
                  value={collectDueAmt}
                  onChange={e => setCollectDueAmt(e.target.value)}
                  className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-stone-300 block mb-1">পেমেন্ট মাধ্যম:</label>
                <select
                  value={collectDueMethod}
                  onChange={e => setCollectDueMethod(e.target.value)}
                  className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-white"
                >
                  <option value="Cash">Cash</option>
                  <option value="bKash">bKash</option>
                  <option value="Nagad">Nagad</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setCollectDueId(null)} className="px-4 py-2 text-xs text-stone-400">
                বাতিল
              </button>
              <button
                onClick={() => {
                  const amt = Number(collectDueAmt);
                  if (amt > 0) {
                    payCustomerDue(activeCollectDue.id, amt, collectDueMethod);
                    playTone('success');
                    showToast(`${activeCollectDue.customerName} থেকে ৳${amt} (${collectDueMethod}) আদায় হয়েছে`);
                    setCollectDueId(null);
                  }
                }}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs"
              >
                কালেকশন কনফার্ম করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
