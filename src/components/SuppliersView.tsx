import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Supplier } from '../types';
import { formatCurrency, playTone } from '../utils/calculations';
import { 
  Truck, 
  Plus, 
  Phone, 
  MapPin, 
  DollarSign, 
  Edit3, 
  Trash2, 
  Check, 
  X,
  PackageCheck
} from 'lucide-react';

export const SuppliersView: React.FC = () => {
  const { suppliers, addSupplier, updateSupplier, deleteSupplier, currentRole, setIsLocked, settings } = useApp();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
    dueAmount: 0,
    itemsSupplied: ''
  });

  const handleOpenAdd = () => {
    if (currentRole !== 'admin' && currentRole !== 'manager') {
      setIsLocked(true);
      return;
    }
    setEditingSupplier(null);
    setFormData({ name: '', phone: '', address: '', dueAmount: 0, itemsSupplied: '' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (sup: Supplier) => {
    if (currentRole !== 'admin' && currentRole !== 'manager') {
      setIsLocked(true);
      return;
    }
    setEditingSupplier(sup);
    setFormData({
      name: sup.name,
      phone: sup.phone,
      address: sup.address,
      dueAmount: sup.dueAmount,
      itemsSupplied: sup.itemsSupplied
    });
    setIsModalOpen(true);
  };

  const handleSave = () => {
    if (!formData.name.trim()) return;

    if (editingSupplier) {
      updateSupplier({
        ...editingSupplier,
        ...formData
      });
    } else {
      addSupplier(formData);
    }
    playTone('success');
    setIsModalOpen(false);
  };

  const totalDueToSuppliers = suppliers.reduce((sum, s) => sum + s.dueAmount, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-24">
      
      {/* Top Header Card */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-stone-400 block mb-1">মোট সাপ্লায়ার (Total Suppliers)</span>
            <span className="text-2xl font-bold font-mono text-white">
              {suppliers.length}
            </span>
            <span className="text-xs text-stone-500 block mt-0.5">খাদ্যপণ্য ও কাঁচামাল সরবরাহকারী</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#221c17] border border-[#2d241e] flex items-center justify-center text-[#ff5722]">
            <Truck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-stone-400 block mb-1">সাপ্লায়ার পাওনা / ডিউ (Total Supplier Due)</span>
            <span className="text-2xl font-bold font-mono text-red-400">
              {formatCurrency(totalDueToSuppliers, settings.currencySymbol)}
            </span>
            <span className="text-xs text-stone-500 block mt-0.5">পরিশোধযোগ্য বকেয়া</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-red-950/40 border border-red-800/60 flex items-center justify-center text-red-400">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Action Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">সাপ্লায়ার ম্যানেজমেন্ট (Supplier Management)</h2>
          <p className="text-xs text-stone-400">কাঁচামাল সরবরাহকারী এবং তাদের বকেয়া হিসাব পরিচালনা করুন।</p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-4 py-2 rounded-xl bg-[#ff5722] hover:bg-[#f4511e] text-white font-bold text-xs flex items-center gap-1.5 shadow-md transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>নতুন সাপ্লায়ার যোগ</span>
        </button>
      </div>

      {/* Suppliers Table / Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {suppliers.map((sup) => (
          <div
            key={sup.id}
            className="bg-[#181614] border border-[#282320] rounded-2xl p-4 flex flex-col justify-between shadow-md space-y-3"
          >
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-[#26211e]">
                <h3 className="font-bold text-white text-base">{sup.name}</h3>
                <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-md ${
                  sup.dueAmount > 0 ? 'bg-red-950/50 text-red-400 border border-red-900/60' : 'bg-emerald-950/50 text-emerald-400 border border-emerald-900/60'
                }`}>
                  বকেয়া: {formatCurrency(sup.dueAmount, settings.currencySymbol)}
                </span>
              </div>

              <div className="space-y-2 py-3 text-xs text-stone-300">
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                  <span className="font-mono">{sup.phone}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                  <span className="truncate">{sup.address}</span>
                </div>
                <div className="flex items-start gap-2 pt-1">
                  <PackageCheck className="w-3.5 h-3.5 text-[#ff5722] shrink-0 mt-0.5" />
                  <span className="text-stone-400 text-[11px]">{sup.itemsSupplied}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#26211e]">
              <button
                onClick={() => handleOpenEdit(sup)}
                className="px-3 py-1.5 rounded-lg bg-[#221c17] hover:bg-[#2c2621] text-stone-200 text-xs font-semibold flex items-center gap-1 transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5 text-amber-500" />
                <span>সম্পাদনা</span>
              </button>
              {(currentRole === 'admin' || currentRole === 'manager') && (
                <button
                  onClick={() => {
                    if (confirm(`আপনি কি "${sup.name}" সাপ্লায়ার ডিলিট করতে চান?`)) {
                      deleteSupplier(sup.id);
                      playTone('alert');
                    }
                  }}
                  className="p-1.5 rounded-lg text-stone-500 hover:text-red-400 hover:bg-red-950/30 transition-colors"
                  title="মুছুন"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#181614] border border-[#2c2622] rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#26211e]">
              <h3 className="font-bold text-white text-base">
                {editingSupplier ? 'সাপ্লায়ার তথ্য সম্পাদনা' : 'নতুন সাপ্লায়ার যোগ করুন'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-stone-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-stone-300 block mb-1">সাপ্লায়ার / প্রতিষ্ঠানের নাম:</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="যেমন: Bismillah Poultry"
                  className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#ff5722]"
                />
              </div>

              <div>
                <label className="text-stone-300 block mb-1">ফোন নম্বর:</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+880 1811-..."
                  className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-[#ff5722]"
                />
              </div>

              <div>
                <label className="text-stone-300 block mb-1">ঠিকানা:</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="বাজার রোড, ঢাকা"
                  className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#ff5722]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-stone-300 block mb-1">বকেয়া পাওনা (Due ৳):</label>
                  <input
                    type="number"
                    value={formData.dueAmount}
                    onChange={(e) => setFormData({ ...formData, dueAmount: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-[#ff5722]"
                  />
                </div>

                <div>
                  <label className="text-stone-300 block mb-1">সরবরাহকৃত আইটেম:</label>
                  <input
                    type="text"
                    value={formData.itemsSupplied}
                    onChange={(e) => setFormData({ ...formData, itemsSupplied: e.target.value })}
                    placeholder="Chicken, Oil"
                    className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#ff5722]"
                  />
                </div>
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
