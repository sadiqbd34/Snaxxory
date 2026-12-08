import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  ShoppingBag,
  Search,
  MapPin,
  Phone,
  Clock,
  CheckCircle2,
  X,
  Plus,
  Minus,
  Award,
  Sparkles,
  UserCheck,
  LogOut,
  ShieldCheck,
  MessageCircle,
  ExternalLink,
  Mail,
  QrCode,
  Tag,
  User,
  Flame
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SIGNATURE_COMBOS, TABLE_LIST } from '../initialData';
import { MenuItem, OrderItem, OrderType, PaymentMethod } from '../types';
import { ProductIconGrid } from './ProductIconGrid';
import { StaffLoginModal } from './StaffLoginModal';
import { StorefrontChatWidget } from './StorefrontChatWidget';
import { formatCurrency, getTicketDisplayNumber } from '../utils/calculations';

export const StorefrontView: React.FC = () => {
  const {
    menuItems,
    orders,
    customerDues,
    loyaltyMap,
    settings,
    updateSettings,
    storefrontCustomer,
    setStorefrontCustomer,
    submitStorefrontOrder,
    claimVipReward,
    validateCoupon,
    lookupCouponAsync,
    signInCustomerGoogle,
    firebaseUser,
    authReady,
    isCloudConnected,
    showToast
  } = useApp();

  const [orderType, setOrderType] = useState<OrderType>('Delivery');
  const [tableNumber, setTableNumber] = useState<string>('Table 01');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [trayOpen, setTrayOpen] = useState(false);
  const [trayItems, setTrayItems] = useState<OrderItem[]>([]);
  const [staffModalOpen, setStaffModalOpen] = useState(false);

  // Checkout fields
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash on Delivery');
  const [customerName, setCustomerName] = useState(storefrontCustomer?.name || '');
  const [customerPhone, setCustomerPhone] = useState(storefrontCustomer?.phone || '');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; discount: number; message: string } | null>(null);
  const [senderPhone, setSenderPhone] = useState('');
  const [trxId, setTrxId] = useState('');
  const [lastPlacedTicket, setLastPlacedTicket] = useState<string | null>(null);

  // VIP & Tracking
  const [vipPhone, setVipPhone] = useState(storefrontCustomer?.phone || '');
  const [trackQuery, setTrackQuery] = useState('');
  const [storeQrUrl, setStoreQrUrl] = useState<string>('');

  // Customer Sign-In modal
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authName, setAuthName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authProvider, setAuthProvider] = useState<'WhatsApp' | 'Telegram' | 'SMS'>('WhatsApp');
  const [authOtpSent, setAuthOtpSent] = useState(false);
  const [authOtpInput, setAuthOtpInput] = useState('');

  // Read ?table= parameter on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const tbl = params.get('table');
    if (tbl) {
      const normalized = TABLE_LIST.find(t => t.toLowerCase() === tbl.toLowerCase()) || tbl;
      setOrderType('Dine In');
      setTableNumber(normalized);
      showToast(`${normalized} স্ক্যান করা হয়েছে — ডাইন-ইন মেনু চালু`);
    }
  }, [showToast]);

  // Generate storefront QR code
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const targetUrl = `${window.location.origin}/?mode=storefront`;
    QRCode.toDataURL(targetUrl, {
      width: 220,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' }
    })
      .then(url => setStoreQrUrl(url))
      .catch(() => setStoreQrUrl(''));
  }, []);

  // Sync storefront customer to checkout inputs
  useEffect(() => {
    if (storefrontCustomer) {
      if (!customerName) setCustomerName(storefrontCustomer.name);
      if (!customerPhone) setCustomerPhone(storefrontCustomer.phone);
      if (!vipPhone) setVipPhone(storefrontCustomer.phone);
    }
  }, [storefrontCustomer, customerName, customerPhone, vipPhone]);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(menuItems.map(i => i.category)));
    return ['All', ...cats];
  }, [menuItems]);

  const filteredMenu = useMemo(() => {
    return menuItems.filter(item => {
      const matchCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [menuItems, selectedCategory, searchQuery]);

  const addItemToTray = (item: MenuItem) => {
    setTrayItems(prev => {
      const existing = prev.find(p => p.itemId === item.id);
      if (existing) {
        return prev.map(p => (p.itemId === item.id ? { ...p, quantity: p.quantity + 1 } : p));
      }
      return [
        ...prev,
        {
          id: `tray_${Date.now()}_${item.id}`,
          itemId: item.id,
          name: item.name,
          category: item.category,
          price: item.price,
          cost: Math.round(item.price * 0.48),
          quantity: 1,
          imageEmoji: item.imageEmoji,
          imageUrl: item.imageUrl
        }
      ];
    });
    showToast(`${item.name} ট্রে-তে যোগ হয়েছে`);
  };

  const handleQuickHeroAdd = () => {
    const boti =
      menuItems.find(m => m.id === 'item_smoky_boti') ||
      menuItems.find(m => m.name.toLowerCase().includes('smoky chicken boti')) ||
      menuItems[0];
    if (boti) addItemToTray(boti);
  };

  const addComboToTray = (combo: (typeof SIGNATURE_COMBOS)[number]) => {
    setTrayItems(prev => {
      const existing = prev.find(p => p.itemId === combo.id);
      if (existing) {
        return prev.map(p => (p.itemId === combo.id ? { ...p, quantity: p.quantity + 1 } : p));
      }
      return [
        ...prev,
        {
          id: `tray_${Date.now()}_${combo.id}`,
          itemId: combo.id,
          name: combo.title,
          category: 'Combos',
          price: combo.price,
          cost: combo.cost,
          quantity: 1,
          imageEmoji: combo.imageEmoji,
          imageUrl: combo.imageUrl
        }
      ];
    });
    showToast(`${combo.title} ট্রে-তে যোগ হয়েছে`);
  };

  const updateTrayQty = (itemId: string, delta: number) => {
    setTrayItems(prev =>
      prev
        .map(p => (p.itemId === itemId ? { ...p, quantity: p.quantity + delta } : p))
        .filter(p => p.quantity > 0)
    );
  };

  const trayCount = trayItems.reduce((s, i) => s + i.quantity, 0);
  const traySubtotal = trayItems.reduce((s, i) => s + i.price * i.quantity, 0);

  const handleApplyPromo = async () => {
    const check = await lookupCouponAsync(promoCodeInput, traySubtotal);
    if (check.valid && check.coupon) {
      setAppliedPromo({ code: check.coupon.code, discount: check.discountAmount, message: check.message });
      showToast(check.message);
    } else {
      const fallback = validateCoupon(promoCodeInput, traySubtotal);
      if (fallback.valid && fallback.coupon) {
        setAppliedPromo({ code: fallback.coupon.code, discount: fallback.discountAmount, message: fallback.message });
        showToast(fallback.message);
      } else {
        setAppliedPromo(null);
        showToast(check.message);
      }
    }
  };

  const discountVal = appliedPromo ? appliedPromo.discount : 0;
  const taxable = Math.max(0, traySubtotal - discountVal);
  const vatRate = settings.taxRatePercent || 0;
  const vatVal = vatRate > 0 ? Math.round((taxable * vatRate) / 100) : 0;
  const deliveryFee = orderType === 'Delivery' ? Number(settings.deliveryFee ?? 50) : 0;
  const grandTotal = taxable + vatVal + deliveryFee;

  const isOnlinePay =
    paymentMethod === 'Bangla QR / bKash' || paymentMethod === 'Nagad Prepaid';

  const handleConfirmOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitStorefrontOrder({
      orderType,
      tableNumber: orderType === 'Dine In' ? tableNumber : undefined,
      paymentMethod,
      customerName,
      customerPhone,
      deliveryAddress,
      notes,
      promoCode: appliedPromo?.code,
      senderPhone,
      trxId,
      items: trayItems
    });
    if (!res.success) {
      showToast(res.error || 'অর্ডার জমা দেওয়া যায়নি');
      return;
    }
    const ticket = getTicketDisplayNumber(res.order);
    setLastPlacedTicket(ticket);
    setTrackQuery(ticket);
    setVipPhone(customerPhone.trim());
    setTrayItems([]);
    setAppliedPromo(null);
    setPromoCodeInput('');
    setNotes('');
    setSenderPhone('');
    setTrxId('');
    setTrayOpen(false);
    showToast(`অর্ডার সফল হয়েছে! টিকেট: ${ticket}`);
  };

  const cleanVipPhone = vipPhone.trim();
  const vipRecord = cleanVipPhone ? loyaltyMap[cleanVipPhone] : undefined;
  const vipVisits = vipRecord?.visits || 0;
  const vipProgress = Math.min(8, vipVisits % 8 === 0 && vipVisits > 0 ? 8 : vipVisits % 8);
  const linkedDueAmount = cleanVipPhone
    ? customerDues
        .filter(d => d.phone.replace(/\D/g, '').endsWith(cleanVipPhone.slice(-10)) && d.status !== 'Paid')
        .reduce((sum, d) => sum + Math.max(0, d.totalDue - d.paidAmount), 0)
    : 0;

  const trackedOrders = useMemo(() => {
    const q = trackQuery.trim().toLowerCase();
    if (!q) return orders.slice(0, 3);
    return orders.filter(
      o =>
        getTicketDisplayNumber(o).toLowerCase().includes(q) ||
        (o.customerPhone || '').toLowerCase().includes(q)
    );
  }, [orders, trackQuery]);

  const handleVerifySignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authName.trim() || !/^01[3-9]\d{8}$/.test(authPhone.trim())) {
      showToast('সঠিক নাম এবং ১১ ডিজিটের মোবাইল নম্বর দিন');
      return;
    }
    if (authOtpSent && authOtpInput.trim() !== '1234') {
      showToast('ডেমো OTP কোড 1234 লিখুন');
      return;
    }
    setStorefrontCustomer({
      name: authName.trim(),
      phone: authPhone.trim(),
      email: authEmail.trim() || undefined,
      provider: authProvider,
      createdAt: Date.now()
    });
    setAuthModalOpen(false);
    setAuthOtpSent(false);
    setAuthOtpInput('');
    showToast(`স্বাগতম, ${authName.trim()}!`);
  };

  const buildWhatsAppHref = (ticket?: string) => {
    const waNum = (settings.whatsappPhone || settings.restaurantPhone || '8801576977309').replace(/\D/g, '');
    const msg = encodeURIComponent(
      `আসসালামু আলাইকুম SNAXXORY! আমার অর্ডার টিকেট: ${ticket || lastPlacedTicket || 'NEW'} (${settings.activeBranch || 'Main'}).`
    );
    return `https://wa.me/${waNum}?text=${msg}`;
  };

  const branches = settings.branches?.length ? settings.branches : ['Rupnagar Mirpur Main'];
  const activeChannelDisplay = orderType === 'Dine In' ? tableNumber : orderType;

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 font-sans antialiased selection:bg-orange-500 selection:text-white pb-20 md:pb-0">
      {/* 1. STICKY STOREFRONT HEADER */}
      <header className="sticky top-0 z-40 bg-[#0f172a]/95 backdrop-blur border-b border-slate-800 shadow-lg">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          <a href="#top" className="flex items-center gap-2.5 shrink-0">
            <div className="w-11 h-10 rounded-xl overflow-hidden bg-[#fdf6ec] border border-orange-500/40 flex items-center justify-center shadow-lg shadow-orange-600/30">
              <img
                src="/assets/aistudio/logo_65d5dd9d.jpeg"
                alt="SNAXXORY"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="text-lg sm:text-xl font-black tracking-tight text-white leading-none uppercase">
                {settings.restaurantName || 'SNAXXORY'}
              </div>
              <div className="text-[9px] font-extrabold tracking-widest text-amber-400 uppercase mt-0.5 hidden sm:block">
                Where Every Bite Sparks A Flame
              </div>
            </div>
          </a>

          <nav className="hidden lg:flex items-center gap-5 text-sm font-bold text-slate-300">
            <a href="#menu-section" className="hover:text-amber-400 transition whitespace-nowrap">Menu</a>
            <a href="#combos-section" className="hover:text-amber-400 transition whitespace-nowrap">Combos</a>
            <a href="#vip-section" className="hover:text-amber-400 transition whitespace-nowrap">VIP Pass</a>
            <a href="#track-section" className="hover:text-amber-400 transition whitespace-nowrap">Track Order</a>
            <a href="#contact-section" className="hover:text-amber-400 transition whitespace-nowrap">Contact</a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <select
              value={settings.activeBranch || branches[0]}
              onChange={e => updateSettings({ activeBranch: e.target.value })}
              aria-label="Branch"
              className="hidden sm:block px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-extrabold text-amber-300 focus:outline-none"
            >
              {branches.map(br => (
                <option key={br} value={br}>{br}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="px-2.5 sm:px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-100 text-xs font-extrabold flex items-center gap-1.5 transition whitespace-nowrap"
            >
              {storefrontCustomer ? (
                <>
                  <UserCheck className="w-4 h-4 text-emerald-400" />
                  <span className="max-w-[90px] truncate">{storefrontCustomer.name}</span>
                </>
              ) : (
                <>
                  <User className="w-4 h-4 text-amber-400" />
                  <span>Sign In</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setTrayOpen(true)}
              className="relative px-3 sm:px-4 py-2 rounded-xl bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md transition whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Tray</span>
              <span className="bg-white text-orange-600 text-[11px] font-black px-1.5 py-0.5 rounded-full font-mono">
                {trayCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setStaffModalOpen(true)}
              className="px-2.5 sm:px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-amber-400 text-xs font-extrabold flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Staff POS</span>
            </button>
          </div>
        </div>

        {/* Mobile Quick Strip */}
        <div className="md:hidden flex items-center gap-2 px-3 py-2 bg-slate-900 border-t border-slate-800 overflow-x-auto no-scrollbar text-xs font-extrabold">
          <a href="#menu-section" className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-100 shrink-0">Menu</a>
          <a href="#combos-section" className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-100 shrink-0">Combos</a>
          <a href="#vip-section" className="px-3 py-1.5 rounded-lg bg-slate-800 text-amber-300 shrink-0">VIP Pass</a>
          <a href="#track-section" className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-100 shrink-0">Track Order</a>
          <a href="#contact-section" className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-100 shrink-0">Contact</a>
          <button
            type="button"
            onClick={() => setStaffModalOpen(true)}
            className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-400 shrink-0"
          >
            Staff POS
          </button>
        </div>
      </header>

      {/* 2. HERO SECTION */}
      <section
        id="top"
        className="relative overflow-hidden bg-gradient-to-br from-[#0f172a] via-slate-900 to-orange-950/60 border-b border-slate-800/80"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-500/15 border border-orange-500/30 text-amber-300 text-xs font-extrabold uppercase tracking-wider">
                <Flame className="w-3.5 h-3.5 text-orange-400" />
                <span>Charcoal Grill • Live Kitchen • Fast Delivery</span>
              </span>
              <span className="px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-extrabold">
                {settings.activeBranch || 'Rupnagar Mirpur Main'}
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight text-white">
              Where Every Bite <span className="flame-text">Sparks A Flame</span>
            </h1>

            <p className="text-slate-300 text-sm sm:text-base max-w-xl leading-relaxed">
              Authentic charcoal-grilled Kabab &amp; BBQ, cheesy Meatboxes, wood-fired Pizzas, and crispy Burgers crafted fresh on order. Use promo{' '}
              <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-black">FLAME10</span>{' '}
              for 10% off!
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#menu-section"
                className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500 text-white font-black text-sm flame-glow transition"
              >
                Order Hot Now →
              </a>
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-5 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 font-bold text-sm transition"
              >
                Google / OTP Sign In
              </button>
              <select
                value={settings.activeBranch || branches[0]}
                onChange={e => updateSettings({ activeBranch: e.target.value })}
                aria-label="Select Branch"
                className="sm:hidden px-3 py-3 rounded-2xl bg-slate-900 border border-slate-700 text-xs font-extrabold text-amber-300"
              >
                {branches.map(br => (
                  <option key={br} value={br}>{br}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 shadow-2xl">
              <div className="relative rounded-2xl overflow-hidden aspect-[16/10] bg-slate-800">
                <img
                  src="/assets/aistudio/photos/smoky_boti.jpg"
                  alt="Smoky Chicken Boti Kabab"
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-gradient-to-r from-orange-600 to-red-600 text-white text-[11px] font-black uppercase tracking-wider shadow">
                  Bestseller Platter
                </span>
              </div>
              <div className="pt-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-black text-base text-white">Smoky Chicken Boti Kabab &amp; Naan</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Charcoal grilled skewers with warm butter naan</p>
                </div>
                <button
                  type="button"
                  onClick={handleQuickHeroAdd}
                  className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-black shrink-0 transition"
                >
                  + Add ৳100
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Last Placed Order Confirmation Banner */}
      {lastPlacedTicket && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/40 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
              <div>
                <p className="font-bold text-emerald-200 text-sm">
                  আপনার অর্ডার সফলভাবে গ্রহণ করা হয়েছে! টিকেট নম্বর:{' '}
                  <span className="font-mono text-white">{lastPlacedTicket}</span>
                </p>
                <p className="text-xs text-emerald-300/80">
                  নিচের Order Tracker থেকে রিয়েল-টাইম স্ট্যাটাস দেখতে পারবেন।
                </p>
              </div>
            </div>
            <a
              href={buildWhatsAppHref(lastPlacedTicket)}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp কনফার্মেশন পাঠান</span>
            </a>
          </div>
        </div>
      )}

      {/* 3. MENU SECTION */}
      <section id="menu-section" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-black uppercase tracking-widest text-amber-400">
              Official 10-Category Menu
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white mt-0.5">
              Order Mode: <span className="text-orange-400">{activeChannelDisplay}</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOrderType('Delivery')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition ${
                orderType === 'Delivery'
                  ? 'bg-orange-600 text-white shadow'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Delivery
            </button>
            <button
              type="button"
              onClick={() => setOrderType('Takeaway')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition ${
                orderType === 'Takeaway'
                  ? 'bg-orange-600 text-white shadow'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Takeaway
            </button>

            <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5">
              <span className="text-[11px] font-extrabold text-amber-400">Dine-In Table:</span>
              <select
                value={orderType === 'Dine In' ? tableNumber : ''}
                onChange={e => {
                  if (e.target.value) {
                    setOrderType('Dine In');
                    setTableNumber(e.target.value);
                  }
                }}
                className="bg-transparent text-xs font-black text-white focus:outline-none"
              >
                <option value="" className="bg-slate-900">Table 01–10</option>
                {TABLE_LIST.map(tbl => (
                  <option key={tbl} value={tbl} className="bg-slate-900 text-white">
                    {tbl}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search dish..."
                className="pl-8 pr-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs font-bold focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {categories.map(cat => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                selectedCategory === cat
                  ? 'bg-gradient-to-r from-orange-600 to-red-600 text-white shadow'
                  : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-700'
              }`}
            >
              {cat === 'All' ? 'All Items' : cat}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredMenu.map(item => {
            const inTray = trayItems.find(t => t.itemId === item.id);
            return (
              <div
                key={item.id}
                className="rounded-3xl border border-slate-800 bg-slate-900 p-3.5 flex flex-col justify-between gap-3 hover:border-orange-500/40 transition-colors shadow-lg"
              >
                <div>
                  <div className="aspect-[16/11] w-full rounded-2xl overflow-hidden bg-slate-800 mb-3">
                    <ProductIconGrid
                      itemId={item.id}
                      category={item.category}
                      name={item.name}
                      imageUrl={item.imageUrl}
                      imageEmoji={item.imageEmoji}
                      forceMode="photo"
                    />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400">
                    {item.category}
                  </span>
                  <h3 className="text-sm font-black text-white leading-snug line-clamp-2 mt-1.5">
                    {item.name}
                  </h3>
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-slate-800">
                  <span className="text-lg font-black text-amber-400 font-mono">
                    {formatCurrency(item.price, settings.currencySymbol)}
                  </span>
                  {inTray ? (
                    <div className="flex items-center gap-1.5 bg-slate-950 rounded-xl border border-slate-700 p-1">
                      <button
                        type="button"
                        onClick={() => updateTrayQty(item.id, -1)}
                        className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-white"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-black px-1.5 font-mono">{inTray.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateTrayQty(item.id, 1)}
                        className="w-7 h-7 rounded-lg bg-orange-600 hover:bg-orange-500 flex items-center justify-center text-white"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => addItemToTray(item)}
                      className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-black flex items-center gap-1 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. SIGNATURE VALUE COMBOS */}
      <section id="combos-section" className="bg-slate-900/70 border-y border-slate-800 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="mb-6">
            <span className="text-xs font-black uppercase tracking-widest text-amber-400">Save More</span>
            <h2 className="text-2xl sm:text-3xl font-black text-white mt-1">Signature Value Combos</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {SIGNATURE_COMBOS.map(combo => (
              <div
                key={combo.id}
                className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden flex flex-col justify-between hover:border-orange-500/40 transition-colors"
              >
                <div className="h-44 overflow-hidden bg-slate-800">
                  <img src={combo.imageUrl} alt={combo.title} className="w-full h-full object-cover" />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="px-2.5 py-1 rounded-lg bg-orange-500/20 text-orange-400 text-[11px] font-black uppercase">
                      {combo.tag}
                    </span>
                    <h3 className="text-lg font-black text-white mt-3">{combo.title}</h3>
                    <p className="text-xs text-slate-400 mt-1">{combo.desc}</p>
                  </div>
                  <div className="pt-5 flex items-center justify-between">
                    <span className="text-xl font-black text-amber-400 font-mono">
                      {formatCurrency(combo.price, settings.currencySymbol)}
                    </span>
                    <button
                      type="button"
                      onClick={() => addComboToTray(combo)}
                      className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-black transition-colors"
                    >
                      Add Combo
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. ENGRAVED METAL VIP LOYALTY CARD */}
      <section id="vip-section" className="max-w-4xl mx-auto px-4 sm:px-6 pt-12">
        <div className="metal-vip-card border border-amber-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-black tracking-[0.25em] text-amber-400 uppercase flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5" />
                <span>Engraved Metal VIP Loyalty Pass</span>
              </span>
              <h2 className="text-2xl font-black text-white mt-1">SNAXXORY VIP CLUB</h2>
              <p className="text-xs text-slate-300 mt-1">
                Complete 8 visits/orders with your phone number to unlock a FREE Signature Platter!
              </p>
            </div>

            <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 64 64">
                <circle cx="32" cy="32" r="26" fill="none" stroke="#1e293b" strokeWidth="6" />
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 26}
                  strokeDashoffset={2 * Math.PI * 26 * (1 - vipProgress / 8)}
                />
              </svg>
              <span className="absolute text-sm font-black text-amber-300 font-mono">
                {vipProgress}/8
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="tel"
              value={vipPhone}
              onChange={e => setVipPhone(e.target.value)}
              placeholder="Enter Phone (01XXXXXXXXX) to check VIP stamps & Due ledger"
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-950/90 border border-slate-700 text-xs font-bold text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {Array.from({ length: 8 }).map((_, idx) => {
              const filled = idx < vipProgress;
              return (
                <div
                  key={idx}
                  className={`h-14 rounded-xl border flex flex-col items-center justify-center text-[11px] font-black transition-all ${
                    filled
                      ? 'bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 border-amber-300 shadow-lg shadow-amber-500/20'
                      : 'bg-slate-950/60 text-slate-500 border-slate-800'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 mb-0.5" />
                  <span>#{idx + 1}</span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="space-y-0.5">
              <span className="text-slate-300 font-bold block">
                Total Visits: <strong className="text-amber-300">{vipVisits}</strong> · Claimed Rewards:{' '}
                <strong className="text-amber-300">{vipRecord?.claimedRewards || 0}</strong>
              </span>
              {linkedDueAmount > 0 && (
                <span className="text-rose-400 font-black block">
                  Linked Due Ledger Balance: {formatCurrency(linkedDueAmount, settings.currencySymbol)}
                </span>
              )}
            </div>
            <button
              type="button"
              disabled={vipVisits < 8}
              onClick={() => {
                const res = claimVipReward(cleanVipPhone);
                showToast(res.message);
              }}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-black transition-colors"
            >
              Claim Free Platter
            </button>
          </div>
        </div>
      </section>

      {/* 6. TRACK ORDER */}
      <section id="track-section" className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-4">
          <div>
            <span className="text-xs font-black uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>Real-Time Status</span>
            </span>
            <h2 className="text-2xl font-black text-white mt-1">Track Your Order</h2>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={trackQuery}
              onChange={e => setTrackQuery(e.target.value)}
              placeholder="Enter your exact Order ID (e.g. SNX-0001) or Phone"
              className="flex-1 px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-bold focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {trackedOrders.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">কোনো অর্ডার পাওয়া যায়নি।</p>
            ) : (
              trackedOrders.map(ord => (
                <div
                  key={ord.id}
                  className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-black text-white text-sm">
                        {getTicketDisplayNumber(ord)}
                      </span>
                      <span className="text-xs text-slate-400 ml-2">
                        {ord.orderType} {ord.tableNumber ? `• ${ord.tableNumber}` : ''}
                      </span>
                    </div>
                    <span className="text-xs font-black uppercase px-2.5 py-1 rounded-lg bg-orange-500/15 text-orange-400">
                      {ord.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {ord.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}
                  </p>
                  <div className="flex items-center justify-between text-xs pt-1 text-slate-300">
                    <span>
                      Total:{' '}
                      <strong className="font-mono text-amber-400">
                        {formatCurrency(ord.grandTotal, settings.currencySymbol)}
                      </strong>
                    </span>
                    {ord.riderName && (
                      <span>
                        Rider: <strong className="text-emerald-400">{ord.riderName}</strong>
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* 7. CONTACT & QR LOCATION SECTION */}
      <section id="contact-section" className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-3">
            <span className="text-xs font-black uppercase tracking-widest text-amber-400">
              Visit or Reach Us
            </span>
            <h2 className="text-2xl font-black text-white">
              Contact {settings.restaurantName || 'SNAXXORY'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed flex items-start gap-2">
              <MapPin className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
              <span>{settings.restaurantAddress}</span>
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
                <div className="text-slate-400 font-bold">Bangla QR / bKash / Nagad</div>
                <div className="font-black text-amber-400 text-sm mt-0.5 font-mono">
                  {settings.banglaQrPhone || settings.restaurantPhone}
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
                <div className="text-slate-400 font-bold">WhatsApp Support</div>
                <a
                  href={buildWhatsAppHref('MENU-INQUIRY')}
                  target="_blank"
                  rel="noreferrer"
                  className="font-black text-emerald-400 text-sm mt-0.5 inline-flex items-center gap-1 hover:underline"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{settings.restaurantPhone}</span>
                </a>
              </div>

              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
                <div className="text-slate-400 font-bold">Email</div>
                <a
                  href={`mailto:${settings.restaurantEmail || 'snaxxory@gmail.com'}`}
                  className="font-black text-white text-sm mt-0.5 inline-block hover:underline"
                >
                  {settings.restaurantEmail || 'snaxxory@gmail.com'}
                </a>
              </div>

              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                {settings.facebookUrl && (
                  <a
                    href={settings.facebookUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs transition-colors"
                  >
                    Facebook Page
                  </a>
                )}
                {settings.mapsUrl && (
                  <a
                    href={settings.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-black text-xs inline-flex items-center gap-1 transition-colors"
                  >
                    <span>Google Map</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-950 border border-slate-800 rounded-2xl p-5 flex flex-col items-center text-center space-y-3">
            <div className="text-xs font-black text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
              <QrCode className="w-4 h-4" />
              <span>Scan Bangla QR / Menu Direct</span>
            </div>
            {storeQrUrl && (
              <div className="bg-white p-3 rounded-2xl">
                <img src={storeQrUrl} alt="Storefront QR" className="w-36 h-36" />
              </div>
            )}
            <div className="text-[11px] text-slate-400">
              Scan to open {settings.restaurantName || 'SNAXXORY'} Menu or verify Bangla QR:{' '}
              <strong className="text-white font-mono">
                {settings.banglaQrPhone || settings.restaurantPhone}
              </strong>
            </div>
          </div>
        </div>
      </section>

      {/* 8. FOOTER */}
      <footer className="bg-[#0f172a] text-slate-400 border-t border-slate-800 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="space-y-1 text-center sm:text-left">
            <div>
              <strong className="text-white text-sm">{settings.restaurantName || 'SNAXXORY'}</strong> • Where Every Bite Sparks A Flame
            </div>
            <div className="text-[11px] text-amber-400 font-bold">
              Developed by: Ehsanul Haque (v5.5)
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-[10px] font-bold text-slate-300">
              {!authReady
                ? 'Connecting...'
                : isCloudConnected
                ? 'Cloud Connected (Staff)'
                : firebaseUser
                ? 'Cloud Ready'
                : 'Offline Mode'}
            </span>
            <button
              type="button"
              onClick={() => setStaffModalOpen(true)}
              className="text-amber-400 hover:underline font-bold"
            >
              Staff POS / Rider
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Sticky Bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0f172a]/95 backdrop-blur border-t border-slate-800 px-2 py-1.5 grid grid-cols-5 gap-1 text-[10px] font-extrabold text-slate-300">
        <a href="#menu-section" className="flex flex-col items-center justify-center py-1">Menu</a>
        <a href="#vip-section" className="flex flex-col items-center justify-center py-1 text-amber-400">VIP</a>
        <button
          type="button"
          onClick={() => setTrayOpen(true)}
          className="flex flex-col items-center justify-center py-1 rounded-lg bg-orange-600 text-white"
        >
          Tray ({trayCount})
        </button>
        <a href="#track-section" className="flex flex-col items-center justify-center py-1 text-emerald-400">Track</a>
        <button
          type="button"
          onClick={() => setStaffModalOpen(true)}
          className="flex flex-col items-center justify-center py-1 text-amber-400"
        >
          POS
        </button>
      </div>

      {/* SLIDE-OVER FOOD TRAY DRAWER */}
      {trayOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border-l border-slate-800 h-full flex flex-col">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-white">Your Food Tray ({trayCount})</h3>
                <p className="text-xs text-slate-400">Mode: {activeChannelDisplay}</p>
              </div>
              <button
                type="button"
                onClick={() => setTrayOpen(false)}
                className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {trayItems.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-sm">
                  আপনার ট্রে এখনো খালি! মেনু থেকে পছন্দের খাবার যোগ করুন।
                </div>
              ) : (
                <>
                  <div className="space-y-2.5">
                    {trayItems.map(item => (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-white truncate">{item.name}</p>
                          <p className="text-xs text-amber-400 font-mono">
                            {formatCurrency(item.price, settings.currencySymbol)} × {item.quantity} ={' '}
                            {formatCurrency(item.price * item.quantity, settings.currencySymbol)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateTrayQty(item.itemId, -1)}
                            className="w-7 h-7 rounded-lg bg-slate-800 text-white flex items-center justify-center"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-mono font-bold w-5 text-center">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateTrayQty(item.itemId, 1)}
                            className="w-7 h-7 rounded-lg bg-orange-600 text-white flex items-center justify-center"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Promo Code */}
                  <div className="flex gap-1.5">
                    <div className="relative flex-1">
                      <Tag className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={promoCodeInput}
                        onChange={e => setPromoCodeInput(e.target.value)}
                        placeholder="Promo Code (FLAME10 / SNAX50)"
                        className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-extrabold text-white uppercase"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      className="px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-black"
                    >
                      Apply
                    </button>
                  </div>

                  {/* Checkout Form */}
                  <form id="storefront-checkout-form" onSubmit={handleConfirmOrder} className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={orderType === 'Dine In' ? tableNumber : orderType}
                        onChange={e => {
                          const v = e.target.value;
                          if (v.startsWith('Table')) {
                            setOrderType('Dine In');
                            setTableNumber(v);
                          } else {
                            setOrderType(v as OrderType);
                          }
                        }}
                        className="px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs font-extrabold text-white"
                      >
                        <option value="Delivery">Delivery (+৳{settings.deliveryFee ?? 50})</option>
                        <option value="Takeaway">Takeaway (৳0)</option>
                        {TABLE_LIST.map(tbl => (
                          <option key={tbl} value={tbl}>QR {tbl}</option>
                        ))}
                      </select>

                      <select
                        value={paymentMethod}
                        onChange={e => setPaymentMethod(e.target.value as PaymentMethod)}
                        className="px-3 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs font-extrabold text-white"
                      >
                        <option value="Cash on Delivery">Cash / Counter</option>
                        <option value="Bangla QR / bKash">Bangla QR / bKash</option>
                        <option value="Nagad Prepaid">Nagad Online</option>
                      </select>
                    </div>

                    {isOnlinePay && (
                      <div className="rounded-2xl border border-pink-500/40 bg-pink-950/30 p-3 space-y-2 text-xs">
                        <div className="text-[11px] font-black text-pink-300">
                          Pay to Bangla QR / bKash:{' '}
                          <span className="font-mono">{settings.banglaQrPhone || settings.restaurantPhone}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="tel"
                            required
                            value={senderPhone}
                            onChange={e => setSenderPhone(e.target.value)}
                            placeholder="Sender (01XXXXXXXXX)"
                            className="px-3 py-2 rounded-xl border border-pink-500/40 bg-slate-900 text-xs font-bold text-white"
                          />
                          <input
                            type="text"
                            required
                            value={trxId}
                            onChange={e => setTrxId(e.target.value)}
                            placeholder="TrxID (6+ chars)"
                            className="px-3 py-2 rounded-xl border border-pink-500/40 bg-slate-900 text-xs font-black uppercase text-white"
                          />
                        </div>
                      </div>
                    )}

                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={e => setCustomerName(e.target.value)}
                      placeholder="Your Full Name *"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs font-bold text-white"
                    />
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={e => setCustomerPhone(e.target.value)}
                      placeholder="Mobile (01XXXXXXXXX — earns VIP visit) *"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs font-bold text-white"
                    />
                    {orderType === 'Delivery' && (
                      <input
                        type="text"
                        required
                        value={deliveryAddress}
                        onChange={e => setDeliveryAddress(e.target.value)}
                        placeholder="Delivery Address (House, Road, Area) *"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs font-bold text-white"
                      />
                    )}
                    <input
                      type="text"
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      placeholder="Cooking Note (Optional)"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-950 text-xs font-bold text-white"
                    />
                  </form>

                  {/* Price Breakdown */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-1 text-xs">
                    <div className="flex justify-between text-slate-400">
                      <span>Subtotal</span>
                      <span className="font-mono">{formatCurrency(traySubtotal, settings.currencySymbol)}</span>
                    </div>
                    {discountVal > 0 && (
                      <div className="flex justify-between text-emerald-400">
                        <span>Promo ({appliedPromo?.code})</span>
                        <span className="font-mono">-{formatCurrency(discountVal, settings.currencySymbol)}</span>
                      </div>
                    )}
                    {vatVal > 0 && (
                      <div className="flex justify-between text-slate-400">
                        <span>VAT ({vatRate}%)</span>
                        <span className="font-mono">{formatCurrency(vatVal, settings.currencySymbol)}</span>
                      </div>
                    )}
                    {deliveryFee > 0 && (
                      <div className="flex justify-between text-slate-400">
                        <span>Delivery Charge</span>
                        <span className="font-mono">{formatCurrency(deliveryFee, settings.currencySymbol)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-base font-black text-white pt-1.5 border-t border-slate-800">
                      <span>Grand Total</span>
                      <span className="font-mono text-orange-400">
                        {formatCurrency(grandTotal, settings.currencySymbol)}
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>

            {trayItems.length > 0 && (
              <div className="p-4 border-t border-slate-800 bg-slate-950">
                <button
                  type="submit"
                  form="storefront-checkout-form"
                  className="w-full py-3.5 rounded-2xl bg-orange-600 hover:bg-orange-500 text-white font-black text-sm shadow-lg transition-colors"
                >
                  Confirm &amp; Place Order • {formatCurrency(grandTotal, settings.currencySymbol)}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CUSTOMER SIGN-IN MODAL */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 text-slate-100 w-full max-w-md rounded-3xl p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black text-white">Sign In to {settings.restaurantName || 'SNAXXORY'}</h3>
                <p className="text-xs text-slate-400">
                  Sign in with Google or Mobile OTP for faster ordering &amp; VIP pass
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="p-2 rounded-xl bg-slate-800 font-black text-xs text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {storefrontCustomer ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="font-black text-base text-white">{storefrontCustomer.name}</div>
                  <div className="text-xs text-slate-400 font-bold">
                    {storefrontCustomer.phone || storefrontCustomer.email || 'Signed-in Customer'}
                  </div>
                  <div className="text-[11px] text-emerald-400 font-extrabold uppercase">
                    Provider: {storefrontCustomer.provider}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStorefrontCustomer(null);
                    setAuthModalOpen(false);
                    showToast('সাইন আউট সম্পন্ন হয়েছে');
                  }}
                  className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-black flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-slate-950 border border-orange-500/30 space-y-2.5">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-orange-600 text-white">
                    Recommended • Fastest
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await signInCustomerGoogle();
                      if (res.success) {
                        setAuthModalOpen(false);
                        showToast('Google দিয়ে সফলভাবে সাইন-ইন সম্পন্ন হয়েছে!');
                      } else {
                        showToast(res.error || 'Google Sign-In ব্যর্থ হয়েছে');
                      }
                    }}
                    className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 shadow-sm flex items-center justify-center gap-3 font-black text-sm text-slate-900"
                  >
                    <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-xs font-black flex items-center justify-center">
                      G
                    </span>
                    <span>Continue with Google</span>
                  </button>
                </div>

                <form onSubmit={handleVerifySignIn} className="space-y-3 pt-1 border-t border-slate-800">
                  <div className="text-xs font-extrabold text-slate-300">
                    Or Continue with Mobile OTP Verification
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px] font-extrabold">
                    {(['WhatsApp', 'Telegram', 'SMS'] as const).map(p => (
                      <button
                        type="button"
                        key={p}
                        onClick={() => setAuthProvider(p)}
                        className={`py-2 rounded-xl border ${
                          authProvider === p
                            ? 'border-2 border-emerald-500 bg-emerald-950/50 text-emerald-300'
                            : 'border-slate-700 bg-slate-950 text-slate-400'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    required
                    value={authName}
                    onChange={e => setAuthName(e.target.value)}
                    placeholder="Your Name"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                  />
                  <input
                    type="tel"
                    required
                    value={authPhone}
                    onChange={e => setAuthPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                  />
                  <input
                    type="email"
                    value={authEmail}
                    onChange={e => setAuthEmail(e.target.value)}
                    placeholder="Email (Optional)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                  />

                  {!authOtpSent ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthOtpSent(true);
                        showToast('ডেমো OTP পাঠানো হয়েছে: 1234');
                      }}
                      className="w-full py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-black text-xs"
                    >
                      Send Code ({authProvider})
                    </button>
                  ) : (
                    <div className="space-y-2">
                      <input
                        type="text"
                        required
                        value={authOtpInput}
                        onChange={e => setAuthOtpInput(e.target.value)}
                        placeholder="Enter OTP (Demo: 1234)"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-amber-500/40 text-xs font-black tracking-widest text-white"
                      />
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black"
                      >
                        Verify &amp; Sign In
                      </button>
                    </div>
                  )}
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* STAFF & RIDER LOGIN GATE MODAL */}
      <StaffLoginModal
        isOpen={staffModalOpen}
        onClose={() => setStaffModalOpen(false)}
      />

      {/* GEMINI AI FOOD HELPER CHAT WIDGET */}
      <StorefrontChatWidget
        activeOrderType={orderType}
        selectedTable={orderType === 'Dine In' ? tableNumber : undefined}
      />
    </div>
  );
};
