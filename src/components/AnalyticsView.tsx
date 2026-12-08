import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Order } from '../types';
import {
  formatCurrency,
  getFinancialOrderDate,
  getMonthStr,
  getTicketDisplayNumber,
  getTodayStr,
  isOrderSettled,
  isOrderVoided
} from '../utils/calculations';
import { OrderDetailModal } from './OrderDetailModal';
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  Flame,
  Calendar,
  Download,
  Printer,
  Wallet,
  Coins
} from 'lucide-react';

const safeCsvCell = (val: unknown): string => {
  const s = String(val ?? '');
  const escaped = s.replace(/"/g, '""');
  const needsQuote = /^[=+\-@\t\r]/.test(s);
  return `"${needsQuote ? `'${escaped}` : escaped}"`;
};

export const AnalyticsView: React.FC = () => {
  const { orders, expenses, dueCollections, handovers, settings } = useApp();

  const today = getTodayStr();
  const currentMonth = getMonthStr();

  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);

  const validOrders = useMemo(
    () => orders.filter(o => !isOrderVoided(o) && o.status !== 'merged'),
    [orders]
  );

  const settledOrders = useMemo(
    () => validOrders.filter(o => isOrderSettled(o)),
    [validOrders]
  );

  const dayOrders = useMemo(
    () => validOrders.filter(o => getFinancialOrderDate(o) === selectedDate),
    [validOrders, selectedDate]
  );

  const daySettledOrders = useMemo(
    () => settledOrders.filter(o => getFinancialOrderDate(o) === selectedDate),
    [settledOrders, selectedDate]
  );

  const dayOpexExpenses = useMemo(
    () =>
      expenses.filter(
        e => (e.dateStr || getTodayStr(e.timestamp)) === selectedDate && e.category !== 'Interior & Asset (CAPEX)'
      ),
    [expenses, selectedDate]
  );

  const dayOpeningCash =
    settings.dailyOpenings?.[selectedDate] ?? settings.openingCashDrawer ?? 0;

  const dayCashSales = useMemo(
    () =>
      daySettledOrders
        .filter(o => o.paymentMethod === 'Cash' || o.paymentMethod === 'Cash on Delivery')
        .reduce((s, o) => s + (o.paidAmount ?? o.grandTotal), 0),
    [daySettledOrders]
  );

  const dayDigitalSales = useMemo(
    () =>
      daySettledOrders
        .filter(o => o.paymentMethod !== 'Cash' && o.paymentMethod !== 'Cash on Delivery' && o.paymentMethod !== 'Due')
        .reduce((s, o) => s + (o.paidAmount ?? o.grandTotal), 0),
    [daySettledOrders]
  );

  const dayDueCashReceived = useMemo(
    () =>
      dueCollections
        .filter(c => c.dateStr === selectedDate && c.paymentMethod === 'Cash')
        .reduce((s, c) => s + c.amount, 0),
    [dueCollections, selectedDate]
  );

  const dayRiderCashReceived = useMemo(
    () =>
      handovers
        .filter(h => h.dateStr === selectedDate && h.status === 'received')
        .reduce((s, h) => s + h.amount, 0),
    [handovers, selectedDate]
  );

  const dayOpexTotal = dayOpexExpenses.reduce((s, e) => s + e.amount, 0);
  const dayClosingCash =
    dayOpeningCash + dayCashSales + dayDueCashReceived + dayRiderCashReceived - dayOpexTotal;

  // Month stats
  const monthOrders = useMemo(
    () => validOrders.filter(o => getFinancialOrderDate(o).startsWith(selectedMonth)),
    [validOrders, selectedMonth]
  );
  const monthRevenue = monthOrders.reduce((s, o) => s + o.grandTotal, 0);
  const monthCost = monthOrders.reduce((s, o) => s + o.totalCost, 0);
  const monthProfit = monthOrders.reduce((s, o) => s + o.netProfit, 0);
  const avgOrderValue = monthOrders.length > 0 ? Math.round(monthRevenue / monthOrders.length) : 0;

  // Revenue split (month)
  const splitCash = monthOrders
    .filter(o => o.paymentMethod === 'Cash' || o.paymentMethod === 'Cash on Delivery')
    .reduce((s, o) => s + o.grandTotal, 0);
  const splitDigital = monthOrders
    .filter(o => o.paymentMethod !== 'Cash' && o.paymentMethod !== 'Cash on Delivery' && o.paymentMethod !== 'Due')
    .reduce((s, o) => s + o.grandTotal, 0);
  const splitTotal = splitCash + splitDigital;
  const cashPct = splitTotal > 0 ? Math.round((splitCash / splitTotal) * 100) : 50;

  // Date-wise Sales vs OPEX (last 10 active dates)
  const dailyChartRows = useMemo(() => {
    const map = new Map<string, { date: string; sales: number; opex: number }>();
    validOrders.forEach(o => {
      const d = getFinancialOrderDate(o);
      const cur = map.get(d) || { date: d, sales: 0, opex: 0 };
      cur.sales += o.grandTotal;
      map.set(d, cur);
    });
    expenses
      .filter(e => e.category !== 'Interior & Asset (CAPEX)')
      .forEach(e => {
        const d = e.dateStr || getTodayStr(e.timestamp);
        const cur = map.get(d) || { date: d, sales: 0, opex: 0 };
        cur.opex += e.amount;
        map.set(d, cur);
      });
    return Array.from(map.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-10);
  }, [validOrders, expenses]);

  const maxChartVal = Math.max(
    1,
    ...dailyChartRows.map(r => Math.max(r.sales, r.opex))
  );

  // Month-wise Performance Table
  const monthlyRows = useMemo(() => {
    const map = new Map<string, { month: string; count: number; sales: number; cogs: number; opex: number }>();
    validOrders.forEach(o => {
      const m = getFinancialOrderDate(o).slice(0, 7);
      const cur = map.get(m) || { month: m, count: 0, sales: 0, cogs: 0, opex: 0 };
      cur.count += 1;
      cur.sales += o.grandTotal;
      cur.cogs += o.totalCost;
      map.set(m, cur);
    });
    expenses
      .filter(e => e.category !== 'Interior & Asset (CAPEX)')
      .forEach(e => {
        const m = (e.dateStr || getTodayStr(e.timestamp)).slice(0, 7);
        const cur = map.get(m) || { month: m, count: 0, sales: 0, cogs: 0, opex: 0 };
        cur.opex += e.amount;
        map.set(m, cur);
      });
    return Array.from(map.values()).sort((a, b) => b.month.localeCompare(a.month));
  }, [validOrders, expenses]);

  // Daily Item-Wise Settled Sales
  const itemSalesRows = useMemo(() => {
    const map = new Map<string, { name: string; category: string; qty: number; revenue: number; profit: number }>();
    daySettledOrders.forEach(order => {
      order.items.forEach(it => {
        const cur = map.get(it.itemId) || {
          name: it.name,
          category: it.category,
          qty: 0,
          revenue: 0,
          profit: 0
        };
        cur.qty += it.quantity;
        cur.revenue += it.price * it.quantity;
        cur.profit += (it.price - it.cost) * it.quantity;
        map.set(it.itemId, cur);
      });
    });
    return Array.from(map.values()).sort((a, b) => b.qty - a.qty);
  }, [daySettledOrders]);

  const handleDownloadCsv = () => {
    const headers = ['Date', 'Item Name', 'Category', 'Quantity Sold', 'Sales Revenue', 'Estimated Profit'];
    const rows = itemSalesRows.map(r => [
      safeCsvCell(selectedDate),
      safeCsvCell(r.name),
      safeCsvCell(r.category),
      safeCsvCell(r.qty),
      safeCsvCell(r.revenue),
      safeCsvCell(r.profit)
    ]);
    const csv = [headers.map(safeCsvCell).join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `snaxxory-daily-sales-${selectedDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrintFullReport = () => {
    document.body.dataset.printMode = 'full';
    setTimeout(() => {
      window.print();
      setTimeout(() => {
        delete document.body.dataset.printMode;
      }, 600);
    }, 100);
  };

  return (
    <div id="printable-full-report" className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-24">
      {/* Filter Toolbar */}
      <div className="rounded-2xl border border-[#282320] bg-[#181614] p-4 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-stone-300 font-bold">
            <Calendar className="w-4 h-4 text-[#ff7043]" />
            <span>তারিখ:</span>
            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[#12100e] border border-[#2c2622] text-white font-mono text-xs"
            />
          </div>
          <div className="flex items-center gap-2 text-xs text-stone-300 font-bold">
            <span>মাস:</span>
            <input
              type="month"
              value={selectedMonth}
              onChange={e => setSelectedMonth(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[#12100e] border border-[#2c2622] text-white font-mono text-xs"
            />
          </div>
          <button
            onClick={() => {
              setSelectedDate(today);
              setSelectedMonth(currentMonth);
            }}
            className="px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-bold text-amber-300"
          >
            Today / Current
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleDownloadCsv}
            className="px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV ডাউনলোড</span>
          </button>
          <button
            onClick={handlePrintFullReport}
            className="px-3.5 py-2 rounded-xl bg-[#ff5722] hover:bg-[#f4511e] text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>রিপোর্ট প্রিন্ট</span>
          </button>
        </div>
      </div>

      {/* Month KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-stone-400 block mb-1">মাসিক বিক্রয় ({selectedMonth})</span>
            <span className="text-2xl font-black font-mono text-white">
              {formatCurrency(monthRevenue, settings.currencySymbol)}
            </span>
            <span className="text-xs text-stone-500 block mt-0.5">{monthOrders.length} টি অর্ডার</span>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#221c17] flex items-center justify-center text-[#ff5722]">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-stone-400 block mb-1">মাসিক COGS</span>
            <span className="text-2xl font-bold font-mono text-stone-300">
              {formatCurrency(monthCost, settings.currencySymbol)}
            </span>
            <span className="text-xs text-stone-500 block mt-0.5">রেসিপি কাঁচামাল ব্যয়</span>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#221c17] flex items-center justify-center text-stone-400">
            <Coins className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-stone-400 block mb-1">মাসিক গ্রস লাভ</span>
            <span className="text-2xl font-black font-mono text-emerald-400">
              +{formatCurrency(monthProfit, settings.currencySymbol)}
            </span>
            <span className="text-xs text-emerald-500/80 font-mono block mt-0.5">
              মার্জিন: {monthRevenue > 0 ? Math.round((monthProfit / monthRevenue) * 100) : 0}%
            </span>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#221c17] flex items-center justify-center text-emerald-400">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-stone-400 block mb-1">গড় অর্ডার (AOV)</span>
            <span className="text-2xl font-bold font-mono text-[#ff5722]">
              {formatCurrency(avgOrderValue, settings.currencySymbol)}
            </span>
            <span className="text-xs text-stone-500 block mt-0.5">প্রতি বিলে গড়</span>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#221c17] flex items-center justify-center text-[#ff5722]">
            <BarChart3 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Opening vs Closing Cash Drawer Panel + Payment Split */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#181614] border border-[#282320] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#26211e] pb-3">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <Wallet className="w-4 h-4 text-amber-400" />
              <span>দৈনিক ক্যাশ রেজিস্টার ({selectedDate})</span>
            </h3>
            <span className="text-xs font-mono text-emerald-400 font-black">
              Closing Cash: {formatCurrency(dayClosingCash, settings.currencySymbol)}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl bg-[#12100e] p-3">
              <p className="text-stone-400">ওপেনিং ক্যাশ</p>
              <p className="font-mono font-bold text-white text-sm mt-0.5">
                {formatCurrency(dayOpeningCash, settings.currencySymbol)}
              </p>
            </div>
            <div className="rounded-xl bg-[#12100e] p-3">
              <p className="text-stone-400">ক্যাশ সেলস (Settled)</p>
              <p className="font-mono font-bold text-emerald-400 text-sm mt-0.5">
                +{formatCurrency(dayCashSales, settings.currencySymbol)}
              </p>
            </div>
            <div className="rounded-xl bg-[#12100e] p-3">
              <p className="text-stone-400">বাকি আদায় + রাইডার COD</p>
              <p className="font-mono font-bold text-sky-400 text-sm mt-0.5">
                +{formatCurrency(dayDueCashReceived + dayRiderCashReceived, settings.currencySymbol)}
              </p>
            </div>
            <div className="rounded-xl bg-[#12100e] p-3">
              <p className="text-stone-400">ডিজিটাল সেলস (bKash/Nagad)</p>
              <p className="font-mono font-bold text-amber-300 text-sm mt-0.5">
                {formatCurrency(dayDigitalSales, settings.currencySymbol)}
              </p>
            </div>
            <div className="rounded-xl bg-[#12100e] p-3">
              <p className="text-stone-400">দৈনিক OPEX খরচ</p>
              <p className="font-mono font-bold text-rose-400 text-sm mt-0.5">
                -{formatCurrency(dayOpexTotal, settings.currencySymbol)}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-950/30 border border-emerald-500/30 p-3">
              <p className="text-emerald-300 font-bold">ক্লোজিং ক্যাশ ব্যালেন্স</p>
              <p className="font-mono font-black text-emerald-400 text-base mt-0.5">
                {formatCurrency(dayClosingCash, settings.currencySymbol)}
              </p>
            </div>
          </div>
        </div>

        {/* Revenue Split & 10-Day Bar Chart */}
        <div className="lg:col-span-5 bg-[#181614] border border-[#282320] rounded-2xl p-5 space-y-4">
          <h3 className="font-bold text-white text-sm">পেমেন্ট বিভাজন ও ১০ দিনের সেলস vs OPEX</h3>

          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-emerald-400 font-bold">Cash / COD ({cashPct}%)</span>
              <span className="text-sky-400 font-bold">Digital ({100 - cashPct}%)</span>
            </div>
            <div className="h-3 rounded-full bg-sky-500/40 overflow-hidden flex">
              <div className="bg-emerald-500 h-full" style={{ width: `${cashPct}%` }} />
            </div>
          </div>

          <div className="space-y-2 pt-2">
            {dailyChartRows.length === 0 ? (
              <p className="text-xs text-stone-500 text-center py-4">চার্ট দেখানোর জন্য অর্ডার নেই।</p>
            ) : (
              dailyChartRows.map(row => (
                <div key={row.date} className="space-y-1 text-[11px]">
                  <div className="flex justify-between text-stone-400 font-mono">
                    <span>{row.date}</span>
                    <span>
                      Sales: <strong className="text-emerald-400">৳{row.sales}</strong> · OPEX:{' '}
                      <strong className="text-rose-400">৳{row.opex}</strong>
                    </span>
                  </div>
                  <div className="h-2 bg-[#12100e] rounded-full overflow-hidden flex gap-0.5">
                    <div
                      className="h-full bg-[#ff7043] rounded-full"
                      style={{ width: `${Math.round((row.sales / maxChartVal) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Date-wise Financial Ledger (Clickable SNX-XXXX) & Daily Item-Wise Settled Sales */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#181614] border border-[#282320] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white text-sm">তারিখ অনুযায়ী অর্ডার লেজার ({selectedDate})</h3>
            <span className="text-xs text-stone-400 font-mono">{dayOrders.length} টিকেট</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#12100e] text-stone-400 uppercase">
                <tr>
                  <th className="px-3 py-2">Ticket</th>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2">Method</th>
                  <th className="px-3 py-2 text-right">Total</th>
                  <th className="px-3 py-2 text-right">Paid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#24201c]">
                {dayOrders.length === 0 ? (
                  <tr><td colSpan={5} className="py-6 text-center text-stone-500">এই তারিখে কোনো অর্ডার নেই।</td></tr>
                ) : (
                  dayOrders.map(o => (
                    <tr key={o.id} className="hover:bg-stone-900/40">
                      <td className="px-3 py-2">
                        <button
                          onClick={() => setDetailOrder(o)}
                          className="font-mono font-black text-[#ff7043] hover:underline"
                        >
                          {getTicketDisplayNumber(o)}
                        </button>
                      </td>
                      <td className="px-3 py-2 text-stone-300">
                        {o.orderType} {o.tableNumber ? `(${o.tableNumber})` : ''}
                      </td>
                      <td className="px-3 py-2 text-stone-400">{o.paymentMethod}</td>
                      <td className="px-3 py-2 text-right font-mono font-bold text-white">
                        {formatCurrency(o.grandTotal, settings.currencySymbol)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-emerald-400">
                        {formatCurrency(o.paidAmount ?? (isOrderSettled(o) ? o.grandTotal : 0), settings.currencySymbol)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Daily Item-Wise Settled Sales Report */}
        <div className="lg:col-span-5 bg-[#181614] border border-[#282320] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white text-sm flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-[#ff7043]" />
              <span>আইটেম অনুযায়ী সেটেলড বিক্রয় ({selectedDate})</span>
            </h3>
          </div>

          {itemSalesRows.length === 0 ? (
            <p className="text-xs text-stone-500 py-8 text-center">এই তারিখে সেটেল করা কোনো আইটেম নেই।</p>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto">
              {itemSalesRows.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs border-b border-[#24201c] pb-2">
                  <div>
                    <p className="font-bold text-white">{item.name}</p>
                    <p className="text-[11px] text-stone-500">{item.category}</p>
                  </div>
                  <div className="text-right font-mono">
                    <p className="font-bold text-amber-400">{item.qty} pcs</p>
                    <p className="text-emerald-400">{formatCurrency(item.revenue, settings.currencySymbol)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Month-wise Summary Table */}
      <div className="bg-[#181614] border border-[#282320] rounded-2xl p-5 space-y-3">
        <h3 className="font-bold text-white text-sm">মাসিক পারফরম্যান্স সামারি</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#12100e] text-stone-400 uppercase">
              <tr>
                <th className="px-3 py-2">মাস</th>
                <th className="px-3 py-2">অর্ডার</th>
                <th className="px-3 py-2 text-right">মোট বিক্রয়</th>
                <th className="px-3 py-2 text-right">COGS</th>
                <th className="px-3 py-2 text-right">OPEX</th>
                <th className="px-3 py-2 text-right">নিট প্রফিট</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#24201c]">
              {monthlyRows.map(m => {
                const net = m.sales - m.cogs - m.opex;
                return (
                  <tr key={m.month}>
                    <td className="px-3 py-2 font-mono font-bold text-white">{m.month}</td>
                    <td className="px-3 py-2 font-mono">{m.count}</td>
                    <td className="px-3 py-2 text-right font-mono">{formatCurrency(m.sales, settings.currencySymbol)}</td>
                    <td className="px-3 py-2 text-right font-mono text-stone-400">{formatCurrency(m.cogs, settings.currencySymbol)}</td>
                    <td className="px-3 py-2 text-right font-mono text-rose-400">{formatCurrency(m.opex, settings.currencySymbol)}</td>
                    <td className={`px-3 py-2 text-right font-mono font-black ${net >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {formatCurrency(net, settings.currencySymbol)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <OrderDetailModal order={detailOrder} onClose={() => setDetailOrder(null)} />
    </div>
  );
};
