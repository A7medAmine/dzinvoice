use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Company {
    pub id: i64,
    pub name: String,
    pub address: String,
    pub nif: String,
    pub nis: String,
    pub rc: String,
    pub ai: String,
    pub rib: String,
}

#[derive(Debug, Deserialize)]
pub struct CompanyInput {
    pub name: String,
    pub address: Option<String>,
    pub nif: Option<String>,
    pub nis: Option<String>,
    pub rc: Option<String>,
    pub ai: Option<String>,
    pub rib: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Client {
    pub id: i64,
    pub name: String,
    pub address: String,
    pub nif: String,
    pub rc: String,
    pub rib: String,
    pub cf: String,
    pub ai: String,
}

#[derive(Debug, Deserialize)]
pub struct ClientInput {
    pub name: String,
    pub address: Option<String>,
    pub nif: Option<String>,
    pub rc: Option<String>,
    pub rib: Option<String>,
    pub cf: Option<String>,
    pub ai: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Product {
    pub id: i64,
    pub description: String,
    pub unit_price: f64,
}

#[derive(Debug, Deserialize)]
pub struct ProductInput {
    pub description: String,
    pub unit_price: f64,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct InvoiceItem {
    pub id: String,
    pub description: String,
    pub quantity: f64,
    #[serde(rename = "unitPrice")]
    pub unit_price: f64,
    #[serde(rename = "tvaRate")]
    pub tva_rate: f64,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Invoice {
    pub id: Option<i64>,
    pub company_id: Option<i64>,
    pub client_id: Option<i64>,
    pub invoice_number: String,
    pub date: String,
    pub items: Vec<InvoiceItem>,
    pub total_ht: f64,
    pub total_tva: f64,
    pub total_ttc: f64,
    pub timbre_enabled: bool,
    pub timbre_amount: f64,
    pub total_final: f64,
    pub invoice_lang: String,
    pub company_name: Option<String>,
    pub client_name: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct InvoiceInput {
    pub company_id: Option<i64>,
    pub client_id: Option<i64>,
    pub invoice_number: String,
    pub date: String,
    pub items: Vec<InvoiceItem>,
    pub total_ht: f64,
    pub total_tva: f64,
    pub total_ttc: f64,
    pub timbre_enabled: bool,
    pub timbre_amount: f64,
    pub total_final: f64,
    pub invoice_lang: Option<String>,
}


