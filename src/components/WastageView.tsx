import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatCurrency, playTone } from '../utils/calculations';
import { 
  Trash, 
  Plus, 
  AlertTriangle, 
  Calendar, 
  User, 
  X,
  Coins
} from 'lucide-react';

export const WastageView: React.FC = () => {
  const { wastage, addWastage, deleteWastage, settings } = useApp();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    itemName: 'Chicken Boneless',
    quantity: 1,
    unit: 'kg',
    costValue: 300,
    reason: 'Spoilage / Over-marinated'
  });

  const handleSave = () => {
    if (!formData.itemName.trim() || formData.quantity <= 0) return;
    addWastage(formData);
    playTone('success');
    setIsModalOpen(false);
  };

  const totalWastageCost = wastage.reduce((sum, w) => sum + w.costValue, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-24">
      
      {/* Top Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-stone-400 block mb-1">মোট ওয়েস্টেজ রেকর্ড</span>
            <span className="text-2xl font-bold font-mono text-white">{wastage.length} টি</span>
            <span className="text-xs text-stone-500 block mt-0.5">খাদ্য ও কাঁচামাল অপচয়</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#221c17] border border-[#2d241e] flex items-center justify-center text-amber-500">
            <Trash className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-stone-400 block mb-1">মোট অপচয়ের আর্থিক মূল্য (Loss)</span>
            <span className="text-2xl font-bold font-mono text-red-400">
              {formatCurrency(totalWastageCost, settings.currencySymbol)}
            </span>
            <span className="text-xs text-stone-500 block mt-0.5">ক্রয়মূল্য অনুযায়ী ক্ষতি</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-red-950/40 border border-red-800/60 flex items-center justify-center text-red-400">
            <Coins className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Action Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">ওয়েস্টেজ ট্র্যাকিং (Wastage Tracking)</h2>
          <p className="text-xs text-stone-400">পচে যাওয়া, পুড়ে যাওয়া বা নষ্ট হওয়া কাঁচামালের হিসাব ও কারণ রেকর্ড করুন।</p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2 rounded-xl bg-[#ff5722] hover:bg-[#f4511e] text-white font-bold text-xs flex items-center gap-1.5 shadow-md transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>ওয়েস্টেজ এন্ট্রি করুন</span>
        </button>
      </div>

      {/* Wastage Table */}
      <div className="bg-[#181614] border border-[#282320] rounded-2xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#12100e] text-stone-400 border-b border-[#282320] uppercase tracking-wider text-[11px] font-semibold">
              <tr>
                <th className="py-3 px-4">তারিখ ও সময়</th>
                <th className="py-3 px-4">আইটেমের নাম</th>
                <th className="py-3 px-4">পরিমাণ</th>
                <th className="py-3 px-4">ক্ষতির আর্থিক মূল্য</th>
                <th className="py-3 px-4">কারণ (Reason)</th>
                <th className="py-3 px-4">রেকর্ডকারী</th>
                <th className="py-3 px-4 text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#201c19]">
              {wastage.map((w) => (
                <tr key={w.id} className="hover:bg-[#201c19]/50 transition-colors">
                  <td className="py-3.5 px-4 font-mono text-stone-400">
                    {new Date(w.timestamp).toLocaleDateString()} {new Date(w.timestamp).toLocaleTimeString()}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-white text-sm">
                    {w.itemName}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-stone-200">
                    {w.quantity} {w.unit}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-red-400">
                    {formatCurrency(w.costValue, settings.currencySymbol)}
                  </td>
                  <td className="py-3.5 px-4 text-stone-300">
                    {w.reason}
                  </td>
                  <td className="py-3.5 px-4 text-stone-400">
                    {w.recordedBy}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => {
                        if (confirm('এই রেকর্ডটি মুছে ফেলতে চান?')) {
                          deleteWastage(w.id);
                          playTone('alert');
                        }
                      }}
                      className="p-1.5 rounded-lg hover:bg-red-950/40 text-stone-500 hover:text-red-400 transition-colors"
                      title="মুছুন"
                    >
                      <Trash className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#181614] border border-[#2c2622] rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#26211e]">
              <h3 className="font-bold text-white text-base">ওয়েস্টেজ রেকর্ড করুন</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-stone-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-stone-300 block mb-1">উপাদান বা খাবারের নাম:</label>
                <input
                  type="text"
                  value={formData.itemName}
                  onChange={(e) => setFormData({ ...formData, itemName: e.target.value })}
                  placeholder="যেমন: Chicken Boneless"
                  className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#ff5722]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-stone-300 block mb-1">পরিমাণ:</label>
                  <input
                    type="number"
                    step="any"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-[#ff5722]"
                  />
                </div>
                <div>
                  <label className="text-stone-300 block mb-1">ইউনিট:</label>
                  <select
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-white"
                  >
                    <option value="kg">কেজি (kg)</option>
                    <option value="pcs">পিস (pcs)</option>
                    <option value="L">লিটার (L)</option>
                    <option value="g">গ্রাম (g)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-stone-300 block mb-1">আর্থিক ক্ষতি / ক্রয়মূল্য (৳):</label>
                <input
                  type="number"
                  value={formData.costValue}
                  onChange={(e) => setFormData({ ...formData, costValue: parseFloat(e.target.value) || 0 })}
                  className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-[#ff5722]"
                />
              </div>

              <div>
                <label className="text-stone-300 block mb-1">নষ্ট হওয়ার কারণ:</label>
                <input
                  type="text"
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  placeholder="যেমন: Over-marinated / Spoilage"
                  className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#ff5722]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-xs text-stone-400 hover:text-white">
                বাতিল
              </button>
              <button onClick={handleSave} className="px-5 py-2.5 bg-[#ff5722] hover:bg-[#f4511e] text-white font-bold rounded-xl text-xs shadow-md">
                সংরক্ষণ করুন
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
