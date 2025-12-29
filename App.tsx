
import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  Building2, 
  Package, 
  CalendarDays, 
  DollarSign, 
  UtensilsCrossed, 
  ShieldCheck, 
  Users, 
  Truck, 
  ChefHat,
  Calculator,
  HelpCircle,
  ToggleLeft,
  ToggleRight,
  Info
} from 'lucide-react';

import { AppModule, Employee, Shift, Invoice, BankTransaction, TipRecord } from './types';
import { InventoryManager } from './components/InventoryManager';
import { FinanceManager } from './components/FinanceManager';
import { MenuDesigner } from './components/MenuDesigner';
import { HygieneManager } from './components/HygieneManager';
import { RecipeManager } from './components/RecipeManager';
import { ScheduleManager } from './components/ScheduleManager';
import { EmployeeManager } from './components/EmployeeManager';
import { VendorManager } from './components/VendorManager';
import { CompanyManager } from './components/CompanyManager';
import { TipManager } from './components/TipManager';
import { ChatBot } from './components/ChatBot';

// --- NEW Helper Component: Help Icon ---
const HelpMarker: React.FC<{ active: boolean, fieldName: string, onTrigger: (name: string) => void }> = ({ active, fieldName, onTrigger }) => {
    if (!active) return null;
    return (
        <button 
            onClick={(e) => { e.stopPropagation(); onTrigger(fieldName); }}
            className="ml-1 text-blue-500 hover:text-blue-700 animate-pulse inline-flex items-center"
            title={`Learn how to use ${fieldName}`}
        >
            <HelpCircle className="w-3.5 h-3.5" />
        </button>
    );
};

function App() {
  const [activeModule, setActiveModule] = useState<AppModule>(AppModule.DASHBOARD);
  const [isGuideMode, setIsGuideMode] = useState(false);
  const [chatTrigger, setChatTrigger] = useState<string | undefined>(undefined);
  
  // Shared State
  const [employees, setEmployees] = useState<Employee[]>([
      { id: '1', name: 'John Doe', role: 'Head Chef', email: 'john@example.com', phone: '555-0101', status: 'Full-time', startDate: '2023-01-15', wage: 25, permissions: 'Manager', tasks: [] },
      { id: '2', name: 'Jane Smith', role: 'Server', email: 'jane@example.com', phone: '555-0102', status: 'Part-time', startDate: '2023-03-10', wage: 15, permissions: 'Staff', tasks: [] },
  ]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [bankTransactions, setBankTransactions] = useState<BankTransaction[]>([]);
  const [tipRecords, setTipRecords] = useState<TipRecord[]>([]);

  const triggerHelp = (fieldName: string) => {
      setChatTrigger(`Can you explain how to use the "${fieldName}" section?`);
      // Reset trigger shortly after to allow multiple clicks on the same icon
      setTimeout(() => setChatTrigger(undefined), 500);
  };

  const renderContent = () => {
    switch (activeModule) {
      case AppModule.DASHBOARD:
        return (
          <div className="space-y-6 animate-in fade-in">
             <h2 className="text-2xl font-bold text-gray-800 flex items-center">
                 Dashboard <HelpMarker active={isGuideMode} fieldName="Dashboard Overview" onTrigger={triggerHelp} />
             </h2>
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition" onClick={() => setActiveModule(AppModule.FINANCE)}>
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-sm font-medium text-gray-500">Total Revenue</p>
                            <h3 className="text-2xl font-bold text-gray-900 mt-1">$45,231</h3>
                        </div>
                        <div className="p-2 bg-green-50 text-green-600 rounded-lg">
                            <DollarSign className="w-6 h-6" />
                        </div>
                    </div>
                </div>
                {/* Other Stat Cards ... */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition" onClick={() => setActiveModule(AppModule.INVENTORY)}>
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-sm font-medium text-gray-500">Low Stock Items</p>
                            <h3 className="text-2xl font-bold text-red-600 mt-1">3 Items</h3>
                        </div>
                        <div className="p-2 bg-red-50 text-red-600 rounded-lg">
                            <Package className="w-6 h-6" />
                        </div>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition" onClick={() => setActiveModule(AppModule.EMPLOYEES)}>
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-sm font-medium text-gray-500">Active Staff</p>
                            <h3 className="text-2xl font-bold text-blue-600 mt-1">{employees.length}</h3>
                        </div>
                        <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                            <Users className="w-6 h-6" />
                        </div>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition" onClick={() => setActiveModule(AppModule.SCHEDULE)}>
                     <div className="flex justify-between items-start">
                        <div>
                            <p className="text-sm font-medium text-gray-500">Next Shift</p>
                            <h3 className="text-2xl font-bold text-purple-600 mt-1">Dinner</h3>
                        </div>
                        <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
                            <CalendarDays className="w-6 h-6" />
                        </div>
                    </div>
                </div>
             </div>
             
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center">
                        Quick Actions <HelpMarker active={isGuideMode} fieldName="Quick Action Buttons" onTrigger={triggerHelp} />
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                        <button onClick={() => setActiveModule(AppModule.INVENTORY)} className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 text-sm font-medium text-gray-700">
                            <Package className="w-4 h-4" /> Check Inventory
                        </button>
                        <button onClick={() => setActiveModule(AppModule.FINANCE)} className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 text-sm font-medium text-gray-700">
                            <DollarSign className="w-4 h-4" /> View P&L
                        </button>
                        <button onClick={() => setActiveModule(AppModule.SCHEDULE)} className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 text-sm font-medium text-gray-700">
                            <CalendarDays className="w-4 h-4" /> Schedule Staff
                        </button>
                        <button onClick={() => setActiveModule(AppModule.MENU)} className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 text-sm font-medium text-gray-700">
                            <UtensilsCrossed className="w-4 h-4" /> Edit Menu
                        </button>
                    </div>
                </div>
             </div>
          </div>
        );
      case AppModule.INVENTORY:
        return <InventoryManager invoices={invoices} setInvoices={setInvoices} setBankTransactions={setBankTransactions} />;
      case AppModule.FINANCE:
        return <FinanceManager employees={employees} tipRecords={tipRecords} invoices={invoices} setInvoices={setInvoices} bankTransactions={bankTransactions} setBankTransactions={setBankTransactions} />;
      case AppModule.MENU:
        return <MenuDesigner onNavigate={setActiveModule} />;
      case AppModule.HYGIENE:
        return <HygieneManager />;
      case AppModule.RECIPES:
        return <RecipeManager />;
      case AppModule.SCHEDULE:
        return <ScheduleManager employees={employees} setEmployees={setEmployees} shifts={shifts} setShifts={setShifts} onNavigate={setActiveModule} />;
      case AppModule.EMPLOYEES:
        return <EmployeeManager employees={employees} setEmployees={setEmployees} shifts={shifts} />;
      case AppModule.VENDORS:
        return <VendorManager />;
      case AppModule.COMPANY:
        return <CompanyManager />;
      case AppModule.TIPS:
        return <TipManager employees={employees} shifts={shifts} setTipRecords={setTipRecords} />;
      default:
        return <div>Select a module</div>;
    }
  };

  const navItems = [
    { module: AppModule.DASHBOARD, icon: LayoutDashboard, label: 'Dashboard' },
    { module: AppModule.INVENTORY, icon: Package, label: 'Inventory' },
    { module: AppModule.MENU, icon: UtensilsCrossed, label: 'Menu' },
    { module: AppModule.TIPS, icon: Calculator, label: 'Tips' },
    { module: AppModule.SCHEDULE, icon: CalendarDays, label: 'Schedule' },
    { module: AppModule.EMPLOYEES, icon: Users, label: 'Team' },
    { module: AppModule.RECIPES, icon: ChefHat, label: 'Recipes' },
    { module: AppModule.VENDORS, icon: Truck, label: 'Vendors' },
    { module: AppModule.HYGIENE, icon: ShieldCheck, label: 'Hygiene' },
    { module: AppModule.COMPANY, icon: Building2, label: 'Company' },
    { module: AppModule.FINANCE, icon: DollarSign, label: 'Finance' },
  ];

  return (
    <div className="flex h-screen bg-gray-50 font-sans overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex-shrink-0 flex flex-col">
        <div className="p-6 flex items-center gap-3 border-b border-gray-100">
          <div className="bg-stone-900 text-white p-2 rounded-lg">
             <UtensilsCrossed className="w-6 h-6" />
          </div>
          <span className="font-bold text-xl text-stone-900 tracking-tight">MISE AI</span>
        </div>
        
        <nav className="flex-1 overflow-y-auto p-4 space-y-1 no-scrollbar">
           {navItems.map((item) => (
             <button
                key={item.label}
                onClick={() => setActiveModule(item.module)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                  activeModule === item.module 
                    ? 'bg-stone-900 text-white shadow-lg shadow-stone-200' 
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
             >
                <item.icon className="w-5 h-5" />
                {item.label}
             </button>
           ))}
        </nav>

        <div className="p-4 border-t border-gray-100">
           <div className="flex items-center gap-3 px-4 py-2">
              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs">JD</div>
              <div className="overflow-hidden">
                 <p className="text-sm font-bold text-gray-900 truncate">John Doe</p>
                 <p className="text-xs text-gray-500 truncate">General Manager</p>
              </div>
           </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto flex flex-col">
        <header className="bg-white border-b border-gray-200 px-8 py-4 sticky top-0 z-40 flex justify-between items-center">
           <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-gray-800">{activeModule}</h1>
              <HelpMarker active={isGuideMode} fieldName={activeModule} onTrigger={triggerHelp} />
           </div>
           
           <div className="flex items-center gap-6">
              {/* Guide Mode Toggle */}
              <div className="flex items-center gap-2 bg-gray-100 px-3 py-1.5 rounded-full border border-gray-200 shadow-inner">
                  <span className={`text-[10px] font-black uppercase tracking-widest ${isGuideMode ? 'text-blue-600' : 'text-gray-400'}`}>
                      {isGuideMode ? 'Guide On' : 'Guide Off'}
                  </span>
                  <button 
                    onClick={() => setIsGuideMode(!isGuideMode)}
                    className="focus:outline-none"
                  >
                      {isGuideMode ? <ToggleRight className="w-7 h-7 text-blue-600" /> : <ToggleLeft className="w-7 h-7 text-gray-400" />}
                  </button>
              </div>

              <div className="flex gap-4">
                 <button className="text-sm text-gray-500 hover:text-gray-800 font-medium">Help</button>
                 <button className="text-sm text-gray-500 hover:text-gray-800 font-medium">Notifications</button>
              </div>
           </div>
        </header>
        <div className="p-8 flex-1">
           {renderContent()}
        </div>
      </main>

      {/* Floating ChatBot */}
      <ChatBot externalTrigger={chatTrigger} />
    </div>
  );
}

export default App;
