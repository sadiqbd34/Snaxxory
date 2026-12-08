import React, { useState } from 'react';
import { X, ShieldCheck, KeyRound, Mail, Lock, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface StaffLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const StaffLoginModal: React.FC<StaffLoginModalProps> = ({ isOpen, onClose }) => {
  const {
    settings,
    updateSettings,
    signInCloudStaffWithEmail,
    signInCloudWithGoogle,
    sendStaffPasswordReset,
    unlockWithPin,
    setAppMode,
    setActiveTab,
    isCloudConnected,
    cloudStaffProfile,
    firebaseUser,
    showToast
  } = useApp();

  const branches = settings.branches?.length ? settings.branches : ['Rupnagar Mirpur Main'];

  const [authTab, setAuthTab] = useState<'cloud' | 'pin'>('cloud');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedBranch, setSelectedBranch] = useState(settings.activeBranch || branches[0]);
  const [pinInput, setPinInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const enterAuthenticatedWorkspace = (roleHint?: string) => {
    updateSettings({ activeBranch: selectedBranch });
    const normalized = String(roleHint || '').trim().toLowerCase();
    if (normalized === 'rider') {
      setAppMode('rider');
    } else {
      setAppMode('pos');
      if (normalized === 'kitchen') setActiveTab('kitchen');
      else setActiveTab('pos');
    }
    onClose();
  };

  const handleCloudEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('স্টাফ ইমেইল এবং পাসওয়ার্ড দিন।');
      return;
    }

    setLoading(true);
    try {
      const res = await signInCloudStaffWithEmail(email.trim(), password);
      if (res.success) {
        updateSettings({ activeBranch: selectedBranch });
        showToast('Cloud Staff Login সফল হয়েছে!');
        setAppMode('pos');
        setActiveTab('pos');
        onClose();
      } else {
        setErrorMsg(res.error || 'ইমেইল বা পাসওয়ার্ড সঠিক নয়।');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleStaffLogin = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      const res = await signInCloudWithGoogle();
      if (!res.success) {
        setErrorMsg(res.error || 'Google Staff Sign-In ব্যর্থ হয়েছে।');
        return;
      }
      // If active staff profile already resolved or user wants to manage Settings, enter POS
      updateSettings({ activeBranch: selectedBranch });
      setAppMode('pos');
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim()) {
      setErrorMsg('পাসওয়ার্ড রিসেট লিংক পাঠাতে উপরে আপনার ইমেইল লিখুন।');
      return;
    }
    setLoading(true);
    try {
      const res = await sendStaffPasswordReset(email.trim());
      if (res.success) {
        setInfoMsg(`পাসওয়ার্ড রিসেট ইমেইল পাঠানো হয়েছে: ${email.trim()}`);
      } else {
        setErrorMsg(res.error || 'রিসেট ইমেইল পাঠানো যায়নি।');
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePinUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    const res = unlockWithPin(pinInput.trim());
    if (res.success && res.user) {
      updateSettings({ activeBranch: selectedBranch });
      showToast(`স্বাগতম, ${res.user.name} (${res.user.role})`);
      onClose();
    } else {
      setErrorMsg(res.error || 'ভুল পিন নম্বর! আবার চেষ্টা করুন।');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-700 text-slate-100 w-full max-w-md rounded-3xl p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-lg shadow-orange-600/30">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white leading-tight">
                Restaurant Staff &amp; Rider Login
              </h3>
              <p className="text-xs text-slate-400">Strict Role-Based Access Control</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 font-black text-xs text-slate-300 transition-colors"
            aria-label="Close staff login"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Continue banner if Cloud Staff is already signed in */}
        {isCloudConnected && cloudStaffProfile && (
          <div className="p-3 rounded-2xl bg-emerald-950/50 border border-emerald-500/40 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-black text-emerald-300 truncate">
                সক্রিয় সেশন: {cloudStaffProfile.name} ({cloudStaffProfile.role})
              </p>
              <p className="text-[11px] text-emerald-400/80 truncate">
                {firebaseUser?.email}
              </p>
            </div>
            <button
              type="button"
              onClick={() => enterAuthenticatedWorkspace(cloudStaffProfile.role)}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1 shrink-0 transition-colors"
            >
              <span>Enter POS</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Mode Switch Tabs */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-950 border border-slate-800">
          <button
            type="button"
            onClick={() => {
              setAuthTab('cloud');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-colors ${
              authTab === 'cloud'
                ? 'bg-gradient-to-r from-orange-600 to-red-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Cloud Email / Google</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab('pin');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-colors ${
              authTab === 'pin'
                ? 'bg-gradient-to-r from-orange-600 to-red-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Terminal PIN</span>
          </button>
        </div>

        {/* Branch Selector */}
        <div>
          <label className="block text-[11px] font-bold text-slate-400 mb-1">
            Active Restaurant Branch
          </label>
          <select
            value={selectedBranch}
            onChange={e => setSelectedBranch(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-extrabold text-amber-300 focus:outline-none focus:border-orange-500"
          >
            {branches.map(br => (
              <option key={br} value={br} className="bg-slate-900 text-white">
                {br}
              </option>
            ))}
          </select>
        </div>

        {authTab === 'cloud' ? (
          <form onSubmit={handleCloudEmailLogin} className="space-y-3 pt-1">
            <p className="text-xs text-slate-400 leading-relaxed">
              Use the email and password created by your Administrator. Role is assigned securely by the system.
            </p>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                autoComplete="username"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="Staff email address"
                className="w-full pl-10 pr-3.5 py-3 rounded-xl bg-slate-950 border border-slate-700 text-sm font-bold text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-500"
              />
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full pl-10 pr-3.5 py-3 rounded-xl bg-slate-950 border border-slate-700 text-sm font-bold text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500 disabled:opacity-50 text-white text-sm font-black shadow-lg shadow-orange-600/25 transition-all"
            >
              {loading ? 'যাচাই করা হচ্ছে...' : 'Secure Staff Login'}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleStaffLogin}
              className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-50 text-slate-900 text-xs font-black flex items-center justify-center gap-2 transition-colors"
            >
              <span className="w-4 h-4 rounded-full bg-blue-600 text-white text-[10px] font-black flex items-center justify-center">
                G
              </span>
              <span>Continue with Google (Admin / Staff)</span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={handleForgotPassword}
              className="w-full py-1.5 text-xs font-bold text-amber-300 hover:text-amber-200 transition-colors"
            >
              Forgot password? Send reset email
            </button>
          </form>
        ) : (
          <form onSubmit={handlePinUnlock} className="space-y-3 pt-1">
            <p className="text-xs text-slate-400">
              টার্মিনাল আনলক করতে আপনার ৪–৬ ডিজিটের স্টাফ পিন কোড দিন।
            </p>
            <input
              type="password"
              inputMode="numeric"
              maxLength={8}
              value={pinInput}
              onChange={e => setPinInput(e.target.value.replace(/\D/g, ''))}
              placeholder="স্টাফ পিন লিখুন (যেমন: ****)"
              className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-center text-lg tracking-[0.4em] font-mono font-black text-white focus:outline-none focus:border-orange-500"
            />
            <button
              type="submit"
              disabled={!pinInput.trim()}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500 disabled:opacity-40 text-white text-sm font-black shadow-lg shadow-orange-600/25 transition-all"
            >
              Unlock POS Terminal
            </button>

            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-1 text-[11px] text-slate-400">
              <p className="font-bold text-slate-300">Active Terminal Roles:</p>
              <div className="flex flex-wrap gap-1.5">
                {settings.assignedUsers
                  .filter(u => u.active !== false)
                  .map(u => (
                    <span
                      key={u.id}
                      className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] text-slate-300"
                    >
                      {u.name} ({u.role})
                    </span>
                  ))}
              </div>
            </div>
          </form>
        )}

        {errorMsg && (
          <div className="flex items-start gap-2 rounded-xl bg-rose-950/60 border border-rose-500/40 px-3 py-2.5 text-xs text-rose-200">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div className="flex items-start gap-2 rounded-xl bg-emerald-950/60 border border-emerald-500/40 px-3 py-2.5 text-xs text-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{infoMsg}</span>
          </div>
        )}
      </div>
    </div>
  );
};
