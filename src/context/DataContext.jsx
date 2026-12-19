
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

const DataContext = createContext(null);

// Default company details
const defaultCompany = {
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
const getStoredData = (key, fallback) => {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch (error) {
    console.error(`Error reading ${key}:`, error);
    return fallback;
  }
};

// Safe localStorage writer
const saveStoredData = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Error saving ${key}:`, error);

    if (error?.name === "QuotaExceededError") {
      console.error(
        "Local storage is full. Try using a smaller company logo."
      );
    }

    return false;
  }
};

// Data Provider
export const DataProvider = ({ children }) => {
  const [clients, setClients] = useState(() =>
    getStoredData("invora_clients", [])
  );

  const [invoices, setInvoices] = useState(() =>
    getStoredData("invora_invoices", [])
  );

  const [company, setCompany] = useState(() => ({
    ...defaultCompany,
    ...getStoredData("invora_company", {}),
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
  const addClient = (client) => {
    const nextNumber =
      clients.reduce((max, item) => {
        const number =
          Number(String(item.id).replace("CL", "")) || 0;

        return Math.max(max, number);
      }, 0) + 1;

    const newClient = {
      ...client,
      id: `CL${String(nextNumber).padStart(3, "0")}`,
      createdAt: new Date().toISOString(),
    };

    setClients((prev) => [...prev, newClient]);

    return newClient;
  };

  // Update client
  const updateClient = (id, updatedData) => {
    setClients((prev) =>
      prev.map((client) =>
        client.id === id
          ? { ...client, ...updatedData }
          : client
      )
    );
  };

  // Delete client
  const deleteClient = (id) => {
    setClients((prev) =>
      prev.filter((client) => client.id !== id)
    );
  };

  // Add invoice
  const addInvoice = (invoice) => {
    const currentYear = new Date().getFullYear();

    const nextNumber =
      invoices.reduce((max, item) => {
        if (
          !String(item.id).startsWith(`INV-${currentYear}-`)
        ) {
          return max;
        }

        const number =
          Number(String(item.id).split("-").pop()) || 0;

        return Math.max(max, number);
      }, 0) + 1;

    // Preserve the complete company snapshot, including logo
    const companySource = {
      ...company,
      ...(invoice.company || {}),
    };

    const newInvoice = {
      ...invoice,
      id: `INV-${currentYear}-${String(nextNumber).padStart(3, "0")}`,
      company: companySource,
      createdAt: new Date().toISOString(),
    };

    setInvoices((prev) => [...prev, newInvoice]);

    return newInvoice;
  };

  // Update invoice
  const updateInvoice = (id, updatedData) => {
    setInvoices((prev) =>
      prev.map((invoice) =>
        invoice.id === id
          ? { ...invoice, ...updatedData }
          : invoice
      )
    );
  };

  // Delete invoice
  const deleteInvoice = (id) => {
    setInvoices((prev) =>
      prev.filter((invoice) => invoice.id !== id)
    );
  };

  // Update company settings
  const updateCompany = (updatedData) => {
    setCompany((prev) => ({
      ...prev,
      ...updatedData,
    }));
  };

  const value = {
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
};

// Custom hook
export const useData = () => {
  const context = useContext(DataContext);

  if (!context) {
    throw new Error(
      "useData must be used inside a DataProvider"
    );
  }

  return context;
};

export default DataContext;
