import React, { useMemo, useState } from 'react';
import {
  ShoppingBasket,
  Users,
  Tag,
  IdCard,
  Bike,
  Plus,
  Trash2,
  Printer,
  Search,
  Upload,
  CheckCircle2,
  X,
  CalendarCheck2,
  Calculator,
  UserPlus,
  Banknote,
  Clock
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AttendanceStatus, EmployeeRecord, SalaryPayrollRecord, UserRole } from '../types';
import { formatCurrency, getTodayStr } from '../utils/calculations';

type SubModule = 'purchases' | 'customers' | 'coupons' | 'employees' | 'hr' | 'riders';

export const BusinessModulesView: React.FC<{ initialModule?: SubModule }> = ({ initialModule = 'purchases' }) => {
  const {
    purchases,
    customers,
    coupons,
    employees,
    attendanceRecords,
    payrollRecords,
    riders,
    orders,
    handovers,
    settings,
    addPurchase,
    addCoupon,
    toggleCouponStatus,
    addEmployee,
    toggleEmployeeActive,
    markStaffAttendance,
    markAllStaffPresent,
    recordSalaryPayment,
    importAssignedUsersToHr,
    addRider,
    deleteRider,
    showToast
  } = useApp();

  const [activeSub, setActiveSub] = useState<SubModule>(initialModule);

  // Purchase state
  const [purDate, setPurDate] = useState(getTodayStr());
  const [purItem, setPurItem] = useState('');
  const [purQty, setPurQty] = useState('1');
  const [purUnit, setPurUnit] = useState('kg');
  const [purPrice, setPurPrice] = useState('');
  const [purSupplier, setPurSupplier] = useState('');
  const [purStatus, setPurStatus] = useState<'Paid' | 'Due' | 'Partial'>('Paid');
  const [purInvoice, setPurInvoice] = useState('');
  const [purNote, setPurNote] = useState('');

  // Customer search
  const [custSearch, setCustSearch] = useState('');

  // Coupon state
  const [cpCode, setCpCode] = useState('');
  const [cpType, setCpType] = useState<'percent' | 'flat'>('percent');
  const [cpValue, setCpValue] = useState('10');
  const [cpMin, setCpMin] = useState('150');
  const [cpFrom, setCpFrom] = useState(getTodayStr());
  const [cpUntil, setCpUntil] = useState('2028-12-31');

  // Employee state
  const [empName, setEmpName] = useState('');
  const [empEmail, setEmpEmail] = useState('');
  const [empPhone, setEmpPhone] = useState('');
  const [empDesig, setEmpDesig] = useState('Grill Chef');
  const [empDept, setEmpDept] = useState('Kitchen');
  const [empRole, setEmpRole] = useState<UserRole>('kitchen');
  const [empNid, setEmpNid] = useState('');
  const [empDob, setEmpDob] = useState('1998-01-01');
  const [empJoin, setEmpJoin] = useState(getTodayStr());
  const [empSalary, setEmpSalary] = useState('15000');
  const [empBranch, setEmpBranch] = useState(settings.activeBranch || 'Rupnagar Mirpur Main');
  const [empEmergency, setEmpEmergency] = useState('');
  const [empBlood, setEmpBlood] = useState('O+');
  const [empPin, setEmpPin] = useState('5555');
  const [empPhoto, setEmpPhoto] = useState<string>('');
  const [idCardEmp, setIdCardEmp] = useState<EmployeeRecord | null>(null);

  // Rider add state
  const [riderName, setRiderName] = useState('');
  const [riderPhone, setRiderPhone] = useState('');
  const [riderPin, setRiderPin] = useState('6666');
  const [riderVehicle, setRiderVehicle] = useState('Motorbike');

  // HR Attendance & Payroll state
  const [attendanceDate, setAttendanceDate] = useState(getTodayStr());
  const [payrollMonth, setPayrollMonth] = useState(getTodayStr().slice(0, 7));
  const [workingDaysOverride, setWorkingDaysOverride] = useState<string>('');
  const [recordSalaryAsExpense, setRecordSalaryAsExpense] = useState(true);
  const [payrollAdjustments, setPayrollAdjustments] = useState<
    Record<string, { bonus: string; deduction: string; method: 'Cash' | 'bKash' | 'Nagad' | 'Bank' }>
  >({});
  const [payslipRecord, setPayslipRecord] = useState<SalaryPayrollRecord | null>(null);

  const handleAddPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!purItem.trim() || Number(purPrice) <= 0) return;
    addPurchase({
      date: purDate,
      item: purItem.trim(),
      qty: Number(purQty) || 1,
      unit: purUnit,
      unitPrice: Number(purPrice) || 0,
      supplier: purSupplier.trim() || 'Local Bazar',
      status: purStatus,
      invoice: purInvoice.trim() || `INV-${Date.now().toString().slice(-4)}`,
      note: purNote.trim()
    });
    setPurItem('');
    setPurPrice('');
    setPurInvoice('');
    setPurNote('');
    showToast('দৈনিক বাজার / পারচেজ সংরক্ষিত হয়েছে');
  };

  const handleAddCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addCoupon({
      code: cpCode,
      type: cpType,
      value: Number(cpValue) || 0,
      minimum: Number(cpMin) || 0,
      from: cpFrom,
      until: cpUntil,
      status: 'Active'
    });
    if (!res.success) {
      showToast(res.error || 'কুপন সেভ হয়নি');
      return;
    }
    setCpCode('');
    showToast('নতুন প্রোমো কুপন যোগ করা হয়েছে');
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxSide = 280;
        const scale = Math.min(maxSide / img.width, maxSide / img.height, 1);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        setEmpPhoto(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleAddEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!empName.trim() || !empPhone.trim()) return;
    const created = addEmployee({
      name: empName.trim(),
      email: empEmail.trim() || `${empName.toLowerCase().replace(/\s+/g, '')}@snaxxory.com`,
      phone: empPhone.trim(),
      designation: empDesig.trim(),
      department: empDept.trim(),
      role: empRole,
      nidNumber: empNid.trim() || 'N/A',
      dob: empDob,
      joiningDate: empJoin,
      salary: Number(empSalary) || 0,
      branch: empBranch,
      emergencyContact: empEmergency.trim() || empPhone.trim(),
      bloodGroup: empBlood,
      photoDataUrl: empPhoto || undefined,
      pin: empPin.trim() || '5555'
    });
    setEmpName('');
    setEmpEmail('');
    setEmpPhone('');
    setEmpNid('');
    setEmpEmergency('');
    setEmpPhoto('');
    setIdCardEmp(created);
    showToast(`${created.name} (${created.employeeId}) যুক্ত ও আইডি কার্ড প্রস্তুত!`);
  };

  const handleAddRider = (e: React.FormEvent) => {
    e.preventDefault();
    if (!riderName.trim() || !riderPhone.trim()) return;
    addRider({
      name: riderName.trim(),
      phone: riderPhone.trim(),
      pin: riderPin.trim() || '3333',
      vehicle: riderVehicle.trim() || 'Bike',
      branchName: settings.activeBranch,
      active: true
    });
    setRiderName('');
    setRiderPhone('');
    showToast('নতুন রাইডার যুক্ত হয়েছে');
  };

  const handlePrintIdCard = () => {
    document.body.dataset.printMode = 'idcard';
    setTimeout(() => {
      window.print();
      setTimeout(() => {
        delete document.body.dataset.printMode;
      }, 600);
    }, 100);
  };

  const filteredCustomers = useMemo(() => {
    const q = custSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      c =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q)
    );
  }, [customers, custSearch]);

  const totalPurchaseAmount = purchases.reduce((sum, p) => sum + p.total, 0);

  // HR Computed Values
  const activeEmployees = useMemo(() => employees.filter(e => e.active), [employees]);

  const defaultDaysInPayrollMonth = useMemo(() => {
    const [yr, mo] = payrollMonth.split('-').map(Number);
    if (!yr || !mo) return 30;
    return new Date(yr, mo, 0).getDate();
  }, [payrollMonth]);

  const effectiveWorkingDays = Math.max(
    1,
    Number(workingDaysOverride) > 0 ? Number(workingDaysOverride) : defaultDaysInPayrollMonth
  );

  const dayAttendanceMap = useMemo(() => {
    const map = new Map<string, (typeof attendanceRecords)[number]>();
    attendanceRecords
      .filter(a => a.date === attendanceDate)
      .forEach(a => map.set(a.employeeId, a));
    return map;
  }, [attendanceRecords, attendanceDate]);

  const dayAttendanceSummary = useMemo(() => {
    const counts = { present: 0, late: 0, half_day: 0, leave: 0, absent: 0, unmarked: 0 };
    activeEmployees.forEach(emp => {
      const rec = dayAttendanceMap.get(emp.id);
      if (!rec) counts.unmarked += 1;
      else counts[rec.status] += 1;
    });
    return counts;
  }, [activeEmployees, dayAttendanceMap]);

  const monthlyPayrollRows = useMemo(() => {
    return activeEmployees.map(emp => {
      const monthRecs = attendanceRecords.filter(
        a => a.employeeId === emp.id && a.month === payrollMonth
      );
      let presentDays = 0;
      let lateDays = 0;
      let halfDays = 0;
      let leaveDays = 0;
      let absentDays = 0;
      let overtimeHours = 0;

      monthRecs.forEach(r => {
        if (r.status === 'present') presentDays += 1;
        else if (r.status === 'late') lateDays += 1;
        else if (r.status === 'half_day') halfDays += 1;
        else if (r.status === 'leave') leaveDays += 1;
        else if (r.status === 'absent') absentDays += 1;
        overtimeHours += Number(r.overtimeHours || 0);
      });

      const baseSalary = Number(emp.salary || 0);
      const dailyRate = baseSalary / effectiveWorkingDays;
      const hourlyOtRate = dailyRate / 8;
      const absenceDeduction = Math.round((absentDays + halfDays * 0.5) * dailyRate);
      const overtimePay = Math.round(overtimeHours * hourlyOtRate);

      const existingPaid = payrollRecords.find(
        p => p.employeeId === emp.id && p.month === payrollMonth && p.status === 'Paid'
      );

      const adj = payrollAdjustments[emp.id] || { bonus: '0', deduction: '0', method: 'Cash' as const };
      const bonus = Math.max(0, Number(adj.bonus || 0));
      const advanceOrDeduction = Math.max(0, Number(adj.deduction || 0));
      const netPayable = Math.max(
        0,
        Math.round(baseSalary - absenceDeduction + overtimePay + bonus - advanceOrDeduction)
      );

      return {
        emp,
        existingPaid,
        adj,
        draft: {
          id: `${payrollMonth}_${emp.id}`,
          month: payrollMonth,
          employeeId: emp.id,
          employeeCode: emp.employeeId,
          employeeName: emp.name,
          designation: emp.designation,
          branch: emp.branch || settings.activeBranch || 'Rupnagar Mirpur Main',
          baseSalary,
          workingDaysInMonth: effectiveWorkingDays,
          presentDays,
          lateDays,
          halfDays,
          leaveDays,
          absentDays,
          overtimeHours,
          overtimePay,
          bonus,
          advanceOrDeduction,
          absenceDeduction,
          netPayable,
          status: existingPaid ? ('Paid' as const) : ('Pending' as const),
          paymentMethod: adj.method
        } satisfies SalaryPayrollRecord
      };
    });
  }, [
    activeEmployees,
    attendanceRecords,
    payrollMonth,
    effectiveWorkingDays,
    payrollRecords,
    payrollAdjustments,
    settings.activeBranch
  ]);

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-stone-800 bg-[#161412] p-2">
        {([
          { id: 'purchases', label: 'দৈনিক বাজার / Purchase', icon: ShoppingBasket },
          { id: 'customers', label: 'কাস্টমার CRM', icon: Users },
          { id: 'coupons', label: 'কুপন ও অফার', icon: Tag },
          { id: 'employees', label: 'স্টাফ ও ID কার্ড', icon: IdCard },
          { id: 'hr', label: 'হাজিরা ও বেতন (HR)', icon: CalendarCheck2 },
          { id: 'riders', label: 'রাইডার ও COD ক্যাশ', icon: Bike }
        ] as const).map(tab => {
          const Icon = tab.icon;
          const active = activeSub === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSub(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                active ? 'bg-[#ff7043] text-white' : 'text-stone-300 hover:bg-stone-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. PURCHASES */}
      {activeSub === 'purchases' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={handleAddPurchase} className="lg:col-span-4 rounded-2xl border border-stone-800 bg-[#161412] p-5 space-y-3 text-xs">
            <h2 className="text-base font-black text-white">নতুন বাজার / পারচেজ এন্ট্রি</h2>
            <input type="date" value={purDate} onChange={e => setPurDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
            <input type="text" required value={purItem} onChange={e => setPurItem(e.target.value)} placeholder="পণ্য / কাঁচামালের নাম *" className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
            <div className="grid grid-cols-3 gap-2">
              <input type="number" step="0.1" min="0.1" required value={purQty} onChange={e => setPurQty(e.target.value)} placeholder="পরিমাণ" className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
              <input type="text" value={purUnit} onChange={e => setPurUnit(e.target.value)} placeholder="kg/pcs" className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
              <input type="number" min="1" required value={purPrice} onChange={e => setPurPrice(e.target.value)} placeholder="দর (৳)" className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
            </div>
            <input type="text" value={purSupplier} onChange={e => setPurSupplier(e.target.value)} placeholder="সরবরাহকারী / দোকান" className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
            <div className="grid grid-cols-2 gap-2">
              <select value={purStatus} onChange={e => setPurStatus(e.target.value as 'Paid' | 'Due' | 'Partial')} className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white">
                <option value="Paid">Paid (নগদ)</option>
                <option value="Due">Due (বাকি)</option>
                <option value="Partial">Partial</option>
              </select>
              <input type="text" value={purInvoice} onChange={e => setPurInvoice(e.target.value)} placeholder="ভাউচার নং" className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
            </div>
            <input type="text" value={purNote} onChange={e => setPurNote(e.target.value)} placeholder="মন্তব্য (ঐচ্ছিক)" className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#ff7043] hover:bg-[#ff5722] text-white font-black flex items-center justify-center gap-1.5">
              <Plus className="w-4 h-4" />
              <span>পারচেজ সেভ করুন</span>
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl border border-stone-800 bg-[#161412] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white">বাজার ও সরবরাহকারী লেজার</h3>
              <span className="text-sm font-black font-mono text-amber-400">
                মোট: {formatCurrency(totalPurchaseAmount, settings.currencySymbol)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-stone-900 text-stone-400 uppercase">
                  <tr>
                    <th className="px-3 py-2">তারিখ</th>
                    <th className="px-3 py-2">পণ্য</th>
                    <th className="px-3 py-2">পরিমাণ</th>
                    <th className="px-3 py-2">সাপ্লায়ার</th>
                    <th className="px-3 py-2">স্ট্যাটাস</th>
                    <th className="px-3 py-2 text-right">মোট</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-800">
                  {purchases.length === 0 ? (
                    <tr><td colSpan={6} className="text-center py-8 text-stone-500">কোনো পারচেজ রেকর্ড নেই।</td></tr>
                  ) : (
                    purchases.map(p => (
                      <tr key={p.id}>
                        <td className="px-3 py-2.5 font-mono text-stone-400">{p.date}</td>
                        <td className="px-3 py-2.5 font-bold text-white">{p.item}</td>
                        <td className="px-3 py-2.5">{p.qty} {p.unit}</td>
                        <td className="px-3 py-2.5 text-stone-300">{p.supplier}</td>
                        <td className="px-3 py-2.5">
                          <span className={`px-2 py-0.5 rounded font-bold ${p.status === 'Paid' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'}`}>
                            {p.status}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold text-amber-400">
                          {formatCurrency(p.total, settings.currencySymbol)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. CUSTOMERS CRM */}
      {activeSub === 'customers' && (
        <div className="rounded-2xl border border-stone-800 bg-[#161412] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-black text-white">কাস্টমার ডাটাবেস ({customers.length})</h2>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={custSearch}
                onChange={e => setCustSearch(e.target.value)}
                placeholder="নাম বা ফোন দিয়ে খুঁজুন..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-xs text-white"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-stone-900 text-stone-400 uppercase">
                <tr>
                  <th className="px-3 py-2.5">কাস্টমারের নাম</th>
                  <th className="px-3 py-2.5">মোবাইল</th>
                  <th className="px-3 py-2.5">অর্ডার সংখ্যা</th>
                  <th className="px-3 py-2.5">সর্বশেষ অর্ডার</th>
                  <th className="px-3 py-2.5 text-right">মোট ব্যয়</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800">
                {filteredCustomers.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-8 text-stone-500">এখনো কোনো কাস্টমার সংরক্ষিত হয়নি।</td></tr>
                ) : (
                  filteredCustomers.map(c => (
                    <tr key={c.id}>
                      <td className="px-3 py-2.5 font-bold text-white">{c.name}</td>
                      <td className="px-3 py-2.5 font-mono text-stone-300">{c.phone}</td>
                      <td className="px-3 py-2.5 font-mono">{c.orderCount}</td>
                      <td className="px-3 py-2.5 text-stone-400">
                        {c.lastOrderAt ? new Date(c.lastOrderAt).toLocaleDateString() : '-'}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-400">
                        {formatCurrency(c.totalSpent, settings.currencySymbol)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. COUPONS */}
      {activeSub === 'coupons' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={handleAddCoupon} className="lg:col-span-4 rounded-2xl border border-stone-800 bg-[#161412] p-5 space-y-3 text-xs">
            <h2 className="text-base font-black text-white">নতুন প্রোমো কোড তৈরি</h2>
            <input type="text" required value={cpCode} onChange={e => setCpCode(e.target.value)} placeholder="কুপন কোড (যেমন EID20) *" className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white uppercase font-mono" />
            <div className="grid grid-cols-2 gap-2">
              <select value={cpType} onChange={e => setCpType(e.target.value as 'percent' | 'flat')} className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white">
                <option value="percent">Percent (%)</option>
                <option value="flat">Flat (৳)</option>
              </select>
              <input type="number" min="1" required value={cpValue} onChange={e => setCpValue(e.target.value)} placeholder="মান" className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white font-mono" />
            </div>
            <input type="number" min="0" value={cpMin} onChange={e => setCpMin(e.target.value)} placeholder="সর্বনিম্ন অর্ডার (৳)" className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white font-mono" />
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={cpFrom} onChange={e => setCpFrom(e.target.value)} className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
              <input type="date" value={cpUntil} onChange={e => setCpUntil(e.target.value)} className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#ff7043] hover:bg-[#ff5722] text-white font-black">
              কুপন সেভ করুন
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl border border-stone-800 bg-[#161412] p-5 space-y-3">
            <h3 className="text-base font-black text-white">সক্রিয় ও নিষ্ক্রিয় অফার ({coupons.length})</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              {coupons.map(c => (
                <div key={c.id} className="rounded-xl border border-stone-800 bg-stone-900/60 p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-mono font-black text-base text-amber-400">{c.code}</p>
                    <p className="text-xs text-stone-300">
                      {c.type === 'percent' ? `${c.value}% ছাড়` : `৳${c.value} ফ্ল্যাট ছাড়`} • Min ৳{c.minimum}
                    </p>
                    <p className="text-[11px] text-stone-500">{c.from} → {c.until}</p>
                  </div>
                  <button
                    onClick={() => toggleCouponStatus(c.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                      c.status === 'Active'
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        : 'bg-stone-800 text-stone-400'
                    }`}
                  >
                    {c.status}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. EMPLOYEES & PRINTABLE ID CARDS */}
      {activeSub === 'employees' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={handleAddEmployee} className="lg:col-span-5 rounded-2xl border border-stone-800 bg-[#161412] p-5 space-y-3 text-xs">
            <h2 className="text-base font-black text-white">স্টাফ নিবন্ধন ও ID কার্ড তৈরি</h2>
            <div className="grid grid-cols-2 gap-2">
              <input type="text" required value={empName} onChange={e => setEmpName(e.target.value)} placeholder="পূর্ণ নাম *" className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
              <input type="tel" required value={empPhone} onChange={e => setEmpPhone(e.target.value)} placeholder="মোবাইল *" className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="email" value={empEmail} onChange={e => setEmpEmail(e.target.value)} placeholder="ইমেইল" className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
              <input type="text" value={empNid} onChange={e => setEmpNid(e.target.value)} placeholder="NID নম্বর" className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input type="text" value={empDesig} onChange={e => setEmpDesig(e.target.value)} placeholder="পদবি" className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
              <input type="text" value={empDept} onChange={e => setEmpDept(e.target.value)} placeholder="বিভাগ" className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
              <select value={empRole} onChange={e => setEmpRole(e.target.value as UserRole)} className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white">
                <option value="cashier">Cashier</option>
                <option value="kitchen">Kitchen</option>
                <option value="waiter">Waiter</option>
                <option value="manager">Manager</option>
                <option value="rider">Rider</option>
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input type="number" value={empSalary} onChange={e => setEmpSalary(e.target.value)} placeholder="বেতন (৳)" className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
              <input type="text" value={empBlood} onChange={e => setEmpBlood(e.target.value)} placeholder="রক্তের গ্রুপ" className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
              <input type="text" value={empPin} onChange={e => setEmpPin(e.target.value)} placeholder="POS পিন" className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white font-mono" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={empDob} onChange={e => setEmpDob(e.target.value)} className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
              <input type="date" value={empJoin} onChange={e => setEmpJoin(e.target.value)} className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="text" value={empBranch} onChange={e => setEmpBranch(e.target.value)} placeholder="শাখা" className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
              <input type="text" value={empEmergency} onChange={e => setEmpEmergency(e.target.value)} placeholder="জরুরি যোগাযোগ" className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
            </div>

            <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed border-stone-700 bg-stone-900/50 cursor-pointer hover:border-[#ff7043]">
              <Upload className="w-4 h-4 text-[#ff7043]" />
              <span className="text-stone-300">{empPhoto ? 'ছবি সংযুক্ত হয়েছে' : 'স্টাফ ছবি আপলোড (JPG/PNG)'}</span>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>

            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#ff7043] hover:bg-[#ff5722] text-white font-black">
              স্টাফ সেভ ও ID কার্ড প্রিভিউ করুন
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-stone-800 bg-[#161412] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-black text-white">কর্মরত স্টাফ তালিকা ({employees.length})</h3>
              <button
                type="button"
                onClick={() => setActiveSub('hr')}
                className="px-3 py-1.5 rounded-xl bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-600/30"
              >
                <CalendarCheck2 className="w-3.5 h-3.5" />
                <span>হাজিরা ও বেতন হিসাব →</span>
              </button>
            </div>
            <div className="space-y-2.5 max-h-[460px] overflow-y-auto">
              {employees.length === 0 ? (
                <p className="text-xs text-stone-500 py-8 text-center">বাম পাশের ফর্ম থেকে প্রথম কর্মীর ID কার্ড তৈরি করুন।</p>
              ) : (
                employees.map(emp => (
                  <div key={emp.id} className="rounded-xl border border-stone-800 bg-stone-900/60 p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {emp.photoDataUrl ? (
                        <img src={emp.photoDataUrl} alt={emp.name} className="w-11 h-11 rounded-xl object-cover border border-stone-700" />
                      ) : (
                        <div className="w-11 h-11 rounded-xl bg-[#ff7043]/20 text-[#ff8a65] font-black flex items-center justify-center">
                          {emp.name.charAt(0)}
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-bold text-white">{emp.name}</p>
                        <p className="text-[11px] text-stone-400">
                          {emp.employeeId} • {emp.designation} ({emp.department}) • বেতন: <strong className="text-amber-300 font-mono">{formatCurrency(emp.salary, settings.currencySymbol)}</strong>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setIdCardEmp(emp)}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-black flex items-center gap-1"
                      >
                        <IdCard className="w-3.5 h-3.5" />
                        <span>ID Card</span>
                      </button>
                      <button
                        onClick={() => toggleEmployeeActive(emp.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                          emp.active ? 'bg-emerald-500/15 text-emerald-400' : 'bg-stone-800 text-stone-500'
                        }`}
                      >
                        {emp.active ? 'Active' : 'Off'}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4B. HR STAFF ATTENDANCE & MONTHLY SALARY CALCULATOR */}
      {activeSub === 'hr' && (
        <div className="space-y-6">
          {activeEmployees.length === 0 ? (
            <div className="rounded-2xl border border-stone-800 bg-[#161412] p-8 text-center space-y-4">
              <CalendarCheck2 className="w-10 h-10 text-amber-400 mx-auto" />
              <div>
                <h2 className="text-lg font-black text-white">HR তালিকায় এখনো কোনো সক্রিয় স্টাফ যোগ করা হয়নি</h2>
                <p className="text-xs text-stone-400 mt-1">
                  হাজিরা ও মাসিক বেতন হিসাব করতে POS টার্মিনালের বর্তমান স্টাফদের ১-ক্লিকে ইম্পোর্ট করুন অথবা নতুন স্টাফ যুক্ত করুন।
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const count = importAssignedUsersToHr();
                    showToast(count > 0 ? `${count} জন POS স্টাফ HR-এ যোগ হয়েছে!` : 'ইতিমধ্যে সব স্টাফ যুক্ত আছে');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#ff7043] hover:bg-[#ff5722] text-white text-xs font-black flex items-center gap-2"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>POS স্টাফদের HR-এ ইম্পোর্ট করুন</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSub('employees')}
                  className="px-5 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-bold"
                >
                  নতুন স্টাফ ফর্ম খুলুন
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* DAILY ATTENDANCE REGISTER */}
              <div className="rounded-2xl border border-stone-800 bg-[#161412] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-black text-white flex items-center gap-2">
                      <CalendarCheck2 className="w-5 h-5 text-[#ff7043]" />
                      <span>দৈনিক স্টাফ হাজিরা (Staff Attendance)</span>
                    </h2>
                    <p className="text-xs text-stone-400 mt-0.5">
                      প্রতিদিনের Present / Late / Half-Day / Leave / Absent এবং Overtime (ঘণ্টা) মার্ক করুন
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="date"
                      value={attendanceDate}
                      onChange={e => setAttendanceDate(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-stone-900 border border-stone-700 text-xs font-bold text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        markAllStaffPresent(attendanceDate);
                        showToast(`${attendanceDate} তারিখে সবাইকে Present মার্ক করা হয়েছে`);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black"
                    >
                      সবাইকে Present মার্ক করুন
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const count = importAssignedUsersToHr();
                        showToast(count > 0 ? `আরো ${count} জন স্টাফ যুক্ত হয়েছে` : 'সব POS স্টাফ ইতিমধ্যে HR তালিকায় আছে');
                      }}
                      className="px-3 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-bold"
                    >
                      + Sync POS Staff
                    </button>
                  </div>
                </div>

                {/* Summary Pills */}
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    Present: {dayAttendanceSummary.present}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    Late: {dayAttendanceSummary.late}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-300 border border-sky-500/30">
                    Half-Day: {dayAttendanceSummary.half_day}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-purple-500/15 text-purple-300 border border-purple-500/30">
                    Leave (Paid): {dayAttendanceSummary.leave}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-500/30">
                    Absent: {dayAttendanceSummary.absent}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-stone-800 text-stone-400">
                    Unmarked: {dayAttendanceSummary.unmarked}
                  </span>
                </div>

                {/* Staff Attendance List */}
                <div className="space-y-2.5">
                  {activeEmployees.map(emp => {
                    const rec = dayAttendanceMap.get(emp.id);
                    const currentStatus = rec?.status;
                    return (
                      <div
                        key={emp.id}
                        className="rounded-xl border border-stone-800 bg-stone-900/60 p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-black text-white">{emp.name}</p>
                          <p className="text-[11px] text-stone-400">
                            {emp.employeeId} • {emp.designation} • বেতন:{' '}
                            <span className="font-mono text-amber-300">
                              {formatCurrency(emp.salary, settings.currencySymbol)}
                            </span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <div className="flex flex-wrap gap-1">
                            {([
                              { id: 'present', label: 'Present', cls: 'bg-emerald-600 text-white' },
                              { id: 'late', label: 'Late', cls: 'bg-amber-500 text-stone-950' },
                              { id: 'half_day', label: 'Half Day', cls: 'bg-sky-600 text-white' },
                              { id: 'leave', label: 'Leave', cls: 'bg-purple-600 text-white' },
                              { id: 'absent', label: 'Absent', cls: 'bg-rose-600 text-white' }
                            ] as Array<{ id: AttendanceStatus; label: string; cls: string }>).map(opt => {
                              const active = currentStatus === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => {
                                    markStaffAttendance({
                                      employeeId: emp.id,
                                      date: attendanceDate,
                                      status: opt.id
                                    });
                                    showToast(`${emp.name}: ${opt.label}`);
                                  }}
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black transition-colors ${
                                    active ? opt.cls : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>

                          <div className="flex items-center gap-1.5 text-[11px] text-stone-300">
                            <Clock className="w-3.5 h-3.5 text-stone-500" />
                            <input
                              type="time"
                              value={rec?.checkIn || '10:00'}
                              onChange={e =>
                                markStaffAttendance({
                                  employeeId: emp.id,
                                  date: attendanceDate,
                                  status: currentStatus || 'present',
                                  checkIn: e.target.value
                                })
                              }
                              aria-label="Check In"
                              className="px-2 py-1 rounded-lg bg-stone-950 border border-stone-800 text-white font-mono text-[11px]"
                            />
                            <span>→</span>
                            <input
                              type="time"
                              value={rec?.checkOut || '22:00'}
                              onChange={e =>
                                markStaffAttendance({
                                  employeeId: emp.id,
                                  date: attendanceDate,
                                  status: currentStatus || 'present',
                                  checkOut: e.target.value
                                })
                              }
                              aria-label="Check Out"
                              className="px-2 py-1 rounded-lg bg-stone-950 border border-stone-800 text-white font-mono text-[11px]"
                            />
                          </div>

                          <div className="flex items-center gap-1 text-[11px]">
                            <span className="text-stone-400">OT (hrs):</span>
                            <input
                              type="number"
                              min="0"
                              step="0.5"
                              value={rec?.overtimeHours ?? 0}
                              onChange={e =>
                                markStaffAttendance({
                                  employeeId: emp.id,
                                  date: attendanceDate,
                                  status: currentStatus || 'present',
                                  overtimeHours: Number(e.target.value) || 0
                                })
                              }
                              className="w-16 px-2 py-1 rounded-lg bg-stone-950 border border-stone-800 text-amber-300 font-mono text-center"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* MONTHLY SALARY CALCULATOR */}
              <div className="rounded-2xl border border-stone-800 bg-[#161412] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-black text-white flex items-center gap-2">
                      <Calculator className="w-5 h-5 text-amber-400" />
                      <span>মাসিক বেতন ক্যালকুলেটর (Monthly Salary &amp; Payroll)</span>
                    </h2>
                    <p className="text-xs text-stone-400 mt-0.5">
                      হাজিরার ওপর ভিত্তি করে স্বয়ংক্রিয় কর্তন, ওভারটাইম, বোনাস ও নিট বেতন হিসাব
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="text-stone-400 font-bold">মাস:</span>
                      <input
                        type="month"
                        value={payrollMonth}
                        onChange={e => setPayrollMonth(e.target.value)}
                        className="px-3 py-1.5 rounded-xl bg-stone-900 border border-stone-700 text-white font-mono"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-stone-400 font-bold">কর্মদিবস:</span>
                      <input
                        type="number"
                        min="1"
                        max="31"
                        placeholder={String(defaultDaysInPayrollMonth)}
                        value={workingDaysOverride}
                        onChange={e => setWorkingDaysOverride(e.target.value)}
                        className="w-16 px-2.5 py-1.5 rounded-xl bg-stone-900 border border-stone-700 text-amber-300 font-mono text-center"
                      />
                    </div>
                  </div>
                </div>

                {/* Formula Banner */}
                <div className="rounded-xl bg-stone-900/90 border border-amber-500/25 p-3 text-[11px] text-stone-300 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <strong className="text-amber-300">হিসাবের সূত্র:</strong> দৈনিক হার = মূল বেতন ÷ {effectiveWorkingDays} দিন • অনুপস্থিতি কর্তন = (Absent + Half-Day × ০.৫) × দৈনিক হার • ওভারটাইম = OT ঘণ্টা × (দৈনিক হার ÷ ৮) • <strong className="text-white">নিট বেতন = মূল বেতন − কর্তন + ওভারটাইম + বোনাস − অগ্রিম/জরিমানা</strong>
                  </div>
                  <label className="flex items-center gap-1.5 cursor-pointer text-emerald-300 font-bold">
                    <input
                      type="checkbox"
                      checked={recordSalaryAsExpense}
                      onChange={e => setRecordSalaryAsExpense(e.target.checked)}
                      className="rounded accent-emerald-500"
                    />
                    <span>বেতন দিলে Expense (Salary) এ যোগ হবে</span>
                  </label>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-stone-900 text-stone-400 uppercase">
                      <tr>
                        <th className="px-3 py-2.5">স্টাফ</th>
                        <th className="px-3 py-2.5">মূল বেতন</th>
                        <th className="px-3 py-2.5">মাসিক হাজিরা</th>
                        <th className="px-3 py-2.5">কর্তন (-)</th>
                        <th className="px-3 py-2.5">ওভারটাইম (+)</th>
                        <th className="px-3 py-2.5">বোনাস (+)</th>
                        <th className="px-3 py-2.5">অগ্রিম/জরিমানা (-)</th>
                        <th className="px-3 py-2.5 text-right">নিট প্রদেয়</th>
                        <th className="px-3 py-2.5 text-right">অ্যাকশন</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-800">
                      {monthlyPayrollRows.map(({ emp, existingPaid, adj, draft }) => {
                        const row = existingPaid || draft;
                        return (
                          <tr key={emp.id} className="hover:bg-stone-900/40">
                            <td className="px-3 py-3">
                              <p className="font-bold text-white">{emp.name}</p>
                              <p className="text-[10px] text-stone-400">{emp.designation}</p>
                            </td>
                            <td className="px-3 py-3 font-mono font-bold text-stone-200">
                              {formatCurrency(row.baseSalary, settings.currencySymbol)}
                            </td>
                            <td className="px-3 py-3">
                              <div className="flex flex-wrap gap-1 text-[10px] font-mono">
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300">P:{row.presentDays}</span>
                                <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300">L:{row.lateDays}</span>
                                <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300">H:{row.halfDays}</span>
                                <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300">A:{row.absentDays}</span>
                                <span className="px-1.5 py-0.5 rounded bg-stone-800 text-stone-300">OT:{row.overtimeHours}h</span>
                              </div>
                            </td>
                            <td className="px-3 py-3 font-mono text-rose-400">
                              -{formatCurrency(row.absenceDeduction, settings.currencySymbol)}
                            </td>
                            <td className="px-3 py-3 font-mono text-emerald-400">
                              +{formatCurrency(row.overtimePay, settings.currencySymbol)}
                            </td>
                            <td className="px-3 py-3">
                              {existingPaid ? (
                                <span className="font-mono text-emerald-300">
                                  +{formatCurrency(existingPaid.bonus, settings.currencySymbol)}
                                </span>
                              ) : (
                                <input
                                  type="number"
                                  min="0"
                                  value={adj.bonus}
                                  onChange={e =>
                                    setPayrollAdjustments(prev => ({
                                      ...prev,
                                      [emp.id]: { ...adj, bonus: e.target.value }
                                    }))
                                  }
                                  className="w-20 px-2 py-1 rounded-lg bg-stone-950 border border-stone-800 text-emerald-300 font-mono"
                                />
                              )}
                            </td>
                            <td className="px-3 py-3">
                              {existingPaid ? (
                                <span className="font-mono text-rose-300">
                                  -{formatCurrency(existingPaid.advanceOrDeduction, settings.currencySymbol)}
                                </span>
                              ) : (
                                <input
                                  type="number"
                                  min="0"
                                  value={adj.deduction}
                                  onChange={e =>
                                    setPayrollAdjustments(prev => ({
                                      ...prev,
                                      [emp.id]: { ...adj, deduction: e.target.value }
                                    }))
                                  }
                                  className="w-20 px-2 py-1 rounded-lg bg-stone-950 border border-stone-800 text-rose-300 font-mono"
                                />
                              )}
                            </td>
                            <td className="px-3 py-3 text-right font-mono font-black text-amber-400 text-sm">
                              {formatCurrency(row.netPayable, settings.currencySymbol)}
                            </td>
                            <td className="px-3 py-3 text-right">
                              {existingPaid ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-bold">
                                    Paid ({existingPaid.paymentMethod || 'Cash'})
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setPayslipRecord(existingPaid)}
                                    className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 font-bold"
                                  >
                                    Slip
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-1.5">
                                  <select
                                    value={adj.method}
                                    onChange={e =>
                                      setPayrollAdjustments(prev => ({
                                        ...prev,
                                        [emp.id]: {
                                          ...adj,
                                          method: e.target.value as 'Cash' | 'bKash' | 'Nagad' | 'Bank'
                                        }
                                      }))
                                    }
                                    className="px-2 py-1 rounded-lg bg-stone-950 border border-stone-800 text-[11px] text-white"
                                  >
                                    <option value="Cash">Cash</option>
                                    <option value="bKash">bKash</option>
                                    <option value="Nagad">Nagad</option>
                                    <option value="Bank">Bank</option>
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      recordSalaryPayment(draft, recordSalaryAsExpense);
                                      showToast(`${emp.name}-এর ${payrollMonth} বেতন (${formatCurrency(draft.netPayable, settings.currencySymbol)}) পরিশোধ সম্পন্ন!`);
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-[#ff7043] hover:bg-[#ff5722] text-white font-black inline-flex items-center gap-1"
                                  >
                                    <Banknote className="w-3.5 h-3.5" />
                                    <span>Pay</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPayslipRecord(draft)}
                                    className="px-2 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 font-bold"
                                  >
                                    Slip
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* 5. RIDERS & COD SETTLEMENT LEDGER */}
      {activeSub === 'riders' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={handleAddRider} className="lg:col-span-4 rounded-2xl border border-stone-800 bg-[#161412] p-5 space-y-3 text-xs">
            <h2 className="text-base font-black text-white">নতুন ডেলিভারি রাইডার যোগ</h2>
            <input type="text" required value={riderName} onChange={e => setRiderName(e.target.value)} placeholder="রাইডারের নাম *" className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
            <input type="tel" required value={riderPhone} onChange={e => setRiderPhone(e.target.value)} placeholder="মোবাইল নম্বর *" className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
            <input type="text" value={riderVehicle} onChange={e => setRiderVehicle(e.target.value)} placeholder="বাইক / গাড়ির বিবরণ" className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white" />
            <input type="text" value={riderPin} onChange={e => setRiderPin(e.target.value)} placeholder="রাইডার লগইন পিন" className="w-full px-3 py-2 rounded-xl bg-stone-900 border border-stone-800 text-white font-mono" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-black">
              রাইডার যুক্ত করুন
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl border border-stone-800 bg-[#161412] p-5 space-y-4">
            <h3 className="text-base font-black text-white">রাইডার COD ক্যাশ হ্যান্ডওভার লেজার ({riders.length})</h3>
            <div className="space-y-3">
              {riders.map(rider => {
                const codCollected = orders
                  .filter(
                    o =>
                      (o.riderId === rider.id || o.riderName === rider.name) &&
                      (o.status === 'delivered' || o.status === 'settled_locked') &&
                      (o.paymentMethod === 'Cash on Delivery' || o.paymentMethod === 'Cash')
                  )
                  .reduce((s, o) => s + o.grandTotal, 0);
                const confirmedDeposit = handovers
                  .filter(h => h.riderId === rider.id && h.status === 'received')
                  .reduce((s, h) => s + h.amount, 0);
                const due = Math.max(0, codCollected - confirmedDeposit);

                return (
                  <div key={rider.id} className="rounded-xl border border-stone-800 bg-stone-900/60 p-4 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-black text-white">{rider.name}</p>
                      <p className="text-xs text-stone-400">
                        {rider.vehicle} • {rider.phone} • PIN: <span className="font-mono text-amber-300">{rider.pin}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                      <div>
                        <p className="text-stone-500">COD</p>
                        <p className="font-mono font-bold text-white">{formatCurrency(codCollected, settings.currencySymbol)}</p>
                      </div>
                      <div>
                        <p className="text-stone-500">Deposited</p>
                        <p className="font-mono font-bold text-emerald-400">{formatCurrency(confirmedDeposit, settings.currencySymbol)}</p>
                      </div>
                      <div>
                        <p className="text-stone-500">Due</p>
                        <p className="font-mono font-bold text-amber-400">{formatCurrency(due, settings.currencySymbol)}</p>
                      </div>
                      <button
                        onClick={() => deleteRider(rider.id)}
                        className="p-2 rounded-lg bg-rose-950/40 text-rose-400 hover:bg-rose-900/50"
                        title="Remove Rider"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Printable Landscape Employee ID Card Modal */}
      {idCardEmp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
          <div className="space-y-4">
            <div
              id="printable-idcard"
              className="w-[430px] max-w-full rounded-2xl overflow-hidden bg-white text-stone-900 shadow-2xl border border-stone-300"
            >
              <div className="bg-gradient-to-r from-[#1f1612] via-[#2d1a11] to-[#ff7043] text-white px-5 py-3.5 flex items-center justify-between">
                <div>
                  <h4 className="text-base font-black tracking-tight">{settings.restaurantName}</h4>
                  <p className="text-[10px] text-amber-300 uppercase tracking-wider">{idCardEmp.branch}</p>
                </div>
                <span className="px-2.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400 text-[10px] font-bold text-emerald-200 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> VALID STAFF
                </span>
              </div>

              <div className="p-5 flex gap-4 items-center">
                {idCardEmp.photoDataUrl ? (
                  <img src={idCardEmp.photoDataUrl} alt={idCardEmp.name} className="w-24 h-28 rounded-xl object-cover border-2 border-[#ff7043] shrink-0" />
                ) : (
                  <div className="w-24 h-28 rounded-xl bg-stone-200 border-2 border-[#ff7043] flex items-center justify-center text-3xl font-black text-stone-700 shrink-0">
                    {idCardEmp.name.charAt(0)}
                  </div>
                )}

                <div className="flex-1 text-xs space-y-1">
                  <h3 className="text-lg font-black text-stone-900 leading-tight">{idCardEmp.name}</h3>
                  <p className="text-[#d84315] font-bold uppercase text-[11px]">
                    {idCardEmp.designation} · {idCardEmp.department}
                  </p>
                  <p className="font-mono text-[11px] font-bold text-stone-700">ID: {idCardEmp.employeeId}</p>
                  <p className="text-[11px] text-stone-600">NID: {idCardEmp.nidNumber}</p>
                  <p className="text-[11px] text-stone-600">Blood: <strong>{idCardEmp.bloodGroup}</strong> · Tel: {idCardEmp.phone}</p>
                  <p className="text-[11px] text-stone-600">Emergency: {idCardEmp.emergencyContact}</p>
                </div>
              </div>

              <div className="bg-stone-100 px-5 py-2.5 flex items-center justify-between text-[10px] text-stone-600 border-t border-stone-200">
                <span>Joined: {idCardEmp.joiningDate}</span>
                <span className="font-bold border-t border-stone-400 pt-0.5 px-2 text-stone-800">Authorized Signature</span>
              </div>
            </div>

            <div className="flex justify-center gap-3 print:hidden">
              <button
                onClick={handlePrintIdCard}
                className="px-5 py-2.5 rounded-xl bg-[#ff7043] hover:bg-[#ff5722] text-white text-xs font-black flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Print Staff ID Card</span>
              </button>
              <button
                onClick={() => setIdCardEmp(null)}
                className="px-4 py-2.5 rounded-xl bg-stone-800 text-stone-200 text-xs font-bold flex items-center gap-1"
              >
                <X className="w-4 h-4" />
                <span>বন্ধ করুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Salary Slip Modal */}
      {payslipRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
          <div className="space-y-4">
            <div
              id="printable-idcard"
              className="w-[420px] max-w-full rounded-2xl overflow-hidden bg-white text-stone-900 shadow-2xl border border-stone-300"
            >
              <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
                <div>
                  <h4 className="text-base font-black">{settings.restaurantName}</h4>
                  <p className="text-[10px] text-amber-400 uppercase tracking-wider">
                    MONTHLY PAYSLIP • {payslipRecord.month}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded bg-emerald-500/20 border border-emerald-400 text-[10px] font-black text-emerald-300 uppercase">
                  {payslipRecord.status}
                </span>
              </div>

              <div className="p-5 space-y-3 text-xs">
                <div className="flex justify-between border-b border-stone-200 pb-2">
                  <div>
                    <p className="font-black text-sm text-stone-900">{payslipRecord.employeeName}</p>
                    <p className="text-stone-600">
                      {payslipRecord.employeeCode} • {payslipRecord.designation}
                    </p>
                  </div>
                  <div className="text-right text-stone-600">
                    <p>{payslipRecord.branch}</p>
                    <p>{payslipRecord.workingDaysInMonth} days cycle</p>
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-1 text-center bg-stone-100 rounded-xl p-2 font-mono text-[10px]">
                  <div>P: <strong>{payslipRecord.presentDays}</strong></div>
                  <div>L: <strong>{payslipRecord.lateDays}</strong></div>
                  <div>H: <strong>{payslipRecord.halfDays}</strong></div>
                  <div>Lv: <strong>{payslipRecord.leaveDays}</strong></div>
                  <div>A: <strong>{payslipRecord.absentDays}</strong></div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <span>Basic Monthly Salary</span>
                    <span className="font-mono font-bold">{formatCurrency(payslipRecord.baseSalary, settings.currencySymbol)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700">
                    <span>Overtime ({payslipRecord.overtimeHours} hrs)</span>
                    <span className="font-mono">+{formatCurrency(payslipRecord.overtimePay, settings.currencySymbol)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700">
                    <span>Bonus / Allowance</span>
                    <span className="font-mono">+{formatCurrency(payslipRecord.bonus, settings.currencySymbol)}</span>
                  </div>
                  <div className="flex justify-between text-rose-700">
                    <span>Absence / Half-Day Deduction</span>
                    <span className="font-mono">-{formatCurrency(payslipRecord.absenceDeduction, settings.currencySymbol)}</span>
                  </div>
                  <div className="flex justify-between text-rose-700">
                    <span>Advance / Penalty Deduction</span>
                    <span className="font-mono">-{formatCurrency(payslipRecord.advanceOrDeduction, settings.currencySymbol)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-black border-t border-stone-300 pt-2 text-stone-900">
                    <span>Net Payable Salary</span>
                    <span className="font-mono">{formatCurrency(payslipRecord.netPayable, settings.currencySymbol)}</span>
                  </div>
                </div>
              </div>

              <div className="bg-stone-100 px-5 py-2.5 flex items-center justify-between text-[10px] text-stone-600 border-t border-stone-200">
                <span>Method: {payslipRecord.paymentMethod || 'Cash'}</span>
                <span className="font-bold text-stone-800">Authorized Signature</span>
              </div>
            </div>

            <div className="flex justify-center gap-3 print:hidden">
              <button
                type="button"
                onClick={handlePrintIdCard}
                className="px-5 py-2.5 rounded-xl bg-[#ff7043] hover:bg-[#ff5722] text-white text-xs font-black flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Print Payslip</span>
              </button>
              <button
                type="button"
                onClick={() => setPayslipRecord(null)}
                className="px-4 py-2.5 rounded-xl bg-stone-800 text-stone-200 text-xs font-bold flex items-center gap-1"
              >
                <X className="w-4 h-4" />
                <span>বন্ধ করুন</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
