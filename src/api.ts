import { invoke } from "@tauri-apps/api/core";
import { Company, Client, Product, Invoice } from "./types";

interface CompanyInput {
  name: string;
  address?: string;
  nif?: string;
  nis?: string;
  rc?: string;
  ai?: string;
  rib?: string;
}

interface ClientInput {
  name: string;
  address?: string;
  nif?: string;
  rc?: string;
  rib?: string;
  cf?: string;
  ai?: string;
}

interface ProductInput {
  description: string;
  unit_price: number;
}

interface InvoiceInput {
  company_id: number | null;
  client_id: number | null;
  invoice_number: string;
  date: string;
  items: any[];
  total_ht: number;
  total_tva: number;
  total_ttc: number;
  timbre_enabled: boolean;
  timbre_amount: number;
  total_final: number;
  invoice_lang: string;
}

export const api = {
  // Companies
  getCompanies: (): Promise<Company[]> => invoke("get_companies"),
  createCompany: (data: CompanyInput): Promise<Company> => invoke("create_company", { data }),
  updateCompany: (id: number, data: CompanyInput): Promise<Company> => invoke("update_company", { id, data }),
  deleteCompany: (id: number): Promise<{ success: boolean; id: number }> => invoke("delete_company", { id }),

  // Clients
  getClients: (): Promise<Client[]> => invoke("get_clients"),
  createClient: (data: ClientInput): Promise<Client> => invoke("create_client", { data }),
  updateClient: (id: number, data: ClientInput): Promise<Client> => invoke("update_client", { id, data }),
  deleteClient: (id: number): Promise<{ success: boolean; id: number }> => invoke("delete_client", { id }),

  // Products
  getProducts: (): Promise<Product[]> => invoke("get_products"),
  createProduct: (data: ProductInput): Promise<Product> => invoke("create_product", { data }),
  batchCreateProducts: (items: ProductInput[]): Promise<Product[]> => invoke("batch_create_products", { items }),
  updateProduct: (id: number, data: ProductInput): Promise<Product> => invoke("update_product", { id, data }),
  deleteProduct: (id: number): Promise<{ success: boolean; id: number }> => invoke("delete_product", { id }),

  // Invoices
  getInvoices: (): Promise<Invoice[]> => invoke("get_invoices"),
  createInvoice: (data: InvoiceInput): Promise<Invoice> => invoke("create_invoice", { data }),
  updateInvoice: (id: number, data: InvoiceInput): Promise<Invoice> => invoke("update_invoice", { id, data }),
  deleteInvoice: (id: number): Promise<{ success: boolean; id: number }> => invoke("delete_invoice", { id }),
};
