import React from 'react';
import { useApp } from '../context/AppContext';
import { translations } from '../utils/i18n';
import { 
  ShoppingBag, 
  Package, 
  Calculator, 
  ClipboardList, 
  BarChart3, 
  Truck,
  Trash,
  Wallet,
  Settings, 
  LogOut, 
  AlertTriangle,
  Moon,
  Sun,
  Radio,
  User,
  Shield,
  ChefHat,
  Utensils,
  QrCode,
  Briefcase,
  Bike,
  Globe
} from 'lucide-react';

export const Header: React.FC = () => {
  const { 
    activeTab, 
    setActiveTab, 
    setAppMode,
    activeUser, 
    setIsLocked, 
    lowStockCount, 
    settings, 
    toggleDarkMode,
    isSyncing 
  } = useApp();

  const lang = settings.language;
  const t = translations[lang];

  const desktopNavItems = [
    { id: 'pos' as const, label: t.posTitle, icon: ShoppingBag },
    { id: 'kitchen' as const, label: 'কিচেন (KDS)', icon: ChefHat },
    { id: 'tables' as const, label: 'টেবিল', icon: Utensils },
    { id: 'orders' as const, label: t.ordersTitle, icon: ClipboardList },
    { id: 'inventory' as const, label: t.inventoryTitle, icon: Package, badge: lowStockCount > 0 ? lowStockCount : undefined },
    { id: 'recipes' as const, label: t.recipesTitle, icon: Calculator },
    { id: 'suppliers' as const, label: 'সাপ্লায়ার', icon: Truck },
    { id: 'wastage' as const, label: 'ওয়েস্টেজ', icon: Trash },
    { id: 'accounts' as const, label: 'হিসাব ও রিপোর্ট', icon: Wallet },
    { id: 'analytics' as const, label: t.analyticsTitle, icon: BarChart3 },
    { id: 'qr' as const, label: 'QR কোড', icon: QrCode },
    { id: 'riders' as const, label: 'রাইডার', icon: Bike },
    { id: 'business' as const, label: 'বিজনেস ও HR', icon: Briefcase },
    { id: 'settings' as const, label: t.settingsTitle, icon: Settings },
  ];

  return (
    <header className="bg-[#121110] border-b border-[#24201d] sticky top-0 z-30 select-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4 h-18">
        
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-12 h-10 rounded-xl overflow-hidden shadow-lg shadow-orange-950/40 bg-[#fdf6ec] flex items-center justify-center border border-orange-500/40">
            <img 
              src="/assets/aistudio/logo_65d5dd9d.jpeg" 
              alt="SNAXXORY" 
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <span className="text-lg font-black tracking-tight text-white block leading-none font-sans uppercase">
              {settings.restaurantName || "SNAXXORY"}
            </span>
            <span className="text-[11px] text-[#ff5722] font-extrabold tracking-wider uppercase block mt-0.5">
              {settings.restaurantSubtitle || "KABAB & BBQ"}
            </span>
          </div>
        </div>

        {/* Live Multi-user Sync Status & Active Profile */}
        <div className="hidden md:flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1c1916] border border-[#2b2622] text-xs text-stone-300">
            <Radio className={`w-3.5 h-3.5 ${isSyncing ? 'text-amber-400 animate-spin' : 'text-emerald-400 animate-pulse'}`} />
            <span className="text-[11px] font-medium text-stone-400">
              {isSyncing ? 'সিঙ্ক হচ্ছে...' : 'মাল্টি-ইউজার লাইভ সিঙ্ক'}
            </span>
          </div>

          <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-[#1c1916] border border-[#2b2622] text-xs">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold ${activeUser.avatarColor || 'bg-amber-600'}`}>
              {activeUser.name.charAt(0)}
            </div>
            <div className="leading-tight">
              <span className="font-bold text-white block truncate max-w-[130px]">
                {activeUser.name}
              </span>
              <span className="text-[10px] text-stone-400 flex items-center gap-1 font-mono">
                {activeUser.role === 'admin' ? <Shield className="w-2.5 h-2.5 text-amber-500" /> : <User className="w-2.5 h-2.5 text-blue-400" />}
                {activeUser.role}
              </span>
            </div>
          </div>
        </div>

        {/* Zone 3: Top Right Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setAppMode('storefront')}
            className="h-10 px-3 rounded-xl bg-[#ff5722]/15 hover:bg-[#ff5722]/25 border border-[#ff5722]/40 text-[#ff8a65] text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
            title="Switch to Customer Ordering Storefront"
          >
            <Globe className="w-4 h-4" />
            <span className="hidden sm:inline">Storefront</span>
          </button>

          <button
            onClick={() => setActiveTab('inventory')}
            className={`h-10 px-3 rounded-xl border flex items-center justify-center transition-colors ${
              lowStockCount > 0 
                ? 'bg-[#2b170c] border-[#4a2612] text-[#ff7043] shadow-sm' 
                : 'bg-[#1a1715] border-[#292421] text-stone-400 hover:text-stone-200'
            }`}
            title={`${lowStockCount} raw materials low on stock`}
          >
            <div className="relative flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
              {lowStockCount > 0 && (
                <span className="absolute -top-1.5 -right-2 w-4 h-4 rounded-full bg-red-600 text-white text-[9px] font-bold flex items-center justify-center font-mono">
                  {lowStockCount}
                </span>
              )}
            </div>
          </button>

          <button
            onClick={toggleDarkMode}
            className="w-10 h-10 rounded-xl bg-[#1a1715] border border-[#292421] text-stone-300 hover:text-white hover:bg-[#25201c] flex items-center justify-center transition-colors"
            title="Toggle Theme"
          >
            {settings.darkMode ? (
              <Moon className="w-4 h-4 text-indigo-300" />
            ) : (
              <Sun className="w-4 h-4 text-amber-400" />
            )}
          </button>

          <button
            onClick={() => setIsLocked(true)}
            className="w-10 h-10 rounded-xl bg-[#241313] border border-[#3d1e1e] text-red-400 hover:text-red-300 hover:bg-[#2f1818] flex items-center justify-center transition-colors"
            title={t.lockTerminal}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

      </div>

      {/* Desktop Top Navigation Links */}
      <div className="hidden lg:flex items-center justify-center gap-1.5 border-t border-[#201c19] py-1.5 bg-[#141210] px-4 overflow-x-auto no-scrollbar">
        {desktopNavItems.map(item => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                isActive 
                  ? 'bg-[#ff5722] text-white shadow-sm' 
                  : 'text-stone-400 hover:text-stone-200 hover:bg-[#1f1b18]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
              {item.badge && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-red-600 text-white font-mono">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </header>
  );
};
