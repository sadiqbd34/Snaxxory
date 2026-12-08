import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { translations } from '../utils/i18n';
import { Lock, Delete, AlertCircle, Users, Globe } from 'lucide-react';
import { playTone } from '../utils/calculations';

export const PinModal: React.FC = () => {
  const { isLocked, setIsLocked, unlockWithPin, setAppMode, settings } = useApp();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const t = translations[settings.language];

  useEffect(() => {
    if (!isLocked) {
      setPin('');
      setError('');
    }
  }, [isLocked]);

  // Handle keyboard typing
  useEffect(() => {
    if (!isLocked) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        if (pin.length < 8) {
          handleDigitPress(e.key);
        }
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Enter') {
        handleSubmit();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLocked, pin]);

  if (!isLocked) return null;

  const handleDigitPress = (digit: string) => {
    playTone('click');
    setError('');
    if (pin.length < 6) {
      const nextPin = pin + digit;
      setPin(nextPin);
      
      // Auto check matching any assigned user's PIN
      const matched = settings.assignedUsers.some(u => u.pin === nextPin) || 
                      nextPin === settings.adminPin || 
                      nextPin === settings.cashierPin;
      if (matched && nextPin.length >= 4) {
        setTimeout(() => {
          const res = unlockWithPin(nextPin);
          if (res.success) {
            playTone('success');
          }
        }, 80);
      }
    }
  };

  const handleBackspace = () => {
    playTone('click');
    setPin(prev => prev.slice(0, -1));
    setError('');
  };

  const handleClear = () => {
    playTone('click');
    setPin('');
    setError('');
  };

  const handleSubmit = () => {
    const res = unlockWithPin(pin);
    if (res.success) {
      playTone('success');
      setIsLocked(false);
    } else {
      playTone('alert');
      setError(t.pinError);
      setPin('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#181614] border border-[#2c2622] rounded-3xl w-full max-w-sm p-6 shadow-2xl relative text-center">
        
        {/* Brand Logo & Lock Indicator */}
        <div className="relative w-24 h-16 rounded-2xl bg-[#fdf6ec] border border-orange-500/40 mx-auto flex items-center justify-center mb-3 overflow-hidden shadow-lg shadow-orange-950/40">
          <img
            src="/assets/aistudio/logo_65d5dd9d.jpeg"
            alt={settings.restaurantName}
            className="w-full h-full object-contain"
          />
          <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-tl-xl bg-[#ff5722] text-white flex items-center justify-center shadow">
            <Lock className="w-3.5 h-3.5" />
          </span>
        </div>

        <h2 className="text-lg font-black text-white mb-0.5 tracking-tight font-sans">
          {settings.restaurantName} POS
        </h2>
        <p className="text-xs text-stone-400 mb-5">
          টার্মিনাল আনলক করতে আপনার পিন কোড দিন
        </p>

        {/* PIN Display Dots */}
        <div className="flex justify-center items-center gap-3 mb-5">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`w-4 h-4 rounded-full border transition-all ${
                pin.length > idx
                  ? 'bg-[#ff5722] border-[#ff5722] scale-110 shadow-sm shadow-orange-500/50'
                  : 'border-[#332c27] bg-[#100e0d]'
              }`}
            />
          ))}
        </div>

        {error && (
          <div className="flex items-center justify-center gap-1.5 text-xs text-red-400 bg-red-950/40 border border-red-800/60 rounded-xl py-2 px-3 mb-4">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Touch Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              onClick={() => handleDigitPress(digit)}
              className="h-12 bg-[#201c19] hover:bg-[#2c2723] active:bg-[#ff5722] active:text-white text-white font-mono text-xl font-bold rounded-2xl border border-[#2d2824] transition-colors flex items-center justify-center"
            >
              {digit}
            </button>
          ))}
          <button
            onClick={handleClear}
            className="h-12 bg-[#1b1715] hover:bg-[#241f1c] text-stone-400 text-xs font-semibold rounded-2xl border border-[#24201d] transition-colors flex items-center justify-center"
          >
            Clear
          </button>
          <button
            onClick={() => handleDigitPress('0')}
            className="h-12 bg-[#201c19] hover:bg-[#2c2723] active:bg-[#ff5722] active:text-white text-white font-mono text-xl font-bold rounded-2xl border border-[#2d2824] transition-colors flex items-center justify-center"
          >
            0
          </button>
          <button
            onClick={handleBackspace}
            className="h-12 bg-[#1b1715] hover:bg-[#241f1c] text-stone-300 rounded-2xl border border-[#24201d] transition-colors flex items-center justify-center"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        {/* Submit Button */}
        <button
          onClick={handleSubmit}
          disabled={pin.length === 0}
          className="w-full py-3 bg-[#ff5722] hover:bg-[#f4511e] disabled:opacity-40 text-white font-bold rounded-2xl transition-all shadow-lg shadow-orange-950/60 text-sm mb-4"
        >
          আনলক করুন / Unlock
        </button>

        {/* Assigned Users Quick Hint List */}
        <div className="bg-[#100e0d] border border-[#24201d] rounded-xl p-2.5 text-[11px] text-stone-400 space-y-1.5 text-left mb-3">
          <div className="flex items-center gap-1 text-[10px] uppercase font-bold text-stone-500 mb-1">
            <Users className="w-3 h-3 text-[#ff5722]" />
            <span>অ্যাসাইন করা ব্যবহারকারী ও পিন:</span>
          </div>
          {settings.assignedUsers.map(u => (
            <div key={u.id} className="flex justify-between items-center text-[10px]">
              <span className="text-stone-300 truncate">{u.name} ({u.role}):</span>
              <span className="font-mono text-[#ff5722] font-bold">PIN: {u.pin}</span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setIsLocked(false);
            setAppMode('storefront');
          }}
          className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 flex items-center justify-center gap-1.5 transition-colors"
        >
          <Globe className="w-3.5 h-3.5 text-amber-400" />
          <span>Return to Customer Storefront</span>
        </button>

      </div>
    </div>
  );
};
