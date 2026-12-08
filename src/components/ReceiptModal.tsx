import React from 'react';
import { useApp } from '../context/AppContext';
import { Order } from '../types';
import { formatCurrency } from '../utils/calculations';
import { Printer, X, CheckCircle2, Share2, Flame } from 'lucide-react';

interface ReceiptModalProps {
  order: Order | null;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ order, onClose }) => {
  const { settings, showToast } = useApp();

  if (!order) return null;

  const handlePrint = () => {
    document.body.dataset.printMode = 'receipt';
    setTimeout(() => {
      window.print();
      setTimeout(() => {
        delete document.body.dataset.printMode;
      }, 600);
    }, 100);
  };

  const handleCopySummary = () => {
    const text = `
=== ${settings.restaurantName} ===
${settings.restaurantSubtitle || ''}
Order: ${order.id}
Cashier: ${order.cashierName || 'Staff'}
Date: ${new Date(order.timestamp).toLocaleString()}
Type: ${order.orderType}
--------------------------------
${order.items.map(i => `${i.name} x${i.quantity} = ${formatCurrency(i.price * i.quantity, settings.currencySymbol)}`).join('\n')}
--------------------------------
Subtotal: ${formatCurrency(order.subtotal, settings.currencySymbol)}
${order.discount > 0 ? `Discount: -${formatCurrency(order.discount, settings.currencySymbol)}\n` : ''}${order.tax > 0 ? `VAT/Tax: +${formatCurrency(order.tax, settings.currencySymbol)}\n` : ''}Grand Total: ${formatCurrency(order.grandTotal, settings.currencySymbol)}
Payment: ${order.paymentMethod}
Thank you for dining with us!
    `.trim();

    navigator.clipboard.writeText(text);
    showToast('রসিদের বিবরণ কপি করা হয়েছে!');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#181614] border border-[#2c2622] rounded-3xl w-full max-w-md shadow-2xl overflow-hidden my-8">
        
        {/* Header bar */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#26211e] bg-[#12100e]">
          <div className="flex items-center gap-2 text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
            <span className="font-semibold text-sm">অর্ডার সম্পন্ন হয়েছে (#{order.orderNumber})</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-stone-400 hover:text-white hover:bg-[#201c19] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Receipt Paper Container */}
        <div className="p-6 bg-[#181614] flex justify-center">
          <div 
            id="printable-receipt"
            className="w-full max-w-[320px] bg-white text-stone-900 p-5 rounded-lg shadow-md font-mono text-xs border border-stone-200"
          >
            {/* Restaurant Brand */}
            <div className="text-center pb-3 border-b border-dashed border-stone-300">
              <div className="flex items-center justify-center gap-1.5 mb-0.5">
                <Flame className="w-4 h-4 text-[#ff5722] inline" />
                <h3 className="font-black text-base tracking-tight font-sans text-stone-950 uppercase">
                  {settings.restaurantName}
                </h3>
              </div>
              {settings.restaurantSubtitle && (
                <p className="text-[10px] text-stone-600 font-bold uppercase tracking-wider mb-1">
                  {settings.restaurantSubtitle}
                </p>
              )}
              <p className="text-[11px] text-stone-600">{settings.restaurantAddress}</p>
              <p className="text-[11px] text-stone-600">ফোন: {settings.restaurantPhone}</p>
              {settings.vatRegNo && (
                <p className="text-[10px] text-stone-500">BIN: {settings.vatRegNo}</p>
              )}
            </div>

            {/* Order Meta */}
            <div className="py-2.5 border-b border-dashed border-stone-300 text-[11px] space-y-1">
              <div className="flex justify-between">
                <span>অর্ডার নং: <strong>{order.id}</strong></span>
                <span className="font-sans font-semibold px-1.5 py-0.2 bg-stone-100 rounded text-[10px]">
                  {order.orderType}
                </span>
              </div>
              <div className="flex justify-between text-stone-500 text-[10px]">
                <span>{new Date(order.timestamp).toLocaleDateString()}</span>
                <span>{new Date(order.timestamp).toLocaleTimeString()}</span>
              </div>
              {order.cashierName && (
                <div className="flex justify-between text-stone-600 text-[10px]">
                  <span>ক্যাশিয়ার:</span>
                  <span>{order.cashierName}</span>
                </div>
              )}
              {order.tableNumber && (
                <div className="flex justify-between">
                  <span>টেবিল:</span>
                  <span className="font-bold">{order.tableNumber}</span>
                </div>
              )}
              {order.customerName && (
                <div className="flex justify-between text-stone-700">
                  <span>গ্রাহক:</span>
                  <span>{order.customerName}</span>
                </div>
              )}
            </div>

            {/* Itemized List */}
            <div className="py-3 border-b border-dashed border-stone-300 space-y-2">
              <div className="grid grid-cols-12 font-bold text-stone-500 text-[10px] uppercase pb-1">
                <span className="col-span-6">আইটেম</span>
                <span className="col-span-2 text-center">পরিমাণ</span>
                <span className="col-span-4 text-right">মূল্য</span>
              </div>
              {order.items.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 text-[11px] leading-tight">
                  <span className="col-span-6 font-sans font-medium text-stone-900 truncate">
                    {item.name}
                  </span>
                  <span className="col-span-2 text-center text-stone-700 tabular-nums">
                    x{item.quantity}
                  </span>
                  <span className="col-span-4 text-right font-medium tabular-nums">
                    {formatCurrency(item.price * item.quantity, settings.currencySymbol)}
                  </span>
                </div>
              ))}
            </div>

            {/* Financial Totals */}
            <div className="py-2.5 border-b border-dashed border-stone-300 space-y-1 text-[11px]">
              <div className="flex justify-between text-stone-600">
                <span>সাবটোটাল</span>
                <span className="tabular-nums">{formatCurrency(order.subtotal, settings.currencySymbol)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>ডিসকাউন্ট</span>
                  <span className="tabular-nums">-{formatCurrency(order.discount, settings.currencySymbol)}</span>
                </div>
              )}
              {order.tax > 0 && (
                <div className="flex justify-between text-stone-600">
                  <span>ভ্যাট ({settings.taxRatePercent}%)</span>
                  <span className="tabular-nums">+{formatCurrency(order.tax, settings.currencySymbol)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold pt-1 border-t border-stone-200 text-stone-950">
                <span>সর্বমোট</span>
                <span className="tabular-nums">{formatCurrency(order.grandTotal, settings.currencySymbol)}</span>
              </div>
            </div>

            {/* Payment Details */}
            <div className="py-2 border-b border-dashed border-stone-300 text-[11px] space-y-1">
              <div className="flex justify-between text-stone-700">
                <span>পরিশোধ পদ্ধতি:</span>
                <span className="font-semibold">{order.paymentMethod}</span>
              </div>
              {order.cashReceived !== undefined && order.cashReceived > 0 && (
                <>
                  <div className="flex justify-between text-stone-600">
                    <span>প্রাপ্ত নগদ:</span>
                    <span className="tabular-nums">{formatCurrency(order.cashReceived, settings.currencySymbol)}</span>
                  </div>
                  <div className="flex justify-between text-stone-900 font-semibold">
                    <span>ফেরত টাকা (Change):</span>
                    <span className="tabular-nums">{formatCurrency(order.cashChange || 0, settings.currencySymbol)}</span>
                  </div>
                </>
              )}
            </div>

            {/* Receipt Footer */}
            <div className="text-center pt-3 text-[10px] text-stone-500 font-sans space-y-1">
              <p className="font-bold text-stone-800">ধন্যবাদ! আবার আসবেন।</p>
              <p>Delicious Kabab & BBQ Experience</p>
              <p className="text-[9px] text-stone-400 font-mono">Software by {settings.restaurantName} POS</p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="p-4 bg-[#12100e] border-t border-[#26211e] flex gap-3">
          <button
            onClick={handleCopySummary}
            className="flex-1 py-3 px-3 rounded-2xl bg-[#1f1b18] hover:bg-[#28231f] text-stone-300 border border-[#2e2824] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            <Share2 className="w-4 h-4 text-stone-400" />
            <span>কপি বিবরণ</span>
          </button>
          <button
            onClick={handlePrint}
            className="flex-1 py-3 px-3 rounded-2xl bg-[#ff5722] hover:bg-[#f4511e] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-orange-950/60 transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>প্রিন্ট রসিদ (Print)</span>
          </button>
        </div>

      </div>
    </div>
  );
};
