
export enum AppModule {
  DASHBOARD = 'Dashboard',
  COMPANY = 'Company & Location',
  INVENTORY = 'Inventory & Orders',
  SCHEDULE = 'Schedule',
  FINANCE = 'Finance',
  TIPS = 'Tip Pooling',
  HYGIENE = 'Hygiene & Safety',
  MENU = 'Menu',
  RECIPES = 'Recipes',
  VENDORS = 'Vendors',
  EMPLOYEES = 'Employees'
}

export interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  lastUpdated: string;
  status: 'Good' | 'Low' | 'Critical';
  imageUrl?: string; // Captured image of the item/shelf
}

export interface EmployeeTask {
  id: string;
  description: string;
  dueDate: string;
  isCompleted: boolean;
  priority: 'High' | 'Medium' | 'Low';
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  email: string;
  phone: string;
  status: 'Full-time' | 'Part-time';
  startDate: string;
  wage: number;
  permissions: 'Admin' | 'Manager' | 'Staff'; // Access Level
  tasks?: EmployeeTask[];
  isTipEligible?: boolean; // NEW: Tip vs Non-tip distinction
}

export interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: 'Income' | 'Expense';
  category: string;
}

export interface BankTransaction {
  id: string;
  date: string;
  description: string;
  amount: number; // Negative for expense
  source: 'Bank' | 'Credit Card' | 'POS' | 'Invoice' | 'Cash';
  status: 'Pending' | 'Reconciled';
  matchedInvoiceId?: string;
  category?: string;
  imageUrl?: string; // Original receipt/invoice image
}

export interface Vendor {
  id: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  category: string;
  payDay: string; // e.g., "Net 30" or specific day
  itemsSupplied?: string[]; // linked inventory items
}

export interface TipConfig {
  type: 'Individual' | 'Integrated';
  cardFeePercent: number;
  nonServerPercent: number;
}

export interface TipRecord {
  id: string;
  date: string;
  employeeId: string;
  amount: number;
  shiftType?: string;
}

export interface RecipeIngredient {
  name: string;
  quantity: string;
  unit: string;
  cost?: number;
}

export interface Recipe {
  id: string;
  name: string;
  category: string;
  ingredients: string; // text representation (legacy/simple)
  ingredientsList?: RecipeIngredient[]; // structured representation
  instructions: string;
  cost?: number;
  imageUrl?: string;
}

export interface Shift {
  id: string;
  employeeId: string;
  employeeName: string;
  role: string;
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  date?: string; // Optional: YYYY-MM-DD for specific past/future dates
  startTime: string;
  endTime: string;
  isOff: boolean;
}

export interface Order {
  id: string;
  vendorName: string;
  date: string;
  items: { name: string; quantity: string }[];
  status: 'Draft' | 'Sent' | 'Completed';
  totalEstimated?: number;
  originalImageUrl?: string; // For scanned handwritten orders
}

export interface InvoiceLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Invoice {
  id: string;
  vendorName: string;
  date: string;
  totalAmount: number;
  status: 'Paid' | 'Pending' | 'Returned' | 'Void' | 'Missing';
  fileUrl?: string; // base64 or url
  fileType?: 'image' | 'pdf';
  items?: string[];
  paymentTerms?: string;
  lineItems?: InvoiceLineItem[];
  returnReason?: string; // Reason for return extracted from handwriting
  voidReason?: string; // Reason for void
  missingReason?: string; // Reason for missing items
}
