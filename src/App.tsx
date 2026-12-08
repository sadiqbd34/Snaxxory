/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { PosView } from './components/PosView';
import { KitchenView } from './components/KitchenView';
import { TableView } from './components/TableView';
import { InventoryView } from './components/InventoryView';
import { RecipeCostingView } from './components/RecipeCostingView';
import { OrdersView } from './components/OrdersView';
import { SuppliersView } from './components/SuppliersView';
import { WastageView } from './components/WastageView';
import { AccountsView } from './components/AccountsView';
import { AnalyticsView } from './components/AnalyticsView';
import { SettingsView } from './components/SettingsView';
import { QrGeneratorView } from './components/QrGeneratorView';
import { BusinessModulesView } from './components/BusinessModulesView';
import { RiderPortalView } from './components/RiderPortalView';
import { StorefrontView } from './components/StorefrontView';
import { PinModal } from './components/PinModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react';

const MainContent: React.FC = () => {
  const {
    appMode,
    currentRole,
    activeTab,
    lowStockCount,
    setActiveTab,
    toastMessage
  } = useApp();

  const renderBody = () => {
    if (appMode === 'storefront') {
      return <StorefrontView />;
    }

    if (appMode === 'rider' || currentRole === 'rider') {
      return <RiderPortalView />;
    }

    return (
      <div className="min-h-screen bg-[#0e0d0c] text-stone-100 flex flex-col font-sans select-none antialiased">
        <Header />

        {lowStockCount > 0 && activeTab !== 'inventory' && (
          <div className="bg-[#24130b] border-b border-[#47220e] px-4 py-2 text-xs text-[#ff9e80]">
            <div className="max-w-7xl mx-auto flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#ff7043] shrink-0" />
                <span>
                  সতর্কতা: <strong>{lowStockCount}</strong> টি কাঁচামালের স্টক রি-অর্ডার লেভেলের নিচে নেমে গেছে!
                </span>
              </div>
              <button
                onClick={() => setActiveTab('inventory')}
                className="text-[#ff7043] hover:text-[#ff8a65] font-bold flex items-center gap-1 text-xs hover:underline"
              >
                <span>স্টক তালিকা দেখুন</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 pb-24 lg:pb-12">
          {activeTab === 'pos' && <PosView />}
          {activeTab === 'kitchen' && <KitchenView />}
          {activeTab === 'tables' && <TableView />}
          {activeTab === 'orders' && <OrdersView />}
          {activeTab === 'inventory' && <InventoryView />}
          {activeTab === 'recipes' && <RecipeCostingView />}
          {activeTab === 'suppliers' && <SuppliersView />}
          {activeTab === 'wastage' && <WastageView />}
          {activeTab === 'accounts' && <AccountsView />}
          {activeTab === 'analytics' && <AnalyticsView />}
          {activeTab === 'qr' && <QrGeneratorView />}
          {activeTab === 'riders' && <RiderPortalView />}
          {activeTab === 'business' && <BusinessModulesView />}
          {activeTab === 'settings' && <SettingsView />}
        </main>

        <BottomNav />
      </div>
    );
  };

  return (
    <>
      {renderBody()}

      {/* Non-blocking Global Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-[60] max-w-sm rounded-2xl border border-amber-500/40 bg-[#1a1512]/95 backdrop-blur-md px-4 py-3 text-xs font-bold text-white shadow-2xl flex items-center gap-2.5 print:hidden">
          <CheckCircle2 className="w-4 h-4 text-[#ff7043] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Terminal PIN Lock Modal */}
      <PinModal />
    </>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <MainContent />
      </AppProvider>
    </ErrorBoundary>
  );
}
