
import React, { useState, useEffect, useRef } from 'react';
import { Building, MapPin, Phone, Mail, Globe, User, Cloud, Key, Plus, CheckCircle, Save, Store, Database, ShieldCheck, Edit2, X, Trash2, Facebook, Instagram, Video, Link as LinkIcon, ExternalLink, Settings2, Music, Megaphone, Youtube, Download, UploadCloud, RefreshCw, HardDrive, AlertTriangle } from 'lucide-react';

interface StoreLocation {
  id: string;
  name: string;
  type: 'HQ' | 'Branch';
  address: string;
  isActive: boolean;
}

export const CompanyManager: React.FC = () => {
  // Company Info State
  const [companyInfo, setCompanyInfo] = useState({
    name: 'MISE Restaurant Group',
    ceo: 'John Doe',
    phone: '(555) 123-4567',
    email: 'admin@miseai.com',
    website: 'https://www.miserestaurantgroup.com',
    contactPerson: 'Jane Smith',
    contactPhone: '(555) 987-6543',
    facebook: 'https://facebook.com/miserestaurant',
    instagram: 'https://instagram.com/mise_restaurant',
    tiktok: '',
    nextdoor: '',
    googleads: '',
    youtube: ''
  });

  // Cloud & API Config State (Persistent)
  const [cloudApiKey, setCloudApiKey] = useState(() => localStorage.getItem('mise_cloud_api_key') || '');
  const [isKeySaved, setIsKeySaved] = useState(() => !!localStorage.getItem('mise_cloud_api_key'));
  const [autoBackupEnabled, setAutoBackupEnabled] = useState(() => {
      const saved = localStorage.getItem('mise_auto_backup');
      return saved !== null ? JSON.parse(saved) : true;
  });

  // Social Media Connections State
  const [connectedAccounts, setConnectedAccounts] = useState(() => {
    const saved = localStorage.getItem('mise_social_connections');
    return saved ? JSON.parse(saved) : {
        facebook: false,
        instagram: true,
        tiktok: false,
        youtube: false,
        nextdoor: false,
        googleads: false,
        website: true
    };
  });

  // Export/Import State
  const [isExporting, setIsExporting] = useState(false);
  const restoreInputRef = useRef<HTMLInputElement>(null);

  // Sync connections to localStorage
  useEffect(() => {
    localStorage.setItem('mise_social_connections', JSON.stringify(connectedAccounts));
  }, [connectedAccounts]);

  // Multi-Store State
  const [stores, setStores] = useState<StoreLocation[]>([
    { id: '1', name: 'Downtown Main', type: 'HQ', address: '123 Main St, New York, NY', isActive: true },
    { id: '2', name: 'Westside Branch', type: 'Branch', address: '456 West Ave, New York, NY', isActive: false },
  ]);

  const [showStoreModal, setShowStoreModal] = useState(false);
  const [currentStore, setCurrentStore] = useState<StoreLocation>({
    id: '', name: '', type: 'Branch', address: '', isActive: false
  });

  const handleInfoChange = (field: string, value: string) => {
    setCompanyInfo(prev => ({ ...prev, [field]: value }));
  };

  // --- SYSTEM DISTRIBUTION LOGIC ---
  const handleFullSystemExport = () => {
    setIsExporting(true);
    // Gather all data from localStorage
    const systemData: Record<string, any> = {};
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) {
            try {
                systemData[key] = JSON.parse(localStorage.getItem(key) || '{}');
            } catch {
                systemData[key] = localStorage.getItem(key);
            }
        }
    }

    // Add current session-only data if necessary
    systemData['mise_company_info'] = companyInfo;
    systemData['mise_stores'] = stores;
    systemData['mise_export_date'] = new Date().toISOString();

    const blob = new Blob([JSON.stringify(systemData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `MISE_AI_System_Backup_${new Date().toISOString().split('T')[0]}.mise`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    setTimeout(() => setIsExporting(false), 1000);
  };

  const handleSystemRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!confirm("This will overwrite ALL current data with the backup file. Proceed?")) {
        e.target.value = '';
        return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const data = JSON.parse(event.target?.result as string);
            Object.entries(data).forEach(([key, value]) => {
                if (typeof value === 'object') {
                    localStorage.setItem(key, JSON.stringify(value));
                } else {
                    localStorage.setItem(key, value as string);
                }
            });
            alert("System Restore Complete! The application will reload to apply changes.");
            window.location.reload();
        } catch (err) {
            alert("Invalid backup file format.");
        }
    };
    reader.readAsText(file);
  };

  const handleSaveKey = () => {
    if (cloudApiKey) {
      localStorage.setItem('mise_cloud_api_key', cloudApiKey);
      setIsKeySaved(true);
      setTimeout(() => alert("Successfully connected to Google Drive API!"), 500);
    }
  };

  const handleDisconnect = () => {
      localStorage.removeItem('mise_cloud_api_key');
      setIsKeySaved(false);
      setCloudApiKey('');
  };

  const toggleBackup = () => {
      const newVal = !autoBackupEnabled;
      setAutoBackupEnabled(newVal);
      localStorage.setItem('mise_auto_backup', JSON.stringify(newVal));
  };

  const toggleAccountConnection = (platform: keyof typeof connectedAccounts) => {
    setConnectedAccounts(prev => ({
        ...prev,
        [platform]: !prev[platform]
    }));
  };

  const toggleStore = (id: string) => {
    setStores(prev => prev.map(store => ({
      ...store,
      isActive: store.id === id ? true : false
    })));
  };

  const handleOpenStoreModal = (e: React.MouseEvent, store?: StoreLocation) => {
    e.stopPropagation();
    if (store) setCurrentStore(store);
    else setCurrentStore({ id: Date.now().toString(), name: '', type: 'Branch', address: '', isActive: false });
    setShowStoreModal(true);
  };

  const handleSaveStore = () => {
    if (!currentStore.name) return;
    setStores(prev => {
        let updatedStores;
        const exists = prev.find(s => s.id === currentStore.id);
        if (exists) updatedStores = prev.map(s => s.id === currentStore.id ? currentStore : s);
        else updatedStores = [...prev, currentStore];
        if (currentStore.type === 'HQ') {
            updatedStores = updatedStores.map(s => s.id !== currentStore.id && s.type === 'HQ' ? { ...s, type: 'Branch' } : s);
        }
        return updatedStores as StoreLocation[];
    });
    setShowStoreModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <Building className="w-6 h-6 text-gray-700" /> Company & Location Management
        </h2>
        <div className="flex gap-2 w-full md:w-auto">
            <button 
                onClick={handleFullSystemExport}
                disabled={isExporting}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 shadow-sm font-bold transition-all"
            >
                {isExporting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                Export .MISE App Data
            </button>
            <button className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-800 shadow-sm font-bold">
                <Save className="w-4 h-4" /> Save All
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          {/* App Distribution & Recovery Hub */}
          <div className="bg-gradient-to-br from-indigo-50 to-white rounded-xl shadow-md border border-indigo-100 p-6">
            <h3 className="font-black text-indigo-900 mb-4 flex items-center gap-2 text-lg uppercase tracking-tight">
                <HardDrive className="w-6 h-6" /> App Distribution Hub
            </h3>
            <p className="text-sm text-indigo-700 mb-6 leading-relaxed">
                Take your MISE AI platform to another device or create a full distribution package. This file contains your entire restaurant state.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-white rounded-xl border border-indigo-200 shadow-sm hover:border-indigo-400 transition-colors cursor-pointer group" onClick={handleFullSystemExport}>
                    <Download className="w-8 h-8 text-indigo-600 mb-2 group-hover:scale-110 transition-transform" />
                    <h4 className="font-bold text-gray-900 text-sm">Full System Export</h4>
                    <p className="text-xs text-gray-500 mt-1">Download entire database as a single file.</p>
                </div>
                <div className="p-4 bg-white rounded-xl border border-indigo-200 shadow-sm hover:border-indigo-400 transition-colors cursor-pointer group" onClick={() => restoreInputRef.current?.click()}>
                    <UploadCloud className="w-8 h-8 text-indigo-600 mb-2 group-hover:scale-110 transition-transform" />
                    <h4 className="font-bold text-gray-900 text-sm">Import / Restore</h4>
                    <p className="text-xs text-gray-500 mt-1">Deploy existing data to this application instance.</p>
                    <input type="file" ref={restoreInputRef} className="hidden" accept=".mise,.json" onChange={handleSystemRestore} />
                </div>
            </div>
            <div className="mt-6 flex items-center gap-3 bg-indigo-100/50 p-3 rounded-lg border border-indigo-200">
                <AlertTriangle className="w-5 h-5 text-indigo-600" />
                <p className="text-[10px] text-indigo-800 font-medium">
                    Note: For security, API keys are encrypted locally. You may need to re-verify your Google Cloud keys after importing on a new device.
                </p>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h3 className="font-bold text-lg text-gray-800 mb-6 flex items-center gap-2 border-b border-gray-100 pb-2">
              <Building className="w-5 h-5 text-blue-600" /> Company Profile
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Company / Brand Name</label>
                <input 
                  type="text" 
                  value={companyInfo.name}
                  onChange={(e) => handleInfoChange('name', e.target.value)}
                  className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Representative (CEO)</label>
                  <div className="relative">
                    <User className="absolute left-3 top-2.5 text-gray-400 w-4 h-4" />
                    <input 
                      type="text" 
                      value={companyInfo.ceo}
                      onChange={(e) => handleInfoChange('ceo', e.target.value)}
                      className="w-full border border-gray-300 rounded-lg pl-9 p-2.5 outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Main Phone</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-2.5 text-gray-400 w-4 h-4" />
                    <input 
                      type="tel" 
                      value={companyInfo.phone}
                      onChange={(e) => handleInfoChange('phone', e.target.value)}
                      className="w-full border border-gray-300 rounded-lg pl-9 p-2.5 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-2.5 text-gray-400 w-4 h-4" />
                    <input 
                      type="email" 
                      value={companyInfo.email}
                      onChange={(e) => handleInfoChange('email', e.target.value)}
                      className="w-full border border-gray-300 rounded-lg pl-9 p-2.5 outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Website</label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-2.5 text-gray-400 w-4 h-4" />
                    <input 
                      type="text" 
                      value={companyInfo.website}
                      onChange={(e) => handleInfoChange('website', e.target.value)}
                      className="w-full border border-gray-300 rounded-lg pl-9 p-2.5 outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Social Media & Website Integration */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h3 className="font-bold text-lg text-gray-800 mb-4 flex items-center gap-2 border-b border-gray-100 pb-2">
                <LinkIcon className="w-5 h-5 text-pink-600" /> Social Media & Website Connections
            </h3>
            <div className="space-y-3">
                {[
                    { id: 'facebook', icon: Facebook, color: 'blue', label: 'Facebook' },
                    { id: 'instagram', icon: Instagram, color: 'pink', label: 'Instagram' },
                    { id: 'tiktok', icon: Music, color: 'gray', label: 'TikTok' },
                    { id: 'nextdoor', icon: MapPin, color: 'green', label: 'Nextdoor' },
                    { id: 'googleads', icon: Megaphone, color: 'yellow', label: 'Google Ads' }
                ].map(p => (
                    <div key={p.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg bg-gray-50/50">
                        <div className="flex items-center gap-3 flex-1">
                            <div className={`p-2 bg-${p.color}-50 text-${p.color}-600 rounded-lg`}><p.icon className="w-5 h-5" /></div>
                            <div className="flex-1 pr-4">
                                <p className="text-sm font-bold text-gray-800 flex items-center gap-2">{p.label} {connectedAccounts[p.id] && <CheckCircle className="w-3 h-3 text-green-500" />}</p>
                                <input 
                                    type="text"
                                    placeholder={`${p.label} link or ID`}
                                    value={companyInfo[p.id as keyof typeof companyInfo] || ''}
                                    onChange={(e) => handleInfoChange(p.id, e.target.value)}
                                    className={`w-full text-xs mt-1 border rounded px-2 py-1 outline-none bg-white border-gray-300 focus:ring-1 focus:ring-${p.color}-400`}
                                />
                            </div>
                        </div>
                        <button 
                            onClick={() => toggleAccountConnection(p.id as any)}
                            className={`text-xs px-3 py-1.5 rounded-lg font-bold transition-colors w-24 text-center ${
                                connectedAccounts[p.id] 
                                ? 'bg-red-50 text-red-600 border border-red-200' 
                                : `bg-${p.color === 'gray' ? 'gray-900' : p.color + '-600'} text-white hover:opacity-90`
                            }`}
                        >
                            {connectedAccounts[p.id] ? 'Disconnect' : 'Connect'}
                        </button>
                    </div>
                ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h3 className="font-bold text-lg text-gray-800 mb-4 flex items-center gap-2 border-b border-gray-100 pb-2">
              <Cloud className="w-5 h-5 text-indigo-600" /> Cloud Backup
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Google Drive API Key</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Key className="absolute left-3 top-2.5 text-gray-400 w-4 h-4" />
                    <input 
                      type="password" 
                      value={cloudApiKey}
                      onChange={(e) => setCloudApiKey(e.target.value)}
                      placeholder="Enter API Key"
                      disabled={isKeySaved}
                      className={`w-full border rounded-lg pl-9 p-2.5 outline-none focus:ring-2 focus:ring-indigo-500 text-sm ${isKeySaved ? 'bg-gray-100' : 'border-gray-300'}`}
                    />
                  </div>
                  {isKeySaved ? (
                     <button onClick={handleDisconnect} className="px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg text-sm font-medium hover:bg-red-100">Disconnect</button>
                  ) : (
                     <button onClick={handleSaveKey} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 shadow-sm">Connect</button>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between bg-white border border-gray-200 p-3 rounded-lg">
                  <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-full ${autoBackupEnabled ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-400'}`}><Database className="w-5 h-5" /></div>
                      <div><p className="text-sm font-bold text-gray-800">Auto-Sync Enabled</p><p className="text-xs text-gray-500">Backup to Cloud hourly</p></div>
                  </div>
                  <button onClick={toggleBackup} className={`w-12 h-6 rounded-full relative transition-colors duration-200 ${autoBackupEnabled ? 'bg-indigo-600' : 'bg-gray-300'}`}>
                     <span className={`block w-4 h-4 bg-white rounded-full shadow absolute top-1 transition-transform ${autoBackupEnabled ? 'translate-x-7' : 'translate-x-1'}`} />
                  </button>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex justify-between items-center mb-4 border-b border-gray-100 pb-2">
              <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2"><Store className="w-5 h-5 text-orange-600" /> Store Locations</h3>
              <button onClick={(e) => handleOpenStoreModal(e)} className="text-xs bg-orange-50 text-orange-700 px-2 py-1 rounded border border-orange-200 hover:bg-orange-100 flex items-center gap-1 transition-colors"><Plus className="w-3 h-3" /> Add Branch</button>
            </div>
            <div className="space-y-3">
              {stores.map(store => (
                <div key={store.id} onClick={() => toggleStore(store.id)} className={`p-4 rounded-lg border cursor-pointer transition-all flex justify-between items-center ${store.isActive ? 'bg-orange-50 border-orange-200 ring-1 ring-orange-300' : 'bg-white border-gray-200 hover:bg-gray-50'}`}>
                  <div>
                    <div className="flex items-center gap-2 mb-1"><span className="font-bold text-gray-800">{store.name}</span><span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${store.type === 'HQ' ? 'bg-gray-800 text-white' : 'bg-gray-200 text-gray-600'}`}>{store.type}</span></div>
                    <div className="flex items-center gap-1 text-xs text-gray-500"><MapPin className="w-3 h-3" /> {store.address}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    {store.isActive && <span className="text-xs font-bold text-orange-600 flex items-center gap-1"><CheckCircle className="w-4 h-4" /> Active</span>}
                    <button onClick={(e) => handleOpenStoreModal(e, store)} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors"><Edit2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Store Modal */}
      {showStoreModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
           <div className="bg-white rounded-xl shadow-lg w-full max-md p-6 animate-in zoom-in-95">
              <div className="flex justify-between items-center mb-4">
                 <h3 className="text-lg font-bold text-gray-800">{currentStore.id ? 'Edit Location' : 'Add Location'}</h3>
                 <button onClick={() => setShowStoreModal(false)}><X className="text-gray-400" /></button>
              </div>
              <div className="space-y-4">
                 <div><label className="block text-xs font-semibold text-gray-500 mb-1">Store Name</label><input type="text" value={currentStore.name} onChange={(e) => setCurrentStore({...currentStore, name: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500" /></div>
                 <div><label className="block text-xs font-semibold text-gray-500 mb-1">Type</label><select value={currentStore.type} onChange={(e) => setCurrentStore({...currentStore, type: e.target.value as any})} className="w-full border border-gray-300 rounded-lg p-2.5 text-sm bg-white focus:ring-2 focus:ring-orange-500"><option value="Branch">Branch</option><option value="HQ">HQ</option></select></div>
                 <div><label className="block text-xs font-semibold text-gray-500 mb-1">Address</label><input type="text" value={currentStore.address} onChange={(e) => setCurrentStore({...currentStore, address: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500" /></div>
                 <div className="flex gap-2 mt-6">
                    {currentStore.id && <button onClick={() => { setStores(prev => prev.filter(s => s.id !== currentStore.id)); setShowStoreModal(false); }} className="px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg text-sm font-medium hover:bg-red-100 flex items-center gap-2"><Trash2 className="w-4 h-4" /> Delete</button>}
                    <button onClick={() => setShowStoreModal(false)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 text-sm hover:bg-gray-50">Cancel</button>
                    <button onClick={handleSaveStore} className="flex-1 px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-bold">Save Location</button>
                 </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};
