
import React, { useState, useMemo } from 'react';
import { 
  Calculator, Sun, Moon, RefreshCw, DollarSign, Users, FileText, Save, 
  ChevronDown, Printer, Eye, Percent, UserCheck, CreditCard, Clock, 
  X, Plus, Trash2, AlertCircle, FileSpreadsheet, Download, Calendar,
  ArrowRightLeft
} from 'lucide-react';
import { Employee, Shift, TipRecord } from '../types';

interface StaffMember {
    id: string;
    name: string;
    role: string; // "Tipped Pool" or "Non-Tipped Pool"
    hours: number;
    isTipEligible: boolean;
    startTime: string; 
    endTime: string;   
    shiftType: 'Lunch' | 'Dinner'; // Individual shift type for this session
}

interface TipManagerProps {
  employees: Employee[];
  shifts: Shift[];
  setTipRecords: React.Dispatch<React.SetStateAction<TipRecord[]>>;
  tipRecords?: TipRecord[];
}

export const TipManager: React.FC<TipManagerProps> = ({ employees, shifts, setTipRecords, tipRecords = [] }) => {
  // --- Core State ---
  const [totalTips, setTotalTips] = useState<number>(0);
  const [workingStaff, setWorkingStaff] = useState<StaffMember[]>([]);
  
  // Configuration State
  const [creditCardFeePercent, setCreditCardFeePercent] = useState<number>(2.5);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedShiftContext, setSelectedShiftContext] = useState<'Lunch' | 'Dinner'>('Dinner');
  
  // --- Pool Percentages ---
  const [tippedPoolPercent, setTippedPoolPercent] = useState<number>(80);
  const nonTippedPoolPercent = 100 - tippedPoolPercent;

  // UI State
  const [showReportMenu, setShowReportMenu] = useState(false);
  const [showReportPreview, setShowReportPreview] = useState(false);
  const [showAddManualModal, setShowAddManualModal] = useState(false);
  
  // Period Reporting State
  const [reportStartDate, setReportStartDate] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
  const [reportEndDate, setReportEndDate] = useState(new Date().toISOString().split('T')[0]);

  // --- Helper: Calculate hours from time strings ---
  const calculateHours = (start: string, end: string): number => {
      if (!start || !end) return 0;
      const [sH, sM] = start.split(':').map(Number);
      const [eH, eM] = end.split(':').map(Number);
      const startDec = sH + (sM || 0) / 60;
      const endDec = eH + (eM || 0) / 60;
      let diff = endDec - startDec;
      if (diff < 0) diff += 24; // Overnight logic
      return parseFloat(diff.toFixed(1));
  };

  // --- Sync from Global Schedule ---
  const handleSyncSchedule = () => {
      if (!shifts || shifts.length === 0) {
          alert("No shift data found. Please create a schedule in the 'Schedule' module first.");
          return;
      }

      const dateParts = selectedDate.split('-');
      const d = new Date(parseInt(dateParts[0]), parseInt(dateParts[1]) - 1, parseInt(dateParts[2]), 12, 0, 0);
      const dayNames: ('Sun' | 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat')[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const dayOfWeek = dayNames[d.getDay()];

      const dayShifts = shifts.filter(s => {
          if (s.isOff) return false;
          const matchesDate = s.date === selectedDate;
          const matchesDay = s.day === dayOfWeek;
          return s.date ? matchesDate : matchesDay;
      });

      // Match shifts for the selected period
      const filteredShifts = dayShifts.filter(s => {
          if (!s.startTime) return false;
          const startHour = parseInt(s.startTime.split(':')[0]);
          if (selectedShiftContext === 'Lunch') return startHour < 16;
          return startHour >= 16;
      });

      if (filteredShifts.length === 0) {
          alert(`No scheduled staff found for ${selectedDate} (${dayOfWeek} - ${selectedShiftContext}).`);
          setWorkingStaff([]);
          return;
      }

      const staffMap = new Map<string, StaffMember>();

      filteredShifts.forEach(s => {
          const emp = employees.find(e => String(e.id) === String(s.employeeId));
          if (!emp) return;

          const start = s.startTime || '00:00';
          const end = s.endTime || '00:00';
          const hours = calculateHours(start, end);

          const existing = staffMap.get(String(s.employeeId));
          if (existing) {
              existing.hours = parseFloat((existing.hours + hours).toFixed(1));
          } else {
              staffMap.set(String(s.employeeId), {
                  id: emp.id,
                  name: emp.name,
                  role: emp.isTipEligible ? 'Tipped Pool' : 'Non-Tipped Pool',
                  hours: hours,
                  isTipEligible: !!emp.isTipEligible,
                  startTime: start,
                  endTime: end,
                  shiftType: selectedShiftContext
              });
          }
      });

      setWorkingStaff(Array.from(staffMap.values()));
  };

  // --- Manual Timetable Adjustments ---
  const handleTimeChange = (id: string, field: 'startTime' | 'endTime', value: string) => {
      setWorkingStaff(prev => prev.map(staff => {
          if (staff.id === id) {
              const updated = { ...staff, [field]: value };
              updated.hours = calculateHours(updated.startTime, updated.endTime);
              return updated;
          }
          return staff;
      }));
  };

  const toggleIndividualShift = (id: string) => {
    setWorkingStaff(prev => prev.map(staff => {
        if (staff.id === id) {
            return { ...staff, shiftType: staff.shiftType === 'Lunch' ? 'Dinner' : 'Lunch' };
        }
        return staff;
    }));
  };

  const handleRemoveStaff = (id: string) => {
      setWorkingStaff(prev => prev.filter(s => s.id !== id));
  };

  const handleAddManualStaff = (employee: Employee) => {
      if (workingStaff.find(s => s.id === employee.id)) {
          alert("Employee already in the list.");
          return;
      }
      const newMember: StaffMember = {
          id: employee.id,
          name: employee.name,
          role: employee.isTipEligible ? 'Tipped Pool' : 'Non-Tipped Pool',
          hours: 8,
          isTipEligible: !!employee.isTipEligible,
          startTime: selectedShiftContext === 'Lunch' ? '10:00' : '16:00',
          endTime: selectedShiftContext === 'Lunch' ? '16:00' : '23:00',
          shiftType: selectedShiftContext
      };
      setWorkingStaff(prev => [...prev, newMember]);
      setShowAddManualModal(false);
  };

  // --- Calculation Logic ---
  const calculationResult = useMemo(() => {
      const feeAmount = totalTips * (creditCardFeePercent / 100);
      const netTips = totalTips - feeAmount;

      const tippedStaff = workingStaff.filter(s => s.isTipEligible);
      const nonTippedStaff = workingStaff.filter(s => !s.isTipEligible);

      const tippedAllocation = netTips * (tippedPoolPercent / 100);
      const nonTippedAllocation = netTips * (nonTippedPoolPercent / 100);

      const staffDistribution: Record<string, number> = {};
      
      if (tippedStaff.length > 0) {
          const perPerson = tippedAllocation / tippedStaff.length;
          tippedStaff.forEach(s => staffDistribution[s.id] = perPerson);
      }

      if (nonTippedStaff.length > 0) {
          const perPerson = nonTippedAllocation / nonTippedStaff.length;
          nonTippedStaff.forEach(s => staffDistribution[s.id] = perPerson);
      }

      return { 
          feeAmount, 
          netTips, 
          tippedAllocation, 
          nonTippedAllocation, 
          staffDistribution,
          counts: { tipped: tippedStaff.length, nonTipped: nonTippedStaff.length }
      };
  }, [totalTips, creditCardFeePercent, tippedPoolPercent, nonTippedPoolPercent, workingStaff]);

  // --- Export Logic ---
  const downloadBlob = (content: string, filename: string, mimeType: string) => {
      const blob = new Blob([content], { type: mimeType });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  const handleExport = (format: 'excel' | 'csv') => {
    const filename = `Tip_Pool_Timetable_${selectedDate}_${selectedShiftContext}`;
    if (format === 'csv') {
        let csv = "Employee,Pool,Shift,Start,End,Hours,Share,Date\n";
        workingStaff.forEach(s => {
            csv += `"${s.name}","${s.role}","${s.shiftType}",${s.startTime},${s.endTime},${s.hours},${(calculationResult.staffDistribution[s.id] || 0).toFixed(2)},${selectedDate}\n`;
        });
        downloadBlob(csv, `${filename}.csv`, 'text/csv');
    } else {
        let html = `<html><head><meta charset="utf-8"></head><body><h3>Tip Distribution: ${selectedDate} (${selectedShiftContext})</h3><table border="1"><thead><tr style="background-color:#f3f4f6;"><th>Employee</th><th>Pool</th><th>Shift</th><th>Start</th><th>End</th><th>Hours</th><th>Share</th></tr></thead><tbody>`;
        workingStaff.forEach(s => {
            html += `<tr><td>${s.name}</td><td>${s.role}</td><td>${s.shiftType}</td><td>${s.startTime}</td><td>${s.endTime}</td><td>${s.hours}</td><td>$${(calculationResult.staffDistribution[s.id] || 0).toFixed(2)}</td></tr>`;
        });
        html += `</tbody></table></body></html>`;
        downloadBlob(html, `${filename}.xls`, 'application/vnd.ms-excel');
    }
  };

  const handleSaveToPayroll = () => {
      if (workingStaff.length === 0) {
          alert("Please sync or add staff to the timetable first.");
          return;
      }
      
      const newRecords: TipRecord[] = workingStaff.map(staff => ({
          id: Date.now().toString() + Math.random(),
          date: selectedDate,
          employeeId: staff.id,
          amount: parseFloat((calculationResult.staffDistribution[staff.id] || 0).toFixed(2)),
          shiftType: staff.shiftType
      }));
      
      setTipRecords(prev => {
          const filtered = prev.filter(r => !(r.date === selectedDate && r.shiftType === selectedShiftContext));
          return [...filtered, ...newRecords];
      });

      // Automatically trigger CSV Export
      handleExport('csv');
      alert(`Success!\n1. Tips saved to Payroll system.\n2. Timetable CSV file downloaded.`);
  };

  const handlePeriodExport = (format: 'excel' | 'csv') => {
      const filteredRecords = tipRecords.filter(r => r.date >= reportStartDate && r.date <= reportEndDate);
      if (filteredRecords.length === 0) { alert("No saved tip records found for this period."); return; }
      const totals: Record<string, number> = {};
      filteredRecords.forEach(r => { totals[r.employeeId] = (totals[r.employeeId] || 0) + r.amount; });
      const filename = `Tip_Period_Report_${reportStartDate}_to_${reportEndDate}`;
      if (format === 'csv') {
          let csv = "Employee Name,Total Tips,Period Start,Period End\n";
          Object.entries(totals).forEach(([empId, amount]) => {
              const empName = employees.find(e => String(e.id) === empId)?.name || 'Unknown';
              csv += `"${empName}",${amount.toFixed(2)},${reportStartDate},${reportEndDate}\n`;
          });
          downloadBlob(csv, `${filename}.csv`, 'text/csv');
      } else {
          let html = `<html><body><h3>Tip Report: ${reportStartDate} - ${reportEndDate}</h3><table border="1"><thead><tr><th>Employee Name</th><th>Total Tips</th></tr></thead><tbody>`;
          Object.entries(totals).forEach(([empId, amount]) => {
              const empName = employees.find(e => String(e.id) === empId)?.name || 'Unknown';
              html += `<tr><td>${empName}</td><td>${amount.toFixed(2)}</td></tr>`;
          });
          html += `</tbody></table></body></html>`;
          downloadBlob(html, `${filename}.xls`, 'application/vnd.ms-excel');
      }
  };

  return (
      <div className="space-y-6">
          {/* Header */}
          <div className="flex justify-between items-center bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <div className="flex items-center gap-3">
                  <div className="p-3 bg-green-50 rounded-xl text-green-600">
                      <Calculator className="w-8 h-8" />
                  </div>
                  <div>
                      <h2 className="text-2xl font-black text-gray-800 tracking-tight">Tip Pool Timetable</h2>
                      <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">Session Management & Distribution</p>
                  </div>
              </div>
              <div className="flex gap-2">
                  <div className="relative">
                      <button onClick={() => setShowReportMenu(!showReportMenu)} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-blue-700 transition-colors shadow-sm">
                          <FileText className="w-4 h-4" /> Export Reports <ChevronDown className="w-4 h-4" />
                      </button>
                      {showReportMenu && (
                          <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-lg shadow-xl border border-gray-100 py-1 z-20 animate-in zoom-in-95">
                              <div className="px-4 py-2 text-[10px] font-bold text-gray-400 uppercase bg-gray-50 border-b border-gray-100">Current Session ({selectedDate})</div>
                              <button onClick={() => { setShowReportPreview(true); setShowReportMenu(false); }} className="w-full text-left px-4 py-2 hover:bg-gray-50 text-sm text-gray-700 flex items-center gap-2"><Eye className="w-4 h-4 text-purple-600" /> Preview Session</button>
                              <button onClick={() => handleExport('excel')} className="w-full text-left px-4 py-2 hover:bg-gray-50 text-sm text-gray-700 flex items-center gap-2"><FileSpreadsheet className="w-4 h-4 text-green-600" /> Export Excel</button>
                              <div className="px-4 py-2 text-[10px] font-bold text-gray-400 uppercase bg-gray-50 border-y border-gray-100 mt-1">Saved Period History</div>
                              <div className="p-3 bg-white space-y-3" onClick={(e) => e.stopPropagation()}>
                                  <div className="flex gap-2"><div className="flex-1"><label className="block text-[10px] text-gray-500 mb-1">Start</label><input type="date" value={reportStartDate} onChange={(e) => setReportStartDate(e.target.value)} className="w-full text-xs border rounded p-1" /></div><div className="flex-1"><label className="block text-[10px] text-gray-500 mb-1">End</label><input type="date" value={reportEndDate} onChange={(e) => setReportEndDate(e.target.value)} className="w-full text-xs border rounded p-1" /></div></div>
                                  <button onClick={() => handlePeriodExport('excel')} className="w-full text-left px-3 py-1.5 hover:bg-gray-50 text-xs text-gray-700 rounded border border-gray-100 flex items-center gap-2"><FileSpreadsheet className="w-3 h-3 text-green-600" /> Export History</button>
                              </div>
                          </div>
                      )}
                  </div>
              </div>
          </div>

          {/* Quick Settings Bar */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm space-y-2">
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest">Session Date & Type</label>
                  <div className="flex flex-col gap-2">
                      <div className="relative">
                          <Calendar className="absolute left-2 top-2.5 w-4 h-4 text-gray-400" />
                          <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="w-full border pl-8 pr-2 py-2 rounded-lg text-sm outline-none bg-gray-50 font-bold" />
                      </div>
                      <div className="flex bg-gray-100 p-1 rounded-lg">
                          <button onClick={() => setSelectedShiftContext('Lunch')} className={`flex-1 py-1 rounded text-xs font-bold transition-all ${selectedShiftContext === 'Lunch' ? 'bg-white text-orange-600 shadow-sm' : 'text-gray-500'}`}><Sun className="w-3 h-3 inline mr-1" /> Lunch</button>
                          <button onClick={() => setSelectedShiftContext('Dinner')} className={`flex-1 py-1 rounded text-xs font-bold transition-all ${selectedShiftContext === 'Dinner' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500'}`}><Moon className="w-3 h-3 inline mr-1" /> Dinner</button>
                      </div>
                  </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm space-y-2">
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest">Cash/Card Collection</label>
                  <div className="space-y-2">
                      <div className="relative">
                          <DollarSign className="absolute left-2 top-2 w-4 h-4 text-green-600" />
                          <input type="number" value={totalTips || ''} onChange={(e) => setTotalTips(parseFloat(e.target.value))} className="w-full pl-7 pr-3 py-2 border rounded-lg text-sm font-bold bg-gray-50 outline-none" placeholder="Total Tips" />
                      </div>
                      <div className="flex items-center gap-2">
                          <CreditCard className="w-4 h-4 text-gray-400" />
                          <div className="flex-1 flex items-center bg-gray-50 border rounded-lg pr-2">
                            <input type="number" value={creditCardFeePercent} onChange={(e) => setCreditCardFeePercent(parseFloat(e.target.value))} className="w-full p-2 bg-transparent text-xs outline-none font-bold" placeholder="Card Fee %" />
                            <span className="text-[10px] font-bold text-gray-400">%</span>
                          </div>
                      </div>
                  </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm md:col-span-2">
                  <div className="flex justify-between items-center mb-2">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1"><Percent className="w-3 h-3" /> Pool Distribution Strategy</label>
                      <span className="text-xs font-bold text-indigo-600">Tipped {tippedPoolPercent}% / Non-Tipped {nonTippedPoolPercent}%</span>
                  </div>
                  <div className="space-y-3">
                      <input type="range" min="0" max="100" value={tippedPoolPercent} onChange={(e) => setTippedPoolPercent(Number(e.target.value))} className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600" />
                      <div className="flex gap-2">
                          {[50, 70, 80, 90, 100].map(val => (
                              <button key={val} onClick={() => setTippedPoolPercent(val)} className={`flex-1 py-1 text-[10px] font-bold rounded border transition-all ${tippedPoolPercent === val ? 'bg-indigo-600 text-white border-indigo-600 shadow-md' : 'bg-gray-50 text-gray-400 hover:border-gray-300'}`}>
                                  T:{val}%
                              </button>
                          ))}
                      </div>
                  </div>
              </div>
          </div>

          {/* Quick Stats Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                  <div className="flex justify-between items-start mb-2">
                      <div>
                          <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Net Distributable</p>
                          <h3 className="text-3xl font-black text-green-600 mt-1">${calculationResult.netTips.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h3>
                      </div>
                      <div className="p-3 bg-green-50 text-green-600 rounded-xl"><DollarSign className="w-6 h-6" /></div>
                  </div>
                  <p className="text-[10px] text-gray-400 italic">Deducted {creditCardFeePercent}% CC processing fees.</p>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm relative overflow-hidden group">
                  <div className="flex justify-between items-start mb-2">
                      <div>
                          <p className="text-xs font-black text-indigo-400 uppercase tracking-widest">Tipped Allocation</p>
                          <h3 className="text-2xl font-black text-indigo-900 mt-1">${calculationResult.tippedAllocation.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h3>
                      </div>
                      <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl"><Users className="w-6 h-6" /></div>
                  </div>
                  <div className="mt-4 flex justify-between items-center text-xs">
                      <span className="text-gray-500 font-bold">{calculationResult.counts.tipped} Staff</span>
                      <span className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-black">
                          ${calculationResult.counts.tipped > 0 ? (calculationResult.tippedAllocation / calculationResult.counts.tipped).toFixed(2) : '0.00'} ea
                      </span>
                  </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm relative overflow-hidden group">
                  <div className="flex justify-between items-start mb-2">
                      <div>
                          <p className="text-xs font-black text-amber-400 uppercase tracking-widest">Non-Tipped Allocation</p>
                          <h3 className="text-2xl font-black text-amber-900 mt-1">${calculationResult.nonTippedAllocation.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h3>
                      </div>
                      <div className="p-3 bg-amber-50 text-amber-600 rounded-xl"><UserCheck className="w-6 h-6" /></div>
                  </div>
                  <div className="mt-4 flex justify-between items-center text-xs">
                      <span className="text-gray-500 font-bold">{calculationResult.counts.nonTipped} Staff</span>
                      <span className="bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-black">
                          ${calculationResult.counts.nonTipped > 0 ? (calculationResult.nonTippedAllocation / calculationResult.counts.nonTipped).toFixed(2) : '0.00'} ea
                      </span>
                  </div>
              </div>
          </div>

          {/* Action Bar */}
          <div className="flex flex-col md:flex-row gap-3">
              <button onClick={handleSyncSchedule} className="flex-1 py-3 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl font-bold flex items-center justify-center gap-2 transition-all active:scale-95 border border-stone-200 shadow-sm">
                  <RefreshCw className="w-5 h-5" /> Sync Scheduled Staff
              </button>
              <button onClick={handleSaveToPayroll} className="flex-[2] py-4 bg-gradient-to-r from-indigo-600 to-blue-700 text-white rounded-xl shadow-xl hover:opacity-90 font-black text-lg flex items-center justify-center gap-3 transition-all active:scale-95">
                  <Download className="w-6 h-6" /> Save Timetable & Export CSV
              </button>
          </div>

          {/* --- TIMETABLE LIST --- */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-50 bg-gray-50/50 flex justify-between items-center">
                  <h3 className="text-sm font-black text-gray-800 uppercase tracking-widest">Current Session Timetable</h3>
                  <div className="flex items-center gap-4">
                      <button onClick={() => setShowAddManualModal(true)} className="text-[10px] font-black uppercase text-blue-600 bg-blue-50 px-3 py-1.5 rounded border border-blue-200 hover:bg-blue-100 flex items-center gap-1.5 transition-all shadow-sm">
                        <Plus className="w-3 h-3" /> Add Staff Timetable
                      </button>
                      <div className="text-[10px] text-gray-400 font-bold uppercase">{workingStaff.length} Employees in Pool</div>
                  </div>
              </div>
              <table className="w-full text-left">
                  <thead className="bg-white text-gray-400 text-[10px] uppercase font-bold tracking-widest">
                      <tr>
                          <th className="p-6">Employee Info</th>
                          <th className="p-6">Shift Type</th>
                          <th className="p-6 text-center">Start Time</th>
                          <th className="p-6 text-center">End Time</th>
                          <th className="p-6 text-center">Duty Hrs</th>
                          <th className="p-6 text-right">Indiv. Share</th>
                          <th className="p-6 w-10"></th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                      {workingStaff.length === 0 ? (
                          <tr><td colSpan={7} className="p-12 text-center text-gray-400 italic">The timetable is currently empty. Sync from schedule or add manually above.</td></tr>
                      ) : (
                          workingStaff.map(staff => (
                              <tr key={staff.id} className="hover:bg-gray-50/50 transition-colors group">
                                  <td className="p-6">
                                      <div className="flex items-center gap-3">
                                          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-xs ${staff.isTipEligible ? 'bg-indigo-100 text-indigo-700' : 'bg-amber-100 text-amber-700'}`}>
                                              {staff.name.split(' ').map(n => n[0]).join('')}
                                          </div>
                                          <div>
                                              <div className="font-bold text-gray-900 text-sm">{staff.name}</div>
                                              <div className="text-[9px] text-gray-400 uppercase font-black">{staff.isTipEligible ? 'Tipped Category' : 'Non-Tipped Category'}</div>
                                          </div>
                                      </div>
                                  </td>
                                  <td className="p-6">
                                      <button 
                                        onClick={() => toggleIndividualShift(staff.id)}
                                        className={`px-2 py-1 rounded-full text-[9px] font-black uppercase border flex items-center gap-1.5 transition-all hover:scale-105 active:scale-95 ${staff.shiftType === 'Lunch' ? 'bg-orange-50 text-orange-700 border-orange-200' : 'bg-indigo-50 text-indigo-700 border-indigo-200'}`}
                                      >
                                          {staff.shiftType === 'Lunch' ? <Sun className="w-2.5 h-2.5" /> : <Moon className="w-2.5 h-2.5" />}
                                          {staff.shiftType}
                                          <ArrowRightLeft className="w-2.5 h-2.5 text-gray-300" />
                                      </button>
                                  </td>
                                  <td className="p-6 text-center">
                                      <div className="relative inline-block group/time">
                                          <Clock className="absolute left-2 top-2 w-3 h-3 text-gray-300 group-hover/time:text-blue-500" />
                                          <input 
                                              type="time" 
                                              value={staff.startTime} 
                                              onChange={(e) => handleTimeChange(staff.id, 'startTime', e.target.value)}
                                              className="text-xs font-black border border-gray-200 rounded-lg pl-6 pr-2 py-1.5 outline-none focus:ring-2 focus:ring-blue-500 bg-white shadow-sm"
                                          />
                                      </div>
                                  </td>
                                  <td className="p-6 text-center">
                                      <div className="relative inline-block group/time">
                                          <Clock className="absolute left-2 top-2 w-3 h-3 text-gray-300 group-hover/time:text-orange-500" />
                                          <input 
                                              type="time" 
                                              value={staff.endTime} 
                                              onChange={(e) => handleTimeChange(staff.id, 'endTime', e.target.value)}
                                              className="text-xs font-black border border-gray-200 rounded-lg pl-6 pr-2 py-1.5 outline-none focus:ring-2 focus:ring-blue-500 bg-white shadow-sm"
                                          />
                                      </div>
                                  </td>
                                  <td className="p-6 text-center">
                                      <div className="flex flex-col items-center">
                                          <span className="font-black text-gray-700 text-sm">{staff.hours}h</span>
                                          <div className="h-0.5 w-6 bg-gray-100 rounded-full mt-1"></div>
                                      </div>
                                  </td>
                                  <td className="p-6 text-right">
                                      <div className="flex flex-col items-end">
                                          <span className="text-lg font-black text-indigo-600">${(calculationResult.staffDistribution[staff.id] || 0).toFixed(2)}</span>
                                          <div className="text-[9px] text-gray-400 font-bold uppercase">Net Share</div>
                                      </div>
                                  </td>
                                  <td className="p-6 text-right">
                                      <button onClick={() => handleRemoveStaff(staff.id)} className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-2">
                                          <Trash2 className="w-4 h-4" />
                                      </button>
                                  </td>
                              </tr>
                          ) )
                      )}
                  </tbody>
              </table>
          </div>

          {/* Manual Add Staff Modal */}
          {showAddManualModal && (
              <div className="fixed inset-0 bg-stone-900/60 z-50 flex items-center justify-center p-4">
                  <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95">
                      <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                          <h3 className="font-black text-gray-800 uppercase text-xs tracking-widest">Add to Timetable</h3>
                          <button onClick={() => setShowAddManualModal(false)}><X className="w-5 h-5 text-gray-400 hover:text-gray-800" /></button>
                      </div>
                      <div className="p-4 max-h-96 overflow-y-auto space-y-2">
                          {employees.map(emp => (
                              <button 
                                key={emp.id} 
                                onClick={() => handleAddManualStaff(emp)}
                                className="w-full text-left p-4 hover:bg-gray-50 border border-gray-100 rounded-xl flex justify-between items-center group transition-all"
                              >
                                  <div>
                                      <div className="font-bold text-gray-800 group-hover:text-blue-600 transition-colors">{emp.name}</div>
                                      <div className="text-[10px] text-gray-400 font-bold uppercase">{emp.role}</div>
                                  </div>
                                  <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border transition-colors ${emp.isTipEligible ? 'bg-indigo-50 text-indigo-700 border-indigo-100 group-hover:bg-indigo-600 group-hover:text-white' : 'bg-gray-50 text-gray-400 border-gray-200'}`}>
                                      {emp.isTipEligible ? 'Eligible' : 'Non-Eligible'}
                                  </span>
                              </button>
                          ))}
                      </div>
                      <div className="p-4 bg-gray-50 border-t border-gray-100 text-center">
                          <p className="text-[10px] text-gray-400 font-black uppercase tracking-tighter italic">Employees from Master Team List</p>
                      </div>
                  </div>
              </div>
          )}

          {/* Report Preview Modal */}
          {showReportPreview && (
              <div className="fixed inset-0 bg-stone-900/60 z-50 flex items-center justify-center p-4 animate-in fade-in">
                  <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[90vh] flex flex-col overflow-hidden">
                    <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50 print:hidden">
                        <h3 className="font-black text-gray-800 text-sm uppercase">Timetable Distribution Preview</h3>
                        <div className="flex gap-2">
                            <button onClick={() => window.print()} className="flex items-center gap-2 bg-stone-700 text-white px-4 py-2 rounded-lg font-bold hover:bg-stone-800 shadow-md transition-all active:scale-95"><Printer className="w-4 h-4" /> Print PDF</button>
                            <button onClick={() => setShowReportPreview(false)} className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg font-bold hover:bg-gray-300">Close</button>
                        </div>
                    </div>
                    <div className="flex-1 overflow-auto p-12 bg-stone-100 print:bg-white print:p-0">
                        <div className="max-w-4xl mx-auto bg-white p-12 shadow-2xl rounded-none print:shadow-none print:p-0 border border-gray-100">
                            <div className="flex justify-between items-start mb-12 border-b-4 border-gray-900 pb-8">
                                <div>
                                    <h1 className="text-4xl font-black uppercase tracking-tighter text-gray-900 mb-1">Tip Timetable</h1>
                                    <p className="text-gray-500 font-bold uppercase tracking-widest text-xs">{selectedDate} &bull; {selectedShiftContext} Shift</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Final Net Pot</p>
                                    <div className="text-3xl font-black text-green-600">${calculationResult.netTips.toFixed(2)}</div>
                                </div>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-12 mb-12">
                                <div className="space-y-4">
                                    <p className="text-xs font-black text-gray-900 uppercase border-b border-gray-900 pb-1">Session Data</p>
                                    <div className="flex justify-between text-sm font-medium"><span>Gross Tips Collected:</span> <span>${totalTips.toFixed(2)}</span></div>
                                    <div className="flex justify-between text-sm font-medium text-red-600"><span>Processing Fees ({creditCardFeePercent}%):</span> <span>-${calculationResult.feeAmount.toFixed(2)}</span></div>
                                    <div className="flex justify-between font-black text-lg pt-4 border-t border-gray-100"><span>Final Distribution Pool:</span> <span>${calculationResult.netTips.toFixed(2)}</span></div>
                                </div>
                                <div className="space-y-4">
                                    <p className="text-xs font-black text-gray-900 uppercase border-b border-gray-900 pb-1">Pool Weights</p>
                                    <div className="flex justify-between text-sm font-bold">
                                        <span className="text-gray-500 uppercase tracking-tighter">Tipped Allocation ({tippedPoolPercent}%)</span>
                                        <span className="text-indigo-600">${calculationResult.tippedAllocation.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between text-sm font-bold">
                                        <span className="text-gray-500 uppercase tracking-tighter">Non-Tipped ({nonTippedPoolPercent}%)</span>
                                        <span className="text-amber-600">${calculationResult.nonTippedAllocation.toFixed(2)}</span>
                                    </div>
                                </div>
                            </div>

                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b-2 border-gray-900 text-[10px] font-black uppercase tracking-wider">
                                        <th className="py-3">Employee</th>
                                        <th className="py-3">Type</th>
                                        <th className="py-3 text-center">Start/End</th>
                                        <th className="py-3 text-center">Hours</th>
                                        <th className="py-3 text-right">Individual Share</th>
                                    </tr>
                                </thead>
                                <tbody className="text-sm">
                                    {workingStaff.map(s => (
                                        <tr key={s.id} className="border-b border-gray-100 hover:bg-gray-50">
                                            <td className="py-4 font-black text-gray-800">{s.name}</td>
                                            <td className="py-4">
                                                <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded border ${s.isTipEligible ? 'bg-indigo-50 text-indigo-700 border-indigo-100' : 'bg-amber-50 text-amber-700 border-amber-100'}`}>
                                                    {s.isTipEligible ? 'Tipped' : 'Non-Tipped'}
                                                </span>
                                            </td>
                                            <td className="py-4 text-center text-xs font-mono text-gray-500">{s.startTime} - {s.endTime}</td>
                                            <td className="py-4 text-center font-medium text-gray-400">{s.hours}h</td>
                                            <td className="py-4 text-right font-black text-indigo-600 text-lg">${(calculationResult.staffDistribution[s.id] || 0).toFixed(2)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            <div className="mt-16 pt-8 border-t-2 border-gray-100 text-center">
                                <div className="text-[10px] font-black text-gray-300 uppercase tracking-[0.2em] mb-2">MISE AI Operations Platform</div>
                                <p className="text-[10px] text-gray-400 italic">Formal distribution report for tax and payroll reconciliation.</p>
                            </div>
                        </div>
                    </div>
                  </div>
              </div>
          )}
      </div>
  );
};
