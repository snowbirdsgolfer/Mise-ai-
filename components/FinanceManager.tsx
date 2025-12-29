
import React, { useState, useRef, useMemo } from 'react';
import { DollarSign, Camera, Loader2, List, Calendar, Search, PieChart, Upload, FileText, TrendingUp, AlertCircle, CheckCircle, X, Download, TrendingDown, ArrowRight, BarChart3, Calculator, UserCheck, RotateCw, RotateCcw, Crop, Check, Eye, Edit2, Maximize2, Image as ImageIcon, ChevronDown, Save, Link, RefreshCw, Printer, FileSpreadsheet, Plus, Trash2, Sparkles, Sliders, CreditCard, Key, User, FileInput, AlertTriangle, ShieldCheck, Filter, Wand2, Zap, Receipt, ClipboardList, Activity } from 'lucide-react';
import { analyzeImage, auditPayroll, analyzeFinancials } from '../services/geminiService';
import { Employee, TipRecord, Invoice, BankTransaction } from '../types';
import { GoogleGenAI } from "@google/genai";

interface FinanceManagerProps {
  employees: Employee[];
  tipRecords: TipRecord[];
  invoices: Invoice[];
  setInvoices: React.Dispatch<React.SetStateAction<Invoice[]>>;
  bankTransactions: BankTransaction[];
  setBankTransactions: React.Dispatch<React.SetStateAction<BankTransaction[]>>;
}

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

export const FinanceManager: React.FC<FinanceManagerProps> = ({ employees, tipRecords, invoices, setInvoices, bankTransactions, setBankTransactions }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'payroll' | 'expenses'>('expenses');
  
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const ledgerImportInputRef = useRef<HTMLInputElement>(null);
  const singleScanInputRef = useRef<HTMLInputElement>(null);
  
  const invoiceCaptureRef = useRef<HTMLInputElement>(null);
  const receiptCaptureRef = useRef<HTMLInputElement>(null);
  const statementCaptureRef = useRef<HTMLInputElement>(null);

  const [isLedgerProcessing, setIsLedgerProcessing] = useState(false);
  const [isSingleScanning, setIsSingleScanning] = useState(false);
  const [isSelectingInvoice, setIsSelectingInvoice] = useState(false);
  
  const [useProVision, setUseProVision] = useState(false);
  const [captureMode, setCaptureMode] = useState<'invoice' | 'receipt' | 'statement' | null>(null);

  const [showEditor, setShowEditor] = useState(false);
  const [editImage, setEditImage] = useState<string | null>(null);
  const [editorRotation, setEditorRotation] = useState(0);
  const [editorBrightness, setEditorBrightness] = useState(100);
  const [editorContrast, setEditorContrast] = useState(100);
  const [editorCropType, setEditorCropType] = useState<'original' | 'document' | 'receipt' | 'long'>('original');

  const [ledgerReviewItems, setLedgerReviewItems] = useState<(BankTransaction & { isSelected: boolean, isPersonal?: boolean })[]>([]);
  const [showLedgerReview, setShowLedgerReview] = useState(false);
  const [reviewSearchQuery, setReviewSearchQuery] = useState('');

  const [editingTransaction, setEditingTransaction] = useState<BankTransaction | null>(null);
  
  const [accStartDate, setAccStartDate] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
  const [accEndDate, setAccEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [txSearchQuery, setTxSearchQuery] = useState('');

  // Payroll Specific State
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditResult, setAuditResult] = useState<string | null>(null);
  // Manual Overrides for Hours and Tips
  const [payrollOverrides, setPayrollOverrides] = useState<Record<string, { hours?: number, tips?: number }>>({});

  const autoStandardize = (tx: BankTransaction): BankTransaction => {
    let result = { ...tx };
    bankTransactions.forEach(existing => {
      if (getSimilarity(result.description, existing.description) >= 0.70) {
        result.description = existing.description;
      }
      if (result.category && existing.category && getSimilarity(result.category, existing.category) >= 0.70) {
        result.category = existing.category;
      }
    });
    return result;
  };

  const filteredTransactions = useMemo(() => {
    return bankTransactions.filter(tx => {
      const matchesSearch = tx.description.toLowerCase().includes(txSearchQuery.toLowerCase()) || 
                            Math.abs(tx.amount).toString().includes(txSearchQuery) ||
                            tx.category?.toLowerCase().includes(txSearchQuery.toLowerCase());
      const matchesDate = tx.date >= accStartDate && tx.date <= accEndDate;
      return matchesSearch && matchesDate;
    });
  }, [bankTransactions, txSearchQuery, accStartDate, accEndDate]);

  // --- Payroll Calculation Logic ---
  const payrollData = useMemo(() => {
      return employees.map(emp => {
          const override = payrollOverrides[emp.id] || {};
          
          // Calculate tips from Tip Pooling module integration
          const integratedTips = tipRecords
              .filter(tr => tr.employeeId === emp.id && tr.date >= accStartDate && tr.date <= accEndDate)
              .reduce((sum, tr) => sum + tr.amount, 0);
          
          const hours = override.hours !== undefined ? override.hours : 80; // Default to 80 if no override
          const tips = override.tips !== undefined ? override.tips : integratedTips; // Default to tip pool if no override
          
          const basePay = emp.wage * hours;
          const totalPay = basePay + tips;

          return {
              ...emp,
              basePay,
              tips,
              totalPay,
              hours
          };
      });
  }, [employees, tipRecords, accStartDate, accEndDate, payrollOverrides]);

  const totalLaborCost = payrollData.reduce((sum, p) => sum + p.totalPay, 0);

  const handleUpdateOverride = (empId: string, field: 'hours' | 'tips', value: string) => {
      const numValue = parseFloat(value) || 0;
      setPayrollOverrides(prev => ({
          ...prev,
          [empId]: {
              ...(prev[empId] || {}),
              [field]: numValue
          }
      }));
  };

  // --- EXPORT LOGIC FOR PAYROLL ---
  const downloadBlob = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportPayrollCSV = () => {
    let csv = "Employee ID,Name,Role,Status,Wage,Hours,Base Pay,Tips,Gross Pay,Start Date,End Date\n";
    payrollData.forEach(p => {
        csv += `"${p.id}","${p.name}","${p.role}","${p.status}",${p.wage},${p.hours},${p.basePay.toFixed(2)},${p.tips.toFixed(2)},${p.totalPay.toFixed(2)},${accStartDate},${accEndDate}\n`;
    });
    downloadBlob(csv, `Payroll_${accStartDate}_to_${accEndDate}.csv`, "text/csv");
  };

  const handleExportPayrollExcel = () => {
    let html = `<html><head><meta charset="utf-8"></head><body>
      <h2>Payroll Report: ${accStartDate} to ${accEndDate}</h2>
      <table border="1">
        <thead>
          <tr style="background-color: #f3f4f6;">
            <th>Name</th><th>Role</th><th>Wage</th><th>Hours</th><th>Base Pay</th><th>Tips</th><th>Gross Pay</th>
          </tr>
        </thead>
        <tbody>`;
    payrollData.forEach(p => {
        html += `<tr>
          <td>${p.name}</td><td>${p.role}</td><td>$${p.wage}</td><td>${p.hours}</td><td>$${p.basePay.toFixed(2)}</td><td>$${p.tips.toFixed(2)}</td><td style="font-weight:bold;">$${p.totalPay.toFixed(2)}</td>
        </tr>`;
    });
    html += `</tbody></table></body></html>`;
    downloadBlob(html, `Payroll_${accStartDate}_to_${accEndDate}.xls`, "application/vnd.ms-excel");
  };

  const handleAuditPayroll = async () => {
      setIsAuditing(true);
      setAuditResult(null);
      const dataStr = JSON.stringify(payrollData.map(p => ({ name: p.name, role: p.role, wage: p.wage, tips: p.tips, total: p.totalPay })));
      try {
          const result = await auditPayroll(dataStr);
          setAuditResult(result);
      } catch (e) {
          setAuditResult("Failed to complete AI audit. Please check your connection.");
      } finally {
          setIsAuditing(false);
      }
  };

  const handleSaveTransactionUpdate = () => {
      if (!editingTransaction) return;
      const standardizedTx = autoStandardize(editingTransaction);
      const isNew = !bankTransactions.some(t => t.id === standardizedTx.id);
      if (isNew) {
          const isDup = bankTransactions.some(t => 
              t.date === standardizedTx.date && 
              Math.abs(t.amount - standardizedTx.amount) < 0.01 && 
              t.description === standardizedTx.description
          );
          if (isDup && !confirm("Potential duplicate detected. Save anyway?")) return;
      }
      setBankTransactions(prev => {
          const exists = prev.find(t => t.id === standardizedTx.id);
          if (exists) return prev.map(t => t.id === standardizedTx.id ? standardizedTx : t);
          return [standardizedTx, ...prev];
      });
      setEditingTransaction(null);
  };

  const handleInitiateCapture = (e: React.ChangeEvent<HTMLInputElement>, mode: 'invoice' | 'receipt' | 'statement') => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCaptureMode(mode);
    const reader = new FileReader();
    reader.onloadend = () => {
        setEditImage(reader.result as string);
        setEditorRotation(0);
        setEditorBrightness(100);
        setEditorContrast(100);
        setEditorCropType('original');
        setShowEditor(true);
    };
    reader.readAsDataURL(file);
  };

  const handleProcessEditedImage = async () => {
    if (!editImage || !captureMode) return;
    setIsLedgerProcessing(true);
    setShowEditor(false);
    try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = new globalThis.Image();
        img.src = editImage;
        await new Promise(r => img.onload = r);
        const normalizedRotation = (editorRotation % 360 + 360) % 360;
        if (normalizedRotation === 90 || normalizedRotation === 270) {
            canvas.width = img.naturalHeight;
            canvas.height = img.naturalWidth;
        } else {
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
        }
        if (ctx) {
            ctx.filter = `brightness(${editorBrightness}%) contrast(${editorContrast}%)`;
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.rotate((editorRotation * Math.PI) / 180);
            ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
        }
        const processedBase64Data = canvas.toDataURL('image/jpeg', 0.85);
        const processedBase64String = processedBase64Data.split(',')[1];
        const modelName = useProVision ? 'gemini-3-pro-image-preview' : 'gemini-2.5-flash-image';
        let prompt = "";
        if (captureMode === 'invoice') {
            prompt = `Extract a single transaction from this INVOICE. Identify Date, Vendor, and Total Amount. Output strictly a JSON ARRAY with one object: [{"date": "YYYY-MM-DD", "description": "Vendor Name", "amount": <negative number>, "category": "Cost of Goods"}]`;
        } else if (captureMode === 'receipt') {
            prompt = `Extract data from this LONG RECEIPT. Look for the store name, date, and final total. Output strictly a JSON ARRAY: [{"date": "YYYY-MM-DD", "description": "Store Name", "amount": <negative number>, "category": "Supplies"}]`;
        } else {
            prompt = `Extract all business transactions from this BANK/CREDIT STATEMENT. CRITICAL: Add "isPersonal": true for likely personal items. Output strictly a JSON ARRAY: [{"date": "YYYY-MM-DD", "description": "Merchant", "amount": <number>, "category": "...", "isPersonal": <boolean>}]`;
        }
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: modelName,
            contents: { parts: [{ inlineData: { mimeType: 'image/jpeg', data: processedBase64String } }, { text: prompt }] }
        });
        const text = response.text || "[]";
        let cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
        const start = cleanText.indexOf('[');
        const end = cleanText.lastIndexOf(']');
        if (start !== -1 && end !== -1) {
            const data: any[] = JSON.parse(cleanText.substring(start, end + 1));
            const newEntries = data.map(t => ({
                id: `ai-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
                date: t.date || new Date().toISOString().split('T')[0],
                description: t.description || 'AI Extracted Entry',
                amount: typeof t.amount === 'number' ? t.amount : parseFloat(t.amount) || 0,
                category: t.category || 'Uncategorized',
                source: 'Bank' as const,
                status: 'Pending' as const,
                imageUrl: processedBase64Data,
                isSelected: !t.isPersonal,
                isPersonal: !!t.isPersonal
            }));
            setReviewSearchQuery('');
            setLedgerReviewItems(newEntries);
            setShowLedgerReview(true);
        }
    } catch (error) {
        alert("Error processing document.");
    } finally {
        setIsLedgerProcessing(false);
        setCaptureMode(null);
    }
  };

  const confirmImportFromReview = () => {
      const selectedOnes = ledgerReviewItems.filter(item => item.isSelected);
      const uniqueEntries = selectedOnes.map(item => {
          const { isSelected, isPersonal, ...txData } = item;
          return autoStandardize(txData);
      }).filter(newTx => 
          !bankTransactions.some(existing => 
              existing.date === newTx.date && 
              Math.abs(existing.amount - newTx.amount) < 0.01 && 
              existing.description === newTx.description
          )
      );
      if (uniqueEntries.length > 0) {
          setBankTransactions(prev => [...uniqueEntries, ...prev]);
          alert(`Imported ${uniqueEntries.length} entries.`);
      }
      setShowLedgerReview(false);
  };

  const handleLinkInvoice = (invoice: Invoice) => {
    if (bankTransactions.some(t => t.matchedInvoiceId === invoice.id)) { alert("Already linked."); return; }
    const newTx: BankTransaction = {
        id: `link-${Date.now()}`,
        date: invoice.date,
        description: `Invoice: ${invoice.vendorName} (#${invoice.id.replace('INV-', '')})`,
        amount: -Math.abs(invoice.totalAmount),
        category: 'Cost of Goods',
        source: 'Invoice',
        status: 'Pending',
        matchedInvoiceId: invoice.id,
        imageUrl: invoice.fileUrl
    };
    setEditingTransaction(newTx);
    setIsSelectingInvoice(false);
  };

  const handleSingleScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingTransaction) return;
    setIsSingleScanning(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
        const base64Data = reader.result as string;
        const base64String = base64Data.split(',')[1];
        const mimeType = file.type || 'image/jpeg';
        const modelName = useProVision ? 'gemini-3-pro-image-preview' : 'gemini-2.5-flash-image';
        const prompt = `Extract Date, Vendor, Amount from this document. Return JSON: {"date": "YYYY-MM-DD", "description": "Vendor", "amount": <number>, "category": "..."}`;
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            const response = await ai.models.generateContent({
                model: modelName,
                contents: { parts: [{ inlineData: { mimeType, data: base64String } }, { text: prompt }] }
            });
            const text = response.text || "{}";
            let cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
            const start = cleanText.indexOf('{');
            const end = cleanText.lastIndexOf('}');
            if (start !== -1 && end !== -1) {
                const data = JSON.parse(cleanText.substring(start, end + 1));
                setEditingTransaction({
                    ...editingTransaction,
                    date: data.date || editingTransaction.date,
                    description: data.description || editingTransaction.description,
                    amount: typeof data.amount === 'number' ? data.amount : parseFloat(data.amount) || editingTransaction.amount,
                    category: data.category || editingTransaction.category,
                    imageUrl: base64Data
                });
            }
        } catch (error) { alert("Scan failed."); } finally { setIsSingleScanning(false); e.target.value = ''; }
    };
    reader.readAsDataURL(file);
  };

  return (
      <div className="space-y-6">
          <div className="flex justify-between items-center">
             <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2"><DollarSign className="w-6 h-6 text-green-600" /> Accounting Manager</h2>
             <div className="flex bg-gray-100 p-1 rounded-lg">
                 <button onClick={() => setActiveTab('overview')} className={`px-4 py-2 rounded-md text-sm font-medium transition ${activeTab === 'overview' ? 'bg-white shadow-sm text-green-700 font-bold' : 'text-gray-500 hover:text-gray-700'}`}>Overview</button>
                 <button onClick={() => setActiveTab('payroll')} className={`px-4 py-2 rounded-md text-sm font-medium transition ${activeTab === 'payroll' ? 'bg-white shadow-sm text-green-700 font-bold' : 'text-gray-500 hover:text-gray-700'}`}>Payroll</button>
                 <button onClick={() => setActiveTab('expenses')} className={`px-4 py-2 rounded-md text-sm font-medium transition ${activeTab === 'expenses' ? 'bg-white shadow-sm text-green-700 font-bold' : 'text-gray-500 hover:text-gray-700'}`}>Transactions</button>
             </div>
          </div>

          {/* --- PAYROLL TAB --- */}
          {activeTab === 'payroll' && (
              <div className="space-y-6 animate-in fade-in">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
                          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Total Labor Cost</p>
                          <h3 className="text-2xl font-black text-gray-900">${totalLaborCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h3>
                          <div className="mt-2 flex items-center gap-1 text-green-600 text-[10px] font-bold">
                              <TrendingUp className="w-3 h-3" /> Includes Base + Tips
                          </div>
                      </div>
                      <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
                          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Active Staff</p>
                          <h3 className="text-2xl font-black text-gray-900">{employees.length} Members</h3>
                          <div className="mt-2 flex items-center gap-1 text-gray-500 text-[10px] font-bold">
                              <UserCheck className="w-3 h-3" /> Full sync with Schedule
                          </div>
                      </div>
                      <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
                          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Total Tips Applied</p>
                          <h3 className="text-2xl font-black text-blue-600">${payrollData.reduce((sum,p) => sum + p.tips, 0).toFixed(2)}</h3>
                          <div className="mt-2 flex items-center gap-1 text-blue-500 text-[10px] font-bold">
                              <CreditCard className="w-3 h-3" /> Synced from Tip Pool
                          </div>
                      </div>
                  </div>

                  <div className="flex flex-col md:flex-row justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg border border-gray-200 shadow-sm">
                            <Calendar className="w-4 h-4 text-gray-400" />
                            <input type="date" value={accStartDate} onChange={(e) => setAccStartDate(e.target.value)} className="text-xs font-bold outline-none" />
                            <span className="text-gray-300">-</span>
                            <input type="date" value={accEndDate} onChange={(e) => setAccEndDate(e.target.value)} className="text-xs font-bold outline-none" />
                        </div>
                        <p className="text-[10px] text-gray-400 italic max-w-[140px] leading-tight">Changes to range will auto-update Tip Pool amounts.</p>
                      </div>
                      <div className="flex gap-2">
                        <button 
                            onClick={handleAuditPayroll}
                            disabled={isAuditing}
                            className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-purple-700 shadow-sm transition-all"
                        >
                            {isAuditing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                            AI Audit
                        </button>
                        <div className="flex gap-1 bg-white border border-gray-200 rounded-lg p-0.5 shadow-sm">
                            <button 
                                onClick={handleExportPayrollCSV}
                                className="px-3 py-1.5 text-xs font-bold text-gray-600 hover:bg-gray-50 flex items-center gap-2 border-r border-gray-100"
                            >
                                <FileText className="w-3.5 h-3.5 text-blue-600" /> CSV
                            </button>
                            <button 
                                onClick={handleExportPayrollExcel}
                                className="px-3 py-1.5 text-xs font-bold text-gray-600 hover:bg-gray-50 flex items-center gap-2"
                            >
                                <FileSpreadsheet className="w-3.5 h-3.5 text-green-600" /> Excel
                            </button>
                        </div>
                      </div>
                  </div>

                  {auditResult && (
                      <div className="bg-purple-50 border border-purple-100 rounded-xl p-6 animate-in slide-in-from-top-4">
                          <div className="flex justify-between items-start mb-4">
                              <h4 className="font-black text-purple-900 flex items-center gap-2 uppercase tracking-tighter">
                                  <ShieldCheck className="w-5 h-5" /> AI Payroll Audit Findings
                              </h4>
                              <button onClick={() => setAuditResult(null)} className="text-purple-400 hover:text-purple-600"><X className="w-5 h-5" /></button>
                          </div>
                          <div className="prose prose-purple max-w-none text-sm text-purple-800 whitespace-pre-wrap leading-relaxed">
                              {auditResult}
                          </div>
                      </div>
                  )}

                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                      <table className="w-full text-left">
                          <thead className="bg-gray-50 text-gray-600 text-[10px] uppercase font-bold tracking-widest">
                              <tr>
                                  <th className="p-4">Employee</th>
                                  <th className="p-4">Role</th>
                                  <th className="p-4 text-center">Hourly</th>
                                  <th className="p-4 text-center w-28">Hours</th>
                                  <th className="p-4 text-right">Base Pay</th>
                                  <th className="p-4 text-right w-32">Tips (Synced)</th>
                                  <th className="p-4 text-right">Gross Pay</th>
                              </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                              {payrollData.map(emp => (
                                  <tr key={emp.id} className="hover:bg-gray-50 group transition-colors">
                                      <td className="p-4">
                                          <div className="flex items-center gap-3">
                                              <div className="w-8 h-8 rounded-full bg-stone-100 text-stone-600 flex items-center justify-center font-black text-[10px]">
                                                  {emp.name.split(' ').map(n => n[0]).join('')}
                                              </div>
                                              <div>
                                                  <div className="font-bold text-sm text-gray-900">{emp.name}</div>
                                                  <div className="text-[10px] text-gray-400">{emp.status}</div>
                                              </div>
                                          </div>
                                      </td>
                                      <td className="p-4"><span className="text-xs text-gray-600 font-medium">{emp.role}</span></td>
                                      <td className="p-4 text-center font-bold text-gray-700 text-sm">${emp.wage}/hr</td>
                                      <td className="p-4 text-center">
                                          <input 
                                            type="number" 
                                            value={emp.hours} 
                                            onChange={(e) => handleUpdateOverride(emp.id, 'hours', e.target.value)}
                                            className="w-20 text-center border border-gray-200 rounded p-1 text-sm font-bold bg-white focus:ring-1 focus:ring-blue-500 outline-none" 
                                            step="0.5"
                                          />
                                      </td>
                                      <td className="p-4 text-right text-sm text-gray-700">${emp.basePay.toFixed(2)}</td>
                                      <td className="p-4 text-right">
                                          <div className="relative">
                                              <span className="absolute left-2 top-2 text-[10px] font-bold text-gray-400">$</span>
                                              <input 
                                                type="number" 
                                                value={emp.tips} 
                                                onChange={(e) => handleUpdateOverride(emp.id, 'tips', e.target.value)}
                                                className="w-24 text-right border border-gray-200 rounded p-1 pl-4 text-sm font-bold text-blue-600 bg-white focus:ring-1 focus:ring-blue-500 outline-none" 
                                              />
                                          </div>
                                      </td>
                                      <td className="p-4 text-right"><span className="bg-green-50 text-green-700 px-3 py-1 rounded-lg font-black text-sm border border-green-100">${emp.totalPay.toFixed(2)}</span></td>
                                  </tr>
                              ))}
                          </tbody>
                      </table>
                  </div>
              </div>
          )}

          {activeTab === 'expenses' && (
              <div className="space-y-6 animate-in fade-in">
                  <div className="flex flex-col md:flex-row justify-between items-end bg-white p-4 rounded-xl border border-gray-100 shadow-sm gap-4">
                      <div className="w-full md:w-auto">
                          <h3 className="font-bold text-gray-800 mb-2">Range</h3>
                          <div className="flex items-center gap-2">
                              <input type="date" value={accStartDate} onChange={(e) => setAccStartDate(e.target.value)} className="py-2 px-3 border border-gray-300 rounded-lg text-sm outline-none" />
                              <span className="text-gray-400">-</span>
                              <input type="date" value={accEndDate} onChange={(e) => setAccEndDate(e.target.value)} className="py-2 px-3 border border-gray-300 rounded-lg text-sm outline-none" />
                          </div>
                      </div>
                      <div className="flex flex-wrap gap-2 items-center">
                          <label className={`flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-all border ${useProVision ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-white text-gray-500 border-gray-200 hover:bg-gray-50'}`}>
                             <input type="checkbox" checked={useProVision} onChange={(e) => setUseProVision(e.target.checked)} className="hidden" />
                             <Zap className={`w-4 h-4 ${useProVision ? 'fill-amber-500' : ''}`} />
                             <span className="text-xs font-bold">{useProVision ? 'Pro Vision On' : 'Nano Banana'}</span>
                          </label>
                          <div className="h-8 w-px bg-gray-200 mx-1 hidden md:block"></div>
                          <button onClick={() => invoiceCaptureRef.current?.click()} disabled={isLedgerProcessing} className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg text-sm font-bold shadow-md hover:opacity-90 disabled:opacity-50">{isLedgerProcessing && captureMode === 'invoice' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />} Invoice</button>
                          <button onClick={() => receiptCaptureRef.current?.click()} disabled={isLedgerProcessing} className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg text-sm font-bold shadow-md hover:opacity-90 disabled:opacity-50">{isLedgerProcessing && captureMode === 'receipt' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Receipt className="w-4 h-4" />} Long Receipt</button>
                          <button onClick={() => statementCaptureRef.current?.click()} disabled={isLedgerProcessing} className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white rounded-lg text-sm font-bold shadow-md hover:opacity-90 disabled:opacity-50">{isLedgerProcessing && captureMode === 'statement' ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardList className="w-4 h-4" />} Statement</button>
                          <input type="file" ref={invoiceCaptureRef} className="hidden" accept="image/*" onChange={(e) => handleInitiateCapture(e, 'invoice')} />
                          <input type="file" ref={receiptCaptureRef} className="hidden" accept="image/*" onChange={(e) => handleInitiateCapture(e, 'receipt')} />
                          <input type="file" ref={statementCaptureRef} className="hidden" accept="image/*" onChange={(e) => handleInitiateCapture(e, 'statement')} />
                      </div>
                  </div>
                  <div className="flex flex-col md:flex-row justify-between gap-4">
                      <div className="relative flex-1"><Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" /><input type="text" placeholder="Search entries..." value={txSearchQuery} onChange={(e) => setTxSearchQuery(e.target.value)} className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm outline-none" /></div>
                      <div className="flex gap-2">
                          <button onClick={() => setIsSelectingInvoice(true)} className="flex items-center gap-2 px-3 py-2 bg-blue-100 text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-200 text-sm font-bold h-full"><Link className="w-4 h-4" /> Link Invoice</button>
                          <button onClick={() => setEditingTransaction({ id: `man-${Date.now()}`, date: new Date().toISOString().split('T')[0], description: '', amount: 0, source: 'Bank', status: 'Pending', category: '' })} className="flex items-center gap-2 px-3 py-2 bg-stone-700 text-white rounded-lg hover:bg-stone-800 text-sm font-bold shadow-sm"><Plus className="w-4 h-4" /> Manual</button>
                      </div>
                  </div>
                  <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                      <table className="w-full text-left">
                          <thead className="bg-gray-50 text-gray-600 text-[10px] uppercase font-bold">
                              <tr><th className="p-4">Date</th><th className="p-4">Type</th><th className="p-4">Description</th><th className="p-4 text-right">Amount</th><th className="p-4 text-center">Docs</th><th className="p-4 text-right">Action</th></tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                              {filteredTransactions.map(tx => (
                                  <tr key={tx.id} className="hover:bg-gray-50 group">
                                      <td className="p-4 text-sm text-gray-500">{tx.date}</td>
                                      <td className="p-4"><span className={`text-[9px] px-2 py-0.5 rounded-full font-bold border ${tx.source === 'Invoice' ? 'bg-purple-100 text-purple-700 border-purple-200' : 'bg-gray-100 text-gray-600 border-gray-200'}`}>{tx.source}</span></td>
                                      <td className="p-4 font-medium text-gray-900">{tx.description}</td>
                                      <td className={`p-4 text-right font-bold ${tx.amount >= 0 ? 'text-green-600' : 'text-red-600'}`}>${tx.amount.toFixed(2)}</td>
                                      <td className="p-4 text-center">{tx.imageUrl ? <button onClick={() => setPreviewImageUrl(tx.imageUrl!)} className="text-blue-500 hover:text-blue-700"><ImageIcon className="w-4 h-4 mx-auto" /></button> : '-'}</td>
                                      <td className="p-4 text-right flex justify-end gap-2">
                                          <button onClick={() => setEditingTransaction({...tx})} className="p-1.5 text-gray-400 hover:text-indigo-600 rounded bg-gray-50"><Edit2 className="w-4 h-4" /></button>
                                          <button onClick={() => setBankTransactions(prev => prev.filter(t => t.id !== tx.id))} className="p-1.5 text-gray-400 hover:text-red-600 rounded bg-gray-50"><Trash2 className="w-4 h-4" /></button>
                                      </td>
                                  </tr>
                              ))}
                          </tbody>
                      </table>
                  </div>
              </div>
          )}

          {/* Editor, Review Modals, etc. (상태 유지) */}
          {showEditor && editImage && (
              <div className="fixed inset-0 bg-stone-900/95 z-[70] flex flex-col animate-in zoom-in-95">
                  <div className="h-16 bg-stone-900 border-b border-stone-800 flex justify-between items-center px-6">
                      <div className="flex items-center gap-3">
                          <div className="p-2 bg-blue-600 rounded-lg text-white"><Crop className="w-5 h-5" /></div>
                          <h3 className="text-white font-bold tracking-tight">Finance Document Editor</h3>
                      </div>
                      <button onClick={() => setShowEditor(false)} className="text-stone-400 hover:text-white transition-colors"><X className="w-6 h-6" /></button>
                  </div>
                  <div className="flex-1 flex overflow-hidden">
                      <div className="flex-1 bg-stone-800 flex items-center justify-center p-8 relative overflow-hidden">
                          <img src={editImage} alt="Pre-processing" className={`max-w-full max-h-full object-contain shadow-2xl transition-all duration-300 ${editorCropType !== 'original' ? 'ring-2 ring-blue-500 ring-offset-4 ring-offset-stone-800' : ''}`} style={{ transform: `rotate(${editorRotation}deg)`, filter: `brightness(${editorBrightness}%) contrast(${editorContrast}%)`, aspectRatio: editorCropType === 'document' ? '210/297' : editorCropType === 'receipt' ? '1/3' : editorCropType === 'long' ? '1/5' : 'auto', objectFit: editorCropType !== 'original' ? 'cover' : 'contain' }} />
                      </div>
                      <div className="w-80 bg-stone-950 border-l border-stone-800 flex flex-col p-6 overflow-y-auto">
                          <div className="space-y-8">
                              <div><h4 className="text-stone-400 text-[10px] font-black uppercase tracking-widest mb-4">Orientation</h4><div className="grid grid-cols-2 gap-2"><button onClick={() => setEditorRotation(prev => prev - 90)} className="flex flex-col items-center gap-2 bg-stone-900 border border-stone-800 text-stone-300 py-3 rounded-xl hover:bg-stone-800 hover:text-white transition-all active:scale-95"><RotateCcw className="w-5 h-5" /><span className="text-[10px] font-bold">Left</span></button><button onClick={() => setEditorRotation(prev => prev + 90)} className="flex flex-col items-center gap-2 bg-stone-900 border border-stone-800 text-stone-300 py-3 rounded-xl hover:bg-stone-800 hover:text-white transition-all active:scale-95"><RotateCw className="w-5 h-5" /><span className="text-[10px] font-bold">Right</span></button></div></div>
                              <div><h4 className="text-stone-400 text-[10px] font-black uppercase tracking-widest mb-4">Crop Preset</h4><div className="grid grid-cols-2 gap-2">{[{ id: 'original', label: 'Auto' }, { id: 'document', label: 'Invoice' }, { id: 'receipt', label: 'Receipt' }, { id: 'long', label: 'Statement' }].map(type => (<button key={type.id} onClick={() => setEditorCropType(type.id as any)} className={`py-2 text-[10px] font-bold rounded-lg border transition-all ${editorCropType === type.id ? 'bg-blue-600 border-blue-500 text-white' : 'bg-stone-900 border-stone-800 text-stone-500 hover:text-stone-300'}`}>{type.label}</button>))}</div></div>
                              <div className="space-y-6"><h4 className="text-stone-400 text-[10px] font-black uppercase tracking-widest mb-2">Adjustments</h4><div><div className="flex justify-between text-[10px] font-bold text-stone-500 mb-2 uppercase"><span>Brightness</span><span className="text-blue-400">{editorBrightness}%</span></div><input type="range" min="50" max="150" value={editorBrightness} onChange={(e) => setEditorBrightness(Number(e.target.value))} className="w-full h-1 bg-stone-800 rounded-lg appearance-none cursor-pointer accent-blue-500" /></div><div><div className="flex justify-between text-[10px] font-bold text-stone-500 mb-2 uppercase"><span>Contrast</span><span className="text-blue-400">{editorContrast}%</span></div><input type="range" min="50" max="150" value={editorContrast} onChange={(e) => setEditorContrast(Number(e.target.value))} className="w-full h-1 bg-stone-800 rounded-lg appearance-none cursor-pointer accent-blue-500" /></div></div>
                              <div className="pt-6 border-t border-stone-800 space-y-3 mt-auto"><button onClick={handleProcessEditedImage} className="w-full bg-blue-600 hover:bg-blue-500 text-white py-4 rounded-2xl font-black text-sm shadow-xl flex items-center justify-center gap-2 transition-all active:scale-95"><Wand2 className="w-5 h-5" /> Confirm & Analyze</button><button onClick={() => setShowEditor(false)} className="w-full bg-stone-900 hover:bg-stone-800 text-stone-400 py-3 rounded-2xl font-bold text-xs border border-stone-800 transition-all">Cancel</button></div>
                          </div>
                      </div>
                  </div>
              </div>
          )}

          {showLedgerReview && (
              <div className="fixed inset-0 bg-stone-900/80 z-[60] flex items-center justify-center p-4 animate-in fade-in">
                  <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden">
                      <div className="p-6 border-b border-gray-100 bg-gray-50 flex justify-between items-center"><div><h3 className="text-xl font-black text-stone-800 flex items-center gap-2"><Filter className="w-6 h-6 text-indigo-600" /> AI Document Review & Filter</h3><p className="text-xs text-stone-500 font-medium mt-1">Review items extracted.</p></div><button onClick={() => setShowLedgerReview(false)} className="text-gray-400 hover:text-red-500 transition-colors"><X className="w-6 h-6" /></button></div>
                      <div className="flex-1 flex overflow-hidden"><div className="w-1/3 bg-stone-100 border-r border-stone-200 p-4 flex items-center justify-center overflow-hidden">{ledgerReviewItems[0]?.imageUrl ? <img src={ledgerReviewItems[0].imageUrl} className="max-w-full max-h-full object-contain rounded shadow-lg" alt="Statement" /> : <div className="text-stone-400 italic text-sm">Preview...</div>}</div><div className="w-2/3 flex flex-col bg-white"><div className="p-4 bg-indigo-50 border-b border-indigo-100 space-y-3"><div className="flex justify-between items-center"><div className="flex items-center gap-2 text-indigo-800 font-bold text-xs uppercase tracking-widest"><Sparkles className="w-4 h-4" /> Smart Filters</div><div className="flex gap-2"><button onClick={() => setLedgerReviewItems(prev => prev.map(i => ({...i, isSelected: !i.isPersonal})))} className="px-3 py-1 bg-white text-indigo-700 text-[10px] font-bold uppercase rounded border border-indigo-200 hover:bg-indigo-100 flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5" /> Business Only</button></div></div><div className="relative"><Search className="absolute left-3 top-2 w-4 h-4 text-indigo-400" /><input type="text" placeholder="Search..." value={reviewSearchQuery} onChange={(e) => setReviewSearchQuery(e.target.value)} className="w-full pl-9 pr-4 py-1.5 bg-white border border-indigo-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-indigo-400" /></div></div><div className="flex-1 overflow-y-auto"><table className="w-full text-left border-collapse"><thead className="bg-stone-50 sticky top-0 z-10 border-b border-stone-100 text-[10px] uppercase font-black text-stone-400"><tr><th className="p-4 w-12 text-center">In</th><th className="p-4">Date</th><th className="p-4">Description</th><th className="p-4 text-right">Amount</th><th className="p-4">Status</th></tr></thead><tbody className="divide-y divide-stone-50">{ledgerReviewItems.filter(item => item.description.toLowerCase().includes(reviewSearchQuery.toLowerCase())).map(item => (<tr key={item.id} className={`hover:bg-indigo-50/30 transition-colors ${item.isPersonal ? 'bg-orange-50/10' : ''} ${!item.isSelected ? 'opacity-60' : ''}`}><td className="p-4 text-center"><input type="checkbox" checked={item.isSelected} onChange={() => setLedgerReviewItems(prev => prev.map(i => i.id === item.id ? {...i, isSelected: !i.isSelected} : i))} className="w-5 h-5 rounded border-stone-300 text-indigo-600 cursor-pointer" /></td><td className="p-4 text-sm text-stone-600 whitespace-nowrap">{item.date}</td><td className="p-4"><div className="font-bold text-stone-800 text-sm">{item.description}</div><div className="text-[10px] text-stone-400">{item.category}</div></td><td className={`p-4 text-right font-black text-sm ${item.amount < 0 ? 'text-red-600' : 'text-green-600'}`}>${Math.abs(item.amount).toFixed(2)}</td><td className="p-4">{item.isPersonal ? <span className="flex items-center gap-1 text-[9px] font-bold text-orange-600 bg-orange-100 px-2 py-0.5 rounded-full w-fit"><AlertTriangle className="w-2.5 h-2.5" /> Likely Personal</span> : <span className="flex items-center gap-1 text-[9px] font-bold text-green-600 bg-green-100 px-2 py-0.5 rounded-full w-fit"><ShieldCheck className="w-2.5 h-2.5" /> Business</span>}</td></tr>))}</tbody></table></div><div className="p-6 border-t border-stone-100 bg-stone-50 flex justify-between items-center"><div className="text-sm text-stone-500"><span className="font-black text-stone-800">{ledgerReviewItems.filter(i => i.isSelected).length}</span> business entries ready.</div><div className="flex gap-3"><button onClick={() => setShowLedgerReview(false)} className="px-6 py-2.5 rounded-xl border border-stone-200 text-stone-600 font-bold hover:bg-white transition-all">Cancel</button><button onClick={confirmImportFromReview} className="px-8 py-2.5 bg-indigo-600 text-white rounded-xl font-bold shadow-lg hover:bg-indigo-700 transition-all flex items-center gap-2 active:scale-95"><CheckCircle className="w-5 h-5" /> Import to Ledger</button></div></div></div></div>
                  </div>
              </div>
          )}

          {editingTransaction && (
              <div className="fixed inset-0 bg-stone-900/60 z-50 flex items-center justify-center p-4 animate-in zoom-in-95">
                  <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl h-[80vh] flex flex-col overflow-hidden">
                      <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50"><h3 className="font-bold text-lg text-gray-800 flex items-center gap-2"><Edit2 className="w-5 h-5 text-indigo-600" /> Edit Record</h3><button onClick={() => setEditingTransaction(null)}><X className="w-5 h-5" /></button></div>
                      <div className="flex-1 flex overflow-hidden"><div className="w-1/2 bg-stone-50 border-r border-gray-200 p-6 flex flex-col"><div className="flex justify-between items-center mb-4"><h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1.5"><ImageIcon className="w-4 h-4" /> Attached Document</h4><div className="flex gap-2"><input type="file" ref={singleScanInputRef} className="hidden" accept="image/*" onChange={handleSingleScan} /><button onClick={() => singleScanInputRef.current?.click()} disabled={isSingleScanning} className="text-[10px] bg-white border border-indigo-200 text-indigo-600 px-3 py-1 rounded-full font-bold hover:bg-indigo-50 flex items-center gap-1 shadow-sm transition-all">{isSingleScanning ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />} Scan</button></div></div><div className="flex-1 border-2 border-dashed border-gray-200 rounded-xl bg-white flex items-center justify-center overflow-hidden group relative">{editingTransaction.imageUrl ? (<><img src={editingTransaction.imageUrl} className="max-w-full max-h-full object-contain p-2" alt="Source" /><button onClick={() => setPreviewImageUrl(editingTransaction.imageUrl!)} className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-bold gap-2"><Maximize2 className="w-6 h-6" /> Zoom</button></>) : (<div className="text-center p-8"><Camera className="w-12 h-12 text-gray-200 mx-auto mb-3" /><p className="text-sm text-gray-400">No document.</p></div>)}</div></div><div className="w-1/2 p-8 space-y-5 overflow-y-auto"><h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Details</h4><div className="grid grid-cols-2 gap-4"><div><label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Date</label><input type="date" value={editingTransaction.date} onChange={(e) => setEditingTransaction({...editingTransaction, date: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none" /></div><div><label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Category</label><input type="text" value={editingTransaction.category || ''} onChange={(e) => setEditingTransaction({...editingTransaction, category: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none" /></div></div><div><label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Description</label><input type="text" value={editingTransaction.description} onChange={(e) => setEditingTransaction({...editingTransaction, description: e.target.value})} className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none" /></div><div><label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Amount ($)</label><div className="relative"><span className="absolute left-3 top-3 text-gray-400 font-bold">$</span><input type="number" value={editingTransaction.amount} onChange={(e) => setEditingTransaction({...editingTransaction, amount: parseFloat(e.target.value) || 0})} className="w-full border border-gray-300 rounded-lg pl-8 pr-3 py-3 text-lg font-black outline-none" /></div></div><div className="pt-6 border-t border-gray-100 flex gap-3"><button onClick={() => setEditingTransaction(null)} className="flex-1 py-3 border rounded-xl text-gray-500 font-bold">Discard</button><button onClick={handleSaveTransactionUpdate} className="flex-[2] py-3 bg-indigo-600 text-white rounded-xl font-bold shadow-lg">Save</button></div></div></div>
                  </div>
              </div>
          )}

          {isSelectingInvoice && (
              <div className="fixed inset-0 bg-stone-900/60 z-50 flex items-center justify-center p-4 animate-in zoom-in-95">
                  <div className="bg-white rounded-xl shadow-lg w-full max-w-lg flex flex-col max-h-[80vh] overflow-hidden"><div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50"><h3 className="font-bold text-lg">Select Invoice</h3><button onClick={() => setIsSelectingInvoice(false)}><X className="w-5 h-5 text-gray-400" /></button></div><div className="overflow-y-auto p-4 space-y-2">{invoices.map(inv => (<div key={inv.id} onClick={() => handleLinkInvoice(inv)} className="p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-blue-50 transition-colors flex justify-between items-center"><div><div className="font-bold text-gray-800">{inv.vendorName}</div><div className="text-xs text-gray-500">{inv.date}</div></div><div className="text-right"><div className="font-bold text-gray-900">${inv.totalAmount.toFixed(2)}</div><div className="text-[10px] uppercase font-bold text-blue-600">Select &rarr;</div></div></div>))}</div></div>
              </div>
          )}

          {previewImageUrl && (
              <div className="fixed inset-0 bg-stone-900/95 z-[70] flex items-center justify-center p-4" onClick={() => setPreviewImageUrl(null)}>
                  <div className="max-w-4xl max-h-[90vh] relative p-2 bg-white rounded-lg shadow-2xl animate-in zoom-in-95"><img src={previewImageUrl} alt="Document" className="max-w-full max-h-[85vh] object-contain rounded border" /><button onClick={() => setPreviewImageUrl(null)} className="absolute -top-4 -right-4 bg-white rounded-full p-1.5 shadow-xl text-gray-500 hover:text-red-500"><X className="w-6 h-6" /></button></div>
              </div>
          )}
      </div>
  );
};
