
import React, { useState } from 'react';
import { Users, UserPlus, Save, ArrowLeft, Shield, Mail, Phone, Calendar, DollarSign, CheckSquare, Square, Trash2, Plus, ListTodo, GripVertical, AlertCircle, Sparkles, Loader2, ChevronLeft, ChevronRight, Calculator, Coins } from 'lucide-react';
import { Employee, EmployeeTask, Shift } from '../types';
import { suggestEmployeeTasks } from '../services/geminiService';

interface EmployeeManagerProps {
  employees: Employee[];
  setEmployees: React.Dispatch<React.SetStateAction<Employee[]>>;
  shifts: Shift[];
}

export const EmployeeManager: React.FC<EmployeeManagerProps> = ({ employees, setEmployees, shifts }) => {
  const [view, setView] = useState<'list' | 'form'>('list');
  const [activeTab, setActiveTab] = useState<'details' | 'tasks' | 'schedule'>('details');
  const [currentEmployee, setCurrentEmployee] = useState<Employee>({
    id: '',
    name: '',
    role: '',
    email: '',
    phone: '',
    status: 'Full-time',
    startDate: '',
    wage: 0,
    permissions: 'Staff',
    tasks: [],
    isTipEligible: false
  });

  // Task Input State
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskDate, setNewTaskDate] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
  
  // AI Suggestion State
  const [isSuggestingTasks, setIsSuggestingTasks] = useState(false);
  const [suggestedTasks, setSuggestedTasks] = useState<any[]>([]);

  // Drag and Drop State
  const [draggedTaskIndex, setDraggedTaskIndex] = useState<number | null>(null);

  // Delete Confirmation State
  const [employeeToDelete, setEmployeeToDelete] = useState<string | null>(null);

  // --- CALENDAR STATE ---
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedRange, setSelectedRange] = useState<{start: Date | null, end: Date | null}>({ start: null, end: null });

  // --- HANDLERS: DIRECTORY ---
  const handleEdit = (employee?: Employee) => {
    setNewTaskDesc('');
    setNewTaskDate('');
    setNewTaskPriority('Medium');
    setSuggestedTasks([]);
    setActiveTab('details');
    if (employee) {
      setCurrentEmployee({ ...employee, tasks: employee.tasks || [], isTipEligible: employee.isTipEligible ?? false });
    } else {
      setCurrentEmployee({
        id: Date.now().toString(),
        name: '',
        role: '',
        email: '',
        phone: '',
        status: 'Full-time',
        startDate: new Date().toISOString().split('T')[0],
        wage: 0,
        permissions: 'Staff',
        tasks: [],
        isTipEligible: false
      });
    }
    setView('form');
  };

  const handleSaveEmployee = () => {
    if (!currentEmployee.name) return;
    setEmployees(prev => {
      const exists = prev.find(e => e.id === currentEmployee.id);
      if (exists) {
        return prev.map(e => e.id === currentEmployee.id ? currentEmployee : e);
      }
      return [...prev, currentEmployee];
    });
    setView('list');
  };

  const handleDeleteClick = (id: string) => {
    setEmployeeToDelete(id);
  };

  const confirmDeleteEmployee = () => {
    if (employeeToDelete) {
      setEmployees(prev => prev.filter(e => e.id !== employeeToDelete));
      setEmployeeToDelete(null);
    }
  };

  // --- HANDLERS: TASKS ---
  const handleAddTask = () => {
    if (!newTaskDesc) return;
    const newTask: EmployeeTask = {
      id: Date.now().toString(),
      description: newTaskDesc,
      dueDate: newTaskDate || new Date().toISOString().split('T')[0],
      isCompleted: false,
      priority: newTaskPriority
    };
    setCurrentEmployee(prev => ({
      ...prev,
      tasks: [...(prev.tasks || []), newTask]
    }));
    setNewTaskDesc('');
    setNewTaskDate('');
    setNewTaskPriority('Medium');
  };

  const toggleTaskStatus = (taskId: string) => {
    setCurrentEmployee(prev => ({
      ...prev,
      tasks: (prev.tasks || []).map(t => 
        t.id === taskId ? { ...t, isCompleted: !t.isCompleted } : t
      )
    }));
  };

  const removeTask = (taskId: string) => {
    setCurrentEmployee(prev => ({
      ...prev,
      tasks: (prev.tasks || []).filter(t => t.id !== taskId)
    }));
  };

  const generateTaskSuggestions = async () => {
    if (!currentEmployee.role) {
      alert("Please enter a Job Role first.");
      return;
    }
    setIsSuggestingTasks(true);
    setSuggestedTasks([]);
    try {
      const suggestions = await suggestEmployeeTasks(currentEmployee.role, currentEmployee.name);
      setSuggestedTasks(suggestions);
    } catch (error) {
      console.error(error);
      alert("Failed to generate suggestions.");
    } finally {
      setIsSuggestingTasks(false);
    }
  };

  const acceptSuggestion = (suggestion: any) => {
    const newTask: EmployeeTask = {
      id: Date.now().toString() + Math.random(),
      description: suggestion.description,
      dueDate: new Date().toISOString().split('T')[0], // Default to today
      isCompleted: false,
      priority: suggestion.priority || 'Medium'
    };
    setCurrentEmployee(prev => ({
      ...prev,
      tasks: [...(prev.tasks || []), newTask]
    }));
    // Remove from suggestions list
    setSuggestedTasks(prev => prev.filter(t => t !== suggestion));
  };

  // --- HANDLERS: CALENDAR ---
  const handlePrevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
  };

  const handleDateClick = (date: Date) => {
    if (!selectedRange.start || (selectedRange.start && selectedRange.end)) {
      setSelectedRange({ start: date, end: null });
    } else {
      if (date < selectedRange.start) {
        setSelectedRange({ start: date, end: selectedRange.start });
      } else {
        setSelectedRange({ start: selectedRange.start, end: date });
      }
    }
  };

  const renderCalendar = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDayIndex = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1; // Mon start
    const totalDays = lastDay.getDate();
    
    const days = [];
    for (let i = 0; i < startDayIndex; i++) {
      days.push(<div key={`empty-${i}`} className="h-20 bg-gray-50 border border-gray-100 opacity-50"></div>);
    }

    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    for (let d = 1; d <= totalDays; d++) {
      const date = new Date(year, month, d);
      // Check if this date has a shift
      const dayName = dayNames[date.getDay() === 0 ? 6 : date.getDay() - 1]; // map to Shift day string
      const hasShift = shifts.find(s => s.employeeId === currentEmployee.id && s.day === dayName && !s.isOff);
      
      const isSelected = selectedRange.start && date.toDateString() === selectedRange.start.toDateString();
      const isInRange = selectedRange.start && selectedRange.end && date >= selectedRange.start && date <= selectedRange.end;

      days.push(
        <div 
          key={d} 
          onClick={() => handleDateClick(date)}
          className={`h-20 border border-gray-100 p-1 cursor-pointer transition-colors relative flex flex-col ${
            isSelected ? 'bg-blue-100 ring-2 ring-blue-500 z-10' : isInRange ? 'bg-blue-50' : 'hover:bg-gray-50'
          }`}
        >
          <span className={`text-xs font-semibold ${isSelected ? 'text-blue-700' : 'text-gray-700'}`}>{d}</span>
          {hasShift && (
            <div className="mt-1 bg-green-100 text-green-700 text-[10px] px-1 py-0.5 rounded border border-green-200 truncate font-medium">
              {hasShift.startTime}-{hasShift.endTime}
            </div>
          )}
          {isInRange && (
             <div className="absolute inset-0 bg-blue-500/10 pointer-events-none"></div>
          )}
        </div>
      );
    }
    return days;
  };

  // --- DRAG AND DROP HANDLERS ---
  const handleDragStart = (index: number) => {
    setDraggedTaskIndex(index);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // Allows dropping
  };

  const handleDrop = (dropIndex: number) => {
    if (draggedTaskIndex === null || draggedTaskIndex === dropIndex) return;

    const updatedTasks = [...(currentEmployee.tasks || [])];
    const [draggedItem] = updatedTasks.splice(draggedTaskIndex, 1);
    updatedTasks.splice(dropIndex, 0, draggedItem);

    setCurrentEmployee(prev => ({
      ...prev,
      tasks: updatedTasks
    }));
    setDraggedTaskIndex(null);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'High': return 'bg-red-100 text-red-700 border-red-200';
      case 'Medium': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'Low': return 'bg-green-100 text-green-700 border-green-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getPriorityBorder = (priority: string) => {
    switch (priority) {
      case 'High': return 'border-l-4 border-l-red-500';
      case 'Medium': return 'border-l-4 border-l-yellow-500';
      case 'Low': return 'border-l-4 border-l-green-500';
      default: return 'border-l-4 border-l-gray-300';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
         <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" /> Employee Directory
         </h2>
      </div>

      {/* --- DIRECTORY VIEW --- */}
      {view === 'list' ? (
        <>
        <div className="flex justify-end">
            <button 
            onClick={() => handleEdit()}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 shadow-sm text-sm font-medium"
            >
            <UserPlus className="w-4 h-4" /> Add Employee
            </button>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <table className="w-full text-left">
            <thead className="bg-gray-50 text-gray-600 text-sm">
                <tr>
                <th className="p-4">Name</th>
                <th className="p-4">Role</th>
                <th className="p-4">Status</th>
                <th className="p-4">Tip Status</th>
                <th className="p-4">Tasks</th>
                <th className="p-4">Actions</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
                {employees.map(employee => {
                  const pendingTasks = (employee.tasks || []).filter(t => !t.isCompleted).length;
                  const hasHighPriority = (employee.tasks || []).some(t => !t.isCompleted && t.priority === 'High');
                  
                  return (
                    <tr key={employee.id} className="hover:bg-gray-50">
                        <td className="p-4">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs">
                            {employee.name.split(' ').map(n => n[0]).join('')}
                            </div>
                            <span className="font-medium text-gray-900">{employee.name}</span>
                        </div>
                        </td>
                        <td className="p-4 text-gray-600">{employee.role}</td>
                        <td className="p-4 text-gray-500 text-sm">{employee.status}</td>
                        <td className="p-4">
                        <span className={`px-2 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter border ${
                            employee.isTipEligible ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-gray-50 text-gray-400 border-gray-200'
                        }`}>
                            {employee.isTipEligible ? 'Tip Employee' : 'Non-Tip'}
                        </span>
                        </td>
                        <td className="p-4">
                            {pendingTasks > 0 ? (
                                <div className="flex gap-2 items-center">
                                  <span className="flex items-center gap-1 text-xs text-orange-600 font-medium bg-orange-50 px-2 py-1 rounded-full w-fit">
                                      <ListTodo className="w-3 h-3" /> {pendingTasks} Pending
                                  </span>
                                  {hasHighPriority && (
                                    <span className="flex items-center text-xs text-red-600 bg-red-50 px-1.5 py-0.5 rounded-full" title="High Priority Tasks">
                                      <AlertCircle className="w-3 h-3" />
                                    </span>
                                  )}
                                </div>
                            ) : (
                                <span className="text-xs text-gray-400">All Done</span>
                            )}
                        </td>
                        <td className="p-4 flex gap-3 items-center">
                        <button 
                            onClick={() => handleEdit(employee)}
                            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                        >
                            Edit Profile
                        </button>
                        <button 
                            onClick={() => handleDeleteClick(employee.id)}
                            className="text-red-400 hover:text-red-600 text-sm font-medium"
                            title="Delete Employee"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                        </td>
                    </tr>
                  );
                })}
            </tbody>
            </table>
        </div>
        </>
      ) : (
        <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="border-b border-gray-100 p-6 flex justify-between items-center bg-gray-50">
            <div className="flex items-center gap-4">
            <button onClick={() => setView('list')} className="text-gray-400 hover:text-gray-600">
                <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold text-gray-800">
                {currentEmployee.id ? 'Edit Employee Profile' : 'New Employee Onboarding'}
            </h2>
            </div>
            <button 
            onClick={handleSaveEmployee}
            className="flex items-center gap-2 px-6 py-2 bg-stone-700 text-white rounded-lg hover:bg-stone-800 font-medium text-sm"
            >
            <Save className="w-4 h-4" /> Save Record
            </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-gray-100 px-6">
            <button 
              onClick={() => setActiveTab('details')}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'details' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
              Details
            </button>
            <button 
              onClick={() => setActiveTab('tasks')}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'tasks' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
              Tasks & Duties
            </button>
            <button 
              onClick={() => setActiveTab('schedule')}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'schedule' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
              Schedule & Availability
            </button>
        </div>

        <div className="p-8">
            {/* --- DETAILS TAB --- */}
            {activeTab === 'details' && (
              <div className="space-y-8 animate-in fade-in">
                {/* Personal Info */}
                <div>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">Personal Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                    <input 
                        type="text" 
                        value={currentEmployee.name}
                        onChange={(e) => setCurrentEmployee({...currentEmployee,name: e.target.value})}
                        className="w-full border border-gray-300 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    </div>
                    <div className="relative">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                        <Mail className="absolute left-3 top-9 text-gray-400 w-4 h-4" />
                        <input 
                        type="email" 
                        value={currentEmployee.email}
                        onChange={(e) => setCurrentEmployee({...currentEmployee, email: e.target.value})}
                        className="w-full border border-gray-300 rounded-lg pl-9 p-2.5 outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    <div className="relative">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                        <Phone className="absolute left-3 top-9 text-gray-400 w-4 h-4" />
                        <input 
                        type="tel" 
                        value={currentEmployee.phone}
                        onChange={(e) => setCurrentEmployee({...currentEmployee, phone: e.target.value})}
                        className="w-full border border-gray-300 rounded-lg pl-9 p-2.5 outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                </div>
                </div>

                {/* Employment Info */}
                <div className="border-t border-gray-100 pt-6">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Employment Details</h3>
                        
                        {/* TIP ELIGIBILITY TOGGLE BUTTON */}
                        <div className="flex items-center gap-3 bg-indigo-50 px-4 py-1.5 rounded-full border border-indigo-100">
                            <span className={`text-[10px] font-black uppercase ${currentEmployee.isTipEligible ? 'text-indigo-700' : 'text-gray-400'}`}>
                                {currentEmployee.isTipEligible ? 'Tip Employee' : 'Non-Tip Employee'}
                            </span>
                            <button 
                                onClick={() => setCurrentEmployee({...currentEmployee, isTipEligible: !currentEmployee.isTipEligible})}
                                className={`w-10 h-5 rounded-full relative transition-colors ${currentEmployee.isTipEligible ? 'bg-indigo-600' : 'bg-gray-300'}`}
                            >
                                <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform shadow-sm ${currentEmployee.isTipEligible ? 'translate-x-5' : ''}`} />
                            </button>
                        </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Job Role</label>
                        <input 
                        type="text" 
                        value={currentEmployee.role}
                        onChange={(e) => setCurrentEmployee({...currentEmployee, role: e.target.value})}
                        className="w-full border border-gray-300 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g. Head Chef"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                        <select 
                        value={currentEmployee.status}
                        onChange={(e) => setCurrentEmployee({...currentEmployee, status: e.target.value as any})}
                        className="w-full border border-gray-300 rounded-lg p-2.5 outline-none bg-white"
                        >
                        <option value="Full-time">Full-time</option>
                        <option value="Part-time">Part-time</option>
                        </select>
                    </div>
                    <div className="relative">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                        <Calendar className="absolute left-3 top-9 text-gray-400 w-4 h-4" />
                        <input 
                        type="date" 
                        value={currentEmployee.startDate}
                        onChange={(e) => setCurrentEmployee({...currentEmployee, startDate: e.target.value})}
                        className="w-full border border-gray-300 rounded-lg pl-9 p-2.5 outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    <div className="relative">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Hourly Wage / Salary</label>
                        <DollarSign className="absolute left-3 top-9 text-gray-400 w-4 h-4" />
                        <input 
                        type="number" 
                        value={currentEmployee.wage}
                        onChange={(e) => setCurrentEmployee({...currentEmployee, wage: parseFloat(e.target.value)})}
                        className="w-full border border-gray-300 rounded-lg pl-9 p-2.5 outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    </div>
                </div>

                {/* Permissions */}
                <div className="border-t border-gray-100 pt-6">
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <Shield className="w-4 h-4" /> Access Permissions
                    </h3>
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                    <div className="flex gap-4">
                        {['Admin', 'Manager', 'Staff'].map((perm) => (
                        <label key={perm} className="flex items-center gap-2 cursor-pointer">
                            <input 
                            type="radio" 
                            name="permissions"
                            value={perm}
                            checked={currentEmployee.permissions === perm}
                            onChange={(e) => setCurrentEmployee({...currentEmployee, permissions: e.target.value as any})}
                            className="text-blue-600 focus:ring-blue-500"
                            />
                            <span className="text-sm font-medium text-gray-700">{perm}</span>
                        </label>
                        ))}
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                        * Admin: Full access.<br/>
                        * Manager: Inventory & Schedules.<br/>
                        * Staff: View only.
                    </p>
                    </div>
                </div>
              </div>
            )}

            {/* --- TASKS TAB --- */}
            {activeTab === 'tasks' && (
              <div className="animate-in fade-in">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2">
                      <CheckSquare className="w-4 h-4" /> Assigned Tasks
                  </h3>
                  <button 
                    onClick={generateTaskSuggestions}
                    disabled={isSuggestingTasks || !currentEmployee.role}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg text-xs font-bold hover:opacity-90 transition-opacity disabled:opacity-50"
                  >
                    {isSuggestingTasks ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                    AI Suggest Tasks
                  </button>
                </div>

                {/* AI Suggestions Panel */}
                {suggestedTasks.length > 0 && (
                  <div className="mb-4 bg-purple-50 p-3 rounded-lg border border-purple-100 animate-in fade-in slide-in-from-top-2">
                     <h4 className="text-xs font-bold text-purple-800 mb-2 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> Suggested for {currentEmployee.role}
                     </h4>
                     <div className="space-y-2">
                        {suggestedTasks.map((suggestion, idx) => (
                           <div key={idx} className="flex justify-between items-center bg-white p-2 rounded border border-purple-100 shadow-sm">
                              <div className="flex-1">
                                 <p className="text-sm text-gray-800 font-medium">{suggestion.description}</p>
                                 <span className={`text-[10px] px-1.5 py-0.5 rounded-full border ${getPriorityColor(suggestion.priority)}`}>
                                    {suggestion.priority}
                                 </span>
                              </div>
                              <button 
                                onClick={() => acceptSuggestion(suggestion)}
                                className="ml-2 bg-purple-600 text-white p-1 rounded hover:bg-purple-700"
                                title="Add to Tasks"
                              >
                                 <Plus className="w-4 h-4" />
                              </button>
                           </div>
                        ))}
                     </div>
                  </div>
                )}
                
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                    {/* Add Task Input */}
                    <div className="flex flex-col gap-3 mb-4">
                        <div className="flex gap-2">
                            <input 
                                type="text" 
                                placeholder="New task description..." 
                                value={newTaskDesc}
                                onChange={(e) => setNewTaskDesc(e.target.value)}
                                className="flex-1 border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                onKeyDown={(e) => e.key === 'Enter' && handleAddTask()}
                            />
                            <input 
                                type="date"
                                value={newTaskDate}
                                onChange={(e) => setNewTaskDate(e.target.value)}
                                className="border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none w-36"
                            />
                            <button 
                                onClick={handleAddTask} 
                                className="bg-blue-600 text-white px-4 rounded-lg hover:bg-blue-700 flex items-center justify-center font-bold text-sm"
                                title="Add Task"
                            >
                                <Plus className="w-4 h-4 mr-1" /> Add
                            </button>
                        </div>
                        
                        {/* Priority Selector (Segmented Button) */}
                        <div className="flex items-center gap-2">
                           <span className="text-xs font-medium text-gray-500">Priority:</span>
                           <div className="flex bg-gray-200/50 p-1 rounded-lg gap-1">
                                {['High', 'Medium', 'Low'].map((p) => (
                                    <button
                                        key={p}
                                        onClick={() => setNewTaskPriority(p as any)}
                                        className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                                            newTaskPriority === p
                                            ? (p === 'High' ? 'bg-white text-red-600 shadow-sm border border-red-100' : p === 'Medium' ? 'bg-white text-yellow-600 shadow-sm border border-yellow-100' : 'bg-white text-green-600 shadow-sm border border-green-100')
                                            : 'text-gray-500 hover:bg-gray-200 hover:text-gray-700'
                                        }`}
                                    >
                                        {p}
                                    </button>
                                ))}
                           </div>
                        </div>
                    </div>

                    {/* Task List */}
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                        {(currentEmployee.tasks || []).length === 0 ? (
                            <p className="text-sm text-gray-400 italic text-center py-4">No tasks assigned to this employee yet.</p>
                        ) : (
                            (currentEmployee.tasks || []).map((task, index) => (
                                <div 
                                    key={task.id} 
                                    draggable
                                    onDragStart={() => handleDragStart(index)}
                                    onDragOver={handleDragOver}
                                    onDrop={() => handleDrop(index)}
                                    className={`flex items-center justify-between p-3 bg-white rounded-r-lg rounded-l-md border-y border-r border-gray-200 shadow-sm cursor-move group hover:shadow-md transition-all ${getPriorityBorder(task.priority)} ${
                                        draggedTaskIndex === index ? 'opacity-40 bg-gray-50 ring-2 ring-blue-200' : ''
                                    }`}
                                >
                                    <div className="flex items-center gap-3 flex-1">
                                        <div className="text-gray-300 cursor-grab active:cursor-grabbing hover:text-gray-500 transition-colors">
                                            <GripVertical className="w-4 h-4" />
                                        </div>
                                        <button 
                                            onClick={() => toggleTaskStatus(task.id)}
                                            className="text-gray-400 hover:text-blue-600 transition-colors"
                                        >
                                            {task.isCompleted ? (
                                                <CheckSquare className="w-5 h-5 text-green-600" />
                                            ) : (
                                                <Square className="w-5 h-5" />
                                            )}
                                        </button>
                                        <div className={task.isCompleted ? 'opacity-50 line-through transition-opacity flex-1' : 'transition-opacity flex-1'}>
                                            <div className="flex items-center gap-2">
                                                <p className="text-sm font-medium text-gray-800">{task.description}</p>
                                                <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold uppercase ${getPriorityColor(task.priority)}`}>
                                                    {task.priority}
                                                </span>
                                            </div>
                                            <p className="text-xs text-gray-500">Due: {task.dueDate}</p>
                                        </div>
                                    </div>
                                    <button 
                                        onClick={() => removeTask(task.id)} 
                                        className="text-gray-300 hover:text-red-500 p-1 rounded hover:bg-red-50 transition-colors ml-2"
                                        title="Delete Task"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                    {(currentEmployee.tasks || []).length > 1 && (
                        <p className="text-[10px] text-gray-400 text-center mt-2 italic flex items-center justify-center gap-1">
                           <GripVertical className="w-3 h-3" /> Drag and drop to reorder tasks
                        </p>
                    )}
                </div>
              </div>
            )}

            {/* --- SCHEDULE TAB --- */}
            {activeTab === 'schedule' && (
              <div className="animate-in fade-in space-y-4">
                 <div className="flex justify-between items-center mb-4">
                    <div>
                       <h3 className="text-sm font-bold text-gray-800">Shift Calendar</h3>
                       <p className="text-xs text-gray-500">View shifts and set availability.</p>
                    </div>
                    <div className="flex gap-2">
                       <button onClick={handlePrevMonth} className="p-1 hover:bg-gray-100 rounded"><ChevronLeft className="w-4 h-4" /></button>
                       <span className="text-sm font-semibold">{currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
                       <button onClick={handleNextMonth} className="p-1 hover:bg-gray-100 rounded"><ChevronRight className="w-4 h-4" /></button>
                    </div>
                 </div>

                 <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                    <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50">
                        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
                           <div key={d} className="py-2 text-center text-xs font-semibold text-gray-500 uppercase">{d}</div>
                        ))}
                    </div>
                    <div className="grid grid-cols-7">
                        {renderCalendar()}
                    </div>
                 </div>

                 {selectedRange.start && (
                    <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 flex justify-between items-center animate-in slide-in-from-bottom-2">
                       <div>
                          <span className="text-xs font-bold text-blue-800 block mb-1">Selected Period</span>
                          <span className="text-sm text-blue-700">
                             {selectedRange.start.toLocaleDateString()} 
                             {selectedRange.end ? ` - ${selectedRange.end.toLocaleDateString()}` : ''}
                          </span>
                       </div>
                       <div className="flex gap-2">
                          <button className="text-xs bg-white text-gray-700 px-3 py-1.5 rounded border border-gray-200 hover:bg-gray-50">
                             Mark Unavailable
                          </button>
                          <button className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded hover:bg-blue-700 font-medium">
                             Request Time Off
                          </button>
                       </div>
                    </div>
                 )}
              </div>
            )}
        </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {employeeToDelete && (
        <div className="fixed inset-0 bg-stone-900/60 z-50 flex items-center justify-center p-4">
           <div className="bg-white rounded-xl shadow-lg w-full max-w-sm p-6 animate-in zoom-in-95">
              <div className="flex items-center gap-3 mb-4 text-red-600">
                  <div className="bg-red-100 p-2 rounded-full">
                      <AlertCircle className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900">Confirm Deletion</h3>
              </div>
              
              <p className="text-sm text-gray-600 mb-6 leading-relaxed">
                  Are you sure you want to delete this employee record? <br/>
                  <span className="font-semibold text-gray-800">This action cannot be undone.</span>
              </p>
              
              <div className="flex justify-end gap-3">
                  <button 
                      onClick={() => setEmployeeToDelete(null)}
                      className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition-colors"
                  >
                      Cancel
                  </button>
                  <button 
                      onClick={confirmDeleteEmployee}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-bold hover:bg-red-700 shadow-sm transition-colors"
                  >
                      Delete Record
                  </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};
