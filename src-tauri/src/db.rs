use crate::models::*;
use rusqlite::{params, Connection, Result as SqlResult};
use std::sync::Mutex;

pub struct Database {
    conn: Mutex<Connection>,
}

impl Database {
    pub fn new(path: &str) -> SqlResult<Self> {
        let conn = Connection::open(path)?;
        conn.execute_batch("PRAGMA journal_mode = WAL;")?;
        let db = Database {
            conn: Mutex::new(conn),
        };
        db.initialize()?;
        Ok(db)
    }

    fn initialize(&self) -> SqlResult<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute_batch(
            "
            CREATE TABLE IF NOT EXISTS companies (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                address TEXT,
                nif TEXT,
                nis TEXT,
                rc TEXT,
                ai TEXT,
                rib TEXT
            );

            CREATE TABLE IF NOT EXISTS clients (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                address TEXT,
                nif TEXT,
                rc TEXT,
                rib TEXT,
                cf TEXT,
                ai TEXT
            );

            CREATE TABLE IF NOT EXISTS invoices (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                company_id INTEGER,
                client_id INTEGER,
                invoice_number TEXT NOT NULL,
                date TEXT NOT NULL,
                items_json TEXT NOT NULL,
                total_ht REAL NOT NULL,
                total_tva REAL NOT NULL,
                total_ttc REAL NOT NULL,
                timbre_enabled INTEGER DEFAULT 0,
                timbre_amount REAL DEFAULT 0,
                total_final REAL NOT NULL,
                invoice_lang TEXT NOT NULL DEFAULT 'fr',
                FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL,
                FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE SET NULL
            );

            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                description TEXT NOT NULL,
                unit_price REAL NOT NULL
            );
            ",
        )?;

        // Migration: add cf and ai columns to clients if missing
        let _ = conn.execute("ALTER TABLE clients ADD COLUMN cf TEXT", []);
        let _ = conn.execute("ALTER TABLE clients ADD COLUMN ai TEXT", []);

        // Seed products if empty
        let count: i64 = conn.query_row(
            "SELECT count(*) FROM products",
            [],
            |row| row.get(0),
        )?;
        if count == 0 {
            let mut stmt = conn.prepare(
                "INSERT INTO products (description, unit_price) VALUES (?, ?)",
            )?;
            stmt.execute(params!["Ordinateur Portable HP ProBook", 125000.0])?;
            stmt.execute(params!["Imprimante Canon Laser Multifonction", 42000.0])?;
            stmt.execute(params!["Routeur Wi-Fi D-Link Dual Band", 8500.0])?;
            stmt.execute(params!["Prestation d'Assistance Technique (Journée)", 35000.0])?;
            stmt.execute(params!["Service d'Installation & Configuration Réseau", 25000.0])?;
        }

        // Seed companies if empty
        let count: i64 = conn.query_row(
            "SELECT count(*) FROM companies",
            [],
            |row| row.get(0),
        )?;
        if count == 0 {
            let mut stmt = conn.prepare(
                "INSERT INTO companies (name, address, nif, nis, rc, ai, rib) VALUES (?, ?, ?, ?, ?, ?, ?)",
            )?;
            stmt.execute(params![
                "SARL Algeria Tech Solutions",
                "05 Route de Dély Ibrahim, Alger, Algérie",
                "001516091023456",
                "19151609102345611000",
                "16/00-1234567B15",
                "16012345678",
                "BADR Bank - 003 00016 0123456789 22",
            ])?;
            stmt.execute(params![
                "EURL Ouest Distribution",
                "Avenue de la Soummam, Oran, Algérie",
                "002031049581726",
                "19203104958172644000",
                "31/00-9876543B19",
                "31098765432",
                "",
            ])?;
        }

        // Seed clients if empty
        let count: i64 = conn.query_row(
            "SELECT count(*) FROM clients",
            [],
            |row| row.get(0),
        )?;
        if count == 0 {
            let mut stmt = conn.prepare(
                "INSERT INTO clients (name, address, nif, rc, rib, cf, ai) VALUES (?, ?, ?, ?, ?, ?, ?)",
            )?;
            stmt.execute(params![
                "Spa El-Bahi Import-Export",
                "Zone Industrielle d'Oued Smar, Alger",
                "000416092019876",
                "16/00-7654321B12",
                "CPA Bank - 004 00115 2233445566 88",
                "",
                "",
            ])?;
            stmt.execute(params![
                "Etablissement Ben Omar & Frères",
                "Boulevard Larbi Ben M'hidi, Constantine",
                "099825010045123",
                "25/00-0012345A16",
                "Gulf Bank Algeria - 022 00112 3344556677 11",
                "",
                "",
            ])?;
        }

        // Clean up any existing instances of the requested BNA Bank details
        conn.execute(
            "UPDATE companies SET rib = '' WHERE rib = 'BNA Bank - 001 00210 1122334455 66'",
            [],
        )?;

        Ok(())
    }

    // ---- Companies ----
    pub fn get_companies(&self) -> SqlResult<Vec<Company>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare("SELECT * FROM companies ORDER BY name ASC")?;
        let rows = stmt.query_map([], |row| {
            Ok(Company {
                id: row.get(0)?,
                name: row.get(1)?,
                address: row.get::<_, Option<String>>(2)?.unwrap_or_default(),
                nif: row.get::<_, Option<String>>(3)?.unwrap_or_default(),
                nis: row.get::<_, Option<String>>(4)?.unwrap_or_default(),
                rc: row.get::<_, Option<String>>(5)?.unwrap_or_default(),
                ai: row.get::<_, Option<String>>(6)?.unwrap_or_default(),
                rib: row.get::<_, Option<String>>(7)?.unwrap_or_default(),
            })
        })?;
        rows.collect()
    }

    pub fn create_company(&self, data: CompanyInput) -> SqlResult<Company> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "INSERT INTO companies (name, address, nif, nis, rc, ai, rib) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![
                data.name,
                data.address.unwrap_or_default(),
                data.nif.unwrap_or_default(),
                data.nis.unwrap_or_default(),
                data.rc.unwrap_or_default(),
                data.ai.unwrap_or_default(),
                data.rib.unwrap_or_default(),
            ],
        )?;
        let id = conn.last_insert_rowid();
        Ok(conn.query_row("SELECT * FROM companies WHERE id = ?1", params![id], |row| {
            Ok(Company {
                id: row.get(0)?,
                name: row.get(1)?,
                address: row.get::<_, Option<String>>(2)?.unwrap_or_default(),
                nif: row.get::<_, Option<String>>(3)?.unwrap_or_default(),
                nis: row.get::<_, Option<String>>(4)?.unwrap_or_default(),
                rc: row.get::<_, Option<String>>(5)?.unwrap_or_default(),
                ai: row.get::<_, Option<String>>(6)?.unwrap_or_default(),
                rib: row.get::<_, Option<String>>(7)?.unwrap_or_default(),
            })
        })?)
    }

    pub fn update_company(&self, id: i64, data: CompanyInput) -> SqlResult<Company> {
        let conn = self.conn.lock().unwrap();
        let changes = conn.execute(
            "UPDATE companies SET name = ?1, address = ?2, nif = ?3, nis = ?4, rc = ?5, ai = ?6, rib = ?7 WHERE id = ?8",
            params![
                data.name,
                data.address.unwrap_or_default(),
                data.nif.unwrap_or_default(),
                data.nis.unwrap_or_default(),
                data.rc.unwrap_or_default(),
                data.ai.unwrap_or_default(),
                data.rib.unwrap_or_default(),
                id,
            ],
        )?;
        if changes == 0 {
            return Err(rusqlite::Error::QueryReturnedNoRows);
        }
        Ok(conn.query_row("SELECT * FROM companies WHERE id = ?1", params![id], |row| {
            Ok(Company {
                id: row.get(0)?,
                name: row.get(1)?,
                address: row.get::<_, Option<String>>(2)?.unwrap_or_default(),
                nif: row.get::<_, Option<String>>(3)?.unwrap_or_default(),
                nis: row.get::<_, Option<String>>(4)?.unwrap_or_default(),
                rc: row.get::<_, Option<String>>(5)?.unwrap_or_default(),
                ai: row.get::<_, Option<String>>(6)?.unwrap_or_default(),
                rib: row.get::<_, Option<String>>(7)?.unwrap_or_default(),
            })
        })?)
    }

    pub fn delete_company(&self, id: i64) -> SqlResult<serde_json::Value> {
        let conn = self.conn.lock().unwrap();
        let changes = conn.execute("DELETE FROM companies WHERE id = ?1", params![id])?;
        if changes == 0 {
            return Err(rusqlite::Error::QueryReturnedNoRows);
        }
        Ok(serde_json::json!({"success": true, "id": id}))
    }

    // ---- Clients ----
    pub fn get_clients(&self) -> SqlResult<Vec<Client>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare("SELECT * FROM clients ORDER BY name ASC")?;
        let rows = stmt.query_map([], |row| {
            Ok(Client {
                id: row.get(0)?,
                name: row.get(1)?,
                address: row.get::<_, Option<String>>(2)?.unwrap_or_default(),
                nif: row.get::<_, Option<String>>(3)?.unwrap_or_default(),
                rc: row.get::<_, Option<String>>(4)?.unwrap_or_default(),
                rib: row.get::<_, Option<String>>(5)?.unwrap_or_default(),
                cf: row.get::<_, Option<String>>(6)?.unwrap_or_default(),
                ai: row.get::<_, Option<String>>(7)?.unwrap_or_default(),
            })
        })?;
        rows.collect()
    }

    pub fn create_client(&self, data: ClientInput) -> SqlResult<Client> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "INSERT INTO clients (name, address, nif, rc, rib, cf, ai) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![
                data.name,
                data.address.unwrap_or_default(),
                data.nif.unwrap_or_default(),
                data.rc.unwrap_or_default(),
                data.rib.unwrap_or_default(),
                data.cf.unwrap_or_default(),
                data.ai.unwrap_or_default(),
            ],
        )?;
        let id = conn.last_insert_rowid();
        Ok(conn.query_row("SELECT * FROM clients WHERE id = ?1", params![id], |row| {
            Ok(Client {
                id: row.get(0)?,
                name: row.get(1)?,
                address: row.get::<_, Option<String>>(2)?.unwrap_or_default(),
                nif: row.get::<_, Option<String>>(3)?.unwrap_or_default(),
                rc: row.get::<_, Option<String>>(4)?.unwrap_or_default(),
                rib: row.get::<_, Option<String>>(5)?.unwrap_or_default(),
                cf: row.get::<_, Option<String>>(6)?.unwrap_or_default(),
                ai: row.get::<_, Option<String>>(7)?.unwrap_or_default(),
            })
        })?)
    }

    pub fn update_client(&self, id: i64, data: ClientInput) -> SqlResult<Client> {
        let conn = self.conn.lock().unwrap();
        let changes = conn.execute(
            "UPDATE clients SET name = ?1, address = ?2, nif = ?3, rc = ?4, rib = ?5, cf = ?6, ai = ?7 WHERE id = ?8",
            params![
                data.name,
                data.address.unwrap_or_default(),
                data.nif.unwrap_or_default(),
                data.rc.unwrap_or_default(),
                data.rib.unwrap_or_default(),
                data.cf.unwrap_or_default(),
                data.ai.unwrap_or_default(),
                id,
            ],
        )?;
        if changes == 0 {
            return Err(rusqlite::Error::QueryReturnedNoRows);
        }
        Ok(conn.query_row("SELECT * FROM clients WHERE id = ?1", params![id], |row| {
            Ok(Client {
                id: row.get(0)?,
                name: row.get(1)?,
                address: row.get::<_, Option<String>>(2)?.unwrap_or_default(),
                nif: row.get::<_, Option<String>>(3)?.unwrap_or_default(),
                rc: row.get::<_, Option<String>>(4)?.unwrap_or_default(),
                rib: row.get::<_, Option<String>>(5)?.unwrap_or_default(),
                cf: row.get::<_, Option<String>>(6)?.unwrap_or_default(),
                ai: row.get::<_, Option<String>>(7)?.unwrap_or_default(),
            })
        })?)
    }

    pub fn delete_client(&self, id: i64) -> SqlResult<serde_json::Value> {
        let conn = self.conn.lock().unwrap();
        let changes = conn.execute("DELETE FROM clients WHERE id = ?1", params![id])?;
        if changes == 0 {
            return Err(rusqlite::Error::QueryReturnedNoRows);
        }
        Ok(serde_json::json!({"success": true, "id": id}))
    }

    // ---- Products ----
    pub fn get_products(&self) -> SqlResult<Vec<Product>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare("SELECT * FROM products ORDER BY description ASC")?;
        let rows = stmt.query_map([], |row| {
            Ok(Product {
                id: row.get(0)?,
                description: row.get(1)?,
                unit_price: row.get(2)?,
            })
        })?;
        rows.collect()
    }

    pub fn create_product(&self, data: ProductInput) -> SqlResult<Product> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "INSERT INTO products (description, unit_price) VALUES (?1, ?2)",
            params![data.description, data.unit_price],
        )?;
        let id = conn.last_insert_rowid();
        Ok(conn.query_row("SELECT * FROM products WHERE id = ?1", params![id], |row| {
            Ok(Product {
                id: row.get(0)?,
                description: row.get(1)?,
                unit_price: row.get(2)?,
            })
        })?)
    }

    pub fn batch_create_products(&self, items: Vec<ProductInput>) -> SqlResult<Vec<Product>> {
        let conn = self.conn.lock().unwrap();
        for item in &items {
            conn.execute(
                "INSERT INTO products (description, unit_price) VALUES (?1, ?2)",
                params![item.description, item.unit_price],
            )?;
        }
        let mut stmt = conn.prepare("SELECT * FROM products ORDER BY description ASC")?;
        let rows = stmt.query_map([], |row| {
            Ok(Product {
                id: row.get(0)?,
                description: row.get(1)?,
                unit_price: row.get(2)?,
            })
        })?;
        rows.collect()
    }

    pub fn update_product(&self, id: i64, data: ProductInput) -> SqlResult<Product> {
        let conn = self.conn.lock().unwrap();
        let changes = conn.execute(
            "UPDATE products SET description = ?1, unit_price = ?2 WHERE id = ?3",
            params![data.description, data.unit_price, id],
        )?;
        if changes == 0 {
            return Err(rusqlite::Error::QueryReturnedNoRows);
        }
        Ok(conn.query_row("SELECT * FROM products WHERE id = ?1", params![id], |row| {
            Ok(Product {
                id: row.get(0)?,
                description: row.get(1)?,
                unit_price: row.get(2)?,
            })
        })?)
    }

    pub fn delete_product(&self, id: i64) -> SqlResult<serde_json::Value> {
        let conn = self.conn.lock().unwrap();
        let changes = conn.execute("DELETE FROM products WHERE id = ?1", params![id])?;
        if changes == 0 {
            return Err(rusqlite::Error::QueryReturnedNoRows);
        }
        Ok(serde_json::json!({"success": true, "id": id}))
    }

    // ---- Invoices ----
    pub fn get_invoices(&self) -> SqlResult<Vec<Invoice>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT i.*, c.name as company_name, cl.name as client_name
             FROM invoices i
             LEFT JOIN companies c ON i.company_id = c.id
             LEFT JOIN clients cl ON i.client_id = cl.id
             ORDER BY i.id DESC",
        )?;
        let rows = stmt.query_map([], |row| {
            let items_json: String = row.get(5)?;
            let timbre_enabled_int: i32 = row.get(9)?;
            Ok(Invoice {
                id: Some(row.get(0)?),
                company_id: row.get(1)?,
                client_id: row.get(2)?,
                invoice_number: row.get(3)?,
                date: row.get(4)?,
                items: serde_json::from_str(&items_json).unwrap_or_default(),
                total_ht: row.get(6)?,
                total_tva: row.get(7)?,
                total_ttc: row.get(8)?,
                timbre_enabled: timbre_enabled_int != 0,
                timbre_amount: row.get(10)?,
                total_final: row.get(11)?,
                invoice_lang: row.get(12)?,
                company_name: row.get(13)?,
                client_name: row.get(14)?,
            })
        })?;
        rows.collect()
    }

    pub fn create_invoice(&self, data: InvoiceInput) -> SqlResult<Invoice> {
        let conn = self.conn.lock().unwrap();
        let items_json = serde_json::to_string(&data.items).unwrap_or_default();
        conn.execute(
            "INSERT INTO invoices (company_id, client_id, invoice_number, date, items_json,
             total_ht, total_tva, total_ttc, timbre_enabled, timbre_amount, total_final, invoice_lang)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)",
            params![
                data.company_id,
                data.client_id,
                data.invoice_number,
                data.date,
                items_json,
                data.total_ht,
                data.total_tva,
                data.total_ttc,
                if data.timbre_enabled { 1 } else { 0 },
                data.timbre_amount,
                data.total_final,
                data.invoice_lang.unwrap_or_else(|| "fr".to_string()),
            ],
        )?;
        let id = conn.last_insert_rowid();
        Ok(conn.query_row(
            "SELECT * FROM invoices WHERE id = ?1",
            params![id],
            |row| {
                let items_json: String = row.get(5)?;
                let timbre_enabled_int: i32 = row.get(9)?;
                Ok(Invoice {
                    id: Some(row.get(0)?),
                    company_id: row.get(1)?,
                    client_id: row.get(2)?,
                    invoice_number: row.get(3)?,
                    date: row.get(4)?,
                    items: serde_json::from_str(&items_json).unwrap_or_default(),
                    total_ht: row.get(6)?,
                    total_tva: row.get(7)?,
                    total_ttc: row.get(8)?,
                    timbre_enabled: timbre_enabled_int != 0,
                    timbre_amount: row.get(10)?,
                    total_final: row.get(11)?,
                    invoice_lang: row.get(12)?,
                    company_name: None,
                    client_name: None,
                })
            },
        )?)
    }

    pub fn update_invoice(&self, id: i64, data: InvoiceInput) -> SqlResult<Invoice> {
        let conn = self.conn.lock().unwrap();
        let items_json = serde_json::to_string(&data.items).unwrap_or_default();
        let changes = conn.execute(
            "UPDATE invoices SET company_id = ?1, client_id = ?2, invoice_number = ?3, date = ?4,
             items_json = ?5, total_ht = ?6, total_tva = ?7, total_ttc = ?8,
             timbre_enabled = ?9, timbre_amount = ?10, total_final = ?11, invoice_lang = ?12
             WHERE id = ?13",
            params![
                data.company_id,
                data.client_id,
                data.invoice_number,
                data.date,
                items_json,
                data.total_ht,
                data.total_tva,
                data.total_ttc,
                if data.timbre_enabled { 1 } else { 0 },
                data.timbre_amount,
                data.total_final,
                data.invoice_lang.unwrap_or_else(|| "fr".to_string()),
                id,
            ],
        )?;
        if changes == 0 {
            return Err(rusqlite::Error::QueryReturnedNoRows);
        }
        Ok(conn.query_row(
            "SELECT * FROM invoices WHERE id = ?1",
            params![id],
            |row| {
                let items_json: String = row.get(5)?;
                let timbre_enabled_int: i32 = row.get(9)?;
                Ok(Invoice {
                    id: Some(row.get(0)?),
                    company_id: row.get(1)?,
                    client_id: row.get(2)?,
                    invoice_number: row.get(3)?,
                    date: row.get(4)?,
                    items: serde_json::from_str(&items_json).unwrap_or_default(),
                    total_ht: row.get(6)?,
                    total_tva: row.get(7)?,
                    total_ttc: row.get(8)?,
                    timbre_enabled: timbre_enabled_int != 0,
                    timbre_amount: row.get(10)?,
                    total_final: row.get(11)?,
                    invoice_lang: row.get(12)?,
                    company_name: None,
                    client_name: None,
                })
            },
        )?)
    }

    pub fn delete_invoice(&self, id: i64) -> SqlResult<serde_json::Value> {
        let conn = self.conn.lock().unwrap();
        let changes = conn.execute("DELETE FROM invoices WHERE id = ?1", params![id])?;
        if changes == 0 {
            return Err(rusqlite::Error::QueryReturnedNoRows);
        }
        Ok(serde_json::json!({"success": true, "id": id}))
    }
}
