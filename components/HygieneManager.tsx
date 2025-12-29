
import React, { useState } from 'react';
import { Thermometer, ShieldCheck, AlertOctagon, Camera, BookOpen, Settings, Key, Book, Briefcase, FileText, Sparkles, Loader2, Save, Plus, Trash2, X, CheckCircle, List } from 'lucide-react';
import { askGemini } from '../services/geminiService';

export const HygieneManager: React.FC = () => {
  // --- HYGIENE STATE ---
  const [temps] = useState([
    { area: 'Walk-in Fridge', temp: 36, unit: 'F', status: 'OK' },
    { area: 'Freezer', temp: -2, unit: 'F', status: 'OK' },
    { area: 'Prep Line', temp: 45, unit: 'F', status: 'Warning' },
  ]);
  const [iotApiKey, setIotApiKey] = useState('');
  const [isKeySaved, setIsKeySaved] = useState(false);

  // --- HANDBOOK & JOB DESC STATE ---
  const [activeModal, setActiveModal] = useState<'none' | 'handbook' | 'jobs'>('none');
  
  // Handbook
  const [handbookContent, setHandbookContent] = useState(`## EMPLOYEE HYGIENE & SAFETY HANDBOOK

### 1. Handwashing Protocols
- **When to Wash:** Immediately upon entering the kitchen, after using the restroom, after touching face/hair/phone, after handling raw meat/poultry, and after cleaning tasks.
- **How to Wash:** Wet hands with warm water (min 100°F), apply soap, scrub for at least 20 seconds (including under nails and between fingers), rinse, and dry with a single-use paper towel.
- **Hand Sanitizer:** Use as a supplement, NOT a replacement for washing.

### 2. Temperature Logs & Food Safety
- **Cold Storage:** Refrigerators must be kept at 41°F (5°C) or lower. Freezers at 0°F (-18°C).
- **Hot Holding:** Hot foods must be maintained at 135°F (57°C) or higher.
- **Logs:** Shift leads must record equipment temperatures twice daily (10:00 AM / 4:00 PM) in the IoT Dashboard or manual logbook.
- **Danger Zone:** Discard food left in the danger zone (41°F - 135°F) for more than 4 hours.

### 3. Cross-Contamination Prevention
- **Color-Coded Boards:** 
  - 🔴 Red: Raw Red Meat
  - 🟡 Yellow: Raw Poultry
  - 🔵 Blue: Raw Seafood
  - 🟢 Green: Produce
  - ⚪ White: Dairy / Ready-to-Eat
- **Storage Hierarchy:** Store Ready-to-Eat foods at the top, Raw Seafood/Whole Meats in the middle, and Raw Poultry at the very bottom to prevent drip contamination.
- **Sanitization:** Sanitize prep surfaces and knives immediately after switching ingredients.`);

  const [isGeneratingHandbook, setIsGeneratingHandbook] = useState(false);

  // Job Descriptions
  interface JobRole {
    id: string;
    title: string;
    description: string; // Overview
    responsibilities: string[]; // Structured list
  }
  const [jobRoles, setJobRoles] = useState<JobRole[]>([
    { 
      id: '1', 
      title: 'General Manager', 
      description: 'Responsible for overall daily operations, staff management, and financial reporting. Ensures the restaurant meets all health and safety standards.', 
      responsibilities: ['Oversee P&L and financial goals', 'Manage staff scheduling and hiring', 'Ensure food safety compliance', 'Handle guest complaints'] 
    },
    { 
      id: '2', 
      title: 'Head Chef', 
      description: 'Leads the kitchen staff in food preparation and menu execution. Maintains high standards for food quality and kitchen hygiene.', 
      responsibilities: ['Menu development and costing', 'Supervise kitchen prep and service', 'Manage inventory and ordering', 'Train kitchen staff on hygiene']
    },
    { 
      id: '3', 
      title: 'Server', 
      description: 'The face of the restaurant, responsible for providing excellent customer service and ensuring guest satisfaction.', 
      responsibilities: ['Greet and seat guests', 'Take orders accurately', 'Deliver food and beverages', 'Process payments']
    },
    { 
      id: '4', 
      title: 'Dishwasher', 
      description: 'Maintains cleanliness of the kitchen and dining ware. Vital for restaurant sanitation and efficiency.', 
      responsibilities: ['Wash and sanitize dishes', 'Maintain dish machine', 'Keep dish area clean', 'Assist with kitchen cleaning']
    },
  ]);
  const [selectedRole, setSelectedRole] = useState<JobRole>(jobRoles[0]);
  const [isGeneratingJob, setIsGeneratingJob] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [isAddingRole, setIsAddingRole] = useState(false);
  const [newResponsibility, setNewResponsibility] = useState('');

  // --- HANDLERS: IOT ---
  const handleSaveKey = () => {
    if (iotApiKey) {
      setIsKeySaved(true);
      setTimeout(() => setIsKeySaved(false), 2000);
    }
  };

  // --- HANDLERS: HANDBOOK ---
  const generateHandbook = async () => {
    setIsGeneratingHandbook(true);
    const prompt = `Write a comprehensive Employee Handbook for a modern restaurant, focusing on HEALTH, SAFETY, and HYGIENE standards. 
    Include the following sections with specific details:
    1. Handwashing Protocols (Step-by-step, when to wash)
    2. Safe Food Handling Protocols (Handling raw vs cooked, Thawing methods, Washing produce)
    3. Temperature Logs (Fridge/Freezer standards, Danger Zone)
    4. Cross-Contamination Prevention (Color codes, storage hierarchy)
    5. Personal Grooming & Dress Code
    6. Workplace Safety & Accident Reporting
    7. Code of Conduct
    8. Emergency Procedures
    
    Tone: Professional, strict on safety, yet welcoming.`;
    
    try {
      const text = await askGemini(prompt);
      setHandbookContent(text);
    } catch (e) {
      console.error(e);
      alert("Failed to generate handbook.");
    } finally {
      setIsGeneratingHandbook(false);
    }
  };

  // --- HANDLERS: JOB DESCRIPTIONS ---
  const handleAddRole = () => {
    if (!newRoleName) return;
    const newRole: JobRole = { 
      id: Date.now().toString(), 
      title: newRoleName, 
      description: '', 
      responsibilities: [] 
    };
    setJobRoles([...jobRoles, newRole]);
    setSelectedRole(newRole);
    setNewRoleName('');
    setIsAddingRole(false);
  };

  const handleDeleteRole = (id: string) => {
    if (confirm('Delete this role template?')) {
        const newRoles = jobRoles.filter(r => r.id !== id);
        setJobRoles(newRoles);
        if (selectedRole.id === id && newRoles.length > 0) {
            setSelectedRole(newRoles[0]);
        }
    }
  };

  const updateRoleDescription = (desc: string) => {
    const updatedRole = { ...selectedRole, description: desc };
    setSelectedRole(updatedRole);
    setJobRoles(prev => prev.map(r => r.id === selectedRole.id ? updatedRole : r));
  };

  const addResponsibility = () => {
    if (!newResponsibility.trim()) return;
    const updatedList = [...(selectedRole.responsibilities || []), newResponsibility.trim()];
    const updatedRole = { ...selectedRole, responsibilities: updatedList };
    setSelectedRole(updatedRole);
    setJobRoles(prev => prev.map(r => r.id === selectedRole.id ? updatedRole : r));
    setNewResponsibility('');
  };

  const removeResponsibility = (index: number) => {
    const updatedList = selectedRole.responsibilities.filter((_, i) => i !== index);
    const updatedRole = { ...selectedRole, responsibilities: updatedList };
    setSelectedRole(updatedRole);
    setJobRoles(prev => prev.map(r => r.id === selectedRole.id ? updatedRole : r));
  };

  const generateJobDescription = async () => {
    if (!selectedRole) return;
    setIsGeneratingJob(true);
    
    // Updated prompt to ask for JSON structure
    const prompt = `Write a job description for a Restaurant ${selectedRole.title}.
    Return a STRICT JSON object with two fields:
    1. "overview": A 2-3 sentence summary of the role.
    2. "responsibilities": An array of strings, listing 5-7 key specific responsibilities, emphasizing Food Safety & Hygiene where relevant.
    
    Do not include markdown formatting like \`\`\`json. Just the raw JSON string.`;

    try {
        const text = await askGemini(prompt);
        // Robust JSON parsing
        let cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
        const jsonStart = cleanText.indexOf('{');
        const jsonEnd = cleanText.lastIndexOf('}');
        if (jsonStart !== -1 && jsonEnd !== -1) {
            cleanText = cleanText.substring(jsonStart, jsonEnd + 1);
        }
        
        const data = JSON.parse(cleanText);
        
        if (data.overview && Array.isArray(data.responsibilities)) {
            const updatedRole = { 
                ...selectedRole, 
                description: data.overview,
                responsibilities: data.responsibilities 
            };
            setSelectedRole(updatedRole);
            setJobRoles(prev => prev.map(r => r.id === selectedRole.id ? updatedRole : r));
        } else {
            // Fallback if structure is wrong
            updateRoleDescription(text);
        }
    } catch (e) {
        console.error("Failed to parse AI response", e);
        // If JSON parse fails, just dump text to description
        alert("AI generated text format was unexpected. Please try again.");
    } finally {
        setIsGeneratingJob(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-800">Hygiene & Safety</h2>
        <div className="flex gap-2 flex-wrap">
            <button 
                onClick={() => setActiveModal('handbook')}
                className="flex items-center gap-2 bg-white text-blue-600 px-3 py-2 rounded-lg hover:bg-blue-50 text-sm font-medium border border-blue-200 shadow-sm"
            >
                <Book className="w-4 h-4" /> Employee Handbook
            </button>
            <button 
                onClick={() => setActiveModal('jobs')}
                className="flex items-center gap-2 bg-white text-purple-600 px-3 py-2 rounded-lg hover:bg-purple-50 text-sm font-medium border border-purple-200 shadow-sm"
            >
                <Briefcase className="w-4 h-4" /> Job Descriptions
            </button>
            <button className="flex items-center gap-2 bg-red-50 text-red-600 px-3 py-2 rounded-lg hover:bg-red-100 text-sm font-medium border border-red-200">
                <BookOpen className="w-4 h-4" /> 50 States Health Codes
            </button>
        </div>
      </div>

      {/* IoT Configuration Section */}
      <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
        <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2 text-sm">
          <Settings className="w-4 h-4 text-gray-500" /> IoT Sensor Configuration
        </h3>
        <div className="flex flex-col md:flex-row gap-3 items-end md:items-center">
          <div className="flex-1 w-full">
            <label className="block text-xs font-semibold text-gray-500 mb-1">Govee / IoT Device API Key</label>
            <div className="relative">
              <Key className="absolute left-3 top-2.5 text-gray-400 w-4 h-4" />
              <input 
                type="password" 
                value={iotApiKey}
                onChange={(e) => setIotApiKey(e.target.value)}
                placeholder="Enter your API Key here..." 
                className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>
          <button 
            onClick={handleSaveKey}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${
              isKeySaved 
                ? 'bg-green-600 text-white' 
                : 'bg-stone-700 text-white hover:bg-stone-800'
            }`}
          >
            {isKeySaved ? 'Saved!' : 'Connect Sensor'}
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-2">
          Enter the API Key provided by your IoT device manufacturer (e.g. Govee Home App) to enable real-time monitoring.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {temps.map((t, idx) => (
          <div key={idx} className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500 mb-1">{t.area}</p>
              <h3 className="text-3xl font-bold text-gray-800">{t.temp}°{t.unit}</h3>
            </div>
            <div className={`p-3 rounded-full ${t.status === 'OK' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
              <Thermometer className="w-6 h-6" />
            </div>
          </div>
        ))}
      </div>

      {/* IoT Alert Section */}
      <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg flex items-start justify-between">
        <div>
           <h4 className="font-bold text-red-800 flex items-center gap-2">
             <AlertOctagon className="w-5 h-5" /> IoT Alert: Prep Line Temp High
           </h4>
           <p className="text-sm text-red-700 mt-1">
             Sensor Govee-H5075 reports 45°F for 30 minutes. Risk of spoilage.
           </p>
        </div>
        <button className="bg-white text-red-600 text-xs px-3 py-1 rounded border border-red-200 hover:bg-red-50">
          Send Warning
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* AI Documentation Generator Section */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h3 className="font-bold text-lg text-gray-800 mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-600" /> AI Documentation Generator
            </h3>
            <div className="grid grid-cols-1 gap-4">
                <button 
                  onClick={() => { setActiveModal('handbook'); }}
                  className="flex items-center justify-between p-4 bg-purple-50 rounded-xl border border-purple-100 hover:bg-purple-100 transition text-left group"
                >
                   <div>
                      <h4 className="font-bold text-purple-900">Employee Handbook</h4>
                      <p className="text-xs text-purple-700 mt-1">Generate hygiene, safety & food handling protocols.</p>
                   </div>
                   <div className="bg-white p-2 rounded-lg text-purple-600 shadow-sm group-hover:scale-110 transition-transform">
                      <Book className="w-5 h-5" />
                   </div>
                </button>
                <button 
                  onClick={() => { setActiveModal('jobs'); }}
                  className="flex items-center justify-between p-4 bg-blue-50 rounded-xl border border-blue-100 hover:bg-blue-100 transition text-left group"
                >
                   <div>
                      <h4 className="font-bold text-blue-900">Job Role Descriptions</h4>
                      <p className="text-xs text-blue-700 mt-1">Define responsibilities for staff members.</p>
                   </div>
                   <div className="bg-white p-2 rounded-lg text-blue-600 shadow-sm group-hover:scale-110 transition-transform">
                      <Briefcase className="w-5 h-5" />
                   </div>
                </button>
            </div>
          </div>

          {/* AI Inspection */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h3 className="font-bold text-lg text-gray-800 mb-4 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-blue-600" /> AI Hygiene Inspection
            </h3>
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center bg-gray-50 hover:bg-gray-100 transition cursor-pointer h-full flex flex-col justify-center items-center">
              <Camera className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-gray-600">Upload CCTV or Photo for Analysis</p>
              <p className="text-xs text-gray-400 mt-1">Detects cleanliness, attire violations, and clutter.</p>
            </div>
          </div>
      </div>

      {/* --- HANDBOOK MODAL --- */}
      {activeModal === 'handbook' && (
        <div className="fixed inset-0 bg-stone-900/60 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95">
                <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
                    <h3 className="font-bold text-gray-800 flex items-center gap-2">
                        <Book className="w-5 h-5 text-blue-600" /> Employee Handbook (Safety & Policies)
                    </h3>
                    <button onClick={() => setActiveModal('none')} className="text-gray-500 hover:text-gray-800">
                        <X className="w-6 h-6" />
                    </button>
                </div>
                
                <div className="flex-1 flex flex-col lg:flex-row p-0 overflow-hidden">
                    {/* Sidebar */}
                    <div className="w-full lg:w-1/4 bg-gray-50 border-r border-gray-100 p-4 space-y-4">
                         <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg text-xs text-blue-800">
                             <strong>Tip:</strong> Keep your safety protocols up to date. Use AI to draft standard procedures.
                         </div>
                         <div className="space-y-2">
                            <button 
                                onClick={generateHandbook}
                                disabled={isGeneratingHandbook}
                                className="w-full bg-white border border-gray-300 py-2 px-3 rounded-lg text-xs font-bold hover:bg-gray-50 flex items-center justify-center gap-2"
                            >
                                {isGeneratingHandbook ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3 text-purple-600" />}
                                Generate with AI
                            </button>
                            <button 
                                onClick={() => alert("Saved!")}
                                className="w-full bg-blue-600 text-white py-2 px-3 rounded-lg text-xs font-bold hover:bg-blue-700 flex items-center justify-center gap-2"
                            >
                                <Save className="w-3 h-3" /> Save Changes
                            </button>
                            <button className="w-full bg-white text-gray-600 border border-gray-200 py-2 px-3 rounded-lg text-xs font-medium hover:bg-gray-50 flex items-center justify-center gap-2">
                                <FileText className="w-3 h-3" /> Export PDF
                            </button>
                        </div>
                    </div>

                    {/* Editor */}
                    <div className="flex-1 flex flex-col relative bg-white">
                        <div className="bg-gray-100 px-4 py-2 border-b border-gray-200 flex justify-between items-center">
                            <span className="text-xs font-bold text-gray-500 uppercase">Document Editor</span>
                            {handbookContent && <span className="text-xs text-green-600 flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Ready</span>}
                        </div>
                        <textarea 
                            value={handbookContent}
                            onChange={(e) => setHandbookContent(e.target.value)}
                            placeholder="Click 'Generate with AI' to draft your health & safety handbook..."
                            className="flex-1 w-full p-6 focus:outline-none text-sm text-gray-700 leading-relaxed resize-none font-serif"
                        />
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* --- JOB DESCRIPTIONS MODAL --- */}
      {activeModal === 'jobs' && (
        <div className="fixed inset-0 bg-stone-900/60 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95">
                <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
                    <h3 className="font-bold text-gray-800 flex items-center gap-2">
                        <Briefcase className="w-5 h-5 text-purple-600" /> Job Descriptions & Responsibilities
                    </h3>
                    <button onClick={() => setActiveModal('none')} className="text-gray-500 hover:text-gray-800">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <div className="flex-1 flex overflow-hidden">
                    {/* Sidebar List */}
                    <div className="w-1/3 bg-gray-50 border-r border-gray-100 flex flex-col overflow-hidden">
                        <div className="p-3 border-b border-gray-200 flex justify-between items-center bg-white">
                            <h3 className="font-bold text-gray-700 text-xs uppercase">Roles</h3>
                            <button onClick={() => setIsAddingRole(true)} className="text-blue-600 hover:bg-blue-50 p-1 rounded"><Plus className="w-4 h-4" /></button>
                        </div>
                        
                        {isAddingRole && (
                            <div className="p-2 bg-blue-50 border-b border-blue-100 flex gap-2">
                                <input 
                                    value={newRoleName}
                                    onChange={(e) => setNewRoleName(e.target.value)}
                                    placeholder="New Role Name"
                                    className="flex-1 text-xs border rounded px-2 py-1"
                                    autoFocus
                                />
                                <button onClick={handleAddRole} className="text-xs bg-blue-600 text-white px-2 rounded">Add</button>
                                <button onClick={() => setIsAddingRole(false)} className="text-xs text-gray-500 px-1">X</button>
                            </div>
                        )}

                        <div className="flex-1 overflow-y-auto">
                            {jobRoles.map(role => (
                                <div 
                                    key={role.id}
                                    onClick={() => setSelectedRole(role)}
                                    className={`p-3 border-b border-gray-100 cursor-pointer hover:bg-white group flex justify-between items-center ${
                                        selectedRole?.id === role.id ? 'bg-white border-l-4 border-l-purple-600 shadow-sm' : ''
                                    }`}
                                >
                                    <span className={`text-sm font-medium ${selectedRole?.id === role.id ? 'text-purple-700' : 'text-gray-700'}`}>
                                        {role.title}
                                    </span>
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); handleDeleteRole(role.id); }}
                                        className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500"
                                    >
                                        <Trash2 className="w-3 h-3" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Main Content */}
                    <div className="flex-1 bg-white flex flex-col overflow-hidden">
                        {selectedRole ? (
                            <>
                                <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-white">
                                    <div>
                                        <h3 className="font-bold text-lg text-gray-800">{selectedRole.title}</h3>
                                        <p className="text-xs text-gray-500">Job Description Template</p>
                                    </div>
                                    <div className="flex gap-2">
                                        <button 
                                            onClick={generateJobDescription}
                                            disabled={isGeneratingJob}
                                            className="flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-bold text-gray-700 hover:bg-gray-50"
                                        >
                                            {isGeneratingJob ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3 text-purple-600" />}
                                            AI Writer
                                        </button>
                                        <button className="flex items-center gap-2 px-3 py-1.5 bg-stone-700 text-white rounded-lg text-xs font-bold hover:bg-stone-800">
                                            <Save className="w-3 h-3" /> Save
                                        </button>
                                    </div>
                                </div>
                                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                                    {/* Role Overview Section */}
                                    <div>
                                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Role Overview</label>
                                        <textarea 
                                            value={selectedRole.description}
                                            onChange={(e) => updateRoleDescription(e.target.value)}
                                            placeholder={`Enter a brief summary for ${selectedRole.title}...`}
                                            className="w-full h-24 p-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm text-gray-700 leading-relaxed resize-none"
                                        />
                                    </div>

                                    {/* Responsibilities Section */}
                                    <div>
                                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                                            <List className="w-4 h-4" /> Key Responsibilities
                                        </label>
                                        <div className="bg-gray-50 rounded-xl border border-gray-200 p-4">
                                            <div className="space-y-2 mb-4">
                                                {(selectedRole.responsibilities || []).length === 0 && (
                                                    <p className="text-xs text-gray-400 italic">No specific responsibilities added yet.</p>
                                                )}
                                                {(selectedRole.responsibilities || []).map((resp, idx) => (
                                                    <div key={idx} className="flex items-start gap-2 group">
                                                        <div className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-2 flex-shrink-0" />
                                                        <span className="text-sm text-gray-700 flex-1">{resp}</span>
                                                        <button 
                                                            onClick={() => removeResponsibility(idx)}
                                                            className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                                        >
                                                            <Trash2 className="w-3 h-3" />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                            
                                            <div className="flex gap-2 border-t border-gray-200 pt-3">
                                                <input 
                                                    type="text" 
                                                    value={newResponsibility}
                                                    onChange={(e) => setNewResponsibility(e.target.value)}
                                                    onKeyDown={(e) => e.key === 'Enter' && addResponsibility()}
                                                    placeholder="Add a new responsibility..."
                                                    className="flex-1 text-sm border border-gray-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                />
                                                <button 
                                                    onClick={addResponsibility}
                                                    className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-blue-700"
                                                >
                                                    Add
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
                                <Briefcase className="w-12 h-12 mb-2 opacity-20" />
                                <p>Select a role to view description</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};
