import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Ingredient, UnitType } from '../types';
import { translations } from '../utils/i18n';
import { formatCurrency, playTone } from '../utils/calculations';
import { 
  Package, 
  AlertTriangle, 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  ArrowUpRight, 
  CheckCircle,
  Coins,
  ShieldCheck
} from 'lucide-react';

export const InventoryView: React.FC = () => {
  const { 
    ingredients, 
    restockIngredient, 
    updateIngredient, 
    addIngredient, 
    deleteIngredient, 
    currentRole, 
    setIsLocked, 
    settings 
  } = useApp();

  const t = translations[settings.language];
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAlertOnly, setFilterAlertOnly] = useState(false);

  // Restock Modal State
  const [restockModalTarget, setRestockModalTarget] = useState<Ingredient | null>(null);
  const [restockAmount, setRestockAmount] = useState<string>('10');
  const [restockNewCost, setRestockNewCost] = useState<string>('');

  // Add/Edit Modal State
  const [editModalTarget, setEditModalTarget] = useState<Ingredient | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [formData, setFormData] = useState<{
    name: string;
    unit: UnitType;
    currentStock: number;
    minLevel: number;
    unitCost: number;
  }>({
    name: '',
    unit: 'kg',
    currentStock: 10,
    minLevel: 2,
    unitCost: 100
  });

  // Filtered ingredients
  const filtered = ingredients.filter(ing => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q || ing.name.toLowerCase().includes(q) || ing.id.includes(q);
    const matchesAlert = !filterAlertOnly || ing.currentStock <= ing.minLevel;
    return matchesSearch && matchesAlert;
  });

  // Total inventory valuation
  const totalValuation = ingredients.reduce(
    (sum, ing) => sum + ing.currentStock * ing.unitCost, 
    0
  );
  const criticalCount = ingredients.filter(i => i.currentStock <= i.minLevel).length;

  const handleOpenRestock = (ing: Ingredient) => {
    setRestockModalTarget(ing);
    setRestockAmount(ing.unit === 'kg' || ing.unit === 'L' ? '5' : '20');
    setRestockNewCost(ing.unitCost.toString());
  };

  const handleConfirmRestock = () => {
    if (!restockModalTarget) return;
    const added = parseFloat(restockAmount) || 0;
    const newCost = restockNewCost ? parseFloat(restockNewCost) : undefined;
    if (added <= 0) return;

    restockIngredient(restockModalTarget.id, added, newCost);
    playTone('success');
    setRestockModalTarget(null);
  };

  const handleSaveEdit = () => {
    if (!editModalTarget) return;
    updateIngredient({
      ...editModalTarget,
      name: formData.name,
      unit: formData.unit,
      currentStock: formData.currentStock,
      minLevel: formData.minLevel,
      unitCost: formData.unitCost
    });
    playTone('success');
    setEditModalTarget(null);
  };

  const handleSaveAdd = () => {
    if (!formData.name.trim()) return;
    addIngredient(formData);
    playTone('success');
    setIsAddModalOpen(false);
    setFormData({
      name: '',
      unit: 'kg',
      currentStock: 10,
      minLevel: 2,
      unitCost: 100
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-24">
      
      {/* Top Banner KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        
        {/* Total Raw Materials */}
        <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-stone-400 block mb-1">মোট কাঁচামাল উপকরণ</span>
            <span className="text-2xl font-bold font-mono text-white">
              {ingredients.length}
            </span>
            <span className="text-xs text-stone-500 block mt-0.5">সবগুলো ট্র্যাক করা হচ্ছে</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#221c17] border border-[#2d241e] flex items-center justify-center text-[#ff5722]">
            <Package className="w-6 h-6" />
          </div>
        </div>

        {/* Re-order Alert Notice */}
        <div className={`border rounded-2xl p-4 flex items-center justify-between ${
          criticalCount > 0 
            ? 'bg-red-950/20 border-red-800/40' 
            : 'bg-[#181614] border-[#282320]'
        }`}>
          <div>
            <span className="text-xs text-stone-400 block mb-1">রি-অর্ডার অ্যালার্ট লেভেল</span>
            <div className="flex items-center gap-2">
              <span className={`text-2xl font-bold font-mono ${
                criticalCount > 0 ? 'text-red-400' : 'text-emerald-400'
              }`}>
                {criticalCount}
              </span>
              <span className="text-xs text-stone-400">টি কাঁচামাল কম স্টকে</span>
            </div>
            <button
              onClick={() => setFilterAlertOnly(!filterAlertOnly)}
              className="text-xs text-[#ff5722] hover:underline block mt-0.5 font-bold"
            >
              {filterAlertOnly ? 'সবগুলো দেখুন (Show All)' : 'শুধুমাত্র অ্যালার্ট ফিল্টার'}
            </button>
          </div>
          <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center ${
            criticalCount > 0 
              ? 'bg-red-950/40 border-red-800/60 text-red-400' 
              : 'bg-[#221c17] border-[#2d241e] text-emerald-400'
          }`}>
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        {/* Current Total Stock Value */}
        <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-stone-400 block mb-1">বর্তমান স্টক মূল্যায়ন (Value)</span>
            <span className="text-2xl font-bold font-mono text-emerald-400">
              {formatCurrency(totalValuation, settings.currencySymbol)}
            </span>
            <span className="text-xs text-stone-500 block mt-0.5">ক্রয়মূল্য অনুযায়ী মোট মজুদ</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#221c17] border border-[#2d241e] flex items-center justify-center text-emerald-400">
            <Coins className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Action Bar & Search */}
      <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md">
        
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="কাঁচামাল বা উপকরণ খুঁজুন..."
            className="w-full bg-[#12100e] border border-[#2c2622] text-stone-100 placeholder-stone-500 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[#ff5722]"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          {currentRole !== 'admin' && (
            <button
              onClick={() => setIsLocked(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs text-stone-400 hover:text-[#ff5722] bg-[#12100e] border border-[#2c2622] rounded-xl"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>অ্যাডমিন আনলক</span>
            </button>
          )}

          <button
            onClick={() => {
              if (currentRole !== 'admin') {
                setIsLocked(true);
                return;
              }
              setFormData({
                name: '',
                unit: 'kg',
                currentStock: 10,
                minLevel: 2,
                unitCost: 100
              });
              setIsAddModalOpen(true);
            }}
            className="px-4 py-2 rounded-xl bg-[#ff5722] hover:bg-[#f4511e] text-white font-bold text-xs flex items-center gap-1.5 shadow-md transition-all whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{t.addMaterial}</span>
          </button>
        </div>
      </div>

      {/* Raw Materials Inventory Table */}
      <div className="bg-[#181614] border border-[#282320] rounded-2xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#12100e] text-stone-400 border-b border-[#282320] uppercase tracking-wider text-[11px] font-semibold">
              <tr>
                <th className="py-3 px-4">{t.rawMaterialName}</th>
                <th className="py-3 px-3 text-center">{t.unit}</th>
                <th className="py-3 px-4">{t.currentStock}</th>
                <th className="py-3 px-4">{t.unitCost}</th>
                <th className="py-3 px-4">{t.reorderLevel}</th>
                <th className="py-3 px-4">{t.status}</th>
                <th className="py-3 px-4 text-right">{t.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#201c19]">
              {filtered.map((ing) => {
                const isCritical = ing.currentStock <= ing.minLevel;
                const ratio = Math.min(100, Math.round((ing.currentStock / (ing.minLevel * 2.5)) * 100));

                return (
                  <tr key={ing.id} className="hover:bg-[#201c19]/50 transition-colors">
                    
                    {/* Material Name */}
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-white text-sm block">
                        {ing.name}
                      </span>
                      <span className="text-[11px] text-stone-500 font-mono">
                        ID: {ing.id}
                      </span>
                    </td>

                    {/* Unit */}
                    <td className="py-3.5 px-3 text-center">
                      <span className="px-2 py-0.5 rounded-md bg-[#12100e] border border-[#2c2622] text-stone-300 font-mono text-[11px]">
                        {ing.unit}
                      </span>
                    </td>

                    {/* Current Stock */}
                    <td className="py-3.5 px-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`text-sm font-bold font-mono ${
                            isCritical ? 'text-red-400' : 'text-stone-100'
                          }`}>
                            {ing.currentStock.toLocaleString()} {ing.unit}
                          </span>
                        </div>
                        {/* Progress Bar */}
                        <div className="w-28 h-1.5 bg-[#12100e] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isCritical ? 'bg-red-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${ratio}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Unit Cost */}
                    <td className="py-3.5 px-4 font-mono font-bold text-stone-200">
                      {formatCurrency(ing.unitCost, settings.currencySymbol)} / {ing.unit}
                    </td>

                    {/* Reorder Level */}
                    <td className="py-3.5 px-4 font-mono text-stone-400">
                      {ing.minLevel} {ing.unit}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4">
                      {isCritical ? (
                        <div className="flex items-center gap-1.5 text-red-400 font-bold">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>{t.critical}</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>{t.healthy}</span>
                        </div>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        
                        {/* Quick Restock Button */}
                        <button
                          onClick={() => handleOpenRestock(ing)}
                          className="px-2.5 py-1 rounded-lg bg-[#ff5722]/15 hover:bg-[#ff5722] text-[#ff5722] hover:text-white border border-[#ff5722]/30 text-xs font-bold flex items-center gap-1 transition-colors"
                          title="স্টক বৃদ্ধি করুন"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                          <span>{t.restock}</span>
                        </button>

                        {/* Edit Button */}
                        <button
                          onClick={() => {
                            if (currentRole !== 'admin') {
                              setIsLocked(true);
                              return;
                            }
                            setEditModalTarget(ing);
                            setFormData({
                              name: ing.name,
                              unit: ing.unit,
                              currentStock: ing.currentStock,
                              minLevel: ing.minLevel,
                              unitCost: ing.unitCost
                            });
                          }}
                          className="p-1.5 rounded-lg hover:bg-[#201c19] text-stone-400 hover:text-white transition-colors"
                          title={t.editMaterial}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        {/* Delete Button (Admin only) */}
                        {currentRole === 'admin' && (
                          <button
                            onClick={() => {
                              if (confirm(`আপনি কি "${ing.name}" মুছে ফেলতে চান?`)) {
                                deleteIngredient(ing.id);
                                playTone('alert');
                              }
                            }}
                            className="p-1.5 rounded-lg hover:bg-red-950/40 text-stone-500 hover:text-red-400 transition-colors"
                            title="মুছে ফেলুন"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Restock Modal */}
      {restockModalTarget && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#181614] border border-[#2c2622] rounded-3xl w-full max-w-sm p-6 shadow-2xl space-y-4">
            <h3 className="font-bold text-base text-white">
              স্টক যোগ করুন: {restockModalTarget.name}
            </h3>
            <p className="text-xs text-stone-400">
              বর্তমান মজুদ: <strong className="text-white font-mono">{restockModalTarget.currentStock} {restockModalTarget.unit}</strong>
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-stone-300 block mb-1">যোগ করার পরিমাণ ({restockModalTarget.unit}):</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="any"
                    value={restockAmount}
                    onChange={(e) => setRestockAmount(e.target.value)}
                    className="flex-1 bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-[#ff5722]"
                  />
                  <div className="flex gap-1 text-xs">
                    {[5, 10, 25].map((val) => (
                      <button
                        key={val}
                        onClick={() => setRestockAmount(val.toString())}
                        className="px-2.5 py-1 bg-[#221e1a] hover:bg-[#ff5722] hover:text-white text-stone-300 rounded-lg font-mono font-bold"
                      >
                        +{val}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs text-stone-300 block mb-1">নতুন ক্রয়মূল্য (ঐচ্ছিক):</label>
                <input
                  type="number"
                  step="any"
                  value={restockNewCost}
                  onChange={(e) => setRestockNewCost(e.target.value)}
                  placeholder={restockModalTarget.unitCost.toString()}
                  className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-[#ff5722]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setRestockModalTarget(null)}
                className="px-4 py-2 text-xs text-stone-400 hover:text-white"
              >
                বাতিল
              </button>
              <button
                onClick={handleConfirmRestock}
                className="px-4 py-2 bg-[#ff5722] hover:bg-[#f4511e] text-white font-bold rounded-xl text-xs"
              >
                স্টক আপডেট করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Ingredient Modal */}
      {(isAddModalOpen || editModalTarget) && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#181614] border border-[#2c2622] rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <h3 className="font-bold text-lg text-white">
              {isAddModalOpen ? 'নতুন কাঁচামাল যোগ করুন' : 'কাঁচামাল সম্পাদনা করুন'}
            </h3>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="text-stone-300 block mb-1">উপাদানের নাম:</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="যেমন: চিকেন বোনলেস (Chicken Boneless)"
                  className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-stone-100 focus:outline-none focus:border-[#ff5722]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-stone-300 block mb-1">পরিমাপের ইউনিট:</label>
                  <select
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value as UnitType })}
                    className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-stone-100 focus:outline-none focus:border-[#ff5722]"
                  >
                    <option value="kg">কেজি (kg)</option>
                    <option value="pcs">পিস (pcs)</option>
                    <option value="L">লিটার (L)</option>
                    <option value="g">গ্রাম (g)</option>
                    <option value="ml">মিলি (ml)</option>
                  </select>
                </div>

                <div>
                  <label className="text-stone-300 block mb-1">একক ক্রয়মূল্য (৳):</label>
                  <input
                    type="number"
                    step="any"
                    value={formData.unitCost}
                    onChange={(e) => setFormData({ ...formData, unitCost: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 font-mono text-stone-100 focus:outline-none focus:border-[#ff5722]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-stone-300 block mb-1">বর্তমান স্টক:</label>
                  <input
                    type="number"
                    step="any"
                    value={formData.currentStock}
                    onChange={(e) => setFormData({ ...formData, currentStock: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 font-mono text-stone-100 focus:outline-none focus:border-[#ff5722]"
                  />
                </div>

                <div>
                  <label className="text-stone-300 block mb-1">রি-অর্ডার অ্যালার্ট লেভেল:</label>
                  <input
                    type="number"
                    step="any"
                    value={formData.minLevel}
                    onChange={(e) => setFormData({ ...formData, minLevel: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 font-mono text-stone-100 focus:outline-none focus:border-[#ff5722]"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditModalTarget(null);
                }}
                className="px-4 py-2 text-xs text-stone-400 hover:text-white"
              >
                বাতিল
              </button>
              <button
                onClick={isAddModalOpen ? handleSaveAdd : handleSaveEdit}
                className="px-5 py-2.5 bg-[#ff5722] hover:bg-[#f4511e] text-white font-bold rounded-xl text-xs"
              >
                সংরক্ষণ করুন
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
