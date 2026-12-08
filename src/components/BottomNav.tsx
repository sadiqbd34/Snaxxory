/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  Store, 
  ClipboardList, 
  Package, 
  Calculator, 
  Truck, 
  Trash, 
  Wallet, 
  Settings,
  ChefHat,
  Utensils,
  QrCode,
  Briefcase,
  Bike
} from 'lucide-react';

export const BottomNav: React.FC = () => {
  const { activeTab, setActiveTab, lowStockCount, currentRole } = useApp();

  const navItems = [
    { id: 'pos' as const, label: 'POS', icon: Store, roles: ['admin', 'manager', 'cashier'] },
    { id: 'kitchen' as const, label: 'কিচেন', icon: ChefHat, roles: ['admin', 'manager', 'cashier', 'kitchen'] },
    { id: 'tables' as const, label: 'টেবিল', icon: Utensils, roles: ['admin', 'manager', 'cashier'] },
    { id: 'orders' as const, label: 'অর্ডার', icon: ClipboardList, roles: ['admin', 'manager', 'cashier', 'kitchen'] },
    { id: 'inventory' as const, label: 'স্টক', icon: Package, badge: lowStockCount > 0 ? lowStockCount : undefined, roles: ['admin', 'manager', 'cashier'] },
    { id: 'recipes' as const, label: 'কস্টিং', icon: Calculator, roles: ['admin', 'manager'] },
    { id: 'suppliers' as const, label: 'সাপ্লায়ার', icon: Truck, roles: ['admin', 'manager'] },
    { id: 'wastage' as const, label: 'ওয়েস্টেজ', icon: Trash, roles: ['admin', 'manager'] },
    { id: 'accounts' as const, label: 'হিসাব', icon: Wallet, roles: ['admin', 'manager'] },
    { id: 'qr' as const, label: 'QR কোড', icon: QrCode, roles: ['admin', 'manager', 'cashier'] },
    { id: 'riders' as const, label: 'রাইডার', icon: Bike, roles: ['admin', 'manager', 'cashier'] },
    { id: 'business' as const, label: 'বিজনেস', icon: Briefcase, roles: ['admin', 'manager'] },
    { id: 'settings' as const, label: 'সেটিংস', icon: Settings, roles: ['admin', 'manager'] },
  ].filter(item => item.roles.includes(currentRole));

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[#12100e] border-t border-[#221e1a] px-1 py-1 shadow-2xl select-none overflow-x-auto no-scrollbar">
      <div className="max-w-5xl mx-auto flex items-center justify-around gap-1 min-w-[650px]">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all relative ${
                isActive ? 'text-[#ff5722]' : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              <div className="relative">
                <Icon className={`w-4 h-4 transition-transform ${isActive ? 'scale-110 text-[#ff5722]' : 'text-stone-400'}`} />
                {item.badge && (
                  <span className="absolute -top-1 -right-1.5 w-3.5 h-3.5 rounded-full bg-red-600 text-white text-[8px] font-bold flex items-center justify-center font-mono">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className={`text-[9px] font-bold mt-0.5 tracking-tight ${isActive ? 'text-[#ff5722]' : 'text-stone-400'}`}>
                {item.label}
              </span>
              {isActive && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#ff5722] mt-0.5 shadow-sm shadow-orange-500" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
