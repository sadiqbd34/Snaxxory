import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Order, OrderType, PaymentMethod, MenuItem } from '../types';
import { TABLE_LIST } from '../initialData';
import { translations } from '../utils/i18n';
import { 
  calculateMaxPortions, 
  calculateRecipeCost, 
  calculateProfit, 
  formatCurrency, 
  getTicketDisplayNumber,
  playTone 
} from '../utils/calculations';
import { ReceiptModal } from './ReceiptModal';
import { TransferTableModal } from './OrderDetailModal';
import { ProductIconGrid } from './ProductIconGrid';
import { 
  Search, 
  Plus, 
  Minus, 
  Trash2, 
  Utensils, 
  ShoppingBag, 
  Bike, 
  Calculator, 
  CreditCard, 
  Banknote, 
  Smartphone, 
  AlertCircle,
  Receipt,
  X,
  Flame,
  Image as ImageIcon,
  Sparkles,
  ArrowRightLeft,
  ChefHat
} from 'lucide-react';

export const PosView: React.FC = () => {
  const { 
    menuItems, 
    ingredients, 
    cart, 
    addToCart, 
    removeFromCart, 
    updateCartQuantity, 
    clearCart, 
    processOrder,
    getActiveTableOrder,
    selectedPosTable,
    setSelectedPosTable,
    setActiveTab,
    showToast,
    settings,
    updateSettings
  } = useApp();

  const t = translations[settings.language];

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isCartOpenMobile, setIsCartOpenMobile] = useState<boolean>(false);
  
  // Quick Recipe Breakdown Modal state
  const [recipeModalItem, setRecipeModalItem] = useState<MenuItem | null>(null);
  const [transferOrder, setTransferOrder] = useState<Order | null>(null);

  // Checkout drawer state
  const [orderType, setOrderType] = useState<OrderType>('Dine In');
  const [tableNumber, setTableNumber] = useState<string>(selectedPosTable || 'Table 01');
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [cookingNotes, setCookingNotes] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('fixed');
  const [cashReceived, setCashReceived] = useState<string>('');
  const [checkoutError, setCheckoutError] = useState<string>('');
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (selectedPosTable) {
      setOrderType('Dine In');
      setTableNumber(selectedPosTable);
    }
  }, [selectedPosTable]);

  const activeTableOrder = orderType === 'Dine In' ? getActiveTableOrder(tableNumber) : undefined;

  const ingredientMap = useMemo(() => new Map(ingredients.map(i => [i.id, i])), [ingredients]);

  // Categories list
  const categoryKeys = useMemo(() => {
    return [
      'all', 
      'Kabab', 
      'BBQ', 
      'Pizza', 
      'Meatbox', 
      'Pasta', 
      'Fry Items', 
      'Chicken Fry', 
      'Burgers', 
      'Sandwich', 
      'Shawarma & Wrap', 
      'Drinks & Dessert', 
      'Sides & Dessert'
    ];
  }, []);

  // Filtered menu items
  const filteredItems = useMemo(() => {
    return menuItems.filter(item => {
      const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || 
        item.name.toLowerCase().includes(q) || 
        item.category.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [menuItems, selectedCategory, searchQuery]);

  // Group items by category for the screenshot's category divider design
  const groupedSections = useMemo(() => {
    if (selectedCategory !== 'all') {
      return [{ category: selectedCategory, items: filteredItems }];
    }
    const categoriesList = [
      'Kabab', 
      'BBQ', 
      'Pizza', 
      'Meatbox', 
      'Pasta', 
      'Fry Items', 
      'Chicken Fry', 
      'Burgers', 
      'Sandwich', 
      'Shawarma & Wrap', 
      'Drinks & Dessert', 
      'Sides & Dessert'
    ];
    const groups: { category: string; items: MenuItem[] }[] = [];
    categoriesList.forEach(cat => {
      const items = filteredItems.filter(i => i.category === cat);
      if (items.length > 0) {
        groups.push({ category: cat, items });
      }
    });
    // Add any other custom categories added by the user
    const otherItems = filteredItems.filter(i => !categoriesList.includes(i.category));
    if (otherItems.length > 0) {
      groups.push({ category: 'অন্যান্য (Others)', items: otherItems });
    }
    return groups;
  }, [selectedCategory, filteredItems]);

  // Totals calculations
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const discountAmount = discountType === 'percent'
    ? Math.round((subtotal * (discountValue / 100)) * 100) / 100
    : Math.min(subtotal, discountValue);
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const taxAmount = settings.taxRatePercent > 0
    ? Math.round((discountedSubtotal * (settings.taxRatePercent / 100)) * 100) / 100
    : 0;
  const grandTotal = Math.round((discountedSubtotal + taxAmount) * 100) / 100;
  
  const parsedCashReceived = parseFloat(cashReceived) || 0;
  const changeDue = Math.max(0, parsedCashReceived - grandTotal);

  const handleAddItem = (item: MenuItem, maxPortions: number) => {
    if (maxPortions <= 0) {
      playTone('alert');
      showToast(`দুঃখিত! ${item.name} তৈরির কাঁচামাল স্টকে শেষ।`);
      return;
    }
    playTone('click');
    addToCart(item);
  };

  const handleCheckout = (sendToKitchenOnly: boolean = false) => {
    if (cart.length === 0) return;

    if (!sendToKitchenOnly && paymentMethod === 'Cash' && parsedCashReceived > 0 && parsedCashReceived < grandTotal) {
      setCheckoutError('প্রাপ্ত নগদ টাকার পরিমাণ সর্বমোট বিলের চেয়ে কম!');
      playTone('alert');
      return;
    }

    setCheckoutError('');
    const res = processOrder({
      orderType,
      paymentMethod,
      discount: discountValue,
      discountType,
      customerName: customerName.trim() || undefined,
      customerPhone: customerPhone.trim() || undefined,
      tableNumber: orderType === 'Dine In' ? tableNumber : undefined,
      cashReceived: parsedCashReceived > 0 ? parsedCashReceived : undefined,
      sendToKitchenOnly,
      notes: cookingNotes.trim() || undefined
    });

    if (res.success && res.order) {
      playTone('success');
      if (res.merged) {
        showToast(`${tableNumber} এর চলমান অর্ডারে আইটেম যোগ করা হয়েছে (${getTicketDisplayNumber(res.order)})`);
      } else if (sendToKitchenOnly) {
        showToast(`টিকেট ${getTicketDisplayNumber(res.order)} কিচেনে পাঠানো হয়েছে (Unsettled)`);
      } else {
        setCompletedOrder(res.order);
      }
      setDiscountValue(0);
      setCashReceived('');
      setCustomerName('');
      setCustomerPhone('');
      setCookingNotes('');
      setIsCartOpenMobile(false);
    } else {
      playTone('alert');
      setCheckoutError(res.error || 'অর্ডার প্রক্রিয়া করতে সমস্যা হয়েছে।');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 pb-24">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Menu Item Catalog matching Screenshot (8 cols on desktop) */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-4">
          
          {/* Search Bar & Visual Mode Toggle */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-stone-500 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="খাবার খুঁজুন (আইটেমের নাম)..."
                className="w-full bg-[#181614] border border-[#2c2622] text-stone-100 placeholder-stone-500 rounded-2xl pl-12 pr-10 py-3 text-sm focus:outline-none focus:border-[#ff5722] transition-colors shadow-inner"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-stone-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Quick Photo / Gold Icon Mode Switcher */}
            <div className="flex items-center bg-[#181614] border border-[#2c2622] rounded-2xl p-1 shrink-0 self-end sm:self-auto shadow-inner">
              <button
                type="button"
                onClick={() => updateSettings({ posVisualMode: 'photo' })}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                  settings.posVisualMode !== 'icon'
                    ? 'bg-[#ff5722] text-white shadow-md'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
                title="প্রোডাক্টের রিয়েল ফুড ফটো দেখুন"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>ফটো (Photos)</span>
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ posVisualMode: 'icon' })}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                  settings.posVisualMode === 'icon'
                    ? 'bg-[#ff5722] text-white shadow-md'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
                title="গোল্ডেন ফুড আইকন ব্যাজ দেখুন"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>আইকন (Icons)</span>
              </button>
            </div>
          </div>

          {/* Category Filter Pills matching screenshot */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            {categoryKeys.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-5 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                    isSelected
                      ? 'bg-[#ff5722] text-white shadow-md shadow-orange-950/50'
                      : 'bg-[#181614] text-stone-300 hover:text-white border border-[#2c2724] hover:bg-[#221f1c]'
                  }`}
                >
                  {cat === 'all' ? 'সব' : cat}
                </button>
              );
            })}
          </div>

          {/* Grouped Category Sections with Divider Lines matching screenshot */}
          <div className="space-y-6 pt-2">
            {groupedSections.map((section) => (
              <div key={section.category} className="space-y-3">
                
                {/* Category Header with Item count and hairline divider */}
                <div className="flex items-center justify-between gap-3 pt-2">
                  <span className="font-black text-sm text-stone-200 tracking-wider uppercase font-sans">
                    {section.category}
                  </span>
                  <div className="flex-1 h-px bg-[#26211e]" />
                  <span className="text-xs text-stone-500 font-mono">
                    {section.items.length} আইটেম
                  </span>
                </div>

                {/* Horizontal Item Cards matching Screenshot */}
                <div className="space-y-3">
                  {section.items.map((item) => {
                    const maxPortions = calculateMaxPortions(item.recipe, ingredients);
                    const recipeCost = calculateRecipeCost(item.recipe, ingredients);
                    const { profit, marginPercent } = calculateProfit(item.price, recipeCost);
                    const isOutOfStock = maxPortions <= 0;
                    const isLowStock = maxPortions > 0 && maxPortions <= 8;

                    return (
                      <div
                        key={item.id}
                        className={`bg-[#181614] border border-[#282320] rounded-2xl p-3.5 flex items-center justify-between gap-3 shadow-md hover:border-[#ff5722]/40 transition-colors ${
                          isOutOfStock ? 'opacity-60' : ''
                        }`}
                      >
                        {/* Left: Food Thumbnail Image */}
                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                          <div className="w-20 h-20 sm:w-22 sm:h-22 rounded-2xl overflow-hidden bg-[#221e1a] border border-[#2e2824] shrink-0 relative flex items-center justify-center">
                            <ProductIconGrid 
                              itemId={item.id} 
                              category={item.category} 
                              name={item.name} 
                              imageUrl={item.imageUrl} 
                              imageEmoji={item.imageEmoji}
                              forceMode={settings.posVisualMode}
                              className="w-full h-full" 
                            />
                          </div>

                          {/* Middle: Title, Price in Orange, and Stock availability */}
                          <div className="min-w-0 flex-1">
                            <h4 className="font-bold text-white text-[15px] sm:text-base leading-snug break-words whitespace-normal">
                              {item.name}
                            </h4>

                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-base sm:text-lg font-bold font-mono text-[#ff5722]">
                                {formatCurrency(item.price, settings.currencySymbol)}
                              </span>

                              {/* Portion availability pill */}
                              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-md ${
                                isOutOfStock ? 'bg-red-950/60 text-red-400 border border-red-900/60' :
                                isLowStock ? 'bg-amber-950/60 text-amber-400 border border-amber-900/60' :
                                'bg-[#23201d] text-stone-400'
                              }`}>
                                {isOutOfStock ? t.outOfStock : `${maxPortions} টি বাকি`}
                              </span>
                            </div>

                            {/* Small Recipe Margin Note */}
                            <div className="text-[11px] text-stone-400 mt-0.5 hidden sm:flex items-center gap-2">
                              <span>খরচ: {formatCurrency(recipeCost, settings.currencySymbol)}</span>
                              <span>·</span>
                              <span className="text-emerald-400 font-mono font-medium">
                                লাভ: +{formatCurrency(profit, settings.currencySymbol)} ({marginPercent}%)
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Right: Two Action Buttons matching screenshot */}
                        <div className="flex items-center gap-2 shrink-0">
                          {/* Recipe Calculator Button */}
                          <button
                            onClick={() => setRecipeModalItem(item)}
                            className="w-10 h-10 rounded-xl bg-[#201c19] hover:bg-[#2c2723] active:scale-95 text-stone-300 hover:text-white border border-[#2b2521] flex items-center justify-center transition-all"
                            title="রেসিপি কস্টিং ও মার্জিন দেখুন"
                          >
                            <Calculator className="w-4 h-4 text-stone-300" />
                          </button>

                          {/* Plus Add Button */}
                          <button
                            onClick={() => handleAddItem(item, maxPortions)}
                            disabled={isOutOfStock}
                            className="w-10 h-10 rounded-xl bg-[#201c19] hover:bg-[#ff5722] active:scale-95 disabled:opacity-40 text-stone-200 hover:text-white border border-[#2b2521] flex items-center justify-center transition-all shadow-sm"
                            title="অর্ডারে যোগ করুন"
                          >
                            <Plus className="w-5 h-5" />
                          </button>
                        </div>

                      </div>
                    );
                  })}
                </div>

              </div>
            ))}
          </div>

          {filteredItems.length === 0 && (
            <div className="text-center py-16 bg-[#181614] border border-[#282320] rounded-2xl text-stone-400">
              <Utensils className="w-10 h-10 mx-auto text-stone-600 mb-2" />
              <p className="text-sm">কোনো খাবার পাওয়া যায়নি</p>
              <button
                onClick={() => { setSelectedCategory('all'); setSearchQuery(''); }}
                className="mt-3 text-xs text-[#ff5722] hover:underline"
              >
                সব মেনু দেখুন (Show all)
              </button>
            </div>
          )}
        </div>

        {/* Right Column: High-Density Cart & Checkout Drawer (Desktop 4 cols, or Mobile Slide-over) */}
        <div className={`
          lg:col-span-5 xl:col-span-4 bg-[#181614] border border-[#282320] rounded-2xl p-4 shadow-2xl flex flex-col
          ${isCartOpenMobile ? 'fixed inset-x-3 bottom-16 top-16 z-50 overflow-y-auto' : 'hidden lg:flex sticky top-20'}
        `}>
          
          {/* Cart Header */}
          <div className="flex items-center justify-between pb-3 border-b border-[#282320]">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#ff5722]" />
              <h3 className="font-bold text-white text-sm">{t.currentOrder}</h3>
              {totalCartCount > 0 && (
                <span className="px-2 py-0.5 text-xs bg-[#ff5722]/20 text-[#ff5722] rounded-full font-mono font-bold">
                  {totalCartCount}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {cart.length > 0 && (
                <button
                  onClick={clearCart}
                  className="text-xs text-stone-400 hover:text-red-400 transition-colors flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t.clearCart}</span>
                </button>
              )}
              {isCartOpenMobile && (
                <button
                  onClick={() => setIsCartOpenMobile(false)}
                  className="p-1 text-stone-400 hover:text-white lg:hidden"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>

          {/* Order Type Segmented Control */}
          <div className="grid grid-cols-3 gap-1.5 my-3 p-1 bg-[#12100e] rounded-xl border border-[#26211e]">
            <button
              onClick={() => setOrderType('Dine In')}
              className={`py-1.5 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
                orderType === 'Dine In'
                  ? 'bg-[#ff5722] text-white shadow-sm'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              <Utensils className="w-3.5 h-3.5" />
              <span>{t.dineIn}</span>
            </button>
            <button
              onClick={() => setOrderType('Takeaway')}
              className={`py-1.5 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
                orderType === 'Takeaway'
                  ? 'bg-[#ff5722] text-white shadow-sm'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{t.takeaway}</span>
            </button>
            <button
              onClick={() => setOrderType('Delivery')}
              className={`py-1.5 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
                orderType === 'Delivery'
                  ? 'bg-[#ff5722] text-white shadow-sm'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              <Bike className="w-3.5 h-3.5" />
              <span>{t.delivery}</span>
            </button>
          </div>

          {/* Table Number Selector (Table 01 - 10) */}
          {orderType === 'Dine In' && (
            <div className="space-y-2 mb-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-stone-400 whitespace-nowrap">{t.tableNo}:</span>
                <button
                  type="button"
                  onClick={() => setActiveTab('tables')}
                  className="text-[11px] font-bold text-[#ff7043] hover:underline"
                >
                  Tables (01–10) ফ্লোর দেখুন
                </button>
              </div>
              <div className="flex gap-1 overflow-x-auto no-scrollbar pb-1">
                {[...TABLE_LIST, 'Takeout'].map(tbl => {
                  const occupied = tbl.startsWith('Table') && Boolean(getActiveTableOrder(tbl));
                  return (
                    <button
                      key={tbl}
                      onClick={() => {
                        setTableNumber(tbl);
                        setSelectedPosTable(tbl);
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold font-mono whitespace-nowrap border transition-colors ${
                        tableNumber === tbl
                          ? 'bg-[#ff5722] text-white border-[#ff5722]'
                          : occupied
                          ? 'bg-amber-950/50 text-amber-300 border-amber-500/40'
                          : 'bg-[#141210] text-stone-400 border-[#26211e] hover:border-stone-700'
                      }`}
                    >
                      {tbl.replace('Table ', 'T-')}
                    </button>
                  );
                })}
              </div>

              {activeTableOrder && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-950/25 px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-amber-300">
                    {tableNumber} চলমান · {getTicketDisplayNumber(activeTableOrder)} ·{' '}
                    {formatCurrency(activeTableOrder.grandTotal, settings.currencySymbol)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTransferOrder(activeTableOrder)}
                    className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-[10px] font-bold flex items-center gap-1"
                  >
                    <ArrowRightLeft className="w-3 h-3" />
                    <span>Transfer</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Cart Item List */}
          <div className="max-h-[200px] overflow-y-auto space-y-2 py-2 border-y border-[#26211e] my-1 divide-y divide-[#201c19]">
            {cart.length === 0 ? (
              <div className="text-center py-8 text-stone-500">
                <p className="text-xs">{t.emptyCartDesc}</p>
              </div>
            ) : (
              cart.map((cartItem) => (
                <div key={cartItem.id} className="pt-2 first:pt-0 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-9 h-9 rounded-xl overflow-hidden shrink-0">
                      <ProductIconGrid 
                        itemId={cartItem.itemId} 
                        category={cartItem.category} 
                        name={cartItem.name} 
                        imageUrl={cartItem.imageUrl}
                        imageEmoji={cartItem.imageEmoji}
                        forceMode={settings.posVisualMode}
                        className="w-full h-full" 
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-stone-200 break-words whitespace-normal leading-tight">{cartItem.name}</p>
                      <p className="text-[11px] text-stone-400 font-mono">
                        {formatCurrency(cartItem.price, settings.currencySymbol)}
                      </p>
                    </div>
                  </div>

                  {/* Quantity Stepper & Total */}
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center bg-[#141210] border border-[#26211e] rounded-lg">
                      <button
                        onClick={() => updateCartQuantity(cartItem.itemId, -1)}
                        className="w-6 h-6 flex items-center justify-center text-stone-400 hover:text-white"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-7 text-center font-mono text-xs font-bold text-[#ff5722]">
                        {cartItem.quantity}
                      </span>
                      <button
                        onClick={() => updateCartQuantity(cartItem.itemId, 1)}
                        className="w-6 h-6 flex items-center justify-center text-stone-400 hover:text-white"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <span className="w-16 text-right font-mono font-bold text-xs text-white">
                      {formatCurrency(cartItem.price * cartItem.quantity, settings.currencySymbol)}
                    </span>

                    <button
                      onClick={() => removeFromCart(cartItem.itemId)}
                      className="text-stone-400 hover:text-red-400 transition-colors p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Financial Totals Breakdown */}
          <div className="space-y-1.5 py-3 text-xs">
            <div className="flex justify-between text-stone-400">
              <span>{t.subtotal}</span>
              <span className="font-mono font-medium text-stone-200">
                {formatCurrency(subtotal, settings.currencySymbol)}
              </span>
            </div>

            {/* Discount Row */}
            <div className="flex items-center justify-between text-stone-400">
              <div className="flex items-center gap-1.5">
                <span>{t.discount}</span>
                <div className="flex bg-[#141210] border border-[#26211e] rounded px-1 py-0.5 text-[10px]">
                  <button
                    onClick={() => setDiscountType('fixed')}
                    className={`px-1 rounded ${discountType === 'fixed' ? 'text-[#ff5722] font-bold' : 'text-stone-400'}`}
                  >
                    ৳
                  </button>
                  <button
                    onClick={() => setDiscountType('percent')}
                    className={`px-1 rounded ${discountType === 'percent' ? 'text-[#ff5722] font-bold' : 'text-stone-400'}`}
                  >
                    %
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min="0"
                  value={discountValue || ''}
                  onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
                  placeholder="0"
                  className="w-16 bg-[#141210] border border-[#26211e] rounded px-2 py-0.5 text-right font-mono text-xs text-stone-200 focus:outline-none focus:border-[#ff5722]"
                />
                {discountAmount > 0 && (
                  <span className="text-emerald-400 font-mono">
                    -{formatCurrency(discountAmount, settings.currencySymbol)}
                  </span>
                )}
              </div>
            </div>

            {/* Grand Total */}
            <div className="flex justify-between items-center text-sm font-bold pt-2 border-t border-[#26211e]">
              <span className="text-white">{t.grandTotal}</span>
              <span className="text-[#ff5722] font-mono text-xl font-black">
                {formatCurrency(grandTotal, settings.currencySymbol)}
              </span>
            </div>
          </div>

          {/* Payment Method Selector */}
          <div className="pt-2 border-t border-[#26211e] space-y-2">
            <span className="text-[11px] text-stone-400 font-semibold block">
              {t.paymentMethod}
            </span>
            <div className="grid grid-cols-4 gap-1.5 text-xs">
              <button
                onClick={() => setPaymentMethod('Cash')}
                className={`py-1.5 rounded-lg border font-bold flex flex-col items-center gap-0.5 transition-colors ${
                  paymentMethod === 'Cash'
                    ? 'bg-[#ff5722]/20 text-[#ff5722] border-[#ff5722]/40'
                    : 'bg-[#141210] text-stone-400 border-[#26211e] hover:border-stone-700'
                }`}
              >
                <Banknote className="w-3.5 h-3.5" />
                <span>Cash</span>
              </button>
              <button
                onClick={() => setPaymentMethod('bKash')}
                className={`py-1.5 rounded-lg border font-bold flex flex-col items-center gap-0.5 transition-colors ${
                  paymentMethod === 'bKash'
                    ? 'bg-pink-500/20 text-pink-400 border-pink-500/40'
                    : 'bg-[#141210] text-stone-400 border-[#26211e] hover:border-stone-700'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>bKash</span>
              </button>
              <button
                onClick={() => setPaymentMethod('Nagad')}
                className={`py-1.5 rounded-lg border font-bold flex flex-col items-center gap-0.5 transition-colors ${
                  paymentMethod === 'Nagad'
                    ? 'bg-orange-500/20 text-orange-400 border-orange-500/40'
                    : 'bg-[#141210] text-stone-400 border-[#26211e] hover:border-stone-700'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Nagad</span>
              </button>
              <button
                onClick={() => setPaymentMethod('Card')}
                className={`py-1.5 rounded-lg border font-bold flex flex-col items-center gap-0.5 transition-colors ${
                  paymentMethod === 'Card'
                    ? 'bg-blue-500/20 text-blue-400 border-blue-500/40'
                    : 'bg-[#141210] text-stone-400 border-[#26211e] hover:border-stone-700'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Card</span>
              </button>
            </div>
          </div>

          {/* Cash Received & Change */}
          {paymentMethod === 'Cash' && cart.length > 0 && (
            <div className="bg-[#141210] border border-[#26211e] rounded-xl p-2.5 my-2.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-stone-400">{t.receivedAmount}:</span>
                <input
                  type="number"
                  value={cashReceived}
                  onChange={(e) => setCashReceived(e.target.value)}
                  placeholder={grandTotal.toString()}
                  className="w-24 bg-[#1c1916] border border-[#3b3530] rounded px-2 py-1 text-right font-mono text-xs text-white focus:outline-none focus:border-[#ff5722]"
                />
              </div>

              {parsedCashReceived >= grandTotal && (
                <div className="flex items-center justify-between text-xs pt-1 border-t border-[#26211e] font-bold text-emerald-400">
                  <span>{t.changeDue}:</span>
                  <span className="font-mono text-sm">{formatCurrency(changeDue, settings.currencySymbol)}</span>
                </div>
              )}
            </div>
          )}

          {/* Guest Name & Cooking Notes */}
          {cart.length > 0 && (
            <div className="space-y-1.5 my-2">
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="গ্রাহকের নাম"
                  className="bg-[#141210] border border-[#26211e] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#ff5722]"
                />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="মোবাইল (ঐচ্ছিক)"
                  className="bg-[#141210] border border-[#26211e] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#ff5722]"
                />
              </div>
              <input
                type="text"
                value={cookingNotes}
                onChange={(e) => setCookingNotes(e.target.value)}
                placeholder="কিচেন নোট (যেমন: কম ঝাল / এক্সট্রা সস)"
                className="w-full bg-[#141210] border border-[#26211e] rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#ff5722]"
              />
            </div>
          )}

          {checkoutError && (
            <div className="flex items-center gap-1.5 text-xs text-red-400 bg-red-950/40 border border-red-800/60 rounded-lg p-2 my-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{checkoutError}</span>
            </div>
          )}

          {/* Dual Action Buttons: Send to Kitchen (Unsettled) OR Settle Now */}
          <div className="space-y-2 mt-3">
            <button
              onClick={() => handleCheckout(true)}
              disabled={cart.length === 0}
              className="w-full py-2.5 rounded-xl bg-[#25201b] hover:bg-[#322b24] disabled:opacity-40 text-amber-300 border border-amber-500/30 font-bold text-xs transition-all flex items-center justify-center gap-2"
            >
              <ChefHat className="w-4 h-4" />
              <span>কিচেনে পাঠান — Send to Kitchen (Unsettled)</span>
            </button>

            <button
              onClick={() => handleCheckout(false)}
              disabled={cart.length === 0}
              className="w-full py-3 rounded-xl bg-[#ff5722] hover:bg-[#f4511e] active:scale-[0.99] disabled:opacity-40 text-white font-bold text-sm shadow-lg shadow-orange-950/60 transition-all flex items-center justify-center gap-2"
            >
              <Receipt className="w-4 h-4" />
              <span>{t.completeOrder}</span>
            </button>
          </div>
        </div>

      </div>

      {/* Floating Mobile Cart Bar (when cart has items and drawer is closed) */}
      {!isCartOpenMobile && cart.length > 0 && (
        <div className="lg:hidden fixed bottom-18 left-3 right-3 z-30">
          <button
            onClick={() => setIsCartOpenMobile(true)}
            className="w-full bg-[#ff5722] text-white p-3.5 rounded-2xl shadow-2xl flex items-center justify-between font-bold text-sm active:scale-98 transition-all"
          >
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5" />
              <span>কার্ট দেখুন ({totalCartCount}টি আইটেম)</span>
            </div>
            <span className="font-mono text-base">
              {formatCurrency(grandTotal, settings.currencySymbol)}
            </span>
          </button>
        </div>
      )}

      {/* Quick Recipe Formulation & Costing Modal */}
      {recipeModalItem && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#181614] border border-[#2c2724] rounded-2xl w-full max-w-md p-5 shadow-2xl space-y-4">
            
            <div className="flex items-center justify-between pb-3 border-b border-[#26211e]">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl overflow-hidden bg-[#24201c] shrink-0">
                  <ProductIconGrid 
                    itemId={recipeModalItem.id} 
                    category={recipeModalItem.category} 
                    name={recipeModalItem.name} 
                    imageUrl={recipeModalItem.imageUrl} 
                    imageEmoji={recipeModalItem.imageEmoji}
                    forceMode={settings.posVisualMode}
                    className="w-full h-full" 
                  />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm">{recipeModalItem.name}</h3>
                  <span className="text-xs text-[#ff5722] font-semibold">{recipeModalItem.category}</span>
                </div>
              </div>
              <button
                onClick={() => setRecipeModalItem(null)}
                className="p-1 text-stone-400 hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Costing Summary */}
            {(() => {
              const cost = calculateRecipeCost(recipeModalItem.recipe, ingredients);
              const { profit, marginPercent } = calculateProfit(recipeModalItem.price, cost);

              return (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-[#12100e] p-2.5 rounded-xl border border-[#26211e]">
                      <span className="text-[10px] text-stone-400 block uppercase">বিক্রয়মূল্য</span>
                      <span className="font-bold font-mono text-sm text-white">
                        {formatCurrency(recipeModalItem.price, settings.currencySymbol)}
                      </span>
                    </div>
                    <div className="bg-[#12100e] p-2.5 rounded-xl border border-[#26211e]">
                      <span className="text-[10px] text-stone-400 block uppercase">উৎপাদন খরচ</span>
                      <span className="font-bold font-mono text-sm text-stone-300">
                        {formatCurrency(cost, settings.currencySymbol)}
                      </span>
                    </div>
                    <div className="bg-[#12100e] p-2.5 rounded-xl border border-[#26211e]">
                      <span className="text-[10px] text-stone-400 block uppercase">নিট লাভ</span>
                      <span className="font-bold font-mono text-sm text-emerald-400">
                        +{formatCurrency(profit, settings.currencySymbol)} ({marginPercent}%)
                      </span>
                    </div>
                  </div>

                  {/* Formulation Ingredients list */}
                  <div>
                    <span className="text-xs font-semibold text-stone-300 block mb-2">
                      ব্যবহৃত কাঁচামাল ও অনুপাত (Ingredients Required):
                    </span>
                    <div className="bg-[#12100e] rounded-xl border border-[#26211e] overflow-hidden text-xs">
                      {recipeModalItem.recipe.map((r, idx) => {
                        const ing = ingredientMap.get(r.ingredientId);
                        const lineCost = ing ? Math.round(ing.unitCost * r.amount * 100) / 100 : 0;

                        return (
                          <div key={idx} className="flex items-center justify-between p-2.5 border-b border-[#1c1815] last:border-0">
                            <div>
                              <span className="font-medium text-white block">
                                {ing ? ing.name : r.ingredientId}
                              </span>
                              <span className="text-[11px] text-stone-500 font-mono">
                                পরিমাণ: {r.amount} {ing?.unit}
                              </span>
                            </div>
                            <span className="font-mono text-stone-300">
                              {formatCurrency(lineCost, settings.currencySymbol)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setRecipeModalItem(null)}
                className="w-full py-2 bg-[#ff5722] hover:bg-[#f4511e] text-white font-bold rounded-xl text-xs transition-colors"
              >
                বন্ধ করুন
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Thermal Receipt Print Modal */}
      <ReceiptModal
        order={completedOrder}
        onClose={() => setCompletedOrder(null)}
      />

      {/* Table Transfer / Merge Modal */}
      <TransferTableModal
        order={transferOrder}
        onClose={() => setTransferOrder(null)}
      />
    </div>
  );
};
