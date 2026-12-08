import React, { useEffect, useState } from 'react';
import { Download, Smartphone, CheckCircle } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export const PWAInstallButton: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSModal, setShowIOSModal] = useState(false);

  useEffect(() => {
    // Check if running as standalone PWA
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIOSDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
    } else if (isIOS) {
      setShowIOSModal(true);
    } else {
      alert('আপনার ব্রাউজার থেকে "Add to Home Screen" অপশন সিলেক্ট করে অ্যাপটি ইন্সটল করতে পারেন।');
    }
  };

  if (isInstalled) {
    return (
      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-950/50 border border-emerald-800/60 rounded-xl text-emerald-400 text-xs font-bold">
        <CheckCircle className="w-3.5 h-3.5" />
        <span>অ্যাপ ইন্সটল করা আছে</span>
      </div>
    );
  }

  return (
    <>
      <button
        onClick={handleInstallClick}
        className="flex items-center gap-2 px-3.5 py-2 bg-[#ff5722] hover:bg-[#f4511e] active:scale-95 text-white font-bold text-xs rounded-xl shadow-lg shadow-orange-950/60 transition-all"
        title="Install App (APK / PWA)"
      >
        <Download className="w-4 h-4" />
        <span>অ্যাপ ইন্সটল (Install APK)</span>
      </button>

      {/* iOS Modal instructions */}
      {showIOSModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#181614] border border-[#2c2622] rounded-3xl w-full max-w-sm p-6 shadow-2xl text-center space-y-3">
            <Smartphone className="w-10 h-10 text-[#ff5722] mx-auto" />
            <h3 className="font-bold text-white text-base">iPhone / iPad-এ ইন্সটল করুন</h3>
            <p className="text-xs text-stone-300 leading-relaxed">
              ১. Safari ব্রাউজারের নিচের <strong>Share</strong> (শেয়ার) আইকনে ট্যাপ করুন।<br />
              ২. স্ক্রোল করে <strong>Add to Home Screen</strong> এ ক্লিক করুন।
            </p>
            <button
              onClick={() => setShowIOSModal(false)}
              className="w-full py-2.5 bg-[#ff5722] text-white font-bold rounded-xl text-xs mt-2"
            >
              বুঝেছি (Got it)
            </button>
          </div>
        </div>
      )}
    </>
  );
};
