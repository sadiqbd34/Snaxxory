import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { MenuItem } from '../types';
import { translations } from '../utils/i18n';
import { calculateProfit, calculateRecipeCost, formatCurrency, playTone } from '../utils/calculations';
import { ProductIconGrid, getProductPhotoFile, getProductIconFile } from './ProductIconGrid';
import { 
  Calculator, 
  TrendingUp, 
  Edit3, 
  Plus, 
  Trash2, 
  ChevronDown, 
  ChevronUp, 
  DollarSign,
  Image as ImageIcon
} from 'lucide-react';

export const RecipeCostingView: React.FC = () => {
  const { menuItems, ingredients, updateMenuItem, addMenuItem, deleteMenuItem, currentRole, setIsLocked, settings } = useApp();
  const t = translations[settings.language];

  const [expandedItemId, setExpandedItemId] = useState<string | null>('item_smoky_boti');
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // New item draft
  const [draftItem, setDraftItem] = useState<Omit<MenuItem, 'id'>>({
    name: '',
    category: 'Kabab',
    price: 100,
    imageEmoji: '🍢',
    imageUrl: '',
    recipe: [
      { ingredientId: 'ing_chicken_boneless', amount: 0.12 },
      { ingredientId: 'ing_kabab_marinade', amount: 0.015 },
      { ingredientId: 'ing_skewer_stick', amount: 1 },
      { ingredientId: 'ing_packaging_sauce', amount: 1 }
    ]
  });

  const ingredientMap = new Map(ingredients.map(i => [i.id, i]));

  // Calculate average profit margin across menu
  const totalMargin = menuItems.reduce((acc, item) => {
    const cost = calculateRecipeCost(item.recipe, ingredients);
    const { marginPercent } = calculateProfit(item.price, cost);
    return acc + marginPercent;
  }, 0);
  const avgMargin = Math.round(totalMargin / (menuItems.length || 1));

  const handleSaveRecipe = () => {
    if (!editingItem) return;
    updateMenuItem(editingItem);
    playTone('success');
    setEditingItem(null);
  };

  const handleSaveNewItem = () => {
    if (!draftItem.name.trim()) return;
    addMenuItem(draftItem);
    playTone('success');
    setIsAddModalOpen(false);
    setDraftItem({
      name: '',
      category: 'Kabab',
      price: 100,
      imageEmoji: '🍢',
      imageUrl: '',
      recipe: [
        { ingredientId: 'ing_chicken_boneless', amount: 0.12 },
        { ingredientId: 'ing_kabab_marinade', amount: 0.015 },
        { ingredientId: 'ing_skewer_stick', amount: 1 },
        { ingredientId: 'ing_packaging_sauce', amount: 1 }
      ]
    });
  };

  const toggleExpand = (id: string) => {
    setExpandedItemId(prev => (prev === id ? null : id));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-24">
      
      {/* Top Banner KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        
        {/* Total Menu Items */}
        <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-stone-400 block mb-1">মোট মেনু আইটেম</span>
            <span className="text-2xl font-bold font-mono text-white">
              {menuItems.length}
            </span>
            <span className="text-xs text-stone-500 block mt-0.5">কাবাব, বারবিকিউ ও সাইডস</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#221c17] border border-[#2d241e] flex items-center justify-center text-[#ff5722]">
            <Calculator className="w-6 h-6" />
          </div>
        </div>

        {/* Average Profit Margin */}
        <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-stone-400 block mb-1">গড় লাভ মার্জিন (Avg Profit Margin)</span>
            <span className="text-2xl font-bold font-mono text-emerald-400">
              {avgMargin}%
            </span>
            <span className="text-xs text-stone-500 block mt-0.5">সব আইটেমের সম্মিলিত লাভ</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#221c17] border border-[#2d241e] flex items-center justify-center text-emerald-400">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        {/* Highest Margin Dish */}
        <div className="bg-[#181614] border border-[#282320] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-stone-400 block mb-1">সর্বোচ্চ মার্জিনের আইটেম</span>
            <span className="text-sm font-bold text-white block">
              Naan (1 pcs) & Pudding
            </span>
            <span className="text-xs text-emerald-400 font-mono font-medium block mt-0.5">
              ৫৫% – ৬০% নিট প্রফিট
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#221c17] border border-[#2d241e] flex items-center justify-center text-amber-500">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">
            {t.recipeFormulation}
          </h2>
          <p className="text-xs text-stone-400">
            কাঁচামালের ক্রয়মূল্য পরিবর্তিত হলে রেসিপি খরচ ও লাভ স্বয়ংক্রিয়ভাবে আপডেট হয়।
          </p>
        </div>

        <button
          onClick={() => {
            if (currentRole !== 'admin') {
              setIsLocked(true);
              return;
            }
            setIsAddModalOpen(true);
          }}
          className="px-4 py-2 rounded-xl bg-[#ff5722] hover:bg-[#f4511e] text-white font-bold text-xs flex items-center gap-1.5 shadow-md transition-all whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>নতুন মেনু আইটেম ও রেসিপি যোগ</span>
        </button>
      </div>

      {/* Menu Costing Matrix List */}
      <div className="space-y-3">
        {menuItems.map((item) => {
          const cost = calculateRecipeCost(item.recipe, ingredients);
          const { profit, marginPercent } = calculateProfit(item.price, cost);
          const isExpanded = expandedItemId === item.id;

          return (
            <div
              key={item.id}
              className="bg-[#181614] border border-[#282320] rounded-2xl overflow-hidden shadow-md transition-colors"
            >
              {/* Item Card Header Bar */}
              <div
                onClick={() => toggleExpand(item.id)}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:bg-[#201c19]/50"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#221e1a] border border-[#2c2622] shrink-0">
                    <ProductIconGrid itemId={item.id} category={item.category} name={item.name} imageUrl={item.imageUrl} className="w-full h-full" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-white text-sm">{item.name}</h3>
                      <span className="text-[11px] text-[#ff5722] font-semibold">{item.category}</span>
                      {item.unconfirmedPrice && (
                        <span className="text-[10px] bg-amber-500/10 text-amber-400 px-1.5 py-0.5 rounded border border-amber-500/20">
                          যাচাইকৃত মূল্য
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-stone-500 mt-0.5 font-mono">
                      <span>{item.recipe.length} টি কাঁচামাল উপাদান</span>
                    </div>
                  </div>
                </div>

                {/* Financial figures right side */}
                <div className="flex items-center justify-between sm:justify-end gap-6 border-t sm:border-t-0 pt-2 sm:pt-0 border-[#282320]">
                  {/* Selling Price */}
                  <div className="text-left sm:text-right">
                    <span className="text-[10px] text-stone-400 block uppercase">বিক্রয়মূল্য</span>
                    <span className="font-mono text-sm font-bold text-white">
                      {formatCurrency(item.price, settings.currencySymbol)}
                    </span>
                  </div>

                  {/* Recipe Cost */}
                  <div className="text-left sm:text-right">
                    <span className="text-[10px] text-stone-400 block uppercase">উৎপাদন খরচ</span>
                    <span className="font-mono text-sm font-semibold text-stone-300">
                      {formatCurrency(cost, settings.currencySymbol)}
                    </span>
                  </div>

                  {/* Net Profit & Margin */}
                  <div className="text-right min-w-[90px]">
                    <span className="text-[10px] text-stone-400 block uppercase">নিট লাভ</span>
                    <span className="font-mono text-sm font-bold text-emerald-400">
                      +{formatCurrency(profit, settings.currencySymbol)} ({marginPercent}%)
                    </span>
                  </div>

                  {/* Expand Chevron */}
                  <div className="text-stone-400 pl-2">
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </div>
              </div>

              {/* Expanded Recipe Formulation Drawer */}
              {isExpanded && (
                <div className="p-4 bg-[#141210] border-t border-[#26211e] space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold text-stone-300">
                      রেসিপির বিশদ উপাদান অনুপাত (Formulation Breakdown):
                    </h4>
                    {currentRole === 'admin' && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setEditingItem(item)}
                          className="flex items-center gap-1 text-xs text-[#ff5722] hover:text-[#ff7043] px-2.5 py-1 rounded-lg bg-[#ff5722]/10 border border-[#ff5722]/30 font-bold"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>রেসিপি সম্পাদনা</span>
                        </button>
                        {menuItems.length > 1 && (
                          <button
                            onClick={() => {
                              if (confirm(`আপনি কি "${item.name}" ডিলিট করতে চান?`)) {
                                deleteMenuItem(item.id);
                                playTone('alert');
                              }
                            }}
                            className="p-1 text-stone-500 hover:text-red-400"
                            title="মুছুন"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Ingredients Table */}
                  <div className="overflow-x-auto rounded-xl border border-[#26211e]">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#100e0d] text-stone-400 border-b border-[#26211e] text-[11px]">
                        <tr>
                          <th className="py-2.5 px-3">উপাদান (Ingredient)</th>
                          <th className="py-2.5 px-3">পরিমাণ (Amount)</th>
                          <th className="py-2.5 px-3">একক মূল্য (Unit Cost)</th>
                          <th className="py-2.5 px-3 text-right">উপাদান ব্যয় (Line Cost)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#201c19]">
                        {item.recipe.map((r, idx) => {
                          const ing = ingredientMap.get(r.ingredientId);
                          const lineCost = ing ? Math.round(ing.unitCost * r.amount * 100) / 100 : 0;

                          return (
                            <tr key={idx} className="hover:bg-[#1a1715]/40">
                              <td className="py-2.5 px-3 font-medium text-white">
                                {ing ? ing.name : r.ingredientId}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-stone-300">
                                {r.amount} {ing ? ing.unit : ''}
                                {ing?.unit === 'kg' && ` (${Math.round(r.amount * 1000)} গ্রাম)`}
                                {ing?.unit === 'L' && ` (${Math.round(r.amount * 1000)} মিলি)`}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-stone-400">
                                {ing ? `${formatCurrency(ing.unitCost, settings.currencySymbol)} / ${ing.unit}` : 'N/A'}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono font-medium text-stone-200">
                                {formatCurrency(lineCost, settings.currencySymbol)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot className="bg-[#100e0d] font-bold border-t border-[#26211e]">
                        <tr>
                          <td colSpan={3} className="py-2.5 px-3 text-stone-300">
                            মোট উৎপাদন খরচ (Total Cost):
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-[#ff5722] text-sm">
                            {formatCurrency(cost, settings.currencySymbol)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Edit Recipe Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#181614] border border-[#2c2622] rounded-3xl w-full max-w-lg p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-4">
            <h3 className="font-bold text-lg text-white">
              রেসিপি সম্পাদনা: {editingItem.name}
            </h3>
            
            <div className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-stone-300 block mb-1">বিক্রয়মূল্য (৳):</label>
                  <input
                    type="number"
                    value={editingItem.price}
                    onChange={(e) => setEditingItem({ ...editingItem, price: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 font-mono text-white focus:outline-none focus:border-[#ff5722]"
                  />
                </div>

                <div className="flex items-center gap-4 sm:col-span-2">
                  <div className="flex-1">
                    <label className="text-stone-300 block mb-1">ইমেজ URL / ছবি বা আইকন:</label>
                    <input
                      type="text"
                      value={editingItem.imageUrl || ''}
                      onChange={(e) => setEditingItem({ ...editingItem, imageUrl: e.target.value })}
                      placeholder="অটোমেটিক ফটো বা কাস্টম URL"
                      className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#ff5722] text-xs font-mono"
                    />
                    <div className="flex items-center gap-2 mt-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingItem({ ...editingItem, imageUrl: getProductPhotoFile(editingItem.id) })}
                        className="px-2.5 py-1 rounded-lg bg-[#221e1a] hover:bg-[#2c2622] border border-[#38312b] text-[11px] font-bold text-stone-200 transition"
                      >
                        📸 আসল ফটো
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingItem({ ...editingItem, imageUrl: getProductIconFile(editingItem.id, editingItem.category) })}
                        className="px-2.5 py-1 rounded-lg bg-[#221e1a] hover:bg-[#2c2622] border border-[#38312b] text-[11px] font-bold text-amber-300 transition"
                      >
                        🎨 গোল্ডেন আইকন
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="text-stone-300 block mb-1">প্রিভিউ:</label>
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#221e1a] border border-[#2c2622] shrink-0">
                      <ProductIconGrid itemId={editingItem.id} category={editingItem.category} name={editingItem.name} imageUrl={editingItem.imageUrl} imageEmoji={editingItem.imageEmoji} className="w-full h-full" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Recipe Ingredients list editor */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-stone-300 font-semibold">উপাদানসমূহ ও অনুপাত (Ingredients):</label>
                  <button
                    onClick={() => {
                      if (ingredients.length > 0) {
                        setEditingItem({
                          ...editingItem,
                          recipe: [...editingItem.recipe, { ingredientId: ingredients[0].id, amount: 1 }]
                        });
                      }
                    }}
                    className="text-[#ff5722] hover:underline flex items-center gap-1 font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>উপাদান যোগ করুন</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {editingItem.recipe.map((r, idx) => {
                    const ing = ingredientMap.get(r.ingredientId);
                    return (
                      <div key={idx} className="flex items-center gap-2 bg-[#12100e] p-2.5 rounded-xl border border-[#26211e]">
                        {/* Select Ingredient */}
                        <select
                          value={r.ingredientId}
                          onChange={(e) => {
                            const newRecipe = [...editingItem.recipe];
                            newRecipe[idx].ingredientId = e.target.value;
                            setEditingItem({ ...editingItem, recipe: newRecipe });
                          }}
                          className="flex-1 bg-[#1a1715] border border-[#332c27] rounded-lg px-2 py-1.5 text-stone-200"
                        >
                          {ingredients.map(i => (
                            <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>
                          ))}
                        </select>

                        {/* Amount */}
                        <div className="w-24">
                          <input
                            type="number"
                            step="any"
                            value={r.amount}
                            onChange={(e) => {
                              const newRecipe = [...editingItem.recipe];
                              newRecipe[idx].amount = parseFloat(e.target.value) || 0;
                              setEditingItem({ ...editingItem, recipe: newRecipe });
                            }}
                            placeholder="Amount"
                            className="w-full bg-[#1a1715] border border-[#332c27] rounded-lg px-2 py-1.5 font-mono text-stone-200"
                          />
                        </div>

                        <span className="text-stone-400 font-mono text-[11px] w-8">
                          {ing?.unit || ''}
                        </span>

                        {/* Remove */}
                        <button
                          onClick={() => {
                            const newRecipe = editingItem.recipe.filter((_, i) => i !== idx);
                            setEditingItem({ ...editingItem, recipe: newRecipe });
                          }}
                          className="text-stone-500 hover:text-red-400 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 text-xs text-stone-400 hover:text-white"
              >
                বাতিল
              </button>
              <button
                onClick={handleSaveRecipe}
                className="px-5 py-2.5 bg-[#ff5722] hover:bg-[#f4511e] text-white font-bold rounded-xl text-xs"
              >
                সংরক্ষণ করুন (Save Recipe)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add New Menu Item Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#181614] border border-[#2c2622] rounded-3xl w-full max-w-lg p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-4">
            <h3 className="font-bold text-lg text-white">
              নতুন মেনু আইটেম ও রেসিপি তৈরি করুন
            </h3>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="text-stone-300 block mb-1">আইটেমের নাম (Dish Name):</label>
                <input
                  type="text"
                  value={draftItem.name}
                  onChange={(e) => setDraftItem({ ...draftItem, name: e.target.value })}
                  placeholder="যেমন: Beef Sheek Kabab বা Mutton Kacchi"
                  className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-stone-100 focus:outline-none focus:border-[#ff5722]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-stone-300 block mb-1">ক্যাটাগরি:</label>
                  <select
                    value={draftItem.category}
                    onChange={(e) => setDraftItem({ ...draftItem, category: e.target.value })}
                    className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-stone-100"
                  >
                    <option value="Kabab">Kabab</option>
                    <option value="BBQ">BBQ</option>
                    <option value="Sides & Dessert">Sides & Dessert</option>
                    <option value="Beverage">Beverage / Drinks</option>
                  </select>
                </div>

                <div>
                  <label className="text-stone-300 block mb-1">বিক্রয়মূল্য (৳):</label>
                  <input
                    type="number"
                    value={draftItem.price}
                    onChange={(e) => setDraftItem({ ...draftItem, price: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 font-mono text-stone-100"
                  />
                </div>

                <div>
                  <label className="text-stone-300 block mb-1">ইমোজি:</label>
                  <input
                    type="text"
                    value={draftItem.imageEmoji}
                    onChange={(e) => setDraftItem({ ...draftItem, imageEmoji: e.target.value })}
                    className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-center text-lg"
                  />
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <label className="text-stone-300 block mb-1">ছবি বা আইকন URL (ঐচ্ছিক):</label>
                  <div className="relative">
                    <ImageIcon className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={draftItem.imageUrl || ''}
                      onChange={(e) => setDraftItem({ ...draftItem, imageUrl: e.target.value })}
                      placeholder="অটোমেটিক ফটো বা কাস্টম URL"
                      className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl pl-9 pr-3 py-2 text-stone-100 text-xs font-mono"
                    />
                  </div>
                  <div className="flex items-center gap-2 mt-1.5">
                    <button
                      type="button"
                      onClick={() => setDraftItem({ ...draftItem, imageUrl: getProductPhotoFile() })}
                      className="px-2.5 py-1 rounded-lg bg-[#221e1a] hover:bg-[#2c2622] border border-[#38312b] text-[11px] font-bold text-stone-200 transition"
                    >
                      📸 অটো ফটো
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraftItem({ ...draftItem, imageUrl: getProductIconFile(undefined, draftItem.category) })}
                      className="px-2.5 py-1 rounded-lg bg-[#221e1a] hover:bg-[#2c2622] border border-[#38312b] text-[11px] font-bold text-amber-300 transition"
                    >
                      🎨 গোল্ডেন আইকন
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-stone-300 block mb-1">প্রিভিউ:</label>
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#221e1a] border border-[#2c2622] shrink-0">
                    <ProductIconGrid category={draftItem.category} name={draftItem.name} imageUrl={draftItem.imageUrl} imageEmoji={draftItem.imageEmoji} className="w-full h-full" />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2 text-xs text-stone-400 hover:text-white"
              >
                বাতিল
              </button>
              <button
                onClick={handleSaveNewItem}
                className="px-5 py-2.5 bg-[#ff5722] hover:bg-[#f4511e] text-white font-bold rounded-xl text-xs shadow-md"
              >
                মেনু আইটেম সংরক্ষণ করুন
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
