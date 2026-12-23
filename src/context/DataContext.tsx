
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from "react";

// Types
export interface Company {
  name: string;
  email: string;
  phone: string;
  address: string;
  website: string;
  taxNumber: string;
  logo: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  ifscCode: string;
  upiId: string;
  paymentTerms: string;
  footer: string;
  [key: string]: any;
}

export interface Client {
  id: string;
  createdAt?: string;
  [key: string]: any;
}

export interface Invoice {
  id: string;
  status?: string;
  dueDate?: string;
  grandTotal?: number;
  total?: number;
  amount?: number;
  amountPaid?: number;
  paidAmount?: number;
  balance?: number;
  payments?: any[];
  company?: Partial<Company>;
  createdAt?: string;
  [key: string]: any;
}

interface DataContextType {
  clients: Client[];
  invoices: Invoice[];
  company: Company;

  setClients: Dispatch<SetStateAction<Client[]>>;
  setInvoices: Dispatch<SetStateAction<Invoice[]>>;
  setCompany: Dispatch<SetStateAction<Company>>;

  addClient: (client: Record<string, any>) => Client;
  updateClient: (id: string, updatedData: Partial<Client>) => void;
  deleteClient: (id: string) => void;

  addInvoice: (invoice: Partial<Invoice>) => Invoice;
  updateInvoice: (id: string, updatedData: Partial<Invoice>) => void;
  deleteInvoice: (id: string) => void;

  updateCompany: (updatedData: Partial<Company>) => void;
}

interface DataProviderProps {
  children: ReactNode;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

// Default company details
export const defaultCompany: Company = {
  name: "INVORA",
  email: "",
  phone: "",
  address: "",
  website: "",
  taxNumber: "",
  logo: "",
  bankName: "",
  accountName: "",
  accountNumber: "",
  ifscCode: "",
  upiId: "",
  paymentTerms: "Payment due within 7 days.",
  footer: "Thank you for your business!",
};

// Safe localStorage reader
const getStoredData = <T,>(key: string, fallback: T): T => {
  try {
    const stored = localStorage.getItem(key);
    return stored ? (JSON.parse(stored) as T) : fallback;
  } catch (error) {
    console.error(`Error reading ${key}:`, error);
    return fallback;
  }
};

// Safe localStorage writer
const saveStoredData = (key: string, value: unknown): boolean => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Error saving ${key}:`, error);

    if (
      error instanceof Error &&
      error.name === "QuotaExceededError"
    ) {
      console.error(
        "Local storage is full. Try using a smaller company logo.",
      );
    }

    return false;
  }
};

// Get invoice total
export const getInvoiceTotal = (invoice: Invoice): number =>
  Number(
    invoice?.grandTotal ?? invoice?.total ?? invoice?.amount ?? 0,
  );

// Get amount already paid
export const getInvoicePaid = (invoice: Invoice): number =>
  Number(invoice?.amountPaid ?? invoice?.paidAmount ?? 0);

// Get outstanding balance
export const getInvoiceBalance = (invoice: Invoice): number =>
  Math.max(0, getInvoiceTotal(invoice) - getInvoicePaid(invoice));

// Calculate invoice status
export const calculateInvoiceStatus = (invoice: Invoice): string => {
  if (invoice.status === "Cancelled") return "Cancelled";
  if (invoice.status === "Draft") return "Draft";

  const total = getInvoiceTotal(invoice);
  const paid = getInvoicePaid(invoice);
  const balance = Math.max(0, total - paid);

  if (balance <= 0 && total > 0) return "Paid";
  if (paid > 0) return "Partially Paid";

  if (invoice.dueDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dueDate = new Date(`${invoice.dueDate}T00:00:00`);

    if (!Number.isNaN(dueDate.getTime()) && dueDate < today) {
      return "Overdue";
    }
  }

  return "Pending";
};

// Normalize invoice data without removing existing fields
const normalizeInvoice = (invoice: Invoice): Invoice => {
  const total = getInvoiceTotal(invoice);
  const paid = getInvoicePaid(invoice);

  return {
    ...invoice,
    total,
    amountPaid: paid,
    balance: Math.max(0, total - paid),
    payments: Array.isArray(invoice.payments) ? invoice.payments : [],
  };
};

// Data Provider
export function DataProvider({ children }: DataProviderProps) {
  const [clients, setClients] = useState<Client[]>(() =>
    getStoredData<Client[]>("invora_clients", []),
  );

  const [invoices, setInvoices] = useState<Invoice[]>(() =>
    getStoredData<Invoice[]>("invora_invoices", []).map(normalizeInvoice),
  );

  const [company, setCompany] = useState<Company>(() => ({
    ...defaultCompany,
    ...getStoredData<Partial<Company>>("invora_company", {}),
  }));

  // Save clients
  useEffect(() => {
    saveStoredData("invora_clients", clients);
  }, [clients]);

  // Save invoices
  useEffect(() => {
    saveStoredData("invora_invoices", invoices);
  }, [invoices]);

  // Save company settings
  useEffect(() => {
    saveStoredData("invora_company", company);
  }, [company]);

  // Add client
  const addClient = (client: Record<string, any>): Client => {
    const nextNumber =
      clients.reduce((max, item) => {
        const number = Number(String(item.id).replace("CL", "")) || 0;
        return Math.max(max, number);
      }, 0) + 1;

    const newClient: Client = {
      ...client,
      id: `CL${String(nextNumber).padStart(3, "0")}`,
      createdAt: new Date().toISOString(),
    };

    setClients((prev) => [...prev, newClient]);

    return newClient;
  };

  // Update client
  const updateClient = (
    id: string,
    updatedData: Partial<Client>,
  ): void => {
    setClients((prev) =>
      prev.map((client) =>
        client.id === id ? { ...client, ...updatedData } : client,
      ),
    );
  };

  // Delete client
  const deleteClient = (id: string): void => {
    setClients((prev) => prev.filter((client) => client.id !== id));
  };

  // Add invoice
  const addInvoice = (invoice: Partial<Invoice>): Invoice => {
    const currentYear = new Date().getFullYear();

    const nextNumber =
      invoices.reduce((max, item) => {
        if (!String(item.id).startsWith(`INV-${currentYear}-`)) {
          return max;
        }

        const number = Number(String(item.id).split("-").pop()) || 0;
        return Math.max(max, number);
      }, 0) + 1;

    const companySource: Company = {
      ...company,
      ...(invoice.company || {}),
    };

    const total = getInvoiceTotal(invoice as Invoice);

    const newInvoice = normalizeInvoice({
      ...invoice,
      id: `INV-${currentYear}-${String(nextNumber).padStart(3, "0")}`,
      total,
      amountPaid: Number(invoice.amountPaid || 0),
      payments: Array.isArray(invoice.payments) ? invoice.payments : [],
      company: companySource,
      createdAt: new Date().toISOString(),
    } as Invoice);

    setInvoices((prev) => [...prev, newInvoice]);

    return newInvoice;
  };

  // Update invoice
  const updateInvoice = (
    id: string,
    updatedData: Partial<Invoice>,
  ): void => {
    setInvoices((prev) =>
      prev.map((invoice) => {
        if (invoice.id !== id) return invoice;

        const updatedInvoice = {
          ...invoice,
          ...updatedData,
          payments: Array.isArray(updatedData.payments)
            ? updatedData.payments
            : invoice.payments || [],
        };

        return normalizeInvoice(updatedInvoice);
      }),
    );
  };

  // Delete invoice
  const deleteInvoice = (id: string): void => {
    setInvoices((prev) => prev.filter((invoice) => invoice.id !== id));
  };

  // Update company settings
  const updateCompany = (updatedData: Partial<Company>): void => {
    setCompany((prev) => ({
      ...prev,
      ...updatedData,
    }));
  };

  const value: DataContextType = {
    clients,
    invoices,
    company,

    setClients,
    setInvoices,
    setCompany,

    addClient,
    updateClient,
    deleteClient,

    addInvoice,
    updateInvoice,
    deleteInvoice,

    updateCompany,
  };

  return (
    <DataContext.Provider value={value}>
      {children}
    </DataContext.Provider>
  );
}

// Custom hook
export const useData = (): DataContextType => {
  const context = useContext(DataContext);

  if (!context) {
    throw new Error("useData must be used inside a DataProvider");
  }

  return context;
};

export default DataContext;
