import express from "express";
import path from "path";
import Database from "better-sqlite3";
import { createServer as createViteServer } from "vite";

// Initialize SQLite database
const dbPath = path.join(process.cwd(), "database.db");
const db = new Database(dbPath);

// Enable WAL mode for better concurrency
db.pragma("journal_mode = WAL");

// Initialize Tables
db.exec(`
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

  -- Clean up any existing instances of the requested BNA Bank details
  UPDATE companies 
  SET rib = '' 
  WHERE rib = 'BNA Bank - 001 00210 1122334455 66';
`);

// Migration: add cf and ai columns to clients if missing
try { db.exec("ALTER TABLE clients ADD COLUMN cf TEXT"); } catch {}
try { db.exec("ALTER TABLE clients ADD COLUMN ai TEXT"); } catch {}

// Seed some products if empty
const productCount = db
  .prepare("SELECT count(*) as count FROM products")
  .get() as { count: number };
if (productCount.count === 0) {
  const insertProduct = db.prepare(`
    INSERT INTO products (description, unit_price)
    VALUES (?, ?)
  `);
  insertProduct.run("Ordinateur Portable HP ProBook", 125000.0);
  insertProduct.run("Imprimante Canon Laser Multifonction", 42000.0);
  insertProduct.run("Routeur Wi-Fi D-Link Dual Band", 8500.0);
  insertProduct.run("Prestation d'Assistance Technique (Journée)", 35000.0);
  insertProduct.run("Service d'Installation & Configuration Réseau", 25000.0);
}

// Seed some Algerian companies and clients if empty
const companyCount = db
  .prepare("SELECT count(*) as count FROM companies")
  .get() as { count: number };
if (companyCount.count === 0) {
  const insertComp = db.prepare(`
    INSERT INTO companies (name, address, nif, nis, rc, ai, rib)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertComp.run(
    "SARL Algeria Tech Solutions",
    "05 Route de Dély Ibrahim, Alger, Algérie",
    "001516091023456",
    "19151609102345611000",
    "16/00-1234567B15",
    "16012345678",
    "BADR Bank - 003 00016 0123456789 22"
  );
  insertComp.run(
    "EURL Ouest Distribution",
    "Avenue de la Soummam, Oran, Algérie",
    "002031049581726",
    "19203104958172644000",
    "31/00-9876543B19",
    "31098765432",
    ""
  );
}

const clientCount = db
  .prepare("SELECT count(*) as count FROM clients")
  .get() as { count: number };
if (clientCount.count === 0) {
  const insertClient = db.prepare(`
    INSERT INTO clients (name, address, nif, rc, rib, cf, ai)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertClient.run(
    "Spa El-Bahi Import-Export",
    "Zone Industrielle d'Oued Smar, Alger",
    "000416092019876",
    "16/00-7654321B12",
    "CPA Bank - 004 00115 2233445566 88",
    "",
    ""
  );
  insertClient.run(
    "Etablissement Ben Omar & Frères",
    "Boulevard Larbi Ben M'hidi, Constantine",
    "099825010045123",
    "25/00-0012345A16",
    "Gulf Bank Algeria - 022 00112 3344556677 11",
    "",
    ""
  );
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // --- API ROUTES ---

  // Companies CRUD
  app.get("/api/companies", (req, res) => {
    try {
      const companies = db
        .prepare("SELECT * FROM companies ORDER BY name ASC")
        .all();
      res.json(companies);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/companies", (req, res) => {
    const { name, address, nif, nis, rc, ai, rib } = req.body;
    if (!name) {
      return res.status(400).json({ error: "Company name is required" });
    }
    try {
      const info = db
        .prepare(
          `
        INSERT INTO companies (name, address, nif, nis, rc, ai, rib)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `
        )
        .run(
          name,
          address || "",
          nif || "",
          nis || "",
          rc || "",
          ai || "",
          rib || ""
        );

      const newCompany = db
        .prepare("SELECT * FROM companies WHERE id = ?")
        .get(info.lastInsertRowid);
      res.status(201).json(newCompany);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put("/api/companies/:id", (req, res) => {
    const { id } = req.params;
    const { name, address, nif, nis, rc, ai, rib } = req.body;
    if (!name) {
      return res.status(400).json({ error: "Company name is required" });
    }
    try {
      const result = db
        .prepare(
          `
        UPDATE companies
        SET name = ?, address = ?, nif = ?, nis = ?, rc = ?, ai = ?, rib = ?
        WHERE id = ?
      `
        )
        .run(
          name,
          address || "",
          nif || "",
          nis || "",
          rc || "",
          ai || "",
          rib || "",
          id
        );

      if (result.changes === 0) {
        return res.status(404).json({ error: "Company not found" });
      }
      const updatedCompany = db
        .prepare("SELECT * FROM companies WHERE id = ?")
        .get(id);
      res.json(updatedCompany);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/companies/:id", (req, res) => {
    const { id } = req.params;
    try {
      const result = db.prepare("DELETE FROM companies WHERE id = ?").run(id);
      if (result.changes === 0) {
        return res.status(404).json({ error: "Company not found" });
      }
      res.json({ success: true, id: Number(id) });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Clients CRUD
  app.get("/api/clients", (req, res) => {
    try {
      const clients = db
        .prepare("SELECT * FROM clients ORDER BY name ASC")
        .all();
      res.json(clients);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/clients", (req, res) => {
    const { name, address, nif, rc, rib, cf, ai } = req.body;
    if (!name) {
      return res.status(400).json({ error: "Client name is required" });
    }
    try {
      const info = db
        .prepare(
          `
        INSERT INTO clients (name, address, nif, rc, rib, cf, ai)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `
        )
        .run(name, address || "", nif || "", rc || "", rib || "", cf || "", ai || "");

      const newClient = db
        .prepare("SELECT * FROM clients WHERE id = ?")
        .get(info.lastInsertRowid);
      res.status(201).json(newClient);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put("/api/clients/:id", (req, res) => {
    const { id } = req.params;
    const { name, address, nif, rc, rib, cf, ai } = req.body;
    if (!name) {
      return res.status(400).json({ error: "Client name is required" });
    }
    try {
      const result = db
        .prepare(
          `
        UPDATE clients
        SET name = ?, address = ?, nif = ?, rc = ?, rib = ?, cf = ?, ai = ?
        WHERE id = ?
      `
        )
        .run(name, address || "", nif || "", rc || "", rib || "", cf || "", ai || "", id);

      if (result.changes === 0) {
        return res.status(404).json({ error: "Client not found" });
      }
      const updatedClient = db
        .prepare("SELECT * FROM clients WHERE id = ?")
        .get(id);
      res.json(updatedClient);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/clients/:id", (req, res) => {
    const { id } = req.params;
    try {
      const result = db.prepare("DELETE FROM clients WHERE id = ?").run(id);
      if (result.changes === 0) {
        return res.status(404).json({ error: "Client not found" });
      }
      res.json({ success: true, id: Number(id) });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Products / Saved Items CRUD
  app.get("/api/products", (req, res) => {
    try {
      const products = db
        .prepare("SELECT * FROM products ORDER BY description ASC")
        .all();
      res.json(products);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/products", (req, res) => {
    const { description, unit_price } = req.body;
    if (!description || unit_price === undefined) {
      return res
        .status(400)
        .json({ error: "Description and unit price are required" });
    }
    try {
      const info = db
        .prepare(
          `
        INSERT INTO products (description, unit_price)
        VALUES (?, ?)
      `
        )
        .run(description, Number(unit_price));

      const newProduct = db
        .prepare("SELECT * FROM products WHERE id = ?")
        .get(info.lastInsertRowid);
      res.status(201).json(newProduct);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/products/batch", (req, res) => {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "An array of items is required" });
    }
    try {
      const insert = db.prepare(`
        INSERT INTO products (description, unit_price)
        VALUES (?, ?)
      `);

      const transaction = db.transaction((productList) => {
        for (const item of productList) {
          insert.run(item.description, Number(item.unit_price));
        }
      });

      transaction(items);

      const products = db
        .prepare("SELECT * FROM products ORDER BY description ASC")
        .all();
      res.status(201).json(products);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put("/api/products/:id", (req, res) => {
    const { id } = req.params;
    const { description, unit_price } = req.body;
    if (!description || unit_price === undefined) {
      return res
        .status(400)
        .json({ error: "Description and unit price are required" });
    }
    try {
      const result = db
        .prepare(
          `
        UPDATE products
        SET description = ?, unit_price = ?
        WHERE id = ?
      `
        )
        .run(description, Number(unit_price), id);

      if (result.changes === 0) {
        return res.status(404).json({ error: "Product not found" });
      }
      const updatedProduct = db
        .prepare("SELECT * FROM products WHERE id = ?")
        .get(id);
      res.json(updatedProduct);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/products/:id", (req, res) => {
    const { id } = req.params;
    try {
      const result = db.prepare("DELETE FROM products WHERE id = ?").run(id);
      if (result.changes === 0) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json({ success: true, id: Number(id) });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Invoices CRUD
  app.get("/api/invoices", (req, res) => {
    try {
      const invoices = db
        .prepare(
          `
        SELECT 
          i.*, 
          c.name as company_name,
          cl.name as client_name
        FROM invoices i
        LEFT JOIN companies c ON i.company_id = c.id
        LEFT JOIN clients cl ON i.client_id = cl.id
        ORDER BY i.id DESC
      `
        )
        .all();
      res.json(
        invoices.map((inv: any) => ({
          ...inv,
          items: JSON.parse(inv.items_json),
          timbre_enabled: !!inv.timbre_enabled,
        }))
      );
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/invoices", (req, res) => {
    const {
      company_id,
      client_id,
      invoice_number,
      date,
      items,
      total_ht,
      total_tva,
      total_ttc,
      timbre_enabled,
      timbre_amount,
      total_final,
      invoice_lang,
    } = req.body;

    if (!invoice_number || !date || !items) {
      return res
        .status(400)
        .json({ error: "Invoice number, date, and items are required" });
    }

    try {
      const info = db
        .prepare(
          `
        INSERT INTO invoices (
          company_id, client_id, invoice_number, date, items_json, 
          total_ht, total_tva, total_ttc, timbre_enabled, timbre_amount, total_final, invoice_lang
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `
        )
        .run(
          company_id || null,
          client_id || null,
          invoice_number,
          date,
          JSON.stringify(items),
          total_ht,
          total_tva,
          total_ttc,
          timbre_enabled ? 1 : 0,
          timbre_amount || 0,
          total_final,
          invoice_lang || "fr"
        );

      const newInvoice = db
        .prepare("SELECT * FROM invoices WHERE id = ?")
        .get(info.lastInsertRowid) as any;
      newInvoice.items = JSON.parse(newInvoice.items_json);
      newInvoice.timbre_enabled = !!newInvoice.timbre_enabled;
      res.status(201).json(newInvoice);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put("/api/invoices/:id", (req, res) => {
    const { id } = req.params;
    const {
      company_id,
      client_id,
      invoice_number,
      date,
      items,
      total_ht,
      total_tva,
      total_ttc,
      timbre_enabled,
      timbre_amount,
      total_final,
      invoice_lang,
    } = req.body;

    if (!invoice_number || !date || !items) {
      return res
        .status(400)
        .json({ error: "Invoice number, date, and items are required" });
    }

    try {
      const result = db
        .prepare(
          `
        UPDATE invoices
        SET company_id = ?, client_id = ?, invoice_number = ?, date = ?, items_json = ?,
            total_ht = ?, total_tva = ?, total_ttc = ?, timbre_enabled = ?, timbre_amount = ?, total_final = ?, invoice_lang = ?
        WHERE id = ?
      `
        )
        .run(
          company_id || null,
          client_id || null,
          invoice_number,
          date,
          JSON.stringify(items),
          total_ht,
          total_tva,
          total_ttc,
          timbre_enabled ? 1 : 0,
          timbre_amount || 0,
          total_final,
          invoice_lang || "fr",
          id
        );

      if (result.changes === 0) {
        return res.status(404).json({ error: "Invoice not found" });
      }

      const updatedInvoice = db
        .prepare("SELECT * FROM invoices WHERE id = ?")
        .get(id) as any;
      updatedInvoice.items = JSON.parse(updatedInvoice.items_json);
      updatedInvoice.timbre_enabled = !!updatedInvoice.timbre_enabled;
      res.json(updatedInvoice);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/invoices/:id", (req, res) => {
    const { id } = req.params;
    try {
      const result = db.prepare("DELETE FROM invoices WHERE id = ?").run(id);
      if (result.changes === 0) {
        return res.status(404).json({ error: "Invoice not found" });
      }
      res.json({ success: true, id: Number(id) });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Vite setup for development, Static assets for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(
      `[Algerian Invoice Backend] Server running at http://localhost:${PORT}`
    );
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
