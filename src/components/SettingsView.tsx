import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { translations } from '../utils/i18n';
import { playTone } from '../utils/calculations';
import { AssignedUser, UserRole } from '../types';
import { APP_ID } from '../firebase';
import { isAdminRole } from '../services/firebaseSync';
import {
  Building2,
  Users,
  UserPlus,
  Cloud,
  Copy,
  Upload,
  RotateCcw,
  Check,
  AlertCircle,
  ShieldAlert,
  ShieldCheck,
  Edit2,
  Trash2,
  Mail,
  Smartphone,
  Download,
  Activity,
  Link2,
  KeyRound,
  LogOut,
  Database,
  RefreshCw,
  CheckCircle2
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

const safeCsvCell = (val: unknown): string => {
  const s = String(val ?? '');
  const escaped = s.replace(/"/g, '""');
  const needsQuote = /^[=+\-@\t\r]/.test(s);
  return `"${needsQuote ? `'${escaped}` : escaped}"`;
};

export const SettingsView: React.FC = () => {
  const {
    settings,
    updateSettings,
    getBackupJson,
    restoreFromBackupJson,
    exportToGoogleDrive,
    resetToFactoryDefaults,
    resetOperationalTestData,
    activityLogs,
    activeUser,
    addAssignedUser,
    updateAssignedUser,
    deleteAssignedUser,
    showToast,
    firebaseUser,
    cloudStaffProfile,
    cloudStaffList,
    cloudAuthError,
    isCloudConnected,
    signInCloudWithGoogle,
    signInCloudStaffWithEmail,
    sendStaffPasswordReset,
    signOutCloud,
    testCloudSync,
    seedInitialCatalogToCloud,
    saveCloudStaffMember,
    deleteCloudStaffMember,
    downloadCloudAdminBackup
  } = useApp();

  const t = translations[settings.language];

  // Restaurant & Storefront details state
  const [restaurantName, setRestaurantName] = useState(settings.restaurantName);
  const [restaurantSubtitle, setRestaurantSubtitle] = useState(settings.restaurantSubtitle || 'KABAB & BBQ');
  const [tagline, setTagline] = useState(settings.tagline || '');
  const [ownerEmail, setOwnerEmail] = useState(settings.ownerEmail || 'sadiq.affirmbs@gmail.com');
  const [restaurantPhone, setRestaurantPhone] = useState(settings.restaurantPhone);
  const [banglaQrPhone, setBanglaQrPhone] = useState(settings.banglaQrPhone || '');
  const [whatsappPhone, setWhatsappPhone] = useState(settings.whatsappPhone || '');
  const [restaurantEmail, setRestaurantEmail] = useState(settings.restaurantEmail || '');
  const [restaurantAddress, setRestaurantAddress] = useState(settings.restaurantAddress);
  const [facebookUrl, setFacebookUrl] = useState(settings.facebookUrl || '');
  const [mapsUrl, setMapsUrl] = useState(settings.mapsUrl || '');
  const [branchesInput, setBranchesInput] = useState(
    (settings.branches || ['Rupnagar Mirpur Main']).join(', ')
  );
  const [deliveryFee, setDeliveryFee] = useState<string>(String(settings.deliveryFee ?? 50));
  const [vatRegNo, setVatRegNo] = useState(settings.vatRegNo || '');
  const [taxRatePercent, setTaxRatePercent] = useState<number>(settings.taxRatePercent);
  const [gasUrl, setGasUrl] = useState(settings.gasUrl || '');
  const [profileSuccessMsg, setProfileSuccessMsg] = useState('');

  // Assigned Users state
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AssignedUser | null>(null);
  const [userFormData, setUserFormData] = useState<{
    name: string;
    email: string;
    role: UserRole;
    pin: string;
  }>({
    name: '',
    email: '',
    role: 'cashier',
    pin: '1111'
  });

  // Backup, Reset & Activity Log state
  const [restoreJsonInput, setRestoreJsonInput] = useState('');
  const [backupMsg, setBackupMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const [logCategoryFilter, setLogCategoryFilter] = useState<string>('ALL');

  const [isSafeResetOpen, setIsSafeResetOpen] = useState(false);
  const [safeResetText, setSafeResetText] = useState('');
  const [safeResetPin, setSafeResetPin] = useState('');
  const [safeResetErr, setSafeResetErr] = useState('');

  const [isFactoryConfirmOpen, setIsFactoryConfirmOpen] = useState(false);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);

  // Firebase Auth & Cloud RBAC state
  const [staffLoginEmail, setStaffLoginEmail] = useState('');
  const [staffLoginPass, setStaffLoginPass] = useState('');
  const [cloudActionMsg, setCloudActionMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [uidCopied, setUidCopied] = useState(false);

  // Cloud Staff Permissions form
  const [newCloudUid, setNewCloudUid] = useState('');
  const [newCloudName, setNewCloudName] = useState('');
  const [newCloudEmail, setNewCloudEmail] = useState('');
  const [newCloudRole, setNewCloudRole] = useState<'Admin' | 'Manager' | 'Cashier' | 'Kitchen' | 'Rider'>('Cashier');
  const [newCloudBranch, setNewCloudBranch] = useState(settings.activeBranch || 'Rupnagar Mirpur Main');
  const [newCloudActive, setNewCloudActive] = useState(true);

  const isSignedInNonAnon = Boolean(firebaseUser && !firebaseUser.isAnonymous);
  const isCloudAdmin = Boolean(isSignedInNonAnon && isAdminRole(cloudStaffProfile?.role) && cloudStaffProfile?.active);

  const handleGoogleStaffLogin = async () => {
    setCloudBusy(true);
    setCloudActionMsg(null);
    try {
      const res = await signInCloudWithGoogle();
      if (!res.success) {
        setCloudActionMsg({ type: 'error', text: res.error || 'Google Sign-In ব্যর্থ হয়েছে' });
      }
    } finally {
      setCloudBusy(false);
    }
  };

  const handleEmailStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setCloudBusy(true);
    setCloudActionMsg(null);
    try {
      const res = await signInCloudStaffWithEmail(staffLoginEmail, staffLoginPass);
      if (res.success) {
        setStaffLoginPass('');
        setCloudActionMsg({ type: 'success', text: 'Firebase স্টাফ সেশন চালু হয়েছে!' });
      } else {
        setCloudActionMsg({ type: 'error', text: res.error || 'লগইন ব্যর্থ হয়েছে' });
      }
    } finally {
      setCloudBusy(false);
    }
  };

  const handleForgotPassword = async () => {
    setCloudBusy(true);
    setCloudActionMsg(null);
    try {
      const res = await sendStaffPasswordReset(staffLoginEmail);
      if (res.success) {
        setCloudActionMsg({ type: 'success', text: 'পাসওয়ার্ড রিসেট লিংক ইমেইলে পাঠানো হয়েছে।' });
      } else {
        setCloudActionMsg({ type: 'error', text: res.error || 'রিসেট লিংক পাঠানো যায়নি' });
      }
    } finally {
      setCloudBusy(false);
    }
  };

  const handleTestCloud = async () => {
    setCloudBusy(true);
    setCloudActionMsg(null);
    try {
      const res = await testCloudSync();
      setCloudActionMsg({ type: res.ok ? 'success' : 'error', text: res.message });
    } finally {
      setCloudBusy(false);
    }
  };

  const handleSeedCatalog = async () => {
    setCloudBusy(true);
    setCloudActionMsg(null);
    try {
      const res = await seedInitialCatalogToCloud();
      setCloudActionMsg({ type: res.success ? 'success' : 'error', text: res.message });
    } finally {
      setCloudBusy(false);
    }
  };

  const handleCloudAdminBackup = async () => {
    setCloudBusy(true);
    setCloudActionMsg(null);
    try {
      const res = await downloadCloudAdminBackup();
      if (res.success) {
        setCloudActionMsg({ type: 'success', text: `ক্লাউড ফুল ব্যাকআপ ডাউনলোড হয়েছে: ${res.filename}` });
      } else {
        setCloudActionMsg({ type: 'error', text: res.error || 'ক্লাউড ব্যাকআপ ব্যর্থ' });
      }
    } finally {
      setCloudBusy(false);
    }
  };

  const handleSaveCloudStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setCloudBusy(true);
    setCloudActionMsg(null);
    try {
      const res = await saveCloudStaffMember({
        uid: newCloudUid.trim(),
        name: newCloudName.trim(),
        email: newCloudEmail.trim(),
        role: newCloudRole,
        branch: newCloudBranch.trim() || settings.activeBranch || 'Rupnagar Mirpur Main',
        active: newCloudActive
      });
      if (res.success) {
        setNewCloudUid('');
        setNewCloudName('');
        setNewCloudEmail('');
        setCloudActionMsg({ type: 'success', text: 'Firestore staff/{uid} প্রোফাইল সংরক্ষিত হয়েছে!' });
        showToast('Cloud Staff প্রোফাইল আপডেট হয়েছে');
      } else {
        setCloudActionMsg({ type: 'error', text: res.error || 'সংরক্ষণ ব্যর্থ হয়েছে' });
      }
    } finally {
      setCloudBusy(false);
    }
  };

  const handleSaveRestaurantProfile = () => {
    const parsedBranches = branchesInput
      .split(',')
      .map(b => b.trim())
      .filter(Boolean);
    const branchList = parsedBranches.length > 0 ? parsedBranches : ['Rupnagar Mirpur Main'];

    updateSettings({
      restaurantName,
      restaurantSubtitle,
      tagline: tagline.trim() || undefined,
      ownerEmail,
      restaurantPhone,
      banglaQrPhone: banglaQrPhone.trim() || undefined,
      whatsappPhone: whatsappPhone.trim() || undefined,
      restaurantEmail: restaurantEmail.trim() || undefined,
      restaurantAddress,
      facebookUrl: facebookUrl.trim() || undefined,
      mapsUrl: mapsUrl.trim() || undefined,
      branches: branchList,
      activeBranch: branchList.includes(settings.activeBranch || '') ? settings.activeBranch : branchList[0],
      deliveryFee: Number(deliveryFee) || 0,
      vatRegNo: vatRegNo.trim() || undefined,
      taxRatePercent,
      gasUrl: gasUrl.trim() || undefined
    });
    playTone('success');
    setProfileSuccessMsg('রেস্তোরাঁ ও স্টোরফ্রন্ট তথ্য সফলভাবে আপডেট হয়েছে!');
    showToast('সিস্টেম সেটিংস আপডেট হয়েছে');
    setTimeout(() => setProfileSuccessMsg(''), 3000);
  };

  const handleTestGas = () => {
    if (!gasUrl.trim()) {
      showToast('অনুগ্রহ করে Google Apps Script Webhook URL দিন');
      return;
    }
    fetch(gasUrl.trim(), {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'ping', restaurant: restaurantName, timestamp: Date.now() })
    })
      .then(() => showToast('GAS Webhook পিং পাঠানো হয়েছে'))
      .catch(() => showToast('Webhook পাঠানো যায়নি'));
  };

  const handleOpenAddUser = () => {
    setEditingUser(null);
    setUserFormData({
      name: '',
      email: '',
      role: 'cashier',
      pin: '1111'
    });
    setIsUserModalOpen(true);
  };

  const handleOpenEditUser = (user: AssignedUser) => {
    setEditingUser(user);
    setUserFormData({
      name: user.name,
      email: user.email,
      role: user.role,
      pin: user.pin
    });
    setIsUserModalOpen(true);
  };

  const handleSaveUser = () => {
    if (!userFormData.name.trim() || !userFormData.pin.trim()) {
      showToast('অনুগ্রহ করে ইউজারের নাম ও পিন প্রদান করুন!');
      return;
    }

    if (editingUser) {
      updateAssignedUser({
        ...editingUser,
        name: userFormData.name,
        email: userFormData.email,
        role: userFormData.role,
        pin: userFormData.pin
      });
    } else {
      addAssignedUser({
        name: userFormData.name,
        email: userFormData.email || `${userFormData.name.toLowerCase().replace(/\s+/g, '')}@snaxxory.com`,
        role: userFormData.role,
        pin: userFormData.pin,
        avatarColor:
          userFormData.role === 'admin'
            ? 'bg-amber-500'
            : userFormData.role === 'kitchen'
            ? 'bg-emerald-500'
            : userFormData.role === 'rider'
            ? 'bg-teal-600'
            : 'bg-blue-500'
      });
    }

    playTone('success');
    setIsUserModalOpen(false);
    showToast('ইউজার তথ্য সংরক্ষিত হয়েছে');
  };

  const handleGoogleDriveBackup = () => {
    const res = exportToGoogleDrive();
    playTone('success');
    setBackupMsg({
      type: 'success',
      text: `ব্যাকআপ ফাইল (${res.filename}) ডাউনলোড হয়েছে! আপনার Google Drive এ সংরক্ষণ করুন।`
    });
  };

  const handleCopyBackup = () => {
    const jsonStr = getBackupJson();
    navigator.clipboard.writeText(jsonStr);
    setCopied(true);
    playTone('success');
    setBackupMsg({ type: 'success', text: t.copiedSuccess });
    setTimeout(() => {
      setCopied(false);
      setBackupMsg(null);
    }, 4000);
  };

  const handleRestore = () => {
    if (!restoreJsonInput.trim()) {
      setBackupMsg({ type: 'error', text: 'অনুগ্রহ করে ব্যাকআপ JSON কোড পেস্ট করুন!' });
      return;
    }

    const res = restoreFromBackupJson(restoreJsonInput);
    if (res.success) {
      playTone('success');
      setBackupMsg({ type: 'success', text: res.message });
      setRestoreJsonInput('');
    } else {
      playTone('alert');
      setBackupMsg({ type: 'error', text: res.message });
    }
  };

  const handleConfirmSafeReset = (e: React.FormEvent) => {
    e.preventDefault();
    setSafeResetErr('');
    const res = resetOperationalTestData(safeResetText, safeResetPin);
    if (!res.success) {
      setSafeResetErr(res.error || 'রিসেট ব্যর্থ হয়েছে');
      return;
    }
    setIsSafeResetOpen(false);
    setSafeResetText('');
    setSafeResetPin('');
    playTone('success');
    showToast('অপারেশনাল টেস্ট ডাটা রিসেট সম্পন্ন হয়েছে (মেনু ও স্টাফ সুরক্ষিত)');
  };

  const logCategories = useMemo(() => {
    const cats = Array.from(new Set(activityLogs.map(l => l.category || 'POS')));
    return ['ALL', ...cats];
  }, [activityLogs]);

  const filteredLogs = useMemo(() => {
    if (logCategoryFilter === 'ALL') return activityLogs;
    return activityLogs.filter(l => (l.category || 'POS') === logCategoryFilter);
  }, [activityLogs, logCategoryFilter]);

  const handleExportLogsCsv = () => {
    const headers = ['Time', 'User', 'Role', 'Category', 'Action', 'Details'];
    const rows = filteredLogs.map(l => [
      safeCsvCell(new Date(l.timestamp).toLocaleString()),
      safeCsvCell(l.userName),
      safeCsvCell(l.role),
      safeCsvCell(l.category || 'POS'),
      safeCsvCell(l.action),
      safeCsvCell(l.details)
    ]);
    const csv = [headers.map(safeCsvCell).join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `snaxxory-audit-logs.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Activity Log CSV ডাউনলোড হয়েছে');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6 pb-24">
      {/* Section 0: Firebase Auth & Cloud RBAC Sync */}
      <div className="bg-[#181614] border border-[#282320] rounded-2xl p-5 space-y-4 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#26211e]">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className={`w-5 h-5 ${isCloudConnected ? 'text-emerald-400' : 'text-amber-400'}`} />
            <div>
              <h3 className="font-bold text-white text-base">Firebase Auth ও Cloud RBAC Sync</h3>
              <p className="text-xs text-stone-400">
                সার্ভার-সাইড Firestore রুল, স্টাফ পারমিশন এবং লাইভ ক্লাউড সিঙ্ক পরিচালনা করুন।
              </p>
            </div>
          </div>

          <span
            className={`px-3 py-1 rounded-xl text-[11px] font-bold border ${
              isCloudConnected
                ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                : isSignedInNonAnon
                ? 'bg-amber-950/50 border-amber-500/40 text-amber-300'
                : 'bg-stone-900 border-stone-700 text-stone-400'
            }`}
          >
            {isCloudConnected
              ? `Cloud Active (${cloudStaffProfile?.role})`
              : isSignedInNonAnon
              ? 'UID Pending Staff Approval'
              : 'Offline / Local PIN Mode'}
          </span>
        </div>

        {isSignedInNonAnon ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#12100e] border border-[#26211e] p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="space-y-1">
                <p className="text-stone-300">
                  Signed in Email: <strong className="text-white font-mono">{firebaseUser?.email || 'N/A'}</strong>
                </p>
                <div className="flex items-center gap-2 text-stone-400">
                  <span>Firebase UID:</span>
                  <code className="px-2 py-0.5 rounded bg-stone-900 border border-stone-800 text-amber-300 font-mono">
                    {firebaseUser?.uid}
                  </code>
                  <button
                    type="button"
                    onClick={() => {
                      if (firebaseUser?.uid) {
                        navigator.clipboard.writeText(firebaseUser.uid);
                        setUidCopied(true);
                        setTimeout(() => setUidCopied(false), 2500);
                      }
                    }}
                    className="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{uidCopied ? 'Copied' : 'Copy UID'}</span>
                  </button>
                </div>
                {cloudStaffProfile && (
                  <p className="text-emerald-400 font-semibold flex items-center gap-1.5 pt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {cloudStaffProfile.name} • Role: {cloudStaffProfile.role} • Branch: {cloudStaffProfile.branch} • Active:{' '}
                      {cloudStaffProfile.active ? 'Yes' : 'No'}
                    </span>
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={cloudBusy}
                  onClick={handleTestCloud}
                  className="px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-amber-300 font-bold text-xs flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${cloudBusy ? 'animate-spin' : ''}`} />
                  <span>Test Cloud Sync</span>
                </button>
                {isCloudAdmin && (
                  <>
                    <button
                      type="button"
                      disabled={cloudBusy}
                      onClick={handleSeedCatalog}
                      className="px-3.5 py-2 rounded-xl bg-[#ff5722] hover:bg-[#f4511e] text-white font-bold text-xs flex items-center gap-1.5"
                    >
                      <Database className="w-3.5 h-3.5" />
                      <span>Seed Catalog to Cloud</span>
                    </button>
                    <button
                      type="button"
                      disabled={cloudBusy}
                      onClick={handleCloudAdminBackup}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Cloud Backup JSON</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => void signOutCloud()}
                  className="px-3.5 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900 border border-rose-700/50 text-rose-200 font-bold text-xs flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>

            {!cloudStaffProfile && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-950/20 p-4 text-xs space-y-2">
                <p className="font-bold text-amber-300 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>প্রথমবার Cloud Admin অ্যাক্টিভেশন নির্দেশিকা</span>
                </p>
                <p className="text-stone-300">
                  আপনার UID এখনো Firestore <code className="text-amber-300">staff</code> ডকুমেন্টে নেই। Firebase Console থেকে নিচের পাথে ডকুমেন্ট তৈরি করুন:
                </p>
                <code className="block p-2.5 rounded-lg bg-black/50 border border-stone-800 text-emerald-300 font-mono break-all">
                  artifacts/{APP_ID}/private/data/staff/{firebaseUser?.uid}
                </code>
                <p className="text-stone-400 font-mono text-[11px]">
                  Fields: {'{'} uid: &quot;{firebaseUser?.uid}&quot;, name: &quot;Owner&quot;, email: &quot;{firebaseUser?.email || ''}&quot;, role: &quot;admin&quot;, branch: &quot;{settings.activeBranch || 'Rupnagar Mirpur Main'}&quot;, active: true {'}'}
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl bg-[#12100e] border border-[#26211e] p-4 flex flex-col justify-between gap-3">
              <div>
                <p className="font-bold text-white text-sm mb-1">Google অ্যাকাউন্ট দিয়ে স্টাফ লগইন</p>
                <p className="text-stone-400">
                  Admin, Manager, Cashier, Kitchen বা Rider হিসেবে ক্লাউড সিঙ্ক চালু করতে সাইন-ইন করুন।
                </p>
              </div>
              <button
                type="button"
                disabled={cloudBusy}
                onClick={handleGoogleStaffLogin}
                className="w-full py-2.5 rounded-xl bg-white hover:bg-stone-200 text-stone-950 font-black text-xs flex items-center justify-center gap-2"
              >
                <Cloud className="w-4 h-4 text-[#ff5722]" />
                <span>Sign in with Google (Cloud Staff)</span>
              </button>
            </div>

            <form onSubmit={handleEmailStaffLogin} className="rounded-xl bg-[#12100e] border border-[#26211e] p-4 space-y-2.5">
              <p className="font-bold text-white text-sm flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-[#ff7043]" />
                <span>Staff Email &amp; Password Login</span>
              </p>
              <input
                type="email"
                required
                value={staffLoginEmail}
                onChange={e => setStaffLoginEmail(e.target.value)}
                placeholder="Staff Email"
                className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-[#2b2622] text-white font-mono"
              />
              <input
                type="password"
                required
                value={staffLoginPass}
                onChange={e => setStaffLoginPass(e.target.value)}
                placeholder="Password"
                className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-[#2b2622] text-white"
              />
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-[11px] text-amber-400 hover:underline font-semibold"
                >
                  Forgot password?
                </button>
                <button
                  type="submit"
                  disabled={cloudBusy}
                  className="px-4 py-2 rounded-xl bg-[#ff5722] hover:bg-[#f4511e] text-white font-bold text-xs"
                >
                  Login to Cloud
                </button>
              </div>
            </form>
          </div>
        )}

        {(cloudAuthError || cloudActionMsg) && (
          <div
            className={`flex items-center gap-2 text-xs rounded-xl p-3 ${
              cloudActionMsg?.type === 'success'
                ? 'text-emerald-400 bg-emerald-950/40 border border-emerald-800/60'
                : 'text-rose-400 bg-rose-950/40 border border-rose-800/60'
            }`}
          >
            {cloudActionMsg?.type === 'success' ? <Check className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{cloudActionMsg?.text || cloudAuthError}</span>
          </div>
        )}
      </div>

      {/* Section 1: Restaurant & Storefront Personalization */}
      <div className="bg-[#181614] border border-[#282320] rounded-2xl p-5 space-y-4 shadow-md">
        <div className="flex items-center justify-between pb-3 border-b border-[#26211e]">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-[#ff5722]" />
            <div>
              <h3 className="font-bold text-white text-base">
                রেস্তোরাঁ, ব্রাঞ্চ ও স্টোরফ্রন্ট সেটিংস
              </h3>
              <p className="text-xs text-stone-400">
                ডাইন-ইন মেনু, অনলাইন অর্ডার, ডেলিভারি ফি, Bangla QR ও কন্টাক্ট তথ্য কনফিগার করুন।
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="text-stone-300 font-semibold block mb-1">রেস্তোরাঁর নাম:</label>
            <input
              type="text"
              value={restaurantName}
              onChange={e => setRestaurantName(e.target.value)}
              className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2.5 text-white font-bold"
            />
          </div>

          <div>
            <label className="text-stone-300 font-semibold block mb-1">ট্যাগলাইন / সাবটাইটেল:</label>
            <input
              type="text"
              value={restaurantSubtitle}
              onChange={e => setRestaurantSubtitle(e.target.value)}
              className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2.5 text-white"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="text-stone-300 font-semibold block mb-1">স্টোরফ্রন্ট হিরো ট্যাগলাইন:</label>
            <input
              type="text"
              value={tagline}
              onChange={e => setTagline(e.target.value)}
              placeholder="Charcoal-grilled kebabs, wood-fired pizzas..."
              className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2.5 text-white"
            />
          </div>

          <div>
            <label className="text-stone-300 font-semibold block mb-1">মালিক / অ্যাডমিন Gmail:</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={ownerEmail}
                onChange={e => setOwnerEmail(e.target.value)}
                className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl pl-9 pr-3 py-2.5 text-white font-mono"
              />
            </div>
          </div>

          <div>
            <label className="text-stone-300 font-semibold block mb-1">রেস্তোরাঁ ফোন:</label>
            <input
              type="text"
              value={restaurantPhone}
              onChange={e => setRestaurantPhone(e.target.value)}
              className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2.5 text-white"
            />
          </div>

          <div>
            <label className="text-stone-300 font-semibold block mb-1">bKash / Bangla QR নম্বর:</label>
            <input
              type="text"
              value={banglaQrPhone}
              onChange={e => setBanglaQrPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2.5 text-white font-mono"
            />
          </div>

          <div>
            <label className="text-stone-300 font-semibold block mb-1">WhatsApp অর্ডার নম্বর:</label>
            <input
              type="text"
              value={whatsappPhone}
              onChange={e => setWhatsappPhone(e.target.value)}
              placeholder="+8801XXXXXXXXX"
              className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2.5 text-white font-mono"
            />
          </div>

          <div>
            <label className="text-stone-300 font-semibold block mb-1">ইমেইল (Storefront Contact):</label>
            <input
              type="email"
              value={restaurantEmail}
              onChange={e => setRestaurantEmail(e.target.value)}
              className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2.5 text-white"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-stone-300 font-semibold block mb-1">ডেলিভারি ফি (৳):</label>
              <input
                type="number"
                min="0"
                value={deliveryFee}
                onChange={e => setDeliveryFee(e.target.value)}
                className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2.5 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-stone-300 font-semibold block mb-1">VAT (%):</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={taxRatePercent}
                onChange={e => setTaxRatePercent(parseFloat(e.target.value) || 0)}
                className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2.5 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-stone-300 font-semibold block mb-1">VAT/BIN নং:</label>
              <input
                type="text"
                value={vatRegNo}
                onChange={e => setVatRegNo(e.target.value)}
                className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2.5 text-white font-mono"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="text-stone-300 font-semibold block mb-1">ঠিকানা:</label>
            <input
              type="text"
              value={restaurantAddress}
              onChange={e => setRestaurantAddress(e.target.value)}
              className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2.5 text-white"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="text-stone-300 font-semibold block mb-1">শাখাসমূহ (কমা দিয়ে আলাদা লিখুন):</label>
            <input
              type="text"
              value={branchesInput}
              onChange={e => setBranchesInput(e.target.value)}
              placeholder="Rupnagar Mirpur Main, Banani Cloud Kitchen"
              className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2.5 text-white"
            />
          </div>

          <div>
            <label className="text-stone-300 font-semibold block mb-1">Facebook Page URL:</label>
            <input
              type="url"
              value={facebookUrl}
              onChange={e => setFacebookUrl(e.target.value)}
              className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2.5 text-white font-mono"
            />
          </div>

          <div>
            <label className="text-stone-300 font-semibold block mb-1">Google Maps URL:</label>
            <input
              type="url"
              value={mapsUrl}
              onChange={e => setMapsUrl(e.target.value)}
              className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2.5 text-white font-mono"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="text-stone-300 font-semibold block mb-1">
              Google Apps Script Webhook URL (ঐচ্ছিক লাইভ ব্যাকআপ):
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={gasUrl}
                onChange={e => setGasUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="flex-1 bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2.5 text-white font-mono"
              />
              <button
                type="button"
                onClick={handleTestGas}
                className="px-4 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-bold text-amber-300 flex items-center gap-1.5"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Test GAS</span>
              </button>
            </div>
          </div>
        </div>

        {profileSuccessMsg && (
          <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-950/40 border border-emerald-800/60 rounded-xl p-3">
            <Check className="w-4 h-4" />
            <span>{profileSuccessMsg}</span>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            onClick={handleSaveRestaurantProfile}
            className="px-5 py-2.5 bg-[#ff5722] hover:bg-[#f4511e] text-white font-bold rounded-xl text-xs transition-colors shadow-md"
          >
            রেস্তোরাঁর তথ্য সংরক্ষণ করুন
          </button>
        </div>
      </div>

      {/* Section 2: Multi-User Management */}
      <div className="bg-[#181614] border border-[#282320] rounded-2xl p-5 space-y-4 shadow-md">
        <div className="flex items-center justify-between pb-3 border-b border-[#26211e]">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[#ff5722]" />
            <div>
              <h3 className="font-bold text-white text-base">ইউজার অ্যাসাইন ও পারমিশন</h3>
              <p className="text-xs text-stone-400">
                অ্যাডমিন, ম্যানেজার, ক্যাশিয়ার, কিচেন ও রাইডার পিন কোড ম্যানেজ করুন।
              </p>
            </div>
          </div>

          <button
            onClick={handleOpenAddUser}
            className="px-3.5 py-2 bg-[#ff5722] hover:bg-[#f4511e] text-white text-xs font-bold rounded-xl flex items-center gap-1.5"
          >
            <UserPlus className="w-4 h-4" />
            <span>নতুন ইউজার</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {settings.assignedUsers.map(user => {
            const isActive = activeUser.id === user.id;
            return (
              <div
                key={user.id}
                className={`p-3.5 rounded-xl border flex flex-col justify-between transition-all ${
                  isActive ? 'bg-[#221c17] border-[#ff5722]/50 shadow-md' : 'bg-[#12100e] border-[#26211e]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-stone-800 text-amber-300">
                      {user.role}
                    </span>
                    {isActive && <span className="text-[10px] text-emerald-400 font-bold">Active</span>}
                  </div>
                  <h4 className="font-bold text-white text-sm truncate">{user.name}</h4>
                  <p className="text-xs text-stone-400 font-mono truncate">{user.email}</p>
                  <p className="text-[11px] text-stone-500 font-mono mt-1">
                    PIN: <strong className="text-stone-300">{user.pin}</strong>
                  </p>
                </div>

                <div className="flex items-center justify-end gap-1.5 mt-3 pt-2 border-t border-[#26211e]">
                  <button
                    onClick={() => handleOpenEditUser(user)}
                    className="p-1.5 text-stone-400 hover:text-white rounded-lg hover:bg-[#201c19]"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  {settings.assignedUsers.length > 1 && (
                    <button
                      onClick={() => setConfirmDeleteUserId(user.id)}
                      className="p-1.5 text-stone-500 hover:text-red-400 rounded-lg hover:bg-red-950/30"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Cloud Staff Permissions (staff/{uid}) - Cloud Admin Only */}
        {isCloudAdmin && (
          <div className="pt-4 mt-4 border-t border-[#26211e] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-bold text-amber-300 text-sm flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Cloud Staff Permissions (Firestore staff/{'{uid}'})</span>
                </h4>
                <p className="text-[11px] text-stone-400">
                  Firebase Auth UID অনুযায়ী Admin, Manager, Cashier, Kitchen ও Rider রোল অনুমোদন ও নিয়ন্ত্রণ করুন।
                </p>
              </div>
              <span className="text-xs font-mono text-stone-400">{cloudStaffList.length} টি ক্লাউড স্টাফ</span>
            </div>

            <form onSubmit={handleSaveCloudStaff} className="grid sm:grid-cols-6 gap-2 text-xs bg-[#12100e] border border-[#26211e] rounded-xl p-3">
              <input
                type="text"
                required
                value={newCloudUid}
                onChange={e => setNewCloudUid(e.target.value)}
                placeholder="Firebase UID *"
                className="sm:col-span-2 px-3 py-2 rounded-lg bg-stone-900 border border-[#2b2622] text-white font-mono"
              />
              <input
                type="text"
                required
                value={newCloudName}
                onChange={e => setNewCloudName(e.target.value)}
                placeholder="Staff Name *"
                className="px-3 py-2 rounded-lg bg-stone-900 border border-[#2b2622] text-white"
              />
              <input
                type="email"
                required
                value={newCloudEmail}
                onChange={e => setNewCloudEmail(e.target.value)}
                placeholder="Email *"
                className="px-3 py-2 rounded-lg bg-stone-900 border border-[#2b2622] text-white font-mono"
              />
              <select
                value={newCloudRole}
                onChange={e => setNewCloudRole(e.target.value as typeof newCloudRole)}
                className="px-3 py-2 rounded-lg bg-stone-900 border border-[#2b2622] text-white"
              >
                <option value="Admin">Admin</option>
                <option value="Manager">Manager</option>
                <option value="Cashier">Cashier</option>
                <option value="Kitchen">Kitchen</option>
                <option value="Rider">Rider</option>
              </select>
              <button
                type="submit"
                disabled={cloudBusy}
                className="px-3 py-2 rounded-lg bg-[#ff5722] hover:bg-[#f4511e] text-white font-bold"
              >
                Save UID
              </button>
              <div className="sm:col-span-4 flex items-center gap-2">
                <input
                  type="text"
                  value={newCloudBranch}
                  onChange={e => setNewCloudBranch(e.target.value)}
                  placeholder="Branch Name"
                  className="flex-1 px-3 py-1.5 rounded-lg bg-stone-900 border border-[#2b2622] text-white"
                />
              </div>
              <label className="sm:col-span-2 flex items-center gap-2 text-stone-300 font-semibold cursor-pointer px-1">
                <input
                  type="checkbox"
                  checked={newCloudActive}
                  onChange={e => setNewCloudActive(e.target.checked)}
                  className="accent-[#ff5722]"
                />
                <span>Active Staff Account</span>
              </label>
            </form>

            {cloudStaffList.length > 0 && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                {cloudStaffList.map(st => (
                  <div key={st.uid} className="rounded-xl border border-[#26211e] bg-[#12100e] p-3 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-stone-800 text-amber-300 font-bold text-[10px] uppercase">
                          {st.role}
                        </span>
                        <span className={`text-[10px] font-bold ${st.active ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {st.active ? 'Active' : 'Disabled'}
                        </span>
                      </div>
                      <p className="font-bold text-white truncate mt-1">{st.name}</p>
                      <p className="text-[11px] text-stone-400 font-mono truncate">{st.email}</p>
                      <p className="text-[10px] text-stone-500 font-mono truncate">UID: {st.uid}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setNewCloudUid(st.uid);
                          setNewCloudName(st.name);
                          setNewCloudEmail(st.email);
                          const capRole = (st.role.charAt(0).toUpperCase() + st.role.slice(1).toLowerCase()) as typeof newCloudRole;
                          setNewCloudRole(['Admin', 'Manager', 'Cashier', 'Kitchen', 'Rider'].includes(capRole) ? capRole : 'Cashier');
                          setNewCloudBranch(st.branch || '');
                          setNewCloudActive(st.active);
                        }}
                        className="p-1.5 text-stone-400 hover:text-white rounded-lg hover:bg-stone-800"
                        title="Edit Cloud Staff"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {st.uid !== firebaseUser?.uid && (
                        <button
                          type="button"
                          onClick={() => void deleteCloudStaffMember(st.uid)}
                          className="p-1.5 text-stone-500 hover:text-rose-400 rounded-lg hover:bg-rose-950/30"
                          title="Remove Cloud Staff"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Section 3: Activity Audit Log with Category Filter & CSV Export */}
      <div className="bg-[#181614] border border-[#282320] rounded-2xl p-5 space-y-4 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#26211e]">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-white text-base">সিস্টেম অডিট লগ ({filteredLogs.length})</h3>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={logCategoryFilter}
              onChange={e => setLogCategoryFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[#12100e] border border-[#2b2622] text-xs text-white"
            >
              {logCategories.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <button
              onClick={handleExportLogsCsv}
              className="px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-bold text-emerald-300 flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        <div className="max-h-60 overflow-y-auto space-y-1.5 font-mono text-xs">
          {filteredLogs.slice(0, 40).map(log => (
            <div key={log.id} className="py-1.5 border-b border-[#221e1a] last:border-0 flex items-start justify-between gap-3">
              <div>
                <span className="text-[#ff7043] font-bold">[{log.category || 'POS'}]</span>{' '}
                <span className="text-amber-300 font-bold">{log.action}:</span>{' '}
                <span className="text-stone-300">{log.details}</span>
              </div>
              <span className="text-[10px] text-stone-500 shrink-0">
                {new Date(log.timestamp).toLocaleTimeString()}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Section 4: Backup, PWA & Safe Operational Reset */}
      <div className="bg-[#181614] border border-[#282320] rounded-2xl p-5 space-y-4 shadow-md">
        <div className="flex items-center gap-2.5 pb-3 border-b border-[#26211e]">
          <Cloud className="w-5 h-5 text-[#ff5722]" />
          <h3 className="font-bold text-white text-base">ক্লাউড ব্যাকআপ, রিস্টোর ও রিসেট</h3>
        </div>

        <div className="bg-[#12100e] border border-[#26211e] rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Smartphone className="w-5 h-5 text-[#ff5722]" />
            <div>
              <span className="font-bold text-white text-sm block">PWA / মোবাইল অ্যাপ ইন্সটল ও JSON ব্যাকআপ</span>
              <span className="text-xs text-stone-400">এক ক্লিকে ফুল সিস্টেম ব্যাকআপ ডাউনলোড করুন।</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <PWAInstallButton />
            <button
              onClick={handleGoogleDriveBackup}
              className="px-4 py-2 bg-[#ff5722] hover:bg-[#f4511e] text-white font-bold rounded-xl text-xs flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>JSON Backup</span>
            </button>
            <button
              onClick={handleCopyBackup}
              className="px-3.5 py-2 bg-[#201c19] hover:bg-[#2c2622] text-stone-200 border border-[#2d2824] rounded-xl text-xs font-semibold flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5 text-amber-500" />
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <textarea
            rows={3}
            value={restoreJsonInput}
            onChange={e => setRestoreJsonInput(e.target.value)}
            placeholder="এখানে ব্যাকআপ JSON কোড পেস্ট করে রিস্টোর করুন..."
            className="w-full bg-[#12100e] border border-[#2c2622] rounded-xl p-3 font-mono text-xs text-stone-200"
          />
          <div className="flex justify-end">
            <button
              onClick={handleRestore}
              disabled={!restoreJsonInput.trim()}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold text-xs rounded-xl flex items-center gap-1.5"
            >
              <Upload className="w-4 h-4" />
              <span>রিস্টোর করুন</span>
            </button>
          </div>
        </div>

        {backupMsg && (
          <div
            className={`flex items-center gap-2 text-xs rounded-xl p-3 ${
              backupMsg.type === 'success'
                ? 'text-emerald-400 bg-emerald-950/40 border border-emerald-800/60'
                : 'text-red-400 bg-red-950/40 border border-red-800/60'
            }`}
          >
            {backupMsg.type === 'success' ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{backupMsg.text}</span>
          </div>
        )}

        {/* Safe Operational Reset + Factory Reset */}
        <div className="pt-4 border-t border-[#26211e] grid sm:grid-cols-2 gap-4">
          <div className="rounded-xl border border-amber-500/30 bg-amber-950/15 p-4 flex items-center justify-between gap-3">
            <div>
              <span className="font-bold text-xs text-amber-300 block">Safe Operational Data Reset</span>
              <span className="text-[11px] text-stone-400">
                শুধু টেস্ট অর্ডার, খরচ, বকেয়া ও ক্যাশ হিসাব মুছবে — মেনু, স্টাফ, কুপন ও লগ সুরক্ষিত থাকবে।
              </span>
            </div>
            <button
              onClick={() => setIsSafeResetOpen(true)}
              className="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-black shrink-0"
            >
              Test Reset
            </button>
          </div>

          <div className="rounded-xl border border-rose-500/30 bg-rose-950/15 p-4 flex items-center justify-between gap-3">
            <div>
              <span className="font-bold text-xs text-rose-400 block">পূর্ণ ফ্যাক্টরি রিসেট (Factory Reset)</span>
              <span className="text-[11px] text-stone-400">
                সমস্ত কাস্টমাইজেশন মুছে প্রথম অবস্থায় ফিরিয়ে নেবে।
              </span>
            </div>
            <button
              onClick={() => setIsFactoryConfirmOpen(true)}
              className="px-3 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900 text-rose-300 border border-rose-700/60 text-xs font-bold shrink-0 flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Factory</span>
            </button>
          </div>
        </div>
      </div>

      {/* User Add/Edit Modal */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#181614] border border-[#2c2622] rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <h3 className="font-bold text-white text-base">
              {editingUser ? 'ইউজার তথ্য সম্পাদনা' : 'নতুন ইউজার যোগ করুন'}
            </h3>
            <div className="space-y-3 text-xs">
              <input
                type="text"
                value={userFormData.name}
                onChange={e => setUserFormData({ ...userFormData, name: e.target.value })}
                placeholder="নাম *"
                className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-white"
              />
              <input
                type="email"
                value={userFormData.email}
                onChange={e => setUserFormData({ ...userFormData, email: e.target.value })}
                placeholder="Email"
                className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-white font-mono"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={userFormData.role}
                  onChange={e => setUserFormData({ ...userFormData, role: e.target.value as UserRole })}
                  className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-white"
                >
                  <option value="admin">Admin</option>
                  <option value="manager">Manager</option>
                  <option value="cashier">Cashier</option>
                  <option value="kitchen">Kitchen Chef</option>
                  <option value="waiter">Waiter</option>
                  <option value="rider">Rider</option>
                </select>
                <input
                  type="password"
                  maxLength={8}
                  value={userFormData.pin}
                  onChange={e => setUserFormData({ ...userFormData, pin: e.target.value })}
                  placeholder="PIN"
                  className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setIsUserModalOpen(false)} className="px-4 py-2 text-xs text-stone-400">
                বাতিল
              </button>
              <button onClick={handleSaveUser} className="px-5 py-2 bg-[#ff5722] text-white font-bold rounded-xl text-xs">
                সংরক্ষণ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Safe Operational Reset Modal */}
      {isSafeResetOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmSafeReset}
            className="bg-[#181614] border border-amber-500/40 rounded-2xl w-full max-w-md p-6 space-y-4 text-xs"
          >
            <h3 className="font-black text-amber-300 text-base flex items-center gap-2">
              <ShieldAlert className="w-5 h-5" />
              <span>Safe Operational Data Reset</span>
            </h3>
            <p className="text-stone-400">
              সব টেস্ট অর্ডার, খরচ, রাইডার হ্যান্ডওভার ও বকেয়া মুছে যাবে। নিশ্চিত করতে নিচে{' '}
              <strong className="text-white font-mono">RESET POS DATA</strong> এবং আপনার Admin PIN লিখুন।
            </p>
            <input
              type="text"
              required
              value={safeResetText}
              onChange={e => setSafeResetText(e.target.value)}
              placeholder="RESET POS DATA"
              className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2.5 text-white font-mono"
            />
            <input
              type="password"
              required
              value={safeResetPin}
              onChange={e => setSafeResetPin(e.target.value)}
              placeholder="Admin PIN"
              className="w-full bg-[#12100e] border border-[#2b2622] rounded-xl px-3 py-2.5 text-white font-mono"
            />
            {safeResetErr && <p className="text-rose-400 font-bold">{safeResetErr}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setIsSafeResetOpen(false)} className="px-4 py-2 rounded-xl bg-stone-800 text-stone-300">
                বাতিল
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-black">
                নিশ্চিত রিসেট
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Delete User Modal */}
      {confirmDeleteUserId && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="bg-[#181614] border border-stone-800 rounded-2xl max-w-sm w-full p-5 space-y-4 text-xs">
            <h3 className="text-sm font-black text-white">ইউজার মুছে ফেলবেন?</h3>
            <p className="text-stone-400">এই ইউজার আর এই পিন দিয়ে লগইন করতে পারবেন না।</p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setConfirmDeleteUserId(null)} className="px-4 py-2 rounded-xl bg-stone-800 text-stone-300">
                বাতিল
              </button>
              <button
                onClick={() => {
                  deleteAssignedUser(confirmDeleteUserId);
                  setConfirmDeleteUserId(null);
                  showToast('ইউজার মুছে ফেলা হয়েছে');
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold"
              >
                মুছুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Factory Reset Modal */}
      {isFactoryConfirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="bg-[#181614] border border-rose-500/40 rounded-2xl max-w-sm w-full p-5 space-y-4 text-xs">
            <h3 className="text-sm font-black text-rose-400">ফ্যাক্টরি রিসেট নিশ্চিত করুন</h3>
            <p className="text-stone-400">{t.resetWarning}</p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setIsFactoryConfirmOpen(false)} className="px-4 py-2 rounded-xl bg-stone-800 text-stone-300">
                বাতিল
              </button>
              <button
                onClick={() => {
                  resetToFactoryDefaults();
                  setIsFactoryConfirmOpen(false);
                  showToast('সিস্টেম ডিফল্ট অবস্থায় রিসেট হয়েছে');
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold"
              >
                সব রিসেট করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
