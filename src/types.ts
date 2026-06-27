export interface Company {
  id: number;
  name: string;
  address: string;
  nif: string;
  nis: string;
  rc: string;
  ai: string;
  rib: string;
}

export interface Client {
  id: number;
  name: string;
  address: string;
  nif: string;
  rc: string;
  rib: string;
  cf: string;
  ai: string;
}

export interface Product {
  id: number;
  description: string;
  unit_price: number;
}

export interface InvoiceItem {
  id: string; // Unique temporary ID for list rendering keys
  description: string;
  quantity: number;
  unitPrice: number;
  tvaRate: number; // 0, 9, or 19
}

export interface Invoice {
  id?: number;
  company_id: number | null;
  client_id: number | null;
  invoice_number: string;
  date: string;
  items: InvoiceItem[];
  total_ht: number;
  total_tva: number;
  total_ttc: number;
  timbre_enabled: boolean;
  timbre_amount: number;
  total_final: number;
  invoice_lang: string;
  company_name?: string;
  client_name?: string;
}
