
import React, { useState, useRef } from 'react';
import { Users, Search, Plus, Save, ArrowLeft, Building2, Phone, Mail, MapPin, Calendar, Box, FileText, Loader2, UploadCloud, X, BrainCircuit, TrendingUp } from 'lucide-react';
import { Vendor } from '../types';
import { analyzeImage, analyzeVendorReliability } from '../services/geminiService';

export const VendorManager: React.FC = () => {
  const [vendors, setVendors] = useState<Vendor[]>([
    {
      id: '1',
      name: 'Fresh Produce Co.',
      contactPerson: 'Sarah Smith',
      email: 'orders@freshproduce.com',
      phone: '(555) 123-4567',
      address: '123 Market St, Cityville',
      category: 'Produce',
      payDay: 'Net 15',
      itemsSupplied: ['Tomatoes', 'Lettuce', 'Onions']
    },
    {
      id: '2',
      name: 'City Meats',
      contactPerson: 'Mike Butcher',
      email: 'mike@citymeats.com',
      phone: '(555) 987-6543',
      address: '45 Slaughterhouse Rd, Meatpacking District',
      category: 'Meat',
      payDay: 'COD',
      itemsSupplied: ['Beef Patty', 'Chicken Breast']
    }
  ]);

  const [view, setView] = useState<'list' | 'form'>('list');
  const [currentVendor, setCurrentVendor] = useState<Vendor>({
    id: '',
    name: '',
    contactPerson: '',
    email: '',
    phone: '',
    address: '',
    category: '',
    payDay: '',
    itemsSupplied: []
  });

  const [isScanning, setIsScanning] = useState(false);
  const [newItemInput, setNewItemInput] = useState(''); // For tag input
  
  // AI Analysis State
  const [analyzingVendorId, setAnalyzingVendorId] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<{vendorName: string, result: string} | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const tagInputRef = useRef<HTMLInputElement>(null);

  const handleEdit = (vendor?: Vendor) => {
    setNewItemInput('');
    if (vendor) {
      setCurrentVendor({ ...vendor, itemsSupplied: vendor.itemsSupplied || [] });
    } else {
      setCurrentVendor({
        id: Date.now().toString(),
        name: '',
        contactPerson: '',
        email: '',
        phone: '',
        address: '',
        category: '',
        payDay: '',
        itemsSupplied: []
      });
    }
    setView('form');
  };

  const handleSave = () => {
    if (!currentVendor.name) return;
    setVendors(prev => {
      const exists = prev.find(v => v.id === currentVendor.id);
      if (exists) {
        return prev.map(v => v.id === currentVendor.id ? currentVendor : v);
      }
      return [...prev, currentVendor];
    });
    setView('list');
  };

  const handleDocumentScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanning(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = (reader.result as string).split(',')[1];
      const mimeType = file.type; // e.g., 'image/png' or 'application/pdf'
      
      const prompt = `
        Analyze this document (invoice, business card, or contract).
        Extract the following vendor information into a strict JSON object:
        
        - name: Company Name
        - contactPerson: Contact Person Name
        - email: Email Address
        - phone: Phone Number
        - address: Full Physical Address
        - itemsSupplied: Array of strings (e.g., ["Tomatoes", "Onions"]) based on items listed in the document.

        If a field is not found, leave it as an empty string (or empty array for items).
        Return ONLY valid JSON.
      `;

      try {
        const result = await analyzeImage(base64String, prompt, mimeType);
        
        // Robust JSON Parsing
        let cleanResult = result.replace(/```json/g, '').replace(/```/g, '').trim();
        const jsonStart = cleanResult.indexOf('{');
        const jsonEnd = cleanResult.lastIndexOf('}');
        if (jsonStart !== -1 && jsonEnd !== -1) {
            cleanResult = cleanResult.substring(jsonStart, jsonEnd + 1);
        }
        
        const parsed = JSON.parse(cleanResult);

        setCurrentVendor(prev => ({
          ...prev,
          name: parsed.name || prev.name,
          contactPerson: parsed.contactPerson || prev.contactPerson,
          email: parsed.email || prev.email,
          phone: parsed.phone || prev.phone,
          address: parsed.address || prev.address,
          itemsSupplied: (Array.isArray(parsed.itemsSupplied) && parsed.itemsSupplied.length > 0) ? parsed.itemsSupplied : prev.itemsSupplied,
        }));
        
        alert("Document scanned and vendor information updated!");
      } catch (error) {
        console.error("Scan error", error);
        alert("Failed to scan document. Please try again or enter details manually.");
      } finally {
        setIsScanning(false);
        if (e.target) e.target.value = ''; // Reset input
      }
    };
    reader.readAsDataURL(file);
  };

  // Tag Input Handlers
  const addSuppliedItem = () => {
    if (!newItemInput.trim()) return;
    
    // Support comma-separated input for bulk adding
    const newItems = newItemInput.split(',').map(i => i.trim()).filter(i => i.length > 0);
    const currentItems = currentVendor.itemsSupplied || [];
    
    // Filter out duplicates
    const uniqueNewItems = newItems.filter(item => !currentItems.includes(item));
    
    if (uniqueNewItems.length > 0) {
        setCurrentVendor({
            ...currentVendor,
            itemsSupplied: [...currentItems, ...uniqueNewItems]
        });
    }
    setNewItemInput('');
  };

  const removeSuppliedItem = (index: number) => {
    const currentItems = currentVendor.itemsSupplied || [];
    setCurrentVendor({
      ...currentVendor,
      itemsSupplied: currentItems.filter((_, i) => i !== index)
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        addSuppliedItem();
    }
    // Backspace to delete last item if input is empty
    if (e.key === 'Backspace' && newItemInput === '' && (currentVendor.itemsSupplied?.length || 0) > 0) {
        removeSuppliedItem((currentVendor.itemsSupplied?.length || 0) - 1);
    }
  };

  // Focus the input when clicking the container
  const focusTagInput = () => {
    tagInputRef.current?.focus();
  };

  // AI Reliability Analysis
  const handleAnalyzeVendor = async (vendor: Vendor) => {
    setAnalyzingVendorId(vendor.id);
    
    // Simulating historical data context
    const mockContext = `
      Vendor: ${vendor.name}
      Payment Terms: ${vendor.payDay}
      Recent Order History (Last 6 Months):
      - 24 total orders placed.
      - 2 deliveries marked as "Late" (>24h delay).
      - 1 order had "Quality Issues" (returned).
      - Price Fluctuation: +2.5% increase in last 3 months.
      - Invoice Accuracy: 100%.
    `;

    try {
      const result = await analyzeVendorReliability(vendor.name, mockContext);
      setAnalysisResult({ vendorName: vendor.name, result });
    } catch (error) {
      console.error(error);
      alert("Analysis failed.");
    } finally {
      setAnalyzingVendorId(null);
    }
  };

  return (
    <div className="space-y-6">
      {view === 'list' ? (
        <>
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <Building2 className="w-6 h-6 text-indigo-600" /> Vendor Directory
            </h2>
            <button 
              onClick={() => handleEdit()}
              className="bg-indigo-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-indigo-700 shadow-sm"
            >
              <Plus className="w-4 h-4" /> Add Vendor
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {vendors.map(vendor => (
              <div key={vendor.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition">
                <div className="flex justify-between items-start mb-4">
                  <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold">
                    {vendor.name.charAt(0)}
                  </div>
                  <span className="text-xs font-semibold bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                    {vendor.category}
                  </span>
                </div>
                
                <h3 className="font-bold text-lg text-gray-900 mb-1">{vendor.name}</h3>
                <p className="text-sm text-gray-500 mb-4">{vendor.contactPerson}</p>
                
                <div className="space-y-2 text-sm text-gray-600 mb-6">
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-gray-400" /> {vendor.phone}
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-gray-400" /> {vendor.email}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1 mb-4">
                    {(vendor.itemsSupplied || []).slice(0, 3).map((item, i) => (
                        <span key={i} className="text-[10px] bg-gray-50 text-gray-500 px-1.5 py-0.5 rounded border border-gray-100">
                            {item}
                        </span>
                    ))}
                    {(vendor.itemsSupplied || []).length > 3 && (
                        <span className="text-[10px] text-gray-400 px-1">+{(vendor.itemsSupplied?.length || 0) - 3} more</span>
                    )}
                </div>

                <div className="flex gap-2">
                    <button 
                      onClick={() => handleEdit(vendor)}
                      className="flex-1 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50"
                    >
                      Manage Details
                    </button>
                    <button 
                      onClick={() => handleAnalyzeVendor(vendor)}
                      disabled={analyzingVendorId === vendor.id}
                      className="px-3 py-2 bg-purple-50 text-purple-600 border border-purple-100 rounded-lg hover:bg-purple-100 flex items-center justify-center disabled:opacity-50"
                      title="AI Reliability Analysis"
                    >
                       {analyzingVendorId === vendor.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <BrainCircuit className="w-4 h-4" />}
                    </button>
                </div>
              </div>
            ))}
          </div>

          {/* AI Analysis Result Modal */}
          {analysisResult && (
             <div className="fixed inset-0 bg-stone-900/60 z-50 flex items-center justify-center p-4">
                <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6 animate-in zoom-in-95 relative">
                   <button 
                     onClick={() => setAnalysisResult(null)} 
                     className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
                   >
                     <X className="w-5 h-5" />
                   </button>
                   
                   <div className="flex items-center gap-3 mb-4">
                      <div className="bg-purple-100 p-2 rounded-full text-purple-600">
                        <TrendingUp className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-gray-900">Supplier Reliability Score</h3>
                        <p className="text-sm text-gray-500">{analysisResult.vendorName}</p>
                      </div>
                   </div>
                   
                   <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 text-sm leading-relaxed text-gray-700 whitespace-pre-wrap">
                      {analysisResult.result}
                   </div>
                   
                   <div className="mt-6 flex justify-end">
                      <button 
                        onClick={() => setAnalysisResult(null)} 
                        className="bg-stone-700 text-white px-5 py-2 rounded-lg text-sm font-bold hover:bg-stone-800"
                      >
                        Close Report
                      </button>
                   </div>
                </div>
             </div>
          )}
        </>
      ) : (
        <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="border-b border-gray-100 p-6 flex justify-between items-center bg-gray-50">
            <div className="flex items-center gap-4">
              <button onClick={() => setView('list')} className="text-gray-400 hover:text-gray-600">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h2 className="text-xl font-bold text-gray-800">
                {currentVendor.id ? 'Edit Vendor Profile' : 'Register New Vendor'}
              </h2>
            </div>
            <div className="flex gap-2">
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*,application/pdf" 
                onChange={handleDocumentScan} 
              />
              <button 
                onClick={() => fileInputRef.current?.click()}
                disabled={isScanning}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg hover:bg-indigo-100 font-medium transition-colors"
              >
                {isScanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
                Scan Doc to Text
              </button>
              <button 
                onClick={handleSave}
                className="flex items-center gap-2 px-6 py-2 bg-stone-700 text-white rounded-lg hover:bg-stone-800 font-medium"
              >
                <Save className="w-4 h-4" /> Save Information
              </button>
            </div>
          </div>

          <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Left Column: Basic Info */}
            <div className="space-y-6">
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Company Details</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Company Name</label>
                <input 
                  type="text" 
                  value={currentVendor.name}
                  onChange={(e) => setCurrentVendor({...currentVendor, name: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 outline-none"
                  placeholder="e.g. Acme Supplies"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                  <input 
                    list="vendor-categories"
                    type="text"
                    value={currentVendor.category}
                    onChange={(e) => setCurrentVendor({...currentVendor, category: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="Select or type..."
                  />
                  <datalist id="vendor-categories">
                    <option value="Produce" />
                    <option value="Meat" />
                    <option value="Alcohol" />
                    <option value="Dry Goods" />
                    <option value="Utilities" />
                    <option value="Packaging" />
                    <option value="Asian Grocery" />
                    <option value="American Grocery" />
                    <option value="European Grocery" />
                    <option value="Wholesale" />
                  </datalist>
                </div>
                <div>
                   <label className="block text-sm font-medium text-gray-700 mb-1">Payment Terms</label>
                   <select
                    value={currentVendor.payDay}
                    onChange={(e) => setCurrentVendor({...currentVendor, payDay: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg p-2.5 outline-none bg-white focus:ring-2 focus:ring-indigo-500"
                   >
                     <option value="">Select Terms...</option>
                     <option value="COD">COD (Cash on Delivery)</option>
                     <option value="Net 7">Net 7</option>
                     <option value="Net 15">Net 15</option>
                     <option value="Net 30">Net 30</option>
                     <option value="Net 60">Net 60</option>
                     <option value="Prepaid">Prepaid</option>
                   </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 text-gray-400 w-4 h-4" />
                  <input 
                    type="text" 
                    value={currentVendor.address}
                    onChange={(e) => setCurrentVendor({...currentVendor, address: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg pl-9 p-2.5 outline-none"
                    placeholder="Full Business Address"
                  />
                </div>
              </div>
            </div>

            {/* Right Column: Contact & Items */}
            <div className="space-y-6">
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Contact Information</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contact Person</label>
                <input 
                  type="text" 
                  value={currentVendor.contactPerson}
                  onChange={(e) => setCurrentVendor({...currentVendor, contactPerson: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg p-2.5 outline-none"
                  placeholder="Rep Name"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div>
                   <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                   <input 
                    type="email" 
                    value={currentVendor.email}
                    onChange={(e) => setCurrentVendor({...currentVendor, email: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg p-2.5 outline-none"
                    placeholder="email@example.com"
                   />
                 </div>
                 <div>
                   <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                   <input 
                    type="tel" 
                    value={currentVendor.phone}
                    onChange={(e) => setCurrentVendor({...currentVendor, phone: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg p-2.5 outline-none"
                    placeholder="(555) 000-0000"
                   />
                 </div>
              </div>

              <div className="pt-4 border-t border-gray-100">
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Box className="w-4 h-4" /> Linked Inventory Items
                </h3>
                <div 
                   className="bg-white p-3 rounded-lg border border-gray-300 focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-transparent transition-all cursor-text min-h-[60px]"
                   onClick={focusTagInput}
                >
                  <div className="flex flex-wrap gap-2">
                      {(currentVendor.itemsSupplied || []).map((item, idx) => (
                          <span key={idx} className="bg-indigo-100 text-indigo-700 px-2 py-1 rounded text-xs font-medium flex items-center gap-1 animate-in zoom-in-50">
                              {item}
                              <button 
                                  onClick={(e) => { e.stopPropagation(); removeSuppliedItem(idx); }}
                                  className="text-indigo-400 hover:text-red-500 rounded-full hover:bg-indigo-200 p-0.5"
                              >
                                  <X className="w-3 h-3" />
                              </button>
                          </span>
                      ))}
                      <input 
                          ref={tagInputRef}
                          type="text"
                          value={newItemInput}
                          onChange={(e) => setNewItemInput(e.target.value)}
                          onKeyDown={handleKeyDown}
                          placeholder={(currentVendor.itemsSupplied || []).length ? "" : "Type items (e.g. Tomatoes, Flour) and press Enter..."}
                          className="flex-1 outline-none text-sm min-w-[120px] bg-transparent py-1"
                      />
                  </div>
                </div>
                <p className="text-xs text-gray-400 mt-2">
                    Tip: Separate multiple items with commas or press Enter to add.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
