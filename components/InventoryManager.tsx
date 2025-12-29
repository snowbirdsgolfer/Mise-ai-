
import React, { useState, useRef } from 'react';
import { 
  Camera, Upload, Globe, Info, Eye, Image as ImageIcon, Edit2, Trash2, Maximize2, X, BrainCircuit, 
  Plus, Search, FileDown, Loader2, Wand2, Crop, Sliders, FileText, Undo2, Ban, AlertTriangle, RotateCcw, RotateCw, FileSpreadsheet, RefreshCw, Link as LinkIcon, PenTool, ClipboardList, History, Zap 
} from 'lucide-react';
import { InventoryItem, Order, Invoice, InvoiceLineItem, Vendor, BankTransaction } from '../types';
import { analyzeInventoryWithSearch, analyzeImage, analyzeHandwrittenOrder, analyzeInventoryImage } from '../services/geminiService';

interface InventoryManagerProps {
  invoices: Invoice[];
  setInvoices: React.Dispatch<React.SetStateAction<Invoice[]>>;
  setBankTransactions?: React.Dispatch<React.SetStateAction<BankTransaction[]>>;
}

// Helper: Calculate Levenshtein distance for string similarity (0 to 1)
const getSimilarity = (s1: string, s2: string): number => {
  const longer = s1.length > s2.length ? s1 : s2;
  const shorter = s1.length > s2.length ? s2 : s1;
  const longerLength = longer.length;
  if (longerLength === 0) return 1.0;
  
  const editDistance = (s1: string, s2: string) => {
    s1 = s1.toLowerCase();
    s2 = s2.toLowerCase();
    const costs = new Array();
    for (let i = 0; i <= s1.length; i++) {
      let lastValue = i;
      for (let j = 0; j <= s2.length; j++) {
        if (i == 0) costs[j] = j;
        else {
          if (j > 0) {
            let newValue = costs[j - 1];
            if (s1.charAt(i - 1) != s2.charAt(j - 1)) newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
            costs[j - 1] = lastValue;
            lastValue = newValue;
          }
        }
      }
      if (i > 0) costs[s2.length] = lastValue;
    }
    return costs[s2.length];
  }
  
  return (longerLength - editDistance(longer, shorter)) / longerLength;
};

export const InventoryManager: React.FC<InventoryManagerProps> = ({ invoices, setInvoices, setBankTransactions }) => {
  const [activeTab, setActiveTab] = useState<'inventory' | 'orders' | 'invoices'>('inventory');
  
  // Inventory State
  const [items, setItems] = useState<InventoryItem[]>([
    { id: '1', name: 'Roma Tomatoes', quantity: 15, unit: 'kg', lastUpdated: '2023-10-25', status: 'Good', imageUrl: undefined },
    { id: '2', name: 'Olive Oil', quantity: 2, unit: 'L', lastUpdated: '2023-10-24', status: 'Low', imageUrl: undefined },
  ]);
  const [detectedItems, setDetectedItems] = useState<any[]>([]);
  const [isAnalyzingInventory, setIsAnalyzingInventory] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const [reviewImage, setReviewImage] = useState<string | null>(null);
  const [useWebSearch, setUseWebSearch] = useState(false);
  const [useProVision, setUseProVision] = useState(false); // Toggle for Pro Model (Nano Banana Pro)
  const [storageContext, setStorageContext] = useState('Walk-in Fridge'); // Default context
  const [showCameraTips, setShowCameraTips] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  // Orders State
  const [orders, setOrders] = useState<Order[]>([]);
  const [isScanningOrder, setIsScanningOrder] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [isSelectingVendor, setIsSelectingVendor] = useState(false);
  // New: Invoice selection modal for creating order
  const [isSelectingInvoiceForOrder, setIsSelectingInvoiceForOrder] = useState(false);
  
  // Invoices State
  const [isAnalyzingInvoice, setIsAnalyzingInvoice] = useState(false);
  const [isReviewingInvoice, setIsReviewingInvoice] = useState(false);
  const [invoiceImage, setInvoiceImage] = useState<string | null>(null);
  const [invoiceBrightness, setInvoiceBrightness] = useState(100);
  const [invoiceContrast, setInvoiceContrast] = useState(100);
  const [invoiceRotation, setInvoiceRotation] = useState(0); // Rotation State (0, 90, 180, 270)
  const [invoiceCrop, setInvoiceCrop] = useState<'original' | 'document' | 'receipt' | 'long'>('original');
  const [editingInvoice, setEditingInvoice] = useState<Partial<Invoice> | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [previewFile, setPreviewFile] = useState<string | null>(null);

  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Mock Vendors Data
  const vendorsData: Vendor[] = [
    { id: '1', name: 'Fresh Produce Co.', contactPerson: 'Sarah', email: 'sarah@fresh.com', phone: '555-0101', address: '123 Farm Ln', category: 'Produce', payDay: 'Net 30', itemsSupplied: ['Tomatoes', 'Lettuce'] },
    { id: '2', name: 'City Meats', contactPerson: 'Mike', email: 'mike@meat.com', phone: '555-0102', address: '456 Butcher St', category: 'Meat', payDay: 'COD', itemsSupplied: ['Beef', 'Chicken'] },
  ];

  const invoiceFileInputRef = useRef<HTMLInputElement>(null);
  const invoiceCameraInputRef = useRef<HTMLInputElement>(null);
  const itemImageInputRef = useRef<HTMLInputElement>(null); // New ref for individual item image update
  const orderAttachmentInputRef = useRef<HTMLInputElement>(null);
  const orderCameraAttachmentInputRef = useRef<HTMLInputElement>(null);
  const handwrittenOrderInputRef = useRef<HTMLInputElement>(null);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  // Helper to extract JSON from AI text response
  const extractJson = (text: string): any[] => {
    try {
        let cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
        const firstOpen = cleanText.indexOf('[');
        const lastClose = cleanText.lastIndexOf(']');

        if (firstOpen !== -1 && lastClose !== -1) {
            cleanText = cleanText.substring(firstOpen, lastClose + 1);
        } else {
            return [];
        }

        const parsed = JSON.parse(cleanText);
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        console.error("JSON Extraction Failed:", e, text);
        return [];
    }
  };
  
  // --- Inventory Logic ---
  const handleInventoryCapture = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setDetectedItems([]); 
    setIsAnalyzingInventory(true);
    setIsReviewing(true);

    const mimeType = file.type || 'image/jpeg'; 

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = (reader.result as string).split(',')[1];
      setReviewImage(reader.result as string);

      try {
        let result = '';

        if (useWebSearch) {
          result = await analyzeInventoryWithSearch(base64String, mimeType, storageContext);
        } else {
          // Use the specialized inventory analysis function
          // Supports standard "Nano Banana" (Flash-Image) or "Pro" (Pro-Image) based on toggle
          const prompt = `
            Analyze this inventory image taking into account the STORAGE CONTEXT: "${storageContext}".

            TASK:
            1. SPATIAL ANALYSIS: Identify the commercial storage unit.
            2. PACKAGING ANALYSIS: Identify packaging.
            3. OCR & RECOGNITION: Extract BRAND NAME, PRODUCT TYPE, SIZE/WEIGHT.
            4. COUNTING: Count visible items.
            
            COMBINE into 'name' field: "Brand Product Size" (e.g. "Heinz Ketchup 3kg").

            OUTPUT FORMAT:
            Strictly a JSON Array of objects. No markdown.
            [{"name": "Brand Product Size", "quantity": <Total Estimated Count>, "unit": "btl/box/can/pc"}]
          `;
          
          result = await analyzeInventoryImage(base64String, prompt, mimeType, useProVision);
        }
        
        let items = extractJson(result);
        
        if (!Array.isArray(items) || items.length === 0) {
            console.warn("AI extraction returned empty or invalid data. Fallback to manual entry.");
            items = []; 
        }
        
        const formattedItems = items.map((item: any) => ({ 
            ...item, 
            quantity: typeof item.quantity === 'number' ? item.quantity : parseFloat(item.quantity) || 0,
            id: Date.now() + Math.random().toString() 
        }));
        
        setDetectedItems(formattedItems);

      } catch (error) {
        console.error("AI Analysis failed", error);
        setDetectedItems([]);
      } finally {
        setIsAnalyzingInventory(false);
        if (event.target) event.target.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const updateDetectedItem = (index: number, field: string, value: string | number) => {
    const newItems = [...detectedItems];
    newItems[index] = { ...newItems[index], [field]: value };
    setDetectedItems(newItems);
  };

  const removeDetectedItem = (index: number) => {
    setDetectedItems(prev => prev.filter((_, i) => i !== index));
  };

  const saveDetectedInventory = () => {
    const newInventoryItems: InventoryItem[] = detectedItems.map(item => ({
      id: Date.now() + Math.random().toString(),
      name: item.name || 'Unknown',
      quantity: item.quantity || 0,
      unit: item.unit || 'units',
      lastUpdated: new Date().toISOString().split('T')[0],
      status: 'Good', 
      imageUrl: reviewImage || undefined 
    }));

    setItems(prev => [...prev, ...newInventoryItems]);
    setIsReviewing(false);
    setReviewImage(null);
    setDetectedItems([]);
  };

  const handleRetake = () => {
    setIsReviewing(false);
    setReviewImage(null);
    setDetectedItems([]);
    setTimeout(() => {
        cameraInputRef.current?.click();
    }, 100);
  };
  
  const deleteInventoryItem = (id: string) => {
    if (confirm('Are you sure you want to delete this item?')) {
        setItems(prev => prev.filter(item => item.id !== id));
    }
  };

  const editInventoryItem = (id: string) => {
    const item = items.find(i => i.id === id);
    if (!item) return;
    const newQuantity = prompt(`Update quantity for ${item.name}:`, item.quantity.toString());
    if (newQuantity !== null && !isNaN(parseFloat(newQuantity))) {
        setItems(prev => prev.map(i => i.id === id ? { ...i, quantity: parseFloat(newQuantity) } : i));
    }
  };

  // Handler for individual item image update
  const handleItemImageUpdate = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || !editingItemId) return;

      const reader = new FileReader();
      reader.onloadend = () => {
          setItems(prev => prev.map(i => i.id === editingItemId ? { ...i, imageUrl: reader.result as string } : i));
          setEditingItemId(null);
      };
      reader.readAsDataURL(file);
      e.target.value = '';
  };

  const triggerItemImageEdit = (id: string) => {
      setEditingItemId(id);
      itemImageInputRef.current?.click();
  };

  // --- Order Logic Handlers ---
  const handleCreateOrderForVendor = (vendorName: string) => {
      const vendorData = vendorsData.find(v => v.name === vendorName);
      const initialItems = vendorData 
          ? (vendorData.itemsSupplied || []).map(itemName => ({ name: itemName, quantity: '' }))
          : [];

      const newOrder: Order = {
          id: Date.now().toString(),
          vendorName: vendorName,
          date: new Date().toISOString().split('T')[0],
          items: initialItems, 
          status: 'Draft',
          totalEstimated: 0
      };
      
      setOrders(prev => [newOrder, ...prev]);
      setIsSelectingVendor(false);
      setEditingOrder(newOrder);
  };

  const handleCreateOrderFromInvoice = (invoice: Invoice) => {
      // Create order based on invoice line items
      const initialItems = (invoice.lineItems || []).map(li => ({
          name: li.description,
          quantity: li.quantity.toString()
      }));

      const newOrder: Order = {
          id: `ord-inv-${Date.now()}`,
          vendorName: invoice.vendorName,
          date: new Date().toISOString().split('T')[0],
          items: initialItems,
          status: 'Draft',
          totalEstimated: invoice.totalAmount, // Rough estimate
          originalImageUrl: invoice.fileUrl
      };

      setOrders(prev => [newOrder, ...prev]);
      setIsSelectingInvoiceForOrder(false);
      setEditingOrder(newOrder);
  };

  const handleScanHandwrittenOrder = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setIsScanningOrder(true);
      const reader = new FileReader();
      reader.onloadend = async () => {
          const base64String = (reader.result as string).split(',')[1];
          const mimeType = file.type || 'image/jpeg';

          try {
              const result = await analyzeHandwrittenOrder(base64String, mimeType);
              
              // Parse JSON
              let clean = result.replace(/```json/g, '').replace(/```/g, '').trim();
              const start = clean.indexOf('{');
              const end = clean.lastIndexOf('}');
              let data: any = { vendorName: null, items: [] };
              
              if (start !== -1 && end !== -1) {
                  data = JSON.parse(clean.substring(start, end+1));
              }

              // Try to fuzzy match vendor
              let matchedVendorName = data.vendorName || "Unknown Vendor";
              let bestScore = 0;
              
              if (data.vendorName) {
                  vendorsData.forEach(v => {
                      const score = getSimilarity(v.name, data.vendorName);
                      if (score > 0.6 && score > bestScore) {
                          bestScore = score;
                          matchedVendorName = v.name;
                      }
                  });
              }

              const newOrder: Order = {
                  id: `hand-${Date.now()}`,
                  vendorName: matchedVendorName,
                  date: new Date().toISOString().split('T')[0],
                  items: Array.isArray(data.items) ? data.items.map((i: any) => ({ name: i.name, quantity: i.quantity || '' })) : [],
                  status: 'Draft',
                  originalImageUrl: reader.result as string
              };

              setOrders(prev => [newOrder, ...prev]);
              setEditingOrder(newOrder);

          } catch (e) {
              console.error("Handwriting Scan Error", e);
              alert("Could not process handwritten order. Please try again.");
          } finally {
              setIsScanningOrder(false);
              e.target.value = '';
          }
      };
      reader.readAsDataURL(file);
  };

  const saveEditedOrder = () => {
      if (!editingOrder) return;
      setOrders(prev => prev.map(o => o.id === editingOrder.id ? editingOrder : o));
      setEditingOrder(null);
  };

  const updateEditingOrderItem = (index: number, field: 'name' | 'quantity', value: string) => {
      if (!editingOrder) return;
      const newItems = [...editingOrder.items];
      newItems[index] = { ...newItems[index], [field]: value };
      setEditingOrder({ ...editingOrder, items: newItems });
  };

  const addEditingOrderItem = () => {
      if (!editingOrder) return;
      setEditingOrder({
          ...editingOrder,
          items: [...editingOrder.items, { name: '', quantity: '' }]
      });
  };

  const removeEditingOrderItem = (index: number) => {
      if (!editingOrder) return;
      const newItems = editingOrder.items.filter((_, i) => i !== index);
      setEditingOrder({ ...editingOrder, items: newItems });
  };

  // ... (Invoice Handlers omitted for brevity as they are unchanged) ...
  // --- Invoice Logic ---
  const handleInvoiceCapture = async (event: React.ChangeEvent<HTMLInputElement>) => {
    // ... (existing implementation)
    const file = event.target.files?.[0];
    if (!file) return;
    setInvoiceImage(null);
    setInvoiceBrightness(100);
    setInvoiceContrast(100);
    setInvoiceRotation(0);
    setInvoiceCrop('original');
    const reader = new FileReader();
    reader.onloadend = () => {
        setInvoiceImage(reader.result as string);
        setIsReviewingInvoice(true);
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const handleProcessInvoiceImage = async () => {
      // ... (existing implementation)
      if (!invoiceImage) return;
      setIsAnalyzingInvoice(true);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new globalThis.Image();
      img.src = invoiceImage;
      await new Promise(r => img.onload = r);
      const normalizedRotation = (invoiceRotation % 360 + 360) % 360;
      if (normalizedRotation === 90 || normalizedRotation === 270) {
          canvas.width = img.naturalHeight;
          canvas.height = img.naturalWidth;
      } else {
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
      }
      if (ctx) {
          ctx.filter = `brightness(${invoiceBrightness}%) contrast(${invoiceContrast}%)`;
          ctx.translate(canvas.width / 2, canvas.height / 2);
          ctx.rotate((invoiceRotation * Math.PI) / 180);
          ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      }
      const processedBase64 = canvas.toDataURL('image/jpeg', 0.7).split(',')[1];
      const mimeType = 'image/jpeg';
      const prompt = `Analyze this ${invoiceCrop === 'long' ? 'LONG RECEIPT (vertical)' : 'invoice document'}. 
      CRITICAL: Extract ALL tabular data (Line Items). Do NOT summarize. List every single row visible on the document.
      Extract the following fields in strict JSON format:
      - vendorName: Name of the vendor/supplier.
      - date: Date of invoice (YYYY-MM-DD format).
      - totalAmount: Total numeric amount.
      - paymentTerms: Simplify the terms to just the time period or type.
      - lineItems: Array of objects (description, quantity, unitPrice, total).
      - status: Return/Void/Missing status.
      - returnReason: Reason if returned.
      - voidReason: Reason if void.
      - missingReason: Reason if missing.
      Return ONLY the JSON object.`;
      try {
        const result = await analyzeImage(processedBase64, prompt, mimeType);
        let parsedData: any = {};
        try {
            let clean = result.replace(/```json/g, '').replace(/```/g, '').trim();
            const first = clean.indexOf('{');
            const last = clean.lastIndexOf('}');
            if (first !== -1 && last !== -1) {
                clean = clean.substring(first, last+1);
                parsedData = JSON.parse(clean);
            }
        } catch(e) { console.error("JSON Parse Error", e); }
        const newInvoice: Partial<Invoice> = {
          id: `INV-${Date.now()}`,
          vendorName: parsedData.vendorName || '',
          date: parsedData.date || new Date().toISOString().split('T')[0],
          totalAmount: parsedData.totalAmount || 0,
          status: parsedData.status || 'Pending',
          fileType: 'image',
          paymentTerms: parsedData.paymentTerms || '',
          lineItems: parsedData.lineItems || [],
          fileUrl: invoiceImage,
          returnReason: parsedData.returnReason || '',
          voidReason: parsedData.voidReason || '',
          missingReason: parsedData.missingReason || ''
        };
        setEditingInvoice(newInvoice);
        setIsReviewingInvoice(false); 
      } catch (error) {
        console.error("Invoice Analysis Failed", error);
        alert("Could not auto-analyze invoice. Please try manually.");
      } finally {
        setIsAnalyzingInvoice(false);
      }
  };

  // ... (Other Invoice functions: saveInvoice, handleManualSync, updateInvoiceLineItem, etc. - maintained) ...
  const saveInvoice = () => { if (!editingInvoice || !setInvoices) return; if (!editingInvoice.vendorName || !editingInvoice.totalAmount) { alert("Please enter vendor name and total amount."); return; } const potentialDuplicate = invoices.find(inv => { if (inv.id === editingInvoice.id) return false; const similarity = getSimilarity(inv.vendorName || '', editingInvoice.vendorName || ''); const amountMatch = Math.abs(inv.totalAmount - (editingInvoice.totalAmount || 0)) < 0.01; return similarity >= 0.7 && amountMatch; }); if (potentialDuplicate) { const confirmSave = confirm(`DUPLICATE SUSPECTED:\nExisting Invoice: ${potentialDuplicate.vendorName} - $${potentialDuplicate.totalAmount}\nDate: ${potentialDuplicate.date}\n\nThis looks very similar to the one you are saving. Are you sure you want to create this record?`); if (!confirmSave) return; } const displayItems = editingInvoice.lineItems ? editingInvoice.lineItems.map(item => `${item.description} (x${item.quantity})`) : []; const finalInvoice: Invoice = { ...editingInvoice as Invoice, items: displayItems }; setInvoices(prev => { const exists = prev.find(i => i.id === finalInvoice.id); if (exists) return prev.map(i => i.id === finalInvoice.id ? finalInvoice : i); return [finalInvoice, ...prev]; }); if (setBankTransactions) { const newTransaction: BankTransaction = { id: `inv-tx-${finalInvoice.id}`, date: finalInvoice.date, description: `Invoice: ${finalInvoice.vendorName}`, amount: -Math.abs(finalInvoice.totalAmount), source: 'Invoice' as any, status: 'Pending', category: 'Cost of Goods', matchedInvoiceId: finalInvoice.id, imageUrl: finalInvoice.fileUrl }; setBankTransactions(prev => [newTransaction, ...prev]); alert(`Invoice Saved!\nA corresponding expense of $${Math.abs(newTransaction.amount).toFixed(2)} has been added to Finance/Accounting.`); } else { alert("Invoice Saved!"); } setEditingInvoice(null); };
  const handleManualSync = (invoice: Invoice) => { if (!setBankTransactions) { alert("Finance module is not connected."); return; } const newTransaction: BankTransaction = { id: `inv-tx-${invoice.id}-${Date.now()}`, date: invoice.date, description: `Invoice: ${invoice.vendorName}`, amount: -Math.abs(invoice.totalAmount), source: 'Invoice' as any, status: 'Pending', category: 'Cost of Goods', matchedInvoiceId: invoice.id, imageUrl: invoice.fileUrl }; setBankTransactions(prev => [newTransaction, ...prev]); alert(`Successfully Synced!\n${invoice.vendorName} ($${invoice.totalAmount}) has been sent to Finance.`); };
  const updateInvoiceLineItem = (index: number, field: keyof InvoiceLineItem, value: any) => { if (!editingInvoice || !editingInvoice.lineItems) return; const updatedLines = [...editingInvoice.lineItems]; updatedLines[index] = { ...updatedLines[index], [field]: value }; setEditingInvoice({ ...editingInvoice, lineItems: updatedLines }); };
  const addInvoiceLineItem = () => { if (!editingInvoice) return; setEditingInvoice({ ...editingInvoice, lineItems: [...(editingInvoice.lineItems || []), { description: '', quantity: 1, unitPrice: 0, total: 0 }] }); };
  const removeInvoiceLineItem = (index: number) => { if (!editingInvoice || !editingInvoice.lineItems) return; setEditingInvoice({ ...editingInvoice, lineItems: editingInvoice.lineItems.filter((_, i) => i !== index) }); };
  const recalculateTotalFromItems = () => { if (!editingInvoice || !editingInvoice.lineItems) return; const newTotal = editingInvoice.lineItems.reduce((sum, item) => sum + (item.total || (item.quantity * item.unitPrice)), 0); setEditingInvoice({ ...editingInvoice, totalAmount: newTotal }); };
  const deleteInvoice = (id: string) => { if (confirm('Delete this invoice?') && setInvoices) { setInvoices(prev => prev.filter(i => i.id !== id)); } };
  const openEditInvoice = (invoice: Invoice) => { setEditingInvoice({ ...invoice }); };
  const downloadInvoicesQIF = () => { if (invoices.length === 0) { alert("No invoices to export."); return; } let qifContent = "!Type:Bank\n"; invoices.forEach(inv => { const [year, month, day] = inv.date.split('-'); const formattedDate = `${month}/${day}/${year}`; const amount = -1 * Math.abs(inv.totalAmount); qifContent += `D${formattedDate}\n`; qifContent += `T${amount.toFixed(2)}\n`; qifContent += `P${inv.vendorName}\n`; qifContent += `LAccounts Payable\n`; qifContent += `MInvoice #${inv.id}\n`; if (inv.lineItems && inv.lineItems.length > 0) { inv.lineItems.forEach(item => { qifContent += `S${item.description}\n`; qifContent += `E${item.description}\n`; qifContent += `$${(-1 * Math.abs(item.total)).toFixed(2)}\n`; }); } qifContent += `^\n`; }); downloadBlob(qifContent, `Invoices_Export_${new Date().toISOString().split('T')[0]}.qif`, "application/qif"); };
  const downloadSingleInvoiceQIF = () => { if (!editingInvoice) return; let qifContent = "!Type:Bank\n"; const [year, month, day] = (editingInvoice.date || '').split('-'); const formattedDate = `${month}/${day}/${year}`; const amount = -1 * Math.abs(editingInvoice.totalAmount || 0); qifContent += `D${formattedDate}\n`; qifContent += `T${amount.toFixed(2)}\n`; qifContent += `P${editingInvoice.vendorName}\n`; qifContent += `LAccounts Payable\n`; qifContent += `MInvoice #${editingInvoice.id?.replace('INV-', '')}\n`; if (editingInvoice.lineItems && editingInvoice.lineItems.length > 0) { editingInvoice.lineItems.forEach(item => { qifContent += `S${item.description}\n`; qifContent += `E${item.description}\n`; qifContent += `$${(-1 * Math.abs(item.total)).toFixed(2)}\n`; }); } qifContent += `^\n`; downloadBlob(qifContent, `Invoice_${editingInvoice.vendorName}_${editingInvoice.date}.qif`, "application/qif"); };
  const downloadSingleInvoiceCSV = () => { if (!editingInvoice) return; let csvContent = "Date,Vendor,Invoice No,Description,Quantity,Unit Price,Total Amount\n"; if (editingInvoice.lineItems && editingInvoice.lineItems.length > 0) { editingInvoice.lineItems.forEach(item => { const row = [ editingInvoice.date, `"${editingInvoice.vendorName}"`, `"${editingInvoice.id}"`, `"${item.description.replace(/"/g, '""')}"`, item.quantity, item.unitPrice.toFixed(2), item.total.toFixed(2) ]; csvContent += row.join(",") + "\n"; }); } else { csvContent += `${editingInvoice.date},"${editingInvoice.vendorName}","${editingInvoice.id}","Total Invoice",1,${editingInvoice.totalAmount.toFixed(2)},${editingInvoice.totalAmount.toFixed(2)}\n`; } downloadBlob(csvContent, `Invoice_${editingInvoice.vendorName}_${editingInvoice.date}.csv`, "text/csv"); };
  const downloadBlob = (content: string, filename: string, mimeType: string) => { const blob = new Blob([content], { type: mimeType }); const link = document.createElement("a"); const url = URL.createObjectURL(blob); link.setAttribute("href", url); link.setAttribute("download", filename); link.style.visibility = 'hidden'; document.body.appendChild(link); link.click(); document.body.removeChild(link); };
  const filteredInvoices = invoices.filter(inv => inv.vendorName.toLowerCase().includes(searchQuery.toLowerCase()) || inv.items?.some(i => i.toLowerCase().includes(searchQuery.toLowerCase())) || inv.date.includes(searchQuery) );

  return (
    <div className="space-y-6">
      {/* ... (Header Tabs - Unchanged) ... */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">Inventory & Orders</h2>
        <div className="bg-gray-100 p-1 rounded-lg flex gap-1">
          <button onClick={() => setActiveTab('inventory')} className={`px-4 py-1.5 rounded-md text-sm font-medium transition ${activeTab === 'inventory' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}>Inventory</button>
          <button onClick={() => setActiveTab('orders')} className={`px-4 py-1.5 rounded-md text-sm font-medium transition ${activeTab === 'orders' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}>Orders (AI)</button>
          <button onClick={() => setActiveTab('invoices')} className={`px-4 py-1.5 rounded-md text-sm font-medium transition ${activeTab === 'invoices' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}>Invoices</button>
        </div>
      </div>

      {/* --- INVENTORY TAB --- */}
      {activeTab === 'inventory' && (
        <div className="space-y-6 animate-in fade-in">
          {/* Action Bar */}
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
             <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-4">
                 <div className="flex items-center gap-4">
                   <div>
                     <h3 className="font-bold text-gray-800">Current Stock</h3>
                     <p className="text-xs text-gray-500">Manage items and levels</p>
                   </div>
                   
                   {/* Model Toggles Group */}
                   <div className="flex items-center gap-3 bg-white px-2 py-1 rounded-lg border border-gray-200">
                       {/* Pro Model Toggle (Nano Banana Pro) */}
                       <label className={`flex items-center gap-2 px-3 py-1.5 rounded-md cursor-pointer transition-all ${
                         useProVision ? 'bg-amber-100 text-amber-800 font-bold border border-amber-200' : 'text-gray-500 hover:bg-gray-50'
                       }`}>
                          <input 
                            type="checkbox" 
                            checked={useProVision} 
                            onChange={(e) => setUseProVision(e.target.checked)}
                            className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500"
                          />
                          <div className="flex items-center gap-1.5">
                            <Zap className={`w-3.5 h-3.5 ${useProVision ? 'fill-current' : ''}`} />
                            <span className="text-xs">Use Pro Vision (Accuracy)</span>
                          </div>
                       </label>

                       <div className="h-4 w-px bg-gray-200"></div>

                       {/* Google Search Toggle */}
                       <label className={`flex items-center gap-2 px-3 py-1.5 rounded-md cursor-pointer transition-all ${
                         useWebSearch ? 'bg-indigo-100 text-indigo-700 font-bold border border-indigo-200' : 'text-gray-500 hover:bg-gray-50'
                       }`}>
                          <input 
                            type="checkbox" 
                            checked={useWebSearch} 
                            onChange={(e) => setUseWebSearch(e.target.checked)}
                            className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                          />
                          <div className="flex items-center gap-1.5">
                            <Globe className="w-3.5 h-3.5" />
                            <span className="text-xs">Search Catalog</span>
                          </div>
                       </label>
                   </div>
                 </div>

                 <div className="flex gap-2">
                    <button 
                      onClick={() => setShowCameraTips(!showCameraTips)}
                      className="flex items-center gap-2 bg-white text-blue-600 border border-blue-200 px-3 py-2 rounded-lg hover:bg-blue-50 text-sm font-medium"
                      title="AI Photo Guidelines"
                    >
                      <Info className="w-4 h-4" /> Camera Tips
                    </button>
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-2 bg-white text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-100 border border-gray-200 shadow-sm text-sm font-medium"
                    >
                      <Upload className="w-4 h-4" />
                      Upload Image
                    </button>
                    <button 
                      onClick={() => cameraInputRef.current?.click()}
                      className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 shadow-sm text-sm font-medium"
                    >
                      <Camera className="w-4 h-4" />
                      Take Photo (AI)
                    </button>
                    
                    {/* Hidden Inputs */}
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      className="hidden" 
                      accept="image/*" 
                      onChange={handleInventoryCapture} 
                    />
                    <input 
                      type="file" 
                      ref={cameraInputRef} 
                      className="hidden" 
                      accept="image/*" 
                      capture="environment"
                      onChange={handleInventoryCapture} 
                    />
                    <input 
                        type="file" 
                        ref={itemImageInputRef} 
                        className="hidden" 
                        accept="image/*" 
                        onChange={handleItemImageUpdate} 
                    />
                 </div>
             </div>

             {/* Camera Tips / Photo Guide Panel */}
             {showCameraTips && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 animate-in slide-in-from-top-2 mb-4">
                   <h4 className="font-bold text-blue-900 text-sm mb-3 flex items-center gap-2">
                      <Camera className="w-4 h-4" /> Best Angles for AI Accuracy
                   </h4>
                   <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-blue-800">
                      <div className="bg-white p-3 rounded border border-blue-100 shadow-sm">
                         <strong className="block mb-1 text-blue-600">Shelves & Fridges (선반/냉장고)</strong>
                         <p>Shoot from a <strong>Frontal High Angle</strong> (approx 15° down) to see labels clearly and glimpse items behind the front row.</p>
                      </div>
                      <div className="bg-white p-3 rounded border border-blue-100 shadow-sm">
                         <strong className="block mb-1 text-blue-600">Sandwich Tables & Bins (테이블/통)</strong>
                         <p>Shoot <strong>Top-Down</strong> (Bird's Eye View) to capture the contents and fill-level of containers or drawers.</p>
                      </div>
                      <div className="bg-white p-3 rounded border border-blue-100 shadow-sm">
                         <strong className="block mb-1 text-blue-600">Stacked Boxes (박스/캔)</strong>
                         <p>Shoot from a <strong>Corner Angle</strong> (Isometric) to see the front label and the side/top to count rows and stacks.</p>
                      </div>
                   </div>
                </div>
             )}
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-gray-600 text-sm">
                <tr>
                  <th className="p-4">Item Name</th>
                  <th className="p-4">Quantity</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="p-4 font-medium">
                        <div className="flex items-center gap-3">
                            <div className="relative group w-10 h-10 flex-shrink-0">
                                {item.imageUrl ? (
                                    <>
                                        <img 
                                            src={item.imageUrl} 
                                            alt="thumb" 
                                            className="w-10 h-10 rounded object-cover border border-gray-200 shadow-sm cursor-pointer" 
                                            onClick={() => setPreviewImageUrl(item.imageUrl || null)}
                                        />
                                        <button 
                                            onClick={() => setPreviewImageUrl(item.imageUrl || null)}
                                            className="absolute inset-0 bg-black/40 rounded flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                            title="View Original"
                                        >
                                            <Eye className="w-4 h-4 text-white" />
                                        </button>
                                    </>
                                ) : (
                                    <div className="w-10 h-10 rounded bg-gray-100 flex items-center justify-center text-gray-400">
                                        <ImageIcon className="w-5 h-5" />
                                    </div>
                                )}
                                <button 
                                    onClick={() => triggerItemImageEdit(item.id)}
                                    className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 border border-gray-200 shadow-sm text-blue-600 hover:text-blue-800 opacity-0 group-hover:opacity-100 transition-opacity"
                                    title="Change Photo"
                                >
                                    <Edit2 className="w-3 h-3" />
                                </button>
                            </div>
                            <span>{item.name}</span>
                        </div>
                    </td>
                    <td className="p-4">{item.quantity} {item.unit}</td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        item.status === 'Critical' ? 'bg-red-100 text-red-700' :
                        item.status === 'Low' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-green-100 text-green-700'
                      }`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="p-4 flex gap-2 items-center">
                      <button 
                        onClick={() => editInventoryItem(item.id)} 
                        className="text-gray-600 hover:text-blue-600 text-sm font-medium bg-gray-50 p-1.5 rounded border border-gray-200"
                        title="Edit Quantity"
                      >
                         <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => deleteInventoryItem(item.id)} 
                        className="text-gray-600 hover:text-red-600 text-sm font-medium bg-gray-50 p-1.5 rounded border border-gray-200"
                        title="Delete Item"
                      >
                         <Trash2 className="w-4 h-4" />
                      </button>
                      <button className="text-blue-600 hover:text-blue-800 text-sm font-medium ml-2">Restock</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- IMAGE PREVIEW MODAL --- */}
      {previewImageUrl && (
          <div className="fixed inset-0 bg-stone-900/90 z-50 flex items-center justify-center p-4" onClick={() => setPreviewImageUrl(null)}>
              <button 
                onClick={() => setPreviewImageUrl(null)} 
                className="absolute top-4 right-4 text-white hover:text-gray-300 z-50"
              >
                  <X className="w-8 h-8" />
              </button>
              <div className="max-w-4xl max-h-[90vh] relative" onClick={(e) => e.stopPropagation()}>
                  <img src={previewImageUrl} alt="Original Full Size" className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl" />
                  <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-4">
                      <button 
                        className="bg-stone-900/70 text-white px-4 py-2 rounded-full flex items-center gap-2 hover:bg-stone-950"
                        onClick={() => window.open(previewImageUrl, '_blank')}
                      >
                          <Maximize2 className="w-4 h-4" /> Open Full
                      </button>
                  </div>
              </div>
          </div>
      )}

      {/* ... (INVENTORY REVIEW MODAL) ... */}
      {isReviewing && (
        <div className="fixed inset-0 bg-stone-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95">
             <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
               <div>
                  <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                    <BrainCircuit className="w-5 h-5 text-blue-600" /> AI Inventory Review
                    {useProVision && (
                      <span className="flex items-center gap-1 text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full border border-amber-200 font-bold">
                        <Zap className="w-3 h-3" /> Pro Vision (Nano Banana Pro)
                      </span>
                    )}
                    {useWebSearch && (
                      <span className="flex items-center gap-1 text-[10px] bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full border border-indigo-200 font-bold">
                        <Globe className="w-3 h-3" /> Search Active
                      </span>
                    )}
                  </h3>
               </div>
               <button onClick={() => { setIsReviewing(false); setReviewImage(null); }} className="text-gray-500"><X className="w-6 h-6" /></button>
             </div>
             
             <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                <div className="w-full md:w-1/2 bg-gray-100 p-4 flex items-center justify-center relative border-r border-gray-200">
                    {reviewImage && <img src={reviewImage} alt="Captured" className="max-h-full max-w-full object-contain" />}
                </div>
                <div className="w-full md:w-1/2 overflow-y-auto p-4 bg-white">
                    {detectedItems.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2 bg-gray-50 p-2 rounded-lg border border-gray-100 mb-2">
                         <input value={item.name} onChange={(e) => updateDetectedItem(idx, 'name', e.target.value)} className="flex-1 bg-transparent border-none text-sm" />
                         <input value={item.quantity} onChange={(e) => updateDetectedItem(idx, 'quantity', e.target.value)} className="w-16 border rounded px-1 text-sm" />
                         <button onClick={() => removeDetectedItem(idx)}><Trash2 className="w-4 h-4 text-red-400" /></button>
                      </div>
                    ))}
                    <button onClick={saveDetectedInventory} className="w-full bg-green-600 text-white py-2 rounded mt-2">Confirm & Save</button>
                </div>
             </div>
          </div>
        </div>
      )}

      {/* --- ORDERS TAB & INVOICES TAB (Existing Logic) --- */}
      {activeTab === 'orders' && (
        <div className="space-y-6 animate-in fade-in">
          {/* ... (Existing Orders Render) ... */}
          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
             <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-gray-800">Active Orders</h3>
                <div className="flex gap-2">
                    <button 
                        onClick={() => handwrittenOrderInputRef.current?.click()}
                        className="flex items-center gap-2 bg-white text-indigo-600 border border-indigo-200 px-3 py-2 rounded-lg hover:bg-indigo-50 text-sm font-medium"
                        disabled={isScanningOrder}
                    >
                        {isScanningOrder ? <Loader2 className="w-4 h-4 animate-spin" /> : <PenTool className="w-4 h-4" />}
                        Scan Handwritten Order
                    </button>
                    <input 
                        type="file" 
                        ref={handwrittenOrderInputRef} 
                        className="hidden" 
                        accept="image/*" 
                        onChange={handleScanHandwrittenOrder} 
                    />

                    <button 
                        onClick={() => setIsSelectingInvoiceForOrder(true)}
                        className="flex items-center gap-2 bg-white text-green-600 border border-green-200 px-3 py-2 rounded-lg hover:bg-green-50 text-sm font-medium"
                    >
                        <History className="w-4 h-4" /> Order from History (Invoice)
                    </button>
                </div>
             </div>
             
             {orders.map(o => (
                 <div key={o.id} className="p-3 border rounded mb-2 flex justify-between items-center hover:bg-gray-50">
                     <div className="flex items-center gap-3">
                         <div className="p-2 bg-indigo-50 text-indigo-600 rounded">
                             <ClipboardList className="w-5 h-5" />
                         </div>
                         <div>
                             <div className="font-bold text-gray-800">{o.vendorName}</div>
                             <div className="text-xs text-gray-500">{o.items.length} Items &bull; {o.date}</div>
                         </div>
                     </div>
                     <div className="text-sm font-medium text-gray-600">{o.status}</div>
                 </div>
             ))}
             {orders.length === 0 && <p className="text-gray-400 text-center py-4">No active orders.</p>}
             
             <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
                <button onClick={() => setIsSelectingVendor(true)} className="bg-stone-700 text-white px-4 py-2 rounded-lg text-sm hover:bg-stone-800 font-bold flex items-center gap-2">
                    <Plus className="w-4 h-4" /> Create New Order
                </button>
             </div>
          </div>

          {/* Vendor Selection Modal (Existing) */}
          {isSelectingVendor && (
             <div className="fixed inset-0 bg-stone-900/60 z-50 flex items-center justify-center p-4">
                 <div className="bg-white p-6 rounded-xl w-80 shadow-xl">
                     <h3 className="font-bold mb-4 text-lg">Select Vendor</h3>
                     <div className="space-y-2">
                        {vendorsData.map((v,i) => (
                            <button key={i} onClick={() => handleCreateOrderForVendor(v.name)} className="block w-full text-left p-3 hover:bg-gray-50 rounded-lg border border-gray-100">
                                {v.name}
                            </button>
                        ))}
                     </div>
                     <button onClick={() => setIsSelectingVendor(false)} className="mt-4 text-red-500 text-sm font-medium w-full text-center">Cancel</button>
                 </div>
             </div>
          )}

          {/* Invoice Selection Modal (Existing) */}
          {isSelectingInvoiceForOrder && (
              <div className="fixed inset-0 bg-stone-900/60 z-50 flex items-center justify-center p-4">
                  <div className="bg-white rounded-xl w-full max-w-lg shadow-xl flex flex-col max-h-[80vh]">
                      <div className="p-4 border-b border-gray-100 flex justify-between items-center">
                          <h3 className="font-bold text-lg">Select Previous Invoice</h3>
                          <button onClick={() => setIsSelectingInvoiceForOrder(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
                      </div>
                      <div className="overflow-y-auto p-4 space-y-2">
                          {invoices.length === 0 ? (
                              <p className="text-center text-gray-400 py-4">No invoice history available.</p>
                          ) : (
                              invoices.map(inv => (
                                  <div 
                                    key={inv.id} 
                                    onClick={() => handleCreateOrderFromInvoice(inv)}
                                    className="p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-indigo-50 hover:border-indigo-200 transition-colors"
                                  >
                                      <div className="flex justify-between">
                                          <span className="font-bold text-gray-800">{inv.vendorName}</span>
                                          <span className="text-gray-500 text-sm">{inv.date}</span>
                                      </div>
                                      <div className="text-xs text-gray-500 mt-1">
                                          {inv.lineItems?.length || 0} items &bull; Total: ${inv.totalAmount.toFixed(2)}
                                      </div>
                                  </div>
                              ))
                          )}
                      </div>
                  </div>
              </div>
          )}
        </div>
      )}

      {/* --- INVOICES TAB (Existing Logic) --- */}
      {activeTab === 'invoices' && (
        <div className="space-y-6 animate-in fade-in">
           {/* Actions & Search */}
           <div className="flex flex-col md:flex-row gap-4 justify-between">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 text-gray-400 w-5 h-5" />
                <input 
                  type="text" 
                  placeholder="Search invoices by item, vendor, date..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex gap-2">
                 <button 
                    onClick={downloadInvoicesQIF}
                    className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 text-sm font-medium shadow-sm"
                    title="Export Invoices to Quicken QIF"
                 >
                    <FileDown className="w-4 h-4" /> Export QIF
                 </button>

                 <button 
                    onClick={() => invoiceCameraInputRef.current?.click()}
                    disabled={isAnalyzingInvoice}
                    className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm font-medium disabled:opacity-70 shadow-sm"
                 >
                    <Camera className="w-4 h-4" />
                    Take Photo (AI)
                 </button>
                 <input 
                    type="file" 
                    ref={invoiceCameraInputRef} 
                    className="hidden" 
                    accept="image/*" 
                    capture="environment"
                    onChange={handleInvoiceCapture} 
                 />

                 <button 
                   onClick={() => invoiceFileInputRef.current?.click()}
                   disabled={isAnalyzingInvoice}
                   className="flex items-center gap-2 bg-stone-700 text-white px-4 py-2 rounded-lg hover:bg-stone-800 text-sm font-medium disabled:opacity-70"
                 >
                   {isAnalyzingInvoice ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                   {isAnalyzingInvoice ? 'AI Analyzing...' : 'Upload Invoice'}
                 </button>
                 <input 
                    type="file" 
                    ref={invoiceFileInputRef} 
                    className="hidden" 
                    accept="image/*,application/pdf" 
                    onChange={handleInvoiceCapture} 
                 />
                 
                 <button 
                   onClick={() => setEditingInvoice({ vendorName: '', date: '', totalAmount: 0, lineItems: [], status: 'Pending' })}
                   className="bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 text-sm font-medium"
                 >
                   <Plus className="w-4 h-4" /> Manual
                 </button>
              </div>
           </div>
           
           {/* Invoice List */}
           <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
             <table className="w-full text-left">
               <thead className="bg-gray-50 text-gray-600 text-sm">
                 <tr>
                   <th className="p-4">Date</th>
                   <th className="p-4">Vendor</th>
                   <th className="p-4">Total</th>
                   <th className="p-4">Terms</th>
                   <th className="p-4">Status</th>
                   <th className="p-4">Items</th>
                   <th className="p-4 text-right">Actions</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-gray-100">
                 {filteredInvoices.map(inv => (
                   <tr key={inv.id} className="hover:bg-gray-50">
                     <td className="p-4 text-sm text-gray-600">{inv.date}</td>
                     <td className="p-4 font-medium text-gray-900">{inv.vendorName}</td>
                     <td className="p-4 font-bold text-gray-800">${inv.totalAmount.toFixed(2)}</td>
                     <td className="p-4 text-sm text-gray-500">{inv.paymentTerms || '-'}</td>
                     <td className="p-4">
                       <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                         inv.status === 'Paid' ? 'bg-green-100 text-green-700' : 
                         inv.status === 'Returned' ? 'bg-red-100 text-red-700' :
                         inv.status === 'Void' ? 'bg-gray-200 text-gray-700' :
                         inv.status === 'Missing' ? 'bg-orange-100 text-orange-800' :
                         'bg-yellow-100 text-yellow-700'
                       }`}>
                         {inv.status}
                       </span>
                     </td>
                     <td className="p-4 text-xs text-gray-500 max-w-[150px] truncate" title={inv.items?.join(', ')}>
                       {inv.items?.join(', ')}
                     </td>
                     <td className="p-4 flex gap-2 justify-end">
                       <button 
                         onClick={() => handleManualSync(inv)}
                         className="flex items-center gap-1 px-2 py-1 text-purple-600 hover:text-purple-800 rounded bg-purple-50 hover:bg-purple-100 border border-purple-200 text-xs"
                         title="Sync to Finance (Recover/Manual)"
                       >
                         <LinkIcon className="w-3 h-3" /> Sync
                       </button>
                       <button 
                         onClick={() => setPreviewFile(inv.fileUrl || 'mock')}
                         className="flex items-center gap-1 px-2 py-1 text-gray-600 hover:text-blue-600 rounded bg-gray-50 hover:bg-blue-50 border border-gray-200 text-xs"
                         title="Preview Original File"
                       >
                         <Eye className="w-3 h-3" /> Original
                       </button>
                       <button 
                          onClick={() => openEditInvoice(inv)}
                          className="flex items-center gap-1 px-2 py-1 text-gray-600 hover:text-indigo-600 rounded bg-gray-50 hover:bg-indigo-50 border border-gray-200 text-xs" 
                          title="Edit"
                       >
                         <Edit2 className="w-3 h-3" /> Edit
                       </button>
                       <button onClick={() => deleteInvoice(inv.id)} className="flex items-center gap-1 px-2 py-1 text-gray-600 hover:text-red-600 rounded bg-gray-50 hover:bg-red-50 border border-gray-200 text-xs" title="Delete">
                         <Trash2 className="w-3 h-3" /> Delete
                       </button>
                     </td>
                   </tr>
                 ))}
               </tbody>
             </table>
           </div>
        </div>
      )}

      {/* ... (Remaining components like Image Editor and Invoice Edit Modal are maintained but omitted for brevity in XML if unchanged) ... */}
      
      {/* --- INVOICE IMAGE EDITOR MODAL (Re-included for context if needed, but logic updated) --- */}
      {isReviewingInvoice && invoiceImage && (
        <div className="fixed inset-0 bg-stone-900/90 z-50 flex flex-col animate-in zoom-in-95">
           <div className="h-14 bg-stone-900 border-b border-stone-800 flex justify-between items-center px-4">
              <h3 className="text-white font-bold flex items-center gap-2">
                 <Crop className="w-5 h-5 text-blue-500" /> Invoice Image Editor
              </h3>
              <div className="flex gap-4">
                 <button onClick={() => setIsReviewingInvoice(false)} className="text-gray-400 hover:text-white">
                    <X className="w-6 h-6" />
                 </button>
              </div>
           </div>
           <div className="flex-1 flex overflow-hidden">
               <div className="flex-1 bg-stone-800 flex items-center justify-center p-8 relative">
                   <img 
                      src={invoiceImage} 
                      alt="Invoice Capture" 
                      className={`max-w-full max-h-full object-contain shadow-2xl transition-all duration-300 ${invoiceCrop !== 'original' ? 'border-2 border-dashed border-blue-500' : ''}`}
                      style={{
                         filter: `brightness(${invoiceBrightness}%) contrast(${invoiceContrast}%)`,
                         transform: `rotate(${invoiceRotation}deg)`,
                         aspectRatio: invoiceCrop === 'document' ? '210/297' : invoiceCrop === 'receipt' ? '80/150' : invoiceCrop === 'long' ? '1/3' : 'auto',
                         objectFit: invoiceCrop !== 'original' ? 'cover' : 'contain'
                      }}
                   />
               </div>
               <div className="w-80 bg-stone-950 border-l border-stone-800 flex flex-col p-6 overflow-y-auto">
                  <div className="space-y-6">
                     {/* Rotation Controls */}
                     <div>
                        <h4 className="text-gray-400 text-xs font-bold uppercase mb-3 flex items-center gap-2"><Crop className="w-4 h-4" /> Orientation</h4>
                        <div className="flex gap-2">
                           <button 
                              onClick={() => setInvoiceRotation(prev => (prev - 90 + 360) % 360)} 
                              className="flex-1 bg-stone-800 hover:bg-stone-700 text-white py-2 rounded flex items-center justify-center gap-2 border border-stone-700 font-medium text-sm transition-colors"
                           >
                              <RotateCcw className="w-4 h-4" /> Left
                           </button>
                           <button 
                              onClick={() => setInvoiceRotation(prev => (prev + 90) % 360)} 
                              className="flex-1 bg-stone-800 hover:bg-stone-700 text-white py-2 rounded flex items-center justify-center gap-2 border border-stone-700 font-medium text-sm transition-colors"
                           >
                              <RotateCw className="w-4 h-4" /> Right
                           </button>
                        </div>
                     </div>

                     <div>
                        <h4 className="text-gray-400 text-xs font-bold uppercase mb-3 flex items-center gap-2"><Crop className="w-4 h-4" /> View Mode</h4>
                        <div className="grid grid-cols-2 gap-2">
                            {['original', 'document', 'receipt', 'long'].map(ratio => (
                                <button key={ratio} onClick={() => setInvoiceCrop(ratio as any)} className={`py-2 rounded border text-xs font-medium capitalize ${invoiceCrop === ratio ? 'border-blue-500 text-blue-400 bg-blue-900/20' : 'border-gray-700 text-gray-400 hover:border-gray-500'}`}>{ratio === 'long' ? 'Long Receipt' : ratio}</button>
                            ))}
                        </div>
                     </div>
                     <div>
                        <h4 className="text-gray-400 text-xs font-bold uppercase mb-3 flex items-center gap-2"><Sliders className="w-4 h-4" /> Adjustments</h4>
                        <div className="space-y-4">
                            <div><div className="flex justify-between text-xs text-gray-400 mb-1"><span>Brightness</span><span>{invoiceBrightness}%</span></div><input type="range" min="50" max="150" value={invoiceBrightness} onChange={(e) => setInvoiceBrightness(Number(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer" /></div>
                            <div><div className="flex justify-between text-xs text-gray-400 mb-1"><span>Contrast</span><span>{invoiceContrast}%</span></div><input type="range" min="50" max="150" value={invoiceContrast} onChange={(e) => setInvoiceContrast(Number(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer" /></div>
                        </div>
                     </div>
                     <div className="pt-4 border-t border-stone-800">
                        <button onClick={handleProcessInvoiceImage} disabled={isAnalyzingInvoice} className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-bold flex items-center justify-center gap-2 disabled:opacity-50">
                            {isAnalyzingInvoice ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />} {isAnalyzingInvoice ? 'AI Processing...' : 'Convert to Text (OCR)'}
                        </button>
                     </div>
                  </div>
               </div>
           </div>
        </div>
      )}

      {/* --- INVOICE EDIT MODAL (DOCUMENT SHAPE) --- */}
      {editingInvoice && (
        <div className="fixed inset-0 bg-stone-900/60 z-50 flex items-center justify-center p-4">
           {/* Document Container mimicking Paper */}
           <div className="bg-stone-800 shadow-2xl w-full max-w-4xl flex flex-col max-h-[90vh] animate-in zoom-in-95 overflow-hidden rounded-lg relative">
              {/* Toolbar */}
              <div className="h-12 bg-stone-900 border-b border-stone-700 flex justify-between items-center px-4">
                 <span className="text-stone-400 text-xs font-bold uppercase tracking-wider">Converted Text Document</span>
                 <div className="flex gap-2">
                    {/* Export Buttons directly in edit view */}
                    <button 
                        onClick={downloadSingleInvoiceCSV}
                        className="flex items-center gap-1 text-[10px] bg-green-700 text-white px-2 py-1 rounded hover:bg-green-600 border border-green-600"
                        title="Download CSV for Accounting"
                    >
                        <FileSpreadsheet className="w-3 h-3" /> Export CSV
                    </button>
                    <button 
                        onClick={downloadSingleInvoiceQIF}
                        className="flex items-center gap-1 text-[10px] bg-blue-700 text-white px-2 py-1 rounded hover:bg-blue-600 border border-blue-600"
                        title="Download QIF for Quicken"
                    >
                        <FileText className="w-3 h-3" /> Export QIF
                    </button>
                    <div className="w-px h-4 bg-stone-700 mx-1"></div>
                    <button onClick={() => setEditingInvoice(null)} className="text-stone-400 hover:text-white"><X className="w-5 h-5" /></button>
                 </div>
              </div>

              <div className="flex-1 overflow-y-auto bg-stone-700/50 p-8 flex justify-center">
                  {/* The Invoice Sheet */}
                  <div className="bg-white w-full max-w-2xl min-h-[800px] shadow-2xl p-8 md:p-12 text-gray-800 relative mx-auto">
                      {/* Header */}
                      <div className="flex justify-between items-start border-b-2 border-gray-800 pb-6 mb-8">
                          <div>
                              <h1 className="text-4xl font-bold uppercase tracking-wider text-gray-900">Invoice</h1>
                              <div className="mt-4 text-sm text-gray-500">
                                  <label className="block text-xs font-bold uppercase text-gray-400 mb-1">Invoice Number</label>
                                  <span className="font-mono text-lg text-black">#{editingInvoice.id?.replace('INV-', '')}</span>
                              </div>
                          </div>
                          <div className="text-right">
                              <div className="mb-4">
                                  <label className="block text-xs font-bold uppercase text-gray-400 mb-1">Date</label>
                                  <input type="date" value={editingInvoice.date} onChange={(e) => setEditingInvoice({...editingInvoice, date: e.target.value})} className="text-right font-medium outline-none border-b border-gray-200 focus:border-blue-500" />
                              </div>
                              <div className="w-48">
                                  <label className="block text-xs font-bold uppercase text-gray-400 mb-1">Vendor</label>
                                  <input type="text" value={editingInvoice.vendorName} onChange={(e) => setEditingInvoice({...editingInvoice, vendorName: e.target.value})} className="w-full text-right font-bold text-lg outline-none border-b border-gray-200 focus:border-blue-500" placeholder="Vendor Name" />
                              </div>
                          </div>
                      </div>

                      {/* Status Tags */}
                      <div className="flex gap-2 justify-end mb-6 print:hidden">
                          {['Returned', 'Void', 'Missing'].map(status => (
                              <button 
                                key={status}
                                onClick={() => setEditingInvoice({...editingInvoice, status: editingInvoice.status === status ? 'Pending' : status as any})} 
                                className={`px-3 py-1 text-xs border rounded transition-colors ${editingInvoice.status === status ? 'bg-red-600 text-white border-red-600' : 'bg-white border-gray-200 text-gray-400 hover:border-gray-400'}`}
                              >
                                  {status}
                              </button>
                          ))}
                      </div>

                      {/* Reason Fields based on Status */}
                      {editingInvoice.status === 'Returned' && (
                          <div className="mb-6 bg-red-50 p-3 rounded-lg border border-red-100">
                              <label className="block text-xs font-bold text-red-800 mb-1">Reason for Return</label>
                              <input 
                                  type="text" 
                                  value={editingInvoice.returnReason || ''} 
                                  onChange={(e) => setEditingInvoice({...editingInvoice, returnReason: e.target.value})}
                                  placeholder="e.g. Spoiled product, wrong item delivered"
                                  className="w-full bg-white border border-red-200 rounded p-2 text-sm text-red-900 placeholder-red-300 outline-none focus:ring-1 focus:ring-red-500"
                              />
                          </div>
                      )}
                      {editingInvoice.status === 'Void' && (
                          <div className="mb-6 bg-gray-100 p-3 rounded-lg border border-gray-200">
                              <label className="block text-xs font-bold text-gray-700 mb-1">Reason for Void</label>
                              <input 
                                  type="text" 
                                  value={editingInvoice.voidReason || ''} 
                                  onChange={(e) => setEditingInvoice({...editingInvoice, voidReason: e.target.value})}
                                  placeholder="e.g. Duplicate entry, transaction cancelled"
                                  className="w-full bg-white border border-gray-300 rounded p-2 text-sm text-gray-900 outline-none focus:ring-1 focus:ring-gray-500"
                              />
                          </div>
                      )}
                      {editingInvoice.status === 'Missing' && (
                          <div className="mb-6 bg-orange-50 p-3 rounded-lg border border-orange-100">
                              <label className="block text-xs font-bold text-orange-800 mb-1">Missing Items Details</label>
                              <input 
                                  type="text" 
                                  value={editingInvoice.missingReason || ''} 
                                  onChange={(e) => setEditingInvoice({...editingInvoice, missingReason: e.target.value})}
                                  placeholder="e.g. 2 cases of beef missing from delivery"
                                  className="w-full bg-white border border-orange-200 rounded p-2 text-sm text-orange-900 placeholder-orange-300 outline-none focus:ring-1 focus:ring-orange-500"
                              />
                          </div>
                      )}

                      {/* Line Items Table */}
                      <div className="mb-8">
                          <div className="flex border-b-2 border-gray-800 pb-2 mb-4 font-bold text-xs uppercase tracking-wider">
                              <div className="flex-1">Description</div>
                              <div className="w-16 text-center">Qty</div>
                              <div className="w-24 text-right">Unit Price</div>
                              <div className="w-24 text-right">Total</div>
                              <div className="w-8"></div>
                          </div>
                          
                          <div className="space-y-3">
                              {(editingInvoice.lineItems || []).map((item, idx) => (
                                  <div key={idx} className="flex items-center text-sm group">
                                      <input 
                                        type="text" 
                                        value={item.description} 
                                        onChange={(e) => updateInvoiceLineItem(idx, 'description', e.target.value)} 
                                        className="flex-1 outline-none border-b border-transparent focus:border-blue-300 py-1"
                                      />
                                      <input 
                                        type="number" 
                                        value={item.quantity} 
                                        onChange={(e) => updateInvoiceLineItem(idx, 'quantity', parseFloat(e.target.value))} 
                                        className="w-16 text-center outline-none border-b border-transparent focus:border-blue-300 py-1"
                                      />
                                      <input 
                                        type="number" 
                                        value={item.unitPrice || 0} 
                                        onChange={(e) => updateInvoiceLineItem(idx, 'unitPrice', parseFloat(e.target.value))} 
                                        className="w-24 text-right outline-none border-b border-transparent focus:border-blue-300 py-1"
                                        placeholder="0.00"
                                      />
                                      <input 
                                        type="number" 
                                        value={item.total} 
                                        onChange={(e) => updateInvoiceLineItem(idx, 'total', parseFloat(e.target.value))} 
                                        className="w-24 text-right font-medium outline-none border-b border-transparent focus:border-blue-300 py-1"
                                      />
                                      <div className="w-8 text-right opacity-0 group-hover:opacity-100">
                                          <button onClick={() => removeInvoiceLineItem(idx)} className="text-red-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                                      </div>
                                  </div>
                              ))}
                          </div>
                          
                          <button onClick={addInvoiceLineItem} className="mt-4 text-xs font-bold text-gray-400 hover:text-gray-600 flex items-center gap-1 print:hidden">
                              <Plus className="w-3 h-3" /> Add Line Item
                          </button>
                      </div>

                      {/* Footer / Totals */}
                      <div className="flex justify-end border-t-2 border-gray-800 pt-6">
                          <div className="w-64">
                              <div className="flex justify-between mb-2 text-sm">
                                  <span className="font-medium text-gray-500">Terms (Days)</span>
                                  <input 
                                    type="text" 
                                    value={editingInvoice.paymentTerms} 
                                    onChange={(e) => setEditingInvoice({...editingInvoice, paymentTerms: e.target.value})} 
                                    className="w-24 text-right outline-none border-b border-gray-200 focus:border-blue-500" 
                                    placeholder="e.g. Net 30" 
                                  />
                              </div>
                              <div className="flex justify-between items-center text-xl font-bold mt-4">
                                  <span>Total Due</span>
                                  <div className="flex items-center gap-2">
                                      <button 
                                        onClick={recalculateTotalFromItems}
                                        className="p-1 text-gray-400 hover:text-blue-600 rounded-full hover:bg-gray-100"
                                        title="Recalculate Total from Line Items"
                                      >
                                          <RefreshCw className="w-4 h-4" />
                                      </button>
                                      <div className="flex items-center">
                                          <span className="mr-1">$</span>
                                          <input 
                                            type="number" 
                                            value={editingInvoice.totalAmount} 
                                            onChange={(e) => setEditingInvoice({...editingInvoice, totalAmount: parseFloat(e.target.value)})} 
                                            className="w-32 text-right outline-none bg-transparent"
                                          />
                                      </div>
                                  </div>
                              </div>
                          </div>
                      </div>
                  </div>
              </div>

              {/* Action Bar */}
              <div className="bg-stone-900 border-t border-stone-800 p-4 flex justify-between items-center z-10">
                 <button onClick={() => setEditingInvoice(null)} className="px-6 py-2 text-stone-400 font-medium hover:text-white rounded-lg">Discard</button>
                 <button onClick={saveInvoice} className="px-8 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-500 shadow-lg flex items-center gap-2">
                    <FileText className="w-4 h-4" /> Save Record
                 </button>
              </div>
           </div>
        </div>
      )}
      
      {/* ... File Preview Modal ... */}
      {previewFile && (
        <div className="fixed inset-0 bg-stone-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl h-[80vh] flex flex-col">
            <div className="flex justify-between items-center p-4 border-b border-gray-200">
              <h3 className="font-bold text-gray-800">Original Document</h3>
              <div className="flex gap-2">
                 <button onClick={() => setPreviewFile(null)} className="text-gray-500 hover:text-gray-800"><X className="w-6 h-6" /></button>
              </div>
            </div>
            <div className="flex-1 bg-gray-100 p-8 flex items-center justify-center overflow-auto">
              {previewFile === 'mock' ? (<div className="text-center text-gray-400"><FileText className="w-16 h-16 mx-auto mb-4" /><p>Preview not available in demo mode.</p></div>) : (<img src={previewFile} alt="Invoice Preview" className="max-w-full shadow-lg" />)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
