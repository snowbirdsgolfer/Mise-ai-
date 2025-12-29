
import React, { useState, useRef, useEffect } from 'react';
import { 
  UtensilsCrossed, Plus, Search, Edit2, Trash2, Camera, Sparkles, 
  Image as ImageIcon, Loader2, Save, X, ChevronRight, Video, 
  Share2, Wand2, Maximize2, PlayCircle, Facebook, Instagram, Youtube, Globe, MapPin, Send, MonitorPlay, Eye, UploadCloud, Printer, FileText, Check, Layout, Grid, List, Columns, Crop, RotateCw, RotateCcw, Sliders, ZoomIn, ZoomOut, File, Music, Megaphone, Settings2, ShieldCheck, AlertCircle
} from 'lucide-react';
import { AppModule } from '../types';
import { 
  generateMenuSuggestions, 
  generateMarketingCopy, 
  generateMenuImage, 
  editMenuImage,
  generateAdVisual,
  generateMarketingVideo,
  digitizeMenuImage
} from '../services/geminiService';

interface MenuDesignerProps {
  onNavigate: (module: AppModule) => void;
}

interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  imageUrl?: string;
  ingredients: string[];
}

export const MenuDesigner: React.FC<MenuDesignerProps> = ({ onNavigate }) => {
  const [activeTab, setActiveTab] = useState<'menu' | 'marketing'>('menu');
  const [items, setItems] = useState<MenuItem[]>([
    {
      id: '1',
      name: 'Truffle Burger',
      description: 'Juicy beef patty topped with truffle aioli and swiss cheese.',
      price: 18,
      category: 'Mains',
      ingredients: ['Beef', 'Truffle Oil', 'Swiss Cheese', 'Brioche Bun'],
      imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80'
    }
  ]);
  
  // Edit/Add Item State
  const [isEditing, setIsEditing] = useState(false);
  const [currentItem, setCurrentItem] = useState<MenuItem | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  // --- Image Editor State ---
  const [showImageEditor, setShowImageEditor] = useState(false);
  const [editorImage, setEditorImage] = useState<string | null>(null);
  const [editorRotation, setEditorRotation] = useState(0);
  const [editorZoom, setEditorZoom] = useState(1);
  const [editorBrightness, setEditorBrightness] = useState(100);
  const [editorContrast, setEditorContrast] = useState(100);

  // Marketing State
  const [selectedMarketingItem, setSelectedMarketingItem] = useState<MenuItem | null>(null);
  const [campaignTitle, setCampaignTitle] = useState('');
  const [campaignBody, setCampaignBody] = useState('');
  const [visualPrompt, setVisualPrompt] = useState('');
  const [refinePrompt, setRefinePrompt] = useState('');
  const [marketingImage, setMarketingImage] = useState<string | null>(null);
  const [marketingVideo, setMarketingVideo] = useState<string | null>(null);
  const [isGeneratingMarketing, setIsGeneratingMarketing] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [viewOriginalImage, setViewOriginalImage] = useState<string | null>(null);
  
  // Social Media State & Integration
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<Record<string, boolean>>({});

  // Sync with CompanyManager via localStorage
  useEffect(() => {
    const checkConnections = () => {
        const saved = localStorage.getItem('mise_social_connections');
        if (saved) {
            setConnectionStatus(JSON.parse(saved));
        }
    };
    checkConnections();
    // Re-check when coming back to tab
    window.addEventListener('storage', checkConnections);
    return () => window.removeEventListener('storage', checkConnections);
  }, [activeTab]);

  // Suggestion State
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [cuisineType, setCuisineType] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);

  // Digitization & Preview State
  const [isDigitizing, setIsDigitizing] = useState(false);
  const [oldMenuImage, setOldMenuImage] = useState<string | null>(null);
  const [digitizingData, setDigitizingData] = useState<any[]>([]);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewLayout, setPreviewLayout] = useState<'classic' | 'modern' | 'grid'>('classic');
  const [menuTitle, setMenuTitle] = useState('MENU');
  const [paperSize, setPaperSize] = useState<'a4' | 'letter' | 'legal'>('a4');

  // Refs
  const marketingImageInputRef = useRef<HTMLInputElement>(null);
  const marketingVideoInputRef = useRef<HTMLInputElement>(null);
  const oldMenuInputRef = useRef<HTMLInputElement>(null);

  // Handlers
  const handleEdit = (item?: MenuItem) => {
    if (item) {
      setCurrentItem({ ...item });
    } else {
      setCurrentItem({
        id: Date.now().toString(),
        name: '',
        description: '',
        price: 0,
        category: 'Mains',
        ingredients: [],
        imageUrl: ''
      });
    }
    setIsEditing(true);
  };

  const handleSaveItem = () => {
    if (!currentItem || !currentItem.name) return;
    setItems(prev => {
      const exists = prev.find(i => i.id === currentItem.id);
      if (exists) return prev.map(i => i.id === currentItem.id ? currentItem : i);
      return [...prev, currentItem];
    });
    setIsEditing(false);
    setCurrentItem(null);
  };

  const handleDeleteItem = (id: string) => {
    if (confirm('Delete this item?')) {
      setItems(prev => prev.filter(i => i.id !== id));
    }
  };

  const handleGenerateDescription = async () => {
    if (!currentItem || !currentItem.name) return;
    setIsGenerating(true);
    try {
      const desc = await generateMarketingCopy(currentItem.name, 'appetizing and modern');
      setCurrentItem({ ...currentItem, description: desc });
    } catch (e) { console.error(e); } finally { setIsGenerating(false); }
  };

  const handleGenerateImage = async () => {
    if (!currentItem || !currentItem.name) return;
    setIsGenerating(true);
    try {
      const img = await generateMenuImage(currentItem.name);
      if (img) setCurrentItem({ ...currentItem, imageUrl: img });
    } catch (e) { console.error(e); } finally { setIsGenerating(false); }
  };

  const handleSuggestItems = async () => {
    if (!cuisineType) return;
    setIsGenerating(true);
    try {
      const results = await generateMenuSuggestions(cuisineType);
      setSuggestions(results);
      setShowSuggestions(true);
    } catch (e) { console.error(e); } finally { setIsGenerating(false); }
  };

  const acceptSuggestion = (suggestion: any) => {
    const newItem: MenuItem = {
      id: Date.now().toString() + Math.random(),
      name: suggestion.name,
      description: suggestion.description,
      price: 0,
      category: 'Specials',
      ingredients: suggestion.ingredients || [],
      imageUrl: ''
    };
    setCurrentItem(newItem);
    setIsEditing(true);
    setShowSuggestions(false);
  };

  const handleOpenImageEditor = () => {
      if (currentItem?.imageUrl) {
          setEditorImage(currentItem.imageUrl);
          setEditorRotation(0);
          setEditorZoom(1);
          setEditorBrightness(100);
          setEditorContrast(100);
          setShowImageEditor(true);
      }
  };

  const handleSaveEditedImage = async () => {
      if (!editorImage || !currentItem) return;
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      img.src = editorImage;
      await new Promise(r => img.onload = r);
      const size = Math.min(img.naturalWidth, img.naturalHeight);
      canvas.width = size;
      canvas.height = size;
      if (ctx) {
          ctx.filter = `brightness(${editorBrightness}%) contrast(${editorContrast}%)`;
          ctx.translate(canvas.width / 2, canvas.height / 2);
          ctx.rotate((editorRotation * Math.PI) / 180);
          ctx.scale(editorZoom, editorZoom);
          ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      }
      const newBase64 = canvas.toDataURL('image/jpeg', 0.9);
      setCurrentItem({ ...currentItem, imageUrl: newBase64 });
      setShowImageEditor(false);
  };

  const handleOldMenuUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = async () => {
              const base64 = reader.result as string;
              setOldMenuImage(base64);
              setIsDigitizing(true);
              setDigitizingData([]);
              const rawBase64 = base64.split(',')[1];
              try {
                  const extractedItems = await digitizeMenuImage(rawBase64, file.type);
                  setDigitizingData(extractedItems.map(item => ({ ...item, id: Date.now() + Math.random() })));
              } catch (e) { alert("Failed to analyze menu image."); }
          };
          reader.readAsDataURL(file);
      }
      e.target.value = '';
  };

  const handleDigitizedItemChange = (index: number, field: string, value: any) => {
      const newData = [...digitizingData];
      newData[index] = { ...newData[index], [field]: value };
      setDigitizingData(newData);
  };

  const importDigitizedMenu = () => {
      const newItems = digitizingData.map(d => ({
          id: Date.now().toString() + Math.random(),
          name: d.name,
          description: d.description || '',
          price: parseFloat(d.price) || 0,
          category: d.category || 'General',
          ingredients: [],
          imageUrl: ''
      }));
      setItems(prev => [...prev, ...newItems]);
      setIsDigitizing(false);
      setOldMenuImage(null);
  };

  const handleSelectItemForMarketing = (item: MenuItem) => {
      setSelectedMarketingItem(item);
      setCampaignTitle(`Try our new ${item.name}!`);
      setCampaignBody(`Experience the taste of ${item.name}. Available now for a limited time.`);
      setVisualPrompt(`${item.name}, professional food photography, 4k, delicious, cinematic lighting`);
      setMarketingImage(null);
      setMarketingVideo(null);
  };

  const handleGenerateNanoBanana = async () => {
    if (!visualPrompt) return;
    setIsGeneratingMarketing(true);
    try {
      const img = await generateAdVisual(visualPrompt, 'high quality commercial');
      setMarketingImage(img);
      setMarketingVideo(null);
    } catch (e) { console.error(e); alert("Failed to generate image."); } finally { setIsGeneratingMarketing(false); }
  };

  const handleGenerateVeoVideo = async () => {
    if (!visualPrompt) return;
    setIsGeneratingMarketing(true);
    try {
      const vid = await generateMarketingVideo(visualPrompt);
      if (vid) {
        setMarketingVideo(vid);
        setMarketingImage(null);
      } else { alert("Video generation failed or timed out."); }
    } catch (e) { console.error(e); alert("Failed to generate video."); } finally { setIsGeneratingMarketing(false); }
  };

  const handleRefineImage = async () => {
      if (!marketingImage || !refinePrompt) return;
      setIsRefining(true);
      try {
          const edited = await editMenuImage(marketingImage, refinePrompt);
          if (edited) {
              setMarketingImage(edited);
              setRefinePrompt('');
          }
      } catch (e) { console.error(e); alert("Failed to refine image."); } finally { setIsRefining(false); }
  };

  const handleMarketingImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
              setMarketingImage(reader.result as string);
              setMarketingVideo(null);
          };
          reader.readAsDataURL(file);
      }
  };

  const togglePlatform = (platform: string) => {
      setSelectedPlatforms(prev => 
          prev.includes(platform) ? prev.filter(p => p !== platform) : [...prev, platform]
      );
  };

  const handlePostCampaign = () => {
      if (selectedPlatforms.length === 0) {
          alert("Please select at least one social media platform.");
          return;
      }
      
      const unlinked = selectedPlatforms.filter(p => !connectionStatus[p.toLowerCase().replace(/\s/g, '')]);
      if (unlinked.length > 0) {
          if (!confirm(`Warning: The following channels are NOT linked in your Company Profile: ${unlinked.join(', ')}.\n\nCampaign will still be prepared, but auto-posting may fail. Continue?`)) return;
      }

      alert(`Campaign Posted Successfully!\n\nSent to: ${selectedPlatforms.join(', ')}\nTitle: ${campaignTitle}`);
  };

  const groupedItems = items.reduce((acc, item) => {
      (acc[item.category] = acc[item.category] || []).push(item);
      return acc;
  }, {} as Record<string, MenuItem[]>);

  const getPaperDimensions = () => {
      switch (paperSize) {
          case 'a4': return { width: '210mm', height: '297mm' };
          case 'letter': return { width: '215.9mm', height: '279.4mm' };
          case 'legal': return { width: '215.9mm', height: '355.6mm' };
          default: return { width: '210mm', height: '297mm' };
      }
  };

  return (
    <div className="space-y-6">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #printable-menu, #printable-menu * { visibility: visible; }
          #printable-menu { position: fixed; left: 0; top: 0; width: 100%; height: 100%; background: white; z-index: 9999; overflow: visible; }
          .no-print { display: none !important; }
          @page { size: ${paperSize} portrait; margin: 0; }
        }
      `}</style>

      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <UtensilsCrossed className="w-6 h-6 text-pink-600" /> Menu Designer
        </h2>
        {activeTab === 'menu' && (
          <div className="flex gap-2">
             <input type="file" ref={oldMenuInputRef} className="hidden" accept="image/*" onChange={handleOldMenuUpload} />
             <button onClick={() => oldMenuInputRef.current?.click()} className="bg-white text-gray-700 border border-gray-200 px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-50 shadow-sm text-sm font-medium"><UploadCloud className="w-4 h-4" /> Digitize Old Menu</button>
             <button onClick={() => setIsPreviewOpen(true)} className="bg-stone-800 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-stone-900 shadow-sm text-sm font-medium"><Eye className="w-4 h-4" /> Preview & Print</button>
             <button onClick={() => handleEdit()} className="bg-pink-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-pink-700 shadow-sm text-sm font-medium font-bold"><Plus className="w-4 h-4" /> Add Item</button>
          </div>
        )}
      </div>

      <div className="flex bg-gray-100 p-1 rounded-lg w-fit">
        <button onClick={() => setActiveTab('menu')} className={`px-4 py-2 rounded-md text-sm font-medium transition ${activeTab === 'menu' ? 'bg-white shadow-sm text-pink-700 font-bold' : 'text-gray-500 hover:text-gray-700'}`}>Menu Items</button>
        <button onClick={() => setActiveTab('marketing')} className={`px-4 py-2 rounded-md text-sm font-medium transition ${activeTab === 'marketing' ? 'bg-white shadow-sm text-pink-700 font-bold' : 'text-gray-500 hover:text-gray-700'}`}>Marketing Studio</button>
      </div>

      {activeTab === 'menu' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="col-span-full bg-pink-50 p-4 rounded-xl border border-pink-100 flex flex-col md:flex-row gap-4 items-center">
             <div className="flex-1">
                <h4 className="font-bold text-pink-900 flex items-center gap-2"><Sparkles className="w-4 h-4" /> AI Menu Planner</h4>
                <p className="text-xs text-pink-700">Get trending dish ideas for your cuisine.</p>
             </div>
             <div className="flex gap-2 w-full md:w-auto">
                <input value={cuisineType} onChange={(e) => setCuisineType(e.target.value)} placeholder="Cuisine (e.g. Italian, Vegan)" className="border border-pink-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none" />
                <button onClick={handleSuggestItems} disabled={isGenerating} className="bg-pink-600 text-white px-3 py-1.5 rounded-lg text-sm font-bold hover:bg-pink-700 disabled:opacity-50">{isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Suggest'}</button>
             </div>
          </div>
          {showSuggestions && (
              <div className="col-span-full space-y-2">
                  <h5 className="text-sm font-bold text-gray-700">Suggestions:</h5>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {suggestions.map((s, i) => (
                          <div key={i} className="bg-white p-4 rounded-lg border border-gray-200 hover:border-pink-300 cursor-pointer transition" onClick={() => acceptSuggestion(s)}>
                              <h6 className="font-bold text-gray-800">{s.name}</h6>
                              <p className="text-xs text-gray-500 line-clamp-2">{s.description}</p>
                              <div className="mt-2 text-xs text-pink-600 font-bold">+ Add to Menu</div>
                          </div>
                      ))}
                  </div>
              </div>
          )}
          {items.map(item => (
            <div key={item.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden group">
              <div className="h-40 bg-gray-100 relative overflow-hidden">
                 {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" /> : <div className="flex items-center justify-center h-full text-gray-300"><ImageIcon className="w-12 h-12" /></div>}
                 <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => handleEdit(item)} className="bg-white p-1.5 rounded-full shadow hover:bg-gray-100"><Edit2 className="w-4 h-4 text-gray-600" /></button>
                    <button onClick={() => handleDeleteItem(item.id)} className="bg-white p-1.5 rounded-full shadow hover:bg-red-50"><Trash2 className="w-4 h-4 text-red-500" /></button>
                 </div>
              </div>
              <div className="p-4">
                 <div className="flex justify-between items-start"><h3 className="font-bold text-gray-800">{item.name}</h3><span className="font-bold text-green-600">${item.price}</span></div>
                 <p className="text-xs text-gray-500 mt-1 line-clamp-2">{item.description}</p>
                 <button onClick={() => { setActiveTab('marketing'); handleSelectItemForMarketing(item); }} className="mt-3 w-full border border-pink-200 text-pink-600 py-1.5 rounded text-xs font-bold hover:bg-pink-50 flex items-center justify-center gap-1"><Sparkles className="w-3 h-3" /> Promote Item</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* --- MARKETING STUDIO TAB (LINKED WITH COMPANY) --- */}
      {activeTab === 'marketing' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in fade-in">
            <div className="space-y-6">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Sparkles className="w-5 h-5 text-pink-600" /> Campaign Setup</h3>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">Promote Menu Item</label>
                            <select onChange={(e) => { const item = items.find(i => i.id === e.target.value); if(item) handleSelectItemForMarketing(item); }} className="w-full border border-gray-300 rounded-lg p-2 text-sm bg-white" value={selectedMarketingItem?.id || ''}>
                                <option value="">Select an item...</option>
                                {items.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                            </select>
                        </div>
                        <div><label className="block text-xs font-bold text-gray-500 mb-1">Headline</label><input value={campaignTitle} onChange={(e) => setCampaignTitle(e.target.value)} className="w-full border p-2 rounded-lg text-sm" placeholder="e.g. Try our new Truffle Burger!" /></div>
                        <div><label className="block text-xs font-bold text-gray-500 mb-1">Caption</label><textarea value={campaignBody} onChange={(e) => setCampaignBody(e.target.value)} className="w-full border p-2 rounded-lg text-sm h-24" placeholder="Write a catchy caption..." /></div>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><ImageIcon className="w-5 h-5 text-indigo-600" /> AI Visual Studio</h3>
                    <div className="space-y-4">
                        <div><label className="block text-xs font-bold text-gray-500 mb-1">Prompt for AI</label><input value={visualPrompt} onChange={(e) => setVisualPrompt(e.target.value)} placeholder="Describe the image or video..." className="w-full border p-2 rounded-lg text-sm" /></div>
                        <div className="grid grid-cols-2 gap-2">
                            <button onClick={handleGenerateNanoBanana} disabled={isGeneratingMarketing} className="p-3 bg-gradient-to-r from-pink-500 to-purple-500 text-white rounded-lg text-sm font-bold flex flex-col items-center gap-1 hover:opacity-90 disabled:opacity-50">{isGeneratingMarketing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}Generate Image</button>
                            <button onClick={handleGenerateVeoVideo} disabled={isGeneratingMarketing} className="p-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-lg text-sm font-bold flex flex-col items-center gap-1 hover:opacity-90 disabled:opacity-50">{isGeneratingMarketing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Video className="w-5 h-5" />}Generate Video</button>
                        </div>
                        <div className="flex gap-2">
                            <input type="file" ref={marketingImageInputRef} hidden accept="image/*" onChange={handleMarketingImageUpload} />
                            <button onClick={() => marketingImageInputRef.current?.click()} className="flex-1 py-2 border border-gray-300 rounded text-sm text-gray-600 hover:bg-gray-50 font-medium">Upload Image</button>
                            <input type="file" ref={marketingVideoInputRef} hidden accept="video/*" onChange={(e) => { const file = e.target.files?.[0]; if(file) { setMarketingVideo(URL.createObjectURL(file)); setMarketingImage(null); } }} />
                            <button onClick={() => marketingVideoInputRef.current?.click()} className="flex-1 py-2 border border-gray-300 rounded text-sm text-gray-600 hover:bg-gray-50 font-medium">Upload Video</button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="space-y-6">
                {/* Channel Integration Section */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="font-bold text-gray-800 flex items-center gap-2"><Send className="w-5 h-5 text-pink-600" /> Select Channels</h3>
                        <button 
                            onClick={() => onNavigate(AppModule.COMPANY)}
                            className="text-[10px] font-black uppercase text-blue-600 bg-blue-50 px-2 py-1 rounded border border-blue-100 flex items-center gap-1 hover:bg-blue-100 transition-colors"
                        >
                            <Settings2 className="w-3 h-3" /> Manage Connections
                        </button>
                    </div>

                    <div className="flex flex-wrap gap-3 justify-center mb-6">
                        {[
                            { name: 'Instagram', icon: Instagram, color: 'text-pink-600', bg: 'bg-pink-50', id: 'instagram' },
                            { name: 'Facebook', icon: Facebook, color: 'text-blue-600', bg: 'bg-blue-50', id: 'facebook' },
                            { name: 'YouTube', icon: Youtube, color: 'text-red-600', bg: 'bg-red-50', id: 'youtube' },
                            { name: 'TikTok', icon: Music, color: 'text-gray-900', bg: 'bg-gray-100', id: 'tiktok' },
                            { name: 'Nextdoor', icon: MapPin, color: 'text-green-600', bg: 'bg-green-50', id: 'nextdoor' },
                            { name: 'Google Ads', icon: Megaphone, color: 'text-blue-500', bg: 'bg-blue-50', id: 'googleads' },
                            { name: 'Website', icon: Globe, color: 'text-indigo-600', bg: 'bg-indigo-50', id: 'website' }
                        ].map(platform => {
                            const isLinked = connectionStatus[platform.id];
                            const isSelected = selectedPlatforms.includes(platform.name);
                            return (
                                <button 
                                    key={platform.id}
                                    onClick={() => togglePlatform(platform.name)}
                                    className={`relative p-4 rounded-2xl border transition-all ${isSelected ? `${platform.bg} border-${platform.color.split('-')[1]}-500 ${platform.color}` : 'bg-white border-gray-200 text-gray-300'}`}
                                    title={platform.name}
                                >
                                    <platform.icon className="w-6 h-6" />
                                    {isLinked ? (
                                        <div className="absolute -top-1 -right-1 bg-green-500 text-white rounded-full p-0.5 border-2 border-white shadow-sm" title="Account Linked">
                                            <Check className="w-2.5 h-2.5 font-bold" />
                                        </div>
                                    ) : (
                                        <div className="absolute -top-1 -right-1 bg-gray-200 text-gray-500 rounded-full p-0.5 border-2 border-white shadow-sm" title="Not Linked">
                                            <AlertCircle className="w-2.5 h-2.5" />
                                        </div>
                                    )}
                                    <span className="absolute -bottom-5 left-0 w-full text-[9px] font-bold text-center uppercase tracking-tighter opacity-70">
                                        {platform.name}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 mb-6">
                        <div className="flex items-center gap-2 mb-2 text-xs font-bold text-gray-400 uppercase">
                            <MonitorPlay className="w-4 h-4" /> Selected Summary
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {selectedPlatforms.length > 0 ? selectedPlatforms.map(p => (
                                <span key={p} className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${connectionStatus[p.toLowerCase().replace(/\s/g, '')] ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                                    {connectionStatus[p.toLowerCase().replace(/\s/g, '')] ? <ShieldCheck className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                                    {p}
                                </span>
                            )) : <p className="text-xs text-gray-400 italic">No channels selected.</p>}
                        </div>
                    </div>

                    <button 
                        onClick={handlePostCampaign}
                        className="w-full py-4 bg-pink-600 text-white rounded-xl font-black text-lg shadow-lg hover:bg-pink-700 flex items-center justify-center gap-3 transition-all active:scale-95"
                    >
                        <Send className="w-5 h-5" /> Post Campaign
                    </button>
                </div>

                <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200 max-w-sm mx-auto">
                    <h3 className="text-xs font-bold text-gray-400 uppercase mb-4 text-center">Live Preview</h3>
                    <div className="flex items-center gap-2 mb-3"><div className="w-8 h-8 rounded-full bg-stone-900 flex items-center justify-center text-white text-[10px] font-bold">M</div><span className="font-bold text-sm">Restaurant Hub</span></div>
                    <div className="aspect-square bg-stone-50 rounded-lg overflow-hidden relative mb-3">
                        {marketingVideo ? <video src={marketingVideo} controls className="w-full h-full object-cover" /> : marketingImage ? <img src={marketingImage} alt="Campaign" className="w-full h-full object-cover" /> : <div className="w-full h-full flex flex-col items-center justify-center text-gray-400"><ImageIcon className="w-12 h-12 mb-2" /><span className="text-xs">Visual Content</span></div>}
                    </div>
                    <div className="space-y-1"><h4 className="font-bold text-gray-900">{campaignTitle || 'Headline...'}</h4><p className="text-sm text-gray-600">{campaignBody || 'Caption text...'}</p></div>
                </div>
            </div>
        </div>
      )}

      {/* Edit Item Modal */}
      {isEditing && (
        <div className="fixed inset-0 bg-stone-900/60 z-50 flex items-center justify-center p-4">
           <div className="bg-white rounded-xl shadow-lg w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
              <h3 className="font-bold text-lg mb-4">{currentItem?.id && items.find(i => i.id === currentItem.id) ? 'Edit Item' : 'New Item'}</h3>
              <div className="space-y-4">
                 <div><label className="block text-xs font-bold text-gray-500 mb-1">Name</label><input value={currentItem?.name} onChange={e => setCurrentItem(prev => prev ? {...prev, name: e.target.value} : null)} className="w-full border p-2 rounded" /></div>
                 <div><label className="block text-xs font-bold text-gray-500 mb-1">Description</label><div className="relative"><textarea value={currentItem?.description} onChange={e => setCurrentItem(prev => prev ? {...prev, description: e.target.value} : null)} className="w-full border p-2 rounded h-24" /><button onClick={handleGenerateDescription} disabled={isGenerating} className="absolute bottom-2 right-2 bg-purple-100 text-purple-700 text-xs px-2 py-1 rounded border border-purple-200 flex items-center gap-1 hover:bg-purple-200">{isGenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />} AI Write</button></div></div>
                 <div className="grid grid-cols-2 gap-4">
                    <div><label className="block text-xs font-bold text-gray-500 mb-1">Price</label><input type="number" value={currentItem?.price} onChange={e => setCurrentItem(prev => prev ? {...prev, price: parseFloat(e.target.value)} : null)} className="w-full border p-2 rounded" /></div>
                    <div><label className="block text-xs font-bold text-gray-500 mb-1">Category</label><input value={currentItem?.category} onChange={e => setCurrentItem(prev => prev ? {...prev, category: e.target.value} : null)} className="w-full border p-2 rounded" /></div>
                 </div>
                 <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1">Image</label>
                    <div className="flex gap-2 items-center">
                       {currentItem?.imageUrl && <div className="relative group"><img src={currentItem.imageUrl} className="w-16 h-16 rounded object-cover" /><button onClick={handleOpenImageEditor} className="absolute inset-0 bg-black/40 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 rounded transition-opacity"><Crop className="w-4 h-4" /></button></div>}
                       <button onClick={handleGenerateImage} disabled={isGenerating} className="flex-1 border-2 border-dashed border-gray-300 rounded p-4 text-center text-sm text-gray-500 hover:bg-gray-50 hover:border-gray-400">{isGenerating ? 'Generating...' : 'Generate with AI'}</button>
                    </div>
                 </div>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                 <button onClick={() => setIsEditing(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded">Cancel</button>
                 <button onClick={handleSaveItem} className="px-4 py-2 bg-pink-600 text-white rounded hover:bg-pink-700 font-bold">Save</button>
              </div>
           </div>
        </div>
      )}

      {/* Image Editor Modal */}
      {showImageEditor && editorImage && (
          <div className="fixed inset-0 bg-stone-900/90 z-50 flex flex-col animate-in zoom-in-95">
              <div className="h-14 bg-stone-900 border-b border-stone-800 flex justify-between items-center px-4"><h3 className="text-white font-bold flex items-center gap-2"><Crop className="w-5 h-5 text-blue-500" /> Photo Editor</h3><button onClick={() => setShowImageEditor(false)} className="text-gray-400 hover:text-white"><X className="w-6 h-6" /></button></div>
              <div className="flex-1 flex overflow-hidden">
                  <div className="flex-1 bg-stone-800 flex items-center justify-center p-8 overflow-hidden relative"><img src={editorImage} alt="Editing" className="max-w-full max-h-full object-contain shadow-2xl transition-transform duration-200" style={{ transform: `rotate(${editorRotation}deg) scale(${editorZoom})`, filter: `brightness(${editorBrightness}%) contrast(${editorContrast}%)` }} /></div>
                  <div className="w-72 bg-stone-950 border-l border-stone-800 flex flex-col p-6 overflow-y-auto">
                      <div className="space-y-6">
                          <div><h4 className="text-gray-400 text-xs font-bold uppercase mb-3">Rotation</h4><div className="flex gap-2"><button onClick={() => setEditorRotation(prev => prev - 90)} className="flex-1 bg-stone-800 text-white py-2 rounded flex items-center justify-center gap-2 hover:bg-stone-700"><RotateCcw className="w-4 h-4" /> -90°</button><button onClick={() => setEditorRotation(prev => prev + 90)} className="flex-1 bg-stone-800 text-white py-2 rounded flex items-center justify-center gap-2 hover:bg-stone-700"><RotateCw className="w-4 h-4" /> +90°</button></div></div>
                          <div><h4 className="text-gray-400 text-xs font-bold uppercase mb-3">Zoom</h4><div className="flex items-center gap-2"><ZoomOut className="w-4 h-4 text-gray-500" /><input type="range" min="1" max="3" step="0.1" value={editorZoom} onChange={(e) => setEditorZoom(parseFloat(e.target.value))} className="flex-1 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer" /><ZoomIn className="w-4 h-4 text-gray-500" /></div></div>
                          <div><h4 className="text-gray-400 text-xs font-bold uppercase mb-3">Corrections</h4><div className="space-y-4"><div><div className="flex justify-between text-xs text-gray-400 mb-1"><span>Brightness</span><span>{editorBrightness}%</span></div><input type="range" min="50" max="150" value={editorBrightness} onChange={(e) => setEditorBrightness(Number(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer" /></div><div><div className="flex justify-between text-xs text-gray-400 mb-1"><span>Contrast</span><span>{editorContrast}%</span></div><input type="range" min="50" max="150" value={editorContrast} onChange={(e) => setEditorContrast(Number(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer" /></div></div></div>
                          <div className="pt-4 border-t border-stone-800 mt-auto"><button onClick={handleSaveEditedImage} className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-bold flex items-center justify-center gap-2 shadow-lg"><Save className="w-4 h-4" /> Save Changes</button></div>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* Digitization Modal */}
      {isDigitizing && (
          <div className="fixed inset-0 bg-stone-900/90 z-50 flex flex-col p-4 animate-in zoom-in-95">
              <div className="bg-white rounded-xl shadow-2xl w-full h-full flex flex-col overflow-hidden max-w-6xl mx-auto">
                  <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50"><h3 className="font-bold text-lg text-gray-800 flex items-center gap-2"><UploadCloud className="w-5 h-5 text-blue-600" /> Digitize Old Menu</h3><button onClick={() => { setIsDigitizing(false); setOldMenuImage(null); }} className="text-gray-500 hover:text-gray-800"><X className="w-6 h-6" /></button></div>
                  <div className="flex-1 flex overflow-hidden">
                      <div className="w-1/2 bg-gray-100 p-6 flex items-center justify-center border-r border-gray-200 relative">{oldMenuImage ? <img src={oldMenuImage} className="max-w-full max-h-full object-contain shadow-lg" /> : <p>No Image</p>}</div>
                      <div className="w-1/2 flex flex-col bg-white">
                          <div className="p-4 border-b border-gray-100"><h4 className="font-bold text-gray-700">AI Extracted Items</h4><p className="text-xs text-gray-500">Review and edit identified items before importing.</p></div>
                          <div className="flex-1 overflow-y-auto p-4 space-y-3">
                              {digitizingData.length === 0 ? <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-2"><Loader2 className="w-8 h-8 animate-spin text-blue-500" /><p>Analyzing menu structure...</p></div> : digitizingData.map((item, idx) => (
                                      <div key={idx} className="flex gap-2 p-3 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors">
                                          <div className="flex-1 space-y-2"><input value={item.name} onChange={(e) => handleDigitizedItemChange(idx, 'name', e.target.value)} className="w-full font-bold text-sm border-b border-transparent hover:border-gray-300 focus:border-blue-500 outline-none" /><input value={item.description} onChange={(e) => handleDigitizedItemChange(idx, 'description', e.target.value)} className="w-full text-xs text-gray-500 border-b border-transparent hover:border-gray-300 focus:border-blue-500 outline-none" /><div className="flex gap-2"><input value={item.category} onChange={(e) => handleDigitizedItemChange(idx, 'category', e.target.value)} className="text-xs bg-gray-100 px-2 py-1 rounded border-none w-24 text-center" /></div></div>
                                          <div className="w-20"><span className="text-xs text-gray-400 absolute ml-2 mt-1.5">$</span><input type="number" value={item.price} onChange={(e) => handleDigitizedItemChange(idx, 'price', e.target.value)} className="w-full pl-4 pr-2 py-1 border rounded text-right font-bold text-sm" /></div>
                                          <button onClick={() => setDigitizingData(prev => prev.filter((_, i) => i !== idx))} className="text-gray-300 hover:text-red-500"><X className="w-4 h-4" /></button>
                                      </div>
                                  ))}
                          </div>
                          <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3"><button onClick={() => setIsDigitizing(false)} className="px-4 py-2 text-gray-600 hover:text-gray-800 font-bold">Cancel</button><button onClick={importDigitizedMenu} disabled={digitizingData.length === 0} className="px-6 py-2 bg-blue-600 text-white rounded-lg font-bold shadow-sm hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"><Check className="w-4 h-4" /> Import Selected</button></div>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* Preview Modal */}
      {isPreviewOpen && (
          <div className="fixed inset-0 bg-stone-900/90 z-50 flex items-center justify-center p-4 animate-in fade-in">
              <div className="bg-white w-full max-w-4xl h-[90vh] flex flex-col shadow-2xl relative">
                  <div className="h-14 bg-stone-800 text-white flex justify-between items-center px-6 no-print">
                      <div className="flex items-center gap-4"><h3 className="font-bold flex items-center gap-2">Menu Preview</h3><div className="flex items-center gap-2 bg-stone-700 px-2 py-1 rounded"><span className="text-xs text-stone-400 font-bold uppercase">Header:</span><input value={menuTitle} onChange={(e) => setMenuTitle(e.target.value)} className="bg-transparent text-white text-sm font-bold border-none outline-none focus:ring-0 w-32 placeholder-stone-500" /><Edit2 className="w-3 h-3 text-stone-400" /></div></div>
                      <div className="flex items-center gap-4"><div className="flex items-center gap-2 bg-stone-700 px-2 py-1 rounded text-sm"><File className="w-3 h-3 text-stone-400" /><select value={paperSize} onChange={(e) => setPaperSize(e.target.value as any)} className="bg-transparent text-white outline-none font-medium cursor-pointer"><option value="a4" className="text-black">A4</option><option value="letter" className="text-black">Letter</option><option value="legal" className="text-black">Legal</option></select></div><div className="flex bg-stone-700 rounded-lg p-1"><button onClick={() => setPreviewLayout('classic')} className={`p-1.5 rounded-md ${previewLayout === 'classic' ? 'bg-white text-stone-900' : 'text-stone-400 hover:text-white'}`}><List className="w-4 h-4" /></button><button onClick={() => setPreviewLayout('modern')} className={`p-1.5 rounded-md ${previewLayout === 'modern' ? 'bg-white text-stone-900' : 'text-stone-400 hover:text-white'}`}><Columns className="w-4 h-4" /></button><button onClick={() => setPreviewLayout('grid')} className={`p-1.5 rounded-md ${previewLayout === 'grid' ? 'bg-white text-stone-900' : 'text-stone-400 hover:text-white'}`}><Grid className="w-4 h-4" /></button></div><div className="flex gap-2"><button onClick={() => window.print()} className="bg-white text-stone-900 px-4 py-1.5 rounded text-sm font-bold hover:bg-gray-100 flex items-center gap-2"><Printer className="w-4 h-4" /> Print PDF</button><button onClick={() => setIsPreviewOpen(false)} className="text-gray-400 hover:text-white"><X className="w-6 h-6" /></button></div></div>
                  </div>
                  <div id="printable-menu" className="flex-1 overflow-y-auto bg-stone-100 p-8 flex justify-center">
                      <div className="bg-white shadow-lg p-12 text-center relative transition-all duration-300" style={{ width: getPaperDimensions().width, minHeight: getPaperDimensions().height }}>
                          <div className={`h-full ${previewLayout === 'classic' ? 'border-4 border-double border-stone-800 p-8' : 'p-4'}`}>
                              <h1 className={`text-5xl font-bold mb-2 uppercase tracking-widest ${previewLayout === 'modern' ? 'text-left font-sans' : 'text-stone-900 font-serif'}`}>{menuTitle}</h1>
                              <div className="grid grid-cols-1 gap-10 text-left">
                                  {Object.entries(groupedItems).map(([category, categoryItems]) => (
                                      <div key={category} className="break-inside-avoid"><h3 className="text-2xl font-serif font-bold text-stone-800 mb-6 border-b-2 border-stone-800 pb-2 uppercase tracking-wide text-center">{category}</h3><div className="space-y-6">{(categoryItems as MenuItem[]).map(item => (<div key={item.id} className="flex gap-4 break-inside-avoid items-start"><div className="flex-1"><div className="flex justify-between items-baseline border-b border-dotted border-stone-300 pb-1 mb-2"><h4 className="font-bold text-lg text-stone-900 uppercase tracking-wide">{item.name}</h4><div className="font-bold text-lg text-stone-800 pl-4">${item.price.toFixed(2)}</div></div><p className="text-sm text-stone-600 italic leading-relaxed">{item.description}</p></div>{item.imageUrl && (<div className="w-24 h-24 flex-shrink-0 overflow-hidden rounded-md border border-stone-200 shadow-sm mt-1 bg-gray-50"><img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover grayscale-[10%] hover:grayscale-0 transition-all" /></div>)}</div>))}</div></div>
                                  ))}
                              </div>
                          </div>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {viewOriginalImage && <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4" onClick={() => setViewOriginalImage(null)}><img src={viewOriginalImage} className="max-w-full max-h-full rounded shadow-2xl" /><button className="absolute top-4 right-4 text-white hover:text-gray-300"><X className="w-8 h-8" /></button></div>}
    </div>
  );
};
