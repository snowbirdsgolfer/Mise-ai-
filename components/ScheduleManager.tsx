
import React, { useState } from 'react';
import { Calendar as CalendarIcon, Clock, AlertTriangle, Users, Filter, Plus, Trash2, Save, Sparkles, CheckCircle2, ChevronLeft, ChevronRight, Calculator, UserPlus, ArrowRight, Settings, Printer, Mail, MessageSquare, Download, Repeat, Share2, X, Eye, Copy, CalendarPlus, Send, Smartphone, Edit2, Check, HelpCircle } from 'lucide-react';
import { Employee, Shift, AppModule } from '../types';

interface ScheduleManagerProps {
  employees: Employee[];
  setEmployees: React.Dispatch<React.SetStateAction<Employee[]>>;
  shifts: Shift[];
  setShifts: React.Dispatch<React.SetStateAction<Shift[]>>;
  onNavigate?: (module: AppModule) => void;
}

const DAYS: ('Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun')[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const ScheduleManager: React.FC<ScheduleManagerProps> = ({ employees, setEmployees, shifts, setShifts, onNavigate }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<Partial<Shift>>({});
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showPublishMenu, setShowPublishMenu] = useState(false);
  const [selectedRole, setSelectedRole] = useState<string>('All');
  
  // Department Management State
  const [renamingDept, setRenamingDept] = useState<string | null>(null);
  const [newDeptName, setNewDeptName] = useState('');

  const isGuideActive = (document.querySelector('button .w-7.h-7.text-blue-600') !== null);

  const getStartOfWeek = (date: Date) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  };
  const startOfWeek = getStartOfWeek(currentDate);
  const weekDates = Array.from({length: 7}).map((_, i) => {
      const d = new Date(startOfWeek);
      d.setDate(d.getDate() + i);
      return d;
  });

  // --- Filtering Logic ---
  const roles = ['All', ...Array.from(new Set(employees.map(e => e.role)))];
  const filteredEmployees = employees.filter(e => selectedRole === 'All' || e.role === selectedRole);

  // --- Department Management Logic ---
  const handleRenameDept = (oldName: string) => {
    if (!newDeptName.trim() || oldName === newDeptName) {
        setRenamingDept(null);
        return;
    }
    setEmployees(prev => prev.map(emp => emp.role === oldName ? { ...emp, role: newDeptName } : emp));
    setShifts(prev => prev.map(shift => shift.role === oldName ? { ...shift, role: newDeptName } : shift));
    if (selectedRole === oldName) setSelectedRole(newDeptName);
    setRenamingDept(null);
    setNewDeptName('');
  };

  // --- Shift Handlers ---
  const handleCellClick = (employee: Employee, day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun') => {
    const existing = shifts.find(s => s.employeeId === employee.id && s.day === day);
    if (existing) {
      setEditingShift({ ...existing });
    } else {
      setEditingShift({
        id: `shift-${Date.now()}`,
        employeeId: employee.id,
        employeeName: employee.name,
        role: employee.role,
        day: day,
        startTime: '10:00',
        endTime: '18:00',
        isOff: false
      });
    }
    setIsModalOpen(true);
  };

  const handleSaveShift = () => {
    if (!editingShift.employeeId) return;
    setShifts(prev => {
      const otherShifts = prev.filter(s => !(s.employeeId === editingShift.employeeId && s.day === editingShift.day));
      return [...otherShifts, editingShift as Shift];
    });
    setIsModalOpen(false);
  };

  const handleDeleteShift = () => {
    setShifts(prev => prev.filter(s => !(s.employeeId === editingShift.employeeId && s.day === editingShift.day)));
    setIsModalOpen(false);
  };

  const calculateTotalHours = (employeeId: string) => {
    const empShifts = shifts.filter(s => s.employeeId === employeeId && !s.isOff);
    let total = 0;
    empShifts.forEach(s => {
      if (s.startTime && s.endTime) {
        const start = parseInt(s.startTime.split(':')[0]) + parseInt(s.startTime.split(':')[1] || '0')/60;
        const end = parseInt(s.endTime.split(':')[0]) + parseInt(s.endTime.split(':')[1] || '0')/60;
        let diff = end - start;
        if (diff < 0) diff += 24;
        total += diff;
      }
    });
    return total.toFixed(1);
  };

  return (
    <div className="space-y-6">
       <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
                <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                    <CalendarIcon className="w-6 h-6 text-blue-600" /> Schedule Manager
                    {isGuideActive && (
                        <button className="text-blue-500 animate-bounce" onClick={() => (window as any).triggerHelp?.('Schedule Grid')}>
                            <HelpCircle className="w-4 h-4" />
                        </button>
                    )}
                </h2>
                <div className="flex flex-wrap items-center gap-2 mt-2 print:hidden">
                    <div className="flex items-center bg-white rounded-lg shadow-sm border border-gray-200 p-1">
                        <button onClick={() => setCurrentDate(new Date(currentDate.setDate(currentDate.getDate() - 7)))} className="p-1 hover:bg-gray-100 rounded text-gray-500"><ChevronLeft className="w-5 h-5" /></button>
                        <div className="px-4 text-sm font-semibold text-gray-700 min-w-[140px] text-center">
                            {startOfWeek.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} - {weekDates[6].toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </div>
                        <button onClick={() => setCurrentDate(new Date(currentDate.setDate(currentDate.getDate() + 7)))} className="p-1 hover:bg-gray-100 rounded text-gray-500"><ChevronRight className="w-5 h-5" /></button>
                    </div>

                    <div className="relative group">
                        <select 
                            value={selectedRole}
                            onChange={(e) => {
                                if (e.target.value === 'EditDept') {
                                    setIsDeptModalOpen(true);
                                    setSelectedRole('All');
                                } else {
                                    setSelectedRole(e.target.value);
                                }
                            }}
                            className="pl-8 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-xs font-bold text-gray-600 outline-none focus:ring-2 focus:ring-blue-500 appearance-none shadow-sm cursor-pointer"
                        >
                            <option value="All">All Departments</option>
                            {roles.filter(r => r !== 'All').map(role => (
                                <option key={role as string} value={role as string}>{role as string}</option>
                            ))}
                            <option value="EditDept" className="text-blue-600 font-bold border-t">Manage Departments...</option>
                        </select>
                        <Filter className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-gray-400" />
                    </div>
                </div>
            </div>

            <div className="flex flex-wrap gap-2 print:hidden">
                <button 
                    onClick={() => onNavigate?.(AppModule.EMPLOYEES)}
                    className="bg-white text-blue-600 border border-blue-200 px-4 py-2 rounded-lg text-sm font-bold shadow-sm hover:bg-blue-50 flex items-center gap-2 transition-all active:scale-95"
                >
                    <UserPlus className="w-4 h-4" /> Add Team
                </button>

                <div className="relative">
                    <button 
                        onClick={() => setShowPublishMenu(!showPublishMenu)}
                        className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold shadow-sm hover:bg-blue-700 flex items-center gap-2 transition-all active:scale-95"
                    >
                        <Share2 className="w-4 h-4" /> Publish & Sync
                    </button>
                    {showPublishMenu && (
                        <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-xl shadow-2xl border border-gray-100 py-2 z-50 animate-in zoom-in-95 slide-in-from-top-2">
                            <div className="px-6 py-2 text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-50">Auto-Fill Integrations</div>
                            <button onClick={() => {}} className="w-full text-left px-6 py-3 hover:bg-blue-50 flex items-center gap-4 text-sm text-gray-700 transition-colors">
                                <Mail className="w-4 h-4 text-blue-600" /> <span className="font-medium">Email All Staff</span>
                            </button>
                            <button onClick={() => {}} className="w-full text-left px-6 py-3 hover:bg-blue-50 flex items-center gap-4 text-sm text-gray-700 transition-colors">
                                <MessageSquare className="w-4 h-4 text-green-600" /> <span className="font-medium">SMS Notifications</span>
                            </button>
                            <button onClick={() => {}} className="w-full text-left px-6 py-3 hover:bg-blue-50 flex items-center gap-4 text-sm text-gray-700 transition-colors border-t border-gray-50">
                                <Smartphone className="w-4 h-4 text-indigo-600" /> <span className="font-medium">Sync to Google Calendar</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>
       </div>

       <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden overflow-x-auto">
            <table className="w-full text-left border-collapse">
                <thead className="bg-gray-50 text-gray-600 text-xs uppercase font-bold">
                    <tr>
                        <th className="p-4 border-r border-gray-100 min-w-[200px] sticky left-0 bg-gray-50 z-20">Employee</th>
                        <th className="p-4 border-r border-gray-100 text-center w-20">Hrs</th>
                        {DAYS.map((day, i) => (
                            <th key={i} className="p-3 border-r border-gray-100 text-center min-w-[120px]">
                                <div className="font-bold text-gray-800">{day}</div>
                                <div className="text-[10px] text-gray-400 mt-0.5">{weekDates[i].getDate()}</div>
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                    {filteredEmployees.map(emp => (
                         <tr key={emp.id} className="hover:bg-gray-50 group">
                            <td className="p-4 border-r border-gray-100 sticky left-0 bg-white group-hover:bg-gray-50 z-10">
                                <div className="font-bold text-gray-700 text-sm">{emp.name}</div>
                                <div className="text-[10px] text-gray-400">{emp.role}</div>
                            </td>
                            <td className="p-4 text-center border-r border-gray-100 text-sm text-indigo-600 font-black">{calculateTotalHours(emp.id)}</td>
                            {DAYS.map((day, i) => {
                                const shift = shifts.find(s => s.employeeId === emp.id && s.day === day);
                                return (
                                    <td 
                                        key={i} 
                                        onClick={() => handleCellClick(emp, day)}
                                        className={`p-2 border-r border-gray-100 text-center cursor-pointer hover:bg-blue-50 h-20 relative group/cell transition-colors ${shift?.isOff ? 'bg-gray-50' : shift ? 'bg-blue-50/30' : ''}`}
                                    >
                                        {shift ? (
                                            shift.isOff ? (
                                                <span className="text-[10px] font-black text-gray-300 uppercase tracking-widest">OFF</span>
                                            ) : (
                                                <div className="flex flex-col items-center justify-center gap-1 animate-in fade-in zoom-in-95 duration-200">
                                                    <div className="text-[11px] font-black text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded border border-blue-200">{shift.startTime} - {shift.endTime}</div>
                                                    <div className="text-[9px] text-blue-400 font-bold uppercase">{shift.role}</div>
                                                </div>
                                            )
                                        ) : (
                                            <div className="flex flex-col items-center justify-center opacity-0 group-hover/cell:opacity-100 transition-opacity">
                                                <Plus className="w-4 h-4 text-blue-400" />
                                                <span className="text-[8px] font-bold text-blue-400 mt-1 uppercase">Add Shift</span>
                                            </div>
                                        )}
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
       </div>

       {/* Shift Input Modal */}
       {isModalOpen && (
           <div className="fixed inset-0 bg-stone-900/60 z-50 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in-95">
                    <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                        <div>
                            <h3 className="font-bold text-gray-800 text-sm">Set Shift: {editingShift.employeeName}</h3>
                            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">{editingShift.day} Department: {editingShift.role}</p>
                        </div>
                        <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
                    </div>
                    
                    <div className="p-6 space-y-6">
                        <div className="flex items-center justify-between bg-gray-50 p-3 rounded-xl border border-gray-100">
                            <span className="text-sm font-bold text-gray-600">Day Off</span>
                            <button 
                                onClick={() => setEditingShift({...editingShift, isOff: !editingShift.isOff})}
                                className={`w-12 h-6 rounded-full relative transition-colors ${editingShift.isOff ? 'bg-red-500' : 'bg-gray-300'}`}
                            >
                                <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${editingShift.isOff ? 'translate-x-6' : ''}`} />
                            </button>
                        </div>

                        {!editingShift.isOff && (
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Start Time</label>
                                    <div className="relative">
                                        <Clock className="absolute left-3 top-2.5 w-4 h-4 text-blue-500" />
                                        <input 
                                            type="time" 
                                            value={editingShift.startTime}
                                            onChange={(e) => setEditingShift({...editingShift, startTime: e.target.value})}
                                            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">End Time</label>
                                    <div className="relative">
                                        <Clock className="absolute left-3 top-2.5 w-4 h-4 text-orange-500" />
                                        <input 
                                            type="time" 
                                            value={editingShift.endTime}
                                            onChange={(e) => setEditingShift({...editingShift, endTime: e.target.value})}
                                            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                    
                    <div className="p-4 bg-gray-50 border-t border-gray-100 flex gap-2">
                        <button 
                            onClick={handleDeleteShift}
                            className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            title="Clear Shift"
                        >
                            <Trash2 className="w-5 h-5" />
                        </button>
                        <button 
                            onClick={handleSaveShift}
                            className="flex-1 bg-stone-800 text-white py-2.5 rounded-xl font-bold text-sm hover:bg-stone-900 transition-all flex items-center justify-center gap-2"
                        >
                            <Check className="w-4 h-4" /> Save Shift
                        </button>
                    </div>
                </div>
           </div>
       )}

       {/* Department Manager Modal */}
       {isDeptModalOpen && (
           <div className="fixed inset-0 bg-stone-900/60 z-50 flex items-center justify-center p-4">
               <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95">
                   <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                       <div>
                           <h3 className="text-lg font-bold text-gray-800">Department Manager</h3>
                           <p className="text-xs text-gray-500">Manage your organizational structure</p>
                       </div>
                       <button onClick={() => setIsDeptModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X className="w-6 h-6" /></button>
                   </div>
                   
                   <div className="p-6 space-y-3">
                        <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Active Departments</h4>
                        <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                            {roles.filter(r => r !== 'All').map(role => (
                                <div key={role as string} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100 group">
                                    {renamingDept === role ? (
                                        <div className="flex gap-2 w-full">
                                            <input 
                                                autoFocus
                                                value={newDeptName}
                                                onChange={(e) => setNewDeptName(e.target.value)}
                                                className="flex-1 text-sm border rounded-lg px-2 py-1 outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                                                onKeyDown={(e) => e.key === 'Enter' && handleRenameDept(role as string)}
                                            />
                                            <button onClick={() => handleRenameDept(role as string)} className="p-1 text-green-600 hover:bg-green-50 rounded"><Check className="w-5 h-5" /></button>
                                            <button onClick={() => setRenamingDept(null)} className="p-1 text-red-500 hover:bg-red-50 rounded"><X className="w-5 h-5" /></button>
                                        </div>
                                    ) : (
                                        <>
                                            <span className="text-sm font-bold text-gray-700">{role as string}</span>
                                            <button 
                                                onClick={() => { setRenamingDept(role as string); setNewDeptName(role as string); }}
                                                className="opacity-0 group-hover:opacity-100 p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                                            >
                                                <Edit2 className="w-4 h-4" />
                                            </button>
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                   </div>
                   <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-end">
                       <button onClick={() => setIsDeptModalOpen(false)} className="px-6 py-2 bg-stone-800 text-white rounded-lg text-sm font-bold hover:bg-stone-900">Close</button>
                   </div>
               </div>
           </div>
       )}
    </div>
  );
};
