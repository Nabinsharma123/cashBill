export interface ElectronAPI {
  // Companies
  getCompanies: () => Promise<any[]>;
  createCompany: (data: {
    name: string;
    address: string;
    gstin?: string;
    stateName?: string;
    state_name?: string;
  }) => Promise<any>;
  updateCompany: (
    id: number,
    data: {
      name: string;
      address: string;
      gstin?: string;
      stateName?: string;
      state_name?: string;
    },
  ) => Promise<any>;
  deleteCompany: (id: number) => Promise<{ success: boolean }>;

  // Parties
  getParties: () => Promise<any[]>;
  createParty: (data: {
    name: string;
    address: string;
    gstin?: string;
    stateName?: string;
    state_name?: string;
  }) => Promise<any>;
  updateParty: (
    id: number,
    data: {
      name: string;
      address: string;
      gstin?: string;
      stateName?: string;
      state_name?: string;
    },
  ) => Promise<any>;
  deleteParty: (id: number) => Promise<{ success: boolean }>;

  // Products
  getProducts: () => Promise<any[]>;
  createProduct: (data: { name: string }) => Promise<any>;
  updateProduct: (id: number, data: { name: string }) => Promise<any>;
  deleteProduct: (id: number) => Promise<{ success: boolean }>;

  // Invoices
  getInvoices: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    partyId?: number;
    companyId?: number;
    fromDate?: string;
    toDate?: string;
  }) => Promise<{
    data: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>;
  getInvoiceById: (id: number) => Promise<any>;
  createInvoice: (data: any) => Promise<any>;
  updateInvoice: (id: number, data: any) => Promise<any>;
  publishInvoice: (id: number) => Promise<any>;
  cancelInvoice: (
    id: number,
    data: { reason?: string; createReversalLedger?: boolean },
  ) => Promise<any>;
  deleteInvoice: (id: number) => Promise<{ success: boolean }>;

  // Transaction Ledgers
  getLedgers: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    partyId?: number;
    companyId?: number;
    fromDate?: string;
    toDate?: string;
  }) => Promise<{
    data: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>;
  createLedger: (data: {
    partyId: number;
    entryDate: string;
    description?: string;
    debit?: number;
    credit?: number;
  }) => Promise<any>;

  // Native PDF & Print
  exportPdf: (
    defaultFilename: string,
  ) => Promise<{
    success: boolean;
    filePath?: string;
    canceled?: boolean;
    error?: string;
  }>;
  printInvoice: () => Promise<{
    success: boolean;
    canceled?: boolean;
    noPrinters?: boolean;
    error?: string;
  }>;

  // Migrations
  getMigrationStatus: () => Promise<{
    hasPending: boolean;
    pendingMigrations: { tag: string; createdAt: number }[];
    backupPreviewPath: string;
    databasePath: string;
  }>;
  runMigrations: () => Promise<{
    success: boolean;
    backupPath: string;
    appliedCount?: number;
    error?: string;
  }>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
