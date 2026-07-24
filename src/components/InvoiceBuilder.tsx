import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Company, Client, InvoiceItem, Invoice, Product } from "../types";
import { api } from "../api";
import { Plus, Trash2, Printer, Save, FileText, CheckCircle, ShieldAlert, Languages, Info, FileSpreadsheet, X, Download, Upload } from "lucide-react";
import { amountToLetters } from "../utils/numberToLetters";
import QRCode from "qrcode";
import { generateAndDownloadPdf } from "../pdf/generatePdf";

export default function InvoiceBuilder() {
  const { t, i18n } = useTranslation();
  
  // App data lists
  const [companies, setCompanies] = useState<Company[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [savedProducts, setSavedProducts] = useState<Product[]>([]);
  const [savedInvoices, setSavedInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("");
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [invoiceNumber, setInvoiceNumber] = useState<string>("");
  const [invoiceDate, setInvoiceDate] = useState<string>("");
  const [invoiceLang, setInvoiceLang] = useState<string>(() => {
    return localStorage.getItem("user-invoice-lang") || "fr";
  }); // fr, ar, en

  // Save invoice document language preference to localStorage when changed
  useEffect(() => {
    localStorage.setItem("user-invoice-lang", invoiceLang);
  }, [invoiceLang]);
  const [timbreEnabled, setTimbreEnabled] = useState<boolean>(false);
  const [globalTvaRate, setGlobalTvaRate] = useState<number>(19); // 0, 9, 19
  const [items, setItems] = useState<InvoiceItem[]>([
    { id: "1", description: "", quantity: 1, unitPrice: 0, tvaRate: 19 }
  ]);

  // Custom Dialog States for non-blocking confirmation
  const [deleteInvoiceId, setDeleteInvoiceId] = useState<number | null>(null);
  const [duplicateInvoicePrompt, setDuplicateInvoicePrompt] = useState<{
    existingInvoiceId: number;
    payload: Invoice;
  } | null>(null);

  // Custom toggles to hide/show individual signature blocks
  const [hideClientSignature, setHideClientSignature] = useState<boolean>(false);
  const [hideIssuerSignature, setHideIssuerSignature] = useState<boolean>(false);
  const [hideDateValue, setHideDateValue] = useState<boolean>(false);
  const [hideQrCode, setHideQrCode] = useState<boolean>(false);
  const [qrCodeUrl, setQrCodeUrl] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "credit" | "cheque" | "debt">("cash");

  // PDF downloading state
  const [isDownloadingPdf, setIsDownloadingPdf] = useState<boolean>(false);

  // Batch Import state
  const [isBatchImportOpen, setIsBatchImportOpen] = useState<boolean>(false);
  const [batchInputText, setBatchInputText] = useState<string>("");
  const [batchImportMode, setBatchImportMode] = useState<"append" | "replace">("append");
  const [isDragOver, setIsDragOver] = useState<boolean>(false);

  // Toast notifications
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Load companies, clients, products, and previously saved invoices
  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [comps, clis, invs, prods] = await Promise.all([
        api.getCompanies(),
        api.getClients(),
        api.getInvoices(),
        api.getProducts()
      ]);

      setCompanies(comps);
      if (comps.length > 0) setSelectedCompanyId(comps[0].id.toString());

      setClients(clis);
      if (clis.length > 0) setSelectedClientId(clis[0].id.toString());

      setSavedInvoices(invs);
      setSavedProducts(prods);

      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      setInvoiceNumber(`FACT-${dateStr}-${Math.floor(100 + Math.random() * 900)}`);
      setInvoiceDate(new Date().toISOString().slice(0, 10));

    } catch (err) {
      showNotification("error", "Failed to retrieve starting data.");
    } finally {
      setLoading(false);
    }
  };

  const fetchInvoicesOnly = async () => {
    try {
      const data = await api.getInvoices();
      setSavedInvoices(data);
    } catch (err) {
      console.error("Error fetching invoices:", err);
    }
  };

  const showNotification = (type: "success" | "error", message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  // Line item manipulation
  const handleAddItemRow = () => {
    const newItem: InvoiceItem = {
      id: Math.random().toString(36).substr(2, 9),
      description: "",
      quantity: 1,
      unitPrice: 0,
      tvaRate: 19
    };
    setItems([...items, newItem]);
  };

  const handleUpdateItem = (id: string, field: keyof InvoiceItem, value: any) => {
    const updated = items.map(item => {
      if (item.id === id) {
        return { ...item, [field]: value };
      }
      return item;
    });
    setItems(updated);
  };

  const handleUpdateItemFields = (id: string, fields: Partial<InvoiceItem>) => {
    const updated = items.map(item => {
      if (item.id === id) {
        return { ...item, ...fields };
      }
      return item;
    });
    setItems(updated);
  };

  const handleDeleteItemRow = (id: string) => {
    if (items.length === 1) {
      showNotification("error", "An invoice must contain at least one line item.");
      return;
    }
    setItems(items.filter(item => item.id !== id));
  };

  // Financial Calculations
  const calculateTotals = () => {
    let totalHt = 0;

    items.forEach(item => {
      const rowHt = (item.quantity || 0) * (item.unitPrice || 0);
      totalHt += rowHt;
    });

    const totalTva = totalHt * (globalTvaRate / 100);
    const totalTtc = totalHt + totalTva;
    const timbreAmount = timbreEnabled ? totalTtc * 0.01 : 0;
    const totalFinal = totalTtc + timbreAmount;

    return {
      totalHt,
      totalTva,
      totalTtc,
      timbreAmount,
      totalFinal
    };
  };

  const totals = calculateTotals();

  // Helper to save a product to the persistent items registry database
  const handleSaveItemToRegistry = async (desc: string, price: number) => {
    if (!desc.trim()) {
      showNotification("error", "Item description cannot be empty.");
      return;
    }
    if (price < 0) {
      showNotification("error", "Unit price must be a valid non-negative number.");
      return;
    }

    const alreadyExists = savedProducts.some(
      (p) => p.description.trim().toLowerCase() === desc.trim().toLowerCase()
    );

    if (alreadyExists) {
      showNotification("error", `"${desc}" is already saved in your registry.`);
      return;
    }

    try {
      const newlyAdded = await api.createProduct({ description: desc.trim(), unit_price: price });
      setSavedProducts([newlyAdded, ...savedProducts]);
      showNotification("success", `"${desc}" successfully saved to Items Registry.`);
    } catch (err) {
      showNotification("error", "Network error while saving item to registry.");
    }
  };

  // Direct save of invoice helper (POST or PUT)
  const saveInvoiceDirect = async (payload: Invoice, existingId?: number) => {
    try {
      if (existingId !== undefined) {
        await api.updateInvoice(existingId, payload);
        showNotification("success", "Invoice successfully updated.");
      } else {
        await api.createInvoice(payload);
        showNotification("success", "Invoice successfully saved to database.");
      }
      fetchInvoicesOnly();
    } catch (err) {
      showNotification("error", "Network error while saving invoice.");
    }
  };

  // Save invoice in backend
  const handleSaveInvoice = async () => {
    if (!selectedCompanyId) {
      showNotification("error", "Please select or create an issuing company first.");
      return;
    }
    if (!invoiceNumber.trim()) {
      showNotification("error", "Invoice number is required.");
      return;
    }
    if (!invoiceDate) {
      showNotification("error", "Invoice date is required.");
      return;
    }

    const finalClientId = selectedClientId && selectedClientId !== "none" ? Number(selectedClientId) : null;

    // Save items with the global TVA rate applied to all rows
    const payload: Invoice = {
      company_id: Number(selectedCompanyId),
      client_id: finalClientId,
      invoice_number: invoiceNumber,
      date: invoiceDate,
      items: items.map(item => ({ ...item, tvaRate: globalTvaRate })),
      total_ht: totals.totalHt,
      total_tva: totals.totalTva,
      total_ttc: totals.totalTtc,
      timbre_enabled: timbreEnabled,
      timbre_amount: totals.timbreAmount,
      total_final: totals.totalFinal,
      invoice_lang: invoiceLang
    };

    // Check if duplicate invoice exists
    const existing = savedInvoices.find(
      inv => inv.invoice_number.trim().toLowerCase() === invoiceNumber.trim().toLowerCase()
    );

    if (existing && existing.id) {
      // Show confirmation dialog state instead of saving immediately
      setDuplicateInvoicePrompt({
        existingInvoiceId: existing.id,
        payload
      });
      return;
    }

    // No duplicate found, proceed to save direct
    await saveInvoiceDirect(payload);
  };

  // Print function
  const handlePrint = () => {
    if (!selectedCompanyId) {
      showNotification("error", "Please ensure an issuing company is fully configured before printing.");
      return;
    }
    window.print();
  };

  // Helper to trigger PDF export via pdfmake
  const handleDownloadPdf = async () => {
    if (!selectedCompanyId) {
      showNotification("error", "Please ensure an issuing company is fully configured before downloading the PDF.");
      return;
    }

    const activeCompany = companies.find((c) => c.id === selectedCompanyId) || null;
    const activeClient = clients.find((c) => c.id === selectedClientId) || null;

    const invoiceTotals = calculateTotals();

    const labels: Record<string, string> = {
      docTitle: t("docTitle"),
      num: t("invoiceNumber"),
      date: t("invoiceDate"),
      from: t("issuer"),
      to: t("recipient"),
      nif: t("nif"),
      nis: t("nis"),
      rc: t("rc"),
      ai: t("ai"),
      cf: t("cf"),
      desc: t("description"),
      qty: t("quantity"),
      up: t("unitPrice"),
      totalHt: t("totalHt"),
      totalTva: t("totalTva"),
      totalTtc: t("totalTtc"),
      timbre: t("timbre"),
      final: t("totalFinal"),
      dzd: t("dzd") || "DA",
      rib: t("rib"),
      signatureClient: t("signatureClient"),
      signatureIssuer: t("signatureIssuer"),
      paymentMethod: invoiceLang === "fr" ? "Mode de paiement :" : invoiceLang === "en" ? "Payment method:" : "طريقة الدفع:",
      cash: invoiceLang === "fr" ? "Espèces" : invoiceLang === "en" ? "Cash" : "نقداً",
      credit: invoiceLang === "fr" ? "Crédit" : invoiceLang === "en" ? "Credit" : "ائتمان",
      cheque: invoiceLang === "fr" ? "Chèque" : invoiceLang === "en" ? "Cheque" : "شيك",
      debt: invoiceLang === "fr" ? "Dette" : invoiceLang === "en" ? "Debt" : "دين",
    };

    setIsDownloadingPdf(true);

    try {
      const amountText = amountToLetters(invoiceTotals.totalFinal, invoiceLang as "fr" | "ar" | "en");
      const qrText = [
        `Emetteur: ${activeCompany?.name || ""}`,
        activeClient ? `Client: ${activeClient.name}` : "",
        `Date: ${invoiceDate}`,
        `Facture: ${invoiceNumber}`,
        `Montant: ${invoiceTotals.totalFinal.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DA`
      ].filter(Boolean).join("\n");

      await generateAndDownloadPdf({
        invoiceNumber,
        invoiceDate,
        invoiceLang: invoiceLang as "fr" | "ar" | "en",
        company: activeCompany,
        client: activeClient,
        items,
        totals: invoiceTotals,
        globalTvaRate,
        timbreEnabled,
        amountInLetters: amountText,
        qrText,
        hideQrCode,
        hideClientSignature,
        hideIssuerSignature,
        labels,
        paymentMethod,
      });
      showNotification("success", "PDF downloaded successfully!");
    } catch (err) {
      console.error("PDF generation error:", err);
      showNotification("error", "Failed to generate PDF. You can still use the standard Print button to save as PDF.");
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  // Batch import parser structures & helpers
  interface ParsedBatchItem {
    description: string;
    quantity: number;
    unitPrice: number;
    isValid: boolean;
    error?: string;
  }

  const getParsedBatchItems = (): ParsedBatchItem[] => {
    if (!batchInputText.trim()) return [];
    const lines = batchInputText.split(/\r?\n/);
    const parsed: ParsedBatchItem[] = [];

    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed) return;

      let parts: string[] = [];
      if (trimmed.includes("\t")) {
        parts = trimmed.split("\t");
      } else if (trimmed.includes(";")) {
        parts = trimmed.split(";");
      } else {
        parts = trimmed.split(",");
      }

      parts = parts.map(p => p.trim());
      if (parts.length === 0) return;

      let description = parts[0];
      let quantity = 1;
      let unitPrice = 0;

      if (parts.length >= 3) {
        quantity = parseInt(parts[1].replace(/\s/g, "")) || 1;
        unitPrice = parseFloat(parts[2].replace(/\s/g, "").replace(/,/g, ".")) || 0;
      } else if (parts.length === 2) {
        unitPrice = parseFloat(parts[1].replace(/\s/g, "").replace(/,/g, ".")) || 0;
      }

      const isValid = !!description && !isNaN(unitPrice) && unitPrice >= 0 && !isNaN(quantity) && quantity > 0;

      parsed.push({
        description: description || "Unnamed Row",
        quantity: isNaN(quantity) || quantity <= 0 ? 1 : quantity,
        unitPrice: isNaN(unitPrice) || unitPrice < 0 ? 0 : unitPrice,
        isValid,
        error: !description ? "Description is required" : (isNaN(unitPrice) || unitPrice < 0 ? "Invalid Unit Price" : undefined)
      });
    });

    return parsed;
  };

  const handleExecuteBatchImport = () => {
    const parsed = getParsedBatchItems();
    const validItems = parsed.filter(p => p.isValid);

    if (validItems.length === 0) {
      showNotification("error", "No valid items found to import. Please check your data format.");
      return;
    }

    const newInvoiceItems: InvoiceItem[] = validItems.map((v, index) => ({
      id: `batch-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 4)}`,
      description: v.description,
      quantity: v.quantity,
      unitPrice: v.unitPrice,
      tvaRate: globalTvaRate
    }));

    if (batchImportMode === "replace") {
      setItems(newInvoiceItems);
    } else {
      setItems((prev) => [...prev, ...newInvoiceItems]);
    }

    showNotification("success", `Successfully imported ${validItems.length} items!`);
    setIsBatchImportOpen(false);
    setBatchInputText("");
  };

  // Drag & drop handlers for Batch Import
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleFileSelected(files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileSelected(files[0]);
    }
  };

  const handleFileSelected = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text) {
        setBatchInputText(text);
        showNotification("success", `Loaded file: ${file.name}`);
      }
    };
    reader.onerror = () => {
      showNotification("error", "Failed to read CSV/TXT file.");
    };
    reader.readAsText(file);
  };

  const handleDownloadExample = () => {
    const csvContent = "\uFEFFDescription,Quantity,UnitPrice\n" + 
      "Dell Latitude Laptop,2,125000\n" + 
      "Office Desk Chair,5,18500\n" + 
      "Logitech Wireless Mouse,10,4500\n" +
      "Professional Services,1,150000";
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "example_invoice_items.csv");
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Helper to load saved invoice for preview or reprint
  const handleLoadSavedInvoice = (inv: Invoice) => {
    if (inv.company_id) setSelectedCompanyId(inv.company_id.toString());
    if (inv.client_id) {
      setSelectedClientId(inv.client_id.toString());
    } else {
      setSelectedClientId("none");
    }
    setInvoiceNumber(inv.invoice_number);
    setInvoiceDate(inv.date);
    setInvoiceLang(inv.invoice_lang);
    setTimbreEnabled(inv.timbre_enabled);
    setItems(inv.items);
    
    // Reset individual signature hidden overrides
    setHideClientSignature(false);
    setHideIssuerSignature(false);
    setHideDateValue(false);
    setHideQrCode(false);
    
    // Auto-detect loaded global TVA rate based on its items, default to 19 if none is found
    const detectedTva = inv.items && inv.items.length > 0 ? inv.items[0].tvaRate : 19;
    setGlobalTvaRate(detectedTva);

    showNotification("success", `Loaded Invoice ${inv.invoice_number} successfully.`);
  };

  // Delete recorded invoice
  const handleDeleteInvoice = async (id: number) => {
    try {
      await api.deleteInvoice(id);
      showNotification("success", "Invoice record deleted successfully.");
      fetchInvoicesOnly();
    } catch (err) {
      showNotification("error", "Network error.");
    }
  };

  // Find active profiles for preview
  const activeCompany = companies.find(c => c.id.toString() === selectedCompanyId);
  const activeClient = clients.find(c => c.id.toString() === selectedClientId);

  // Generate QR code dynamically when invoice data changes
  useEffect(() => {
    const companyName = activeCompany?.name || "";
    const clientName = activeClient?.name || "";
    const dateVal = invoiceDate || "";
    const numVal = invoiceNumber || "";
    const amountVal = `${totals.totalFinal.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DZD`;

    const qrText = [
      `Emetteur: ${companyName}`,
      clientName ? `Client: ${clientName}` : "",
      `Date: ${dateVal}`,
      `Facture: ${numVal}`,
      `Montant: ${amountVal}`
    ].filter(Boolean).join("\n");

    QRCode.toDataURL(qrText, {
      width: 120,
      margin: 1,
      color: {
        dark: "#0f172a", // slate-900
        light: "#ffffff"
      }
    })
      .then((url) => {
        setQrCodeUrl(url);
      })
      .catch((err) => {
        console.error("Error generating QR code:", err);
      });
  }, [activeCompany?.name, activeClient?.name, invoiceDate, invoiceNumber, totals.totalFinal]);

  // Document language dictionary
  const docLabels: Record<string, Record<string, string>> = {
    fr: {
      docTitle: "FACTURE",
      num: "Facture N° :",
      date: "Date :",
      from: "Émetteur :",
      to: "Client :",
      desc: "Désignation / Prestation",
      qty: "Qté",
      up: "P.U. (DA)",
      tva: "TVA",
      totalHt: "Total HT :",
      totalTva: "Total TVA :",
      totalTtc: "Total TTC :",
      timbre: "Droit de Timbre (1%) :",
      final: "NET À PAYER :",
      nif: "NIF :",
      nis: "NIS :",
      rc: "RC :",
      ai: "AI :",
      cf: "CF :",
      rib: "RIB / Banques :",
      dzd: "DA",
      empty: "Aucun",
      signatureClient: "Signature & Cachet Client",
      signatureIssuer: "Signature & Cachet Émetteur",
      paymentMethod: "Mode de paiement :",
      cash: "Espèces",
      credit: "Crédit",
      cheque: "Chèque",
      debt: "Dette"
    },
    en: {
      docTitle: "INVOICE",
      num: "Invoice N°:",
      date: "Date:",
      from: "From (Issuer):",
      to: "To (Client):",
      desc: "Item Description / Service",
      qty: "Qty",
      up: "U.P. (DZD)",
      tva: "VAT",
      totalHt: "Total Ex-VAT:",
      totalTva: "Total VAT:",
      totalTtc: "Total Incl-VAT:",
      timbre: "Stamp Duty (1%):",
      final: "NET TO PAY:",
      nif: "NIF:",
      nis: "NIS:",
      rc: "RC:",
      ai: "AI:",
      cf: "CF:",
      rib: "RIB / Bank Details:",
      dzd: "DZD",
      empty: "None",
      signatureClient: "Client Signature & Stamp",
      signatureIssuer: "Issuer Signature & Stamp",
      paymentMethod: "Payment method:",
      cash: "Cash",
      credit: "Credit",
      cheque: "Cheque",
      debt: "Debt"
    },
    ar: {
      docTitle: "فاتورة",
      num: "فاتورة رقم:",
      date: "تاريخ الفاتورة:",
      from: "من (الشركة المصدرة):",
      to: "إلى (الزبون المستلم):",
      desc: "البيان / تفصيل الخدمات",
      qty: "الكمية",
      up: "سعر الوحدة (دج)",
      tva: "TVA",
      totalHt: "إجمالي خارج الرسوم (HT):",
      totalTva: "مجموع الرسوم (TVA):",
      totalTtc: "الإجمالي شامل الرسوم (TTC):",
      timbre: "حق الدمغة الجبائية (1%):",
      final: "المبلغ الصافي للدفع:",
      nif: "الرقم الجبائي (NIF):",
      nis: "الرقم الإحصائي (NIS):",
      rc: "السجل التجاري (RC):",
      ai: "رقم المادة (AI):",
      cf: "ملف المساهمة (CF):",
      rib: "رقم الحساب الجاري (RIB):",
      dzd: "دج",
      empty: "لا يوجد",
      signatureClient: "توقيع وخاتم الزبون",
      signatureIssuer: "توقيع وخاتم المصدر",
      paymentMethod: "طريقة الدفع:",
      cash: "نقداً",
      credit: "ائتمان",
      cheque: "شيك",
      debt: "دين"
    }
  };

  const labels = docLabels[invoiceLang] || docLabels.fr;
  const isRtl = invoiceLang === "ar";

  return (
    <div className="space-y-8">
      {/* Page Title & Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t("createInvoiceTitle")}</h1>
          <p className="text-sm text-slate-500 mt-1">{t("createInvoiceDesc")}</p>
        </div>
      </div>

      {/* Toast notifications */}
      {notification && (
        <div
          id="invoice-notification-toast"
          className={`flex items-center gap-3 p-4 rounded-xl border shadow-sm transition-all duration-300 print:hidden ${
            notification.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {notification.type === "success" ? <CheckCircle size={18} /> : <ShieldAlert size={18} />}
          <span className="text-sm font-medium">{notification.message}</span>
        </div>
      )}

      {/* Grid containing Settings Form & Document Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: Input Form Controls */}
        <div className="lg:col-span-5 space-y-6 print:hidden">
          
          {/* Section 1: Companies & Clients */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
            <h3 className="font-semibold text-slate-900 text-sm border-b border-slate-100 pb-2">
              1. {t("selectCompany")} & {t("selectClient")}
            </h3>
            
            {/* Company Select */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                {t("selectCompany")}
              </label>
              <select
                value={selectedCompanyId}
                onChange={(e) => setSelectedCompanyId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
              >
                {companies.length === 0 ? (
                  <option value="">No companies available. Create one first!</option>
                ) : (
                  companies.map(comp => (
                    <option key={comp.id} value={comp.id}>{comp.name}</option>
                  ))
                )}
              </select>
            </div>

            {/* Client Select */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                {t("selectClient")}
              </label>
              <select
                value={selectedClientId}
                onChange={(e) => setSelectedClientId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
              >
                <option value="none">-- {t("noClientOption")} --</option>
                {clients.map(cli => (
                  <option key={cli.id} value={cli.id}>{cli.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Section 2: Invoice Metadata */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
            <h3 className="font-semibold text-slate-900 text-sm border-b border-slate-100 pb-2">
              2. {t("invoiceDetails")}
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                  {t("invoiceNumber")}
                </label>
                <input
                  type="text"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                  {t("invoiceDate")}
                </label>
                <input
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                />
              </div>
            </div>

            {/* Separate Invoice language selection */}
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <Languages size={15} className="text-slate-400" />
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  {t("invoiceLanguage")}
                </label>
              </div>
              <select
                value={invoiceLang}
                onChange={(e) => setInvoiceLang(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
              >
                <option value="fr">Français (French)</option>
                <option value="ar">العربية (Arabic - RTL Layout)</option>
                <option value="en">English (English)</option>
              </select>
              <p className="text-[10px] text-slate-400 mt-1">{t("invoiceLanguageDesc")}</p>
            </div>
          </div>

          {/* Section 3: Line Items builder */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-semibold text-slate-900 text-sm">
                3. {t("itemsTable")}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsBatchImportOpen(true)}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-800 flex items-center gap-1.5 cursor-pointer bg-slate-50 hover:bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md transition-all"
                  title={t("batchImportTitle")}
                >
                  <FileSpreadsheet size={12} className="text-slate-500" />
                  {t("batchImport")}
                </button>
                <button
                  type="button"
                  onClick={handleAddItemRow}
                  className="text-xs font-semibold text-primary hover:text-primary-dark flex items-center gap-1 cursor-pointer bg-primary-light hover:bg-primary-light border border-primary-light px-2.5 py-1 rounded-md transition-colors"
                >
                  <Plus size={12} />
                  {t("addItemRow")}
                </button>
              </div>
            </div>

            <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
              {[...items].reverse().map((item) => {
                const chronologicalIndex = items.findIndex(it => it.id === item.id);
                return (
                  <div key={item.id} className="border border-slate-100 rounded-lg p-3 space-y-2.5 bg-slate-50/60 relative">
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteItemRow(item.id)}
                        className="absolute top-2 right-2 text-slate-400 hover:text-rose-500 rounded p-1 hover:bg-slate-100 transition-colors cursor-pointer"
                        title="Remove Row"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                    
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100/50 pb-2 mb-1">
                      <span className="text-[10px] font-semibold text-slate-400 block">
                        Item #{chronologicalIndex + 1}
                      </span>

                      {/* Quick Select from Saved Items Registry */}
                      {savedProducts.length > 0 && (
                        <div className="w-full sm:w-48">
                          <select
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val) {
                                const selectedProd = savedProducts.find(p => p.id.toString() === val);
                                if (selectedProd) {
                                  handleUpdateItemFields(item.id, {
                                    description: selectedProd.description,
                                    unitPrice: selectedProd.unit_price
                                  });
                                }
                              }
                              // Reset select value to allow choosing same item or re-selecting
                              e.target.value = "";
                            }}
                            className="w-full px-2 py-1 border border-primary-light rounded text-[10px] bg-primary-light/30 text-primary font-medium focus:outline-none"
                            defaultValue=""
                          >
                            <option value="">-- {t("selectSavedItem")} --</option>
                            {savedProducts.map(p => (
                              <option key={p.id} value={p.id}>
                                {p.description} ({p.unit_price.toLocaleString("fr-FR")} DA)
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    <div>
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => handleUpdateItem(item.id, "description", e.target.value)}
                        placeholder={t("description")}
                        className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-xs bg-white focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                      {item.description && item.unitPrice > 0 && (
                        <button
                          type="button"
                          onClick={() => handleSaveItemToRegistry(item.description, item.unitPrice)}
                          className="inline-flex items-center gap-1 text-[10px] text-primary hover:text-primary-dark font-semibold cursor-pointer transition-colors mt-1.5 bg-primary-light hover:bg-primary-light border border-primary-light/50 px-1.5 py-0.5 rounded-md"
                          title={t("saveToRegistry")}
                        >
                          <Save size={10} />
                          {t("saveToRegistry")}
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-medium text-slate-500 mb-0.5">{t("quantity")}</label>
                        <input
                          type="number"
                          min="1"
                          value={item.quantity || ""}
                          onChange={(e) => handleUpdateItem(item.id, "quantity", parseInt(e.target.value) || 0)}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded text-xs bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-medium text-slate-500 mb-0.5">{t("unitPrice")}</label>
                        <input
                          type="number"
                          min="0"
                          value={item.unitPrice || ""}
                          onChange={(e) => handleUpdateItem(item.id, "unitPrice", parseFloat(e.target.value) || 0)}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded text-xs bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 4: Timbre Fiscal Toggle & Database Action Buttons */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 block">{t("globalTvaRate")}</label>
              <select
                value={globalTvaRate}
                onChange={(e) => setGlobalTvaRate(parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
              >
                <option value="0">0% (Exonéré)</option>
                <option value="9">9% (Taux Réduit)</option>
                <option value="19">19% (Taux Normal - Standard)</option>
              </select>
            </div>

            <div className="flex items-start justify-between gap-4 pt-2 border-t border-slate-100">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <label className="text-sm font-semibold text-slate-900 cursor-pointer">
                    {t("timbreFiscal")}
                  </label>
                  <input
                    type="checkbox"
                    checked={timbreEnabled}
                    onChange={(e) => setTimbreEnabled(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary cursor-pointer"
                  />
                </div>
                <p className="text-xs text-slate-400 leading-normal">
                  {t("timbreDesc")}
                </p>
              </div>
            </div>

            <div className="space-y-1 border-t border-slate-100 pt-2">
              <label className="text-xs font-semibold text-slate-700 block">{labels.paymentMethod}</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as "cash" | "credit" | "cheque" | "debt")}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
              >
                <option value="cash">{labels.cash}</option>
                <option value="credit">{labels.credit}</option>
                <option value="cheque">{labels.cheque}</option>
                <option value="debt">{labels.debt}</option>
              </select>
            </div>

            <div className="border-t border-slate-100 pt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={handleSaveInvoice}
                className="w-full inline-flex items-center justify-center gap-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold py-2.5 px-3 rounded-lg border border-slate-200 shadow-sm transition-colors cursor-pointer"
              >
                <Save size={14} className="text-slate-400" />
                {t("saveInvoice")}
              </button>
              
              <button
                type="button"
                onClick={handlePrint}
                className="w-full inline-flex items-center justify-center gap-1.5 bg-primary hover:bg-primary-dark text-white text-xs font-semibold py-2.5 px-3 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                <Printer size={14} />
                {t("printPdf")}
              </button>

              {/* <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isDownloadingPdf}
                className="w-full inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-2.5 px-3 rounded-lg shadow-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isDownloadingPdf ? (
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Download size={14} />
                )}
                {isDownloadingPdf ? "Exporting..." : "Download PDF"}
              </button> */}
            </div>
          </div>

        </div>


        {/* RIGHT COLUMN: Real-time A4 Paper Preview & Saved History */}
        <div className="lg:col-span-7 space-y-8">
          
          {/* A4 Paper Document Preview Container */}
          <div className="border-b border-slate-200 pb-2 flex items-center justify-between print:hidden">
            <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
              <FileText size={16} className="text-slate-400" />
              {t("viewLivePreview")}
            </h3>
            <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded font-mono">
              A4 Format: 210 x 297 mm
            </span>
          </div>

          <div className="bg-slate-100 p-4 sm:p-8 rounded-2xl border border-slate-200 shadow-inner overflow-x-auto print:bg-transparent print:p-0 print:border-none print:shadow-none print:overflow-visible">
            {/* The actual element used for window.print() */}
            <div
              id="printable-invoice-document"
              className={`invoice-preview-container shadow-2xl transition-all ${isRtl ? "font-cairo" : "font-sans"}`}
              dir={isRtl ? "rtl" : "ltr"}
            >
              {/* Document Header Section */}
              <div className="flex justify-between items-start gap-4 border-b-2 border-slate-800 pb-3 mb-4 relative after:absolute after:-bottom-[3px] after:left-0 after:w-16 after:h-[3px] after:bg-accent after:rounded-full">
                <div>
                  <h1 className="text-[26px] font-black tracking-wider text-slate-900 uppercase">
                    {labels.docTitle}
                  </h1>
                  <div className="mt-1.5 text-sm space-y-1 text-slate-600 font-mono">
                    <p>
                      <strong>{labels.num}</strong> <span className="text-slate-900 font-bold">{invoiceNumber || "FACT-YYYYMMDD-###"}</span>
                    </p>
                    <p className="group relative flex items-center gap-1.5 select-none">
                      <strong>{labels.date}</strong>{" "}
                      {!hideDateValue ? (
                        <span className="inline-flex items-center gap-1 text-slate-900">
                          {invoiceDate || "YYYY-MM-DD"}
                          <button
                            type="button"
                            onClick={() => setHideDateValue(true)}
                            className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded print:hidden cursor-pointer inline-flex items-center justify-center"
                            title="Hide date value"
                          >
                            <X size={11} />
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setHideDateValue(false)}
                          className="print:hidden px-1.5 py-0.5 border border-dashed border-slate-200 hover:border-primary-light hover:bg-primary-light/30 text-slate-400 hover:text-primary rounded text-[9px] font-semibold inline-flex items-center gap-0.5 cursor-pointer transition-all"
                          title="Restore Date"
                        >
                          <Plus size={9} /> Show Date
                        </button>
                      )}
                    </p>
                  </div>
                </div>

                <div className={`${isRtl ? "text-left" : "text-right"}`}>
                  <h2 className="text-lg font-bold text-slate-900">{activeCompany?.name || "[Emetteur]"}</h2>
                  <p className="text-[13px] text-slate-500 max-w-xs mt-0.5 leading-normal">
                    {activeCompany?.address || "[Adresse de l'Emetteur]"}
                  </p>
                </div>
              </div>

              {/* Company & Client legal blocks */}
              <div className={`grid ${activeClient ? "grid-cols-2" : "grid-cols-1"} gap-4 mb-4 text-sm leading-normal`}>
                {/* Issuer details */}
                <div className="border border-slate-100 rounded-lg p-3.5 bg-slate-50">
                  <h4 className="font-bold text-slate-900 border-b border-slate-200 pb-1 mb-1.5">
                    {labels.from}
                  </h4>
                  <div className="space-y-0.5">
                    <p className="font-semibold text-slate-800">{activeCompany?.name || "[Nom de l'entreprise]"}</p>
                    {activeCompany?.address && <p className="text-slate-500 text-[13px]">{activeCompany.address}</p>}
                    
                    <div className="pt-1.5 font-mono space-y-0.5 text-[12px] text-slate-600">
                      {activeCompany?.nif && (
                        <p><strong>{labels.nif}</strong> {activeCompany.nif}</p>
                      )}
                      {activeCompany?.nis && (
                        <p><strong>{labels.nis}</strong> {activeCompany.nis}</p>
                      )}
                      {activeCompany?.rc && (
                        <p><strong>{labels.rc}</strong> {activeCompany.rc}</p>
                      )}
                      {activeCompany?.ai && (
                        <p><strong>{labels.ai}</strong> {activeCompany.ai}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Client details */}
                {activeClient && (
                  <div className="border border-slate-100 rounded-lg p-3.5 bg-slate-50">
                    <h4 className="font-bold text-slate-900 border-b border-slate-200 pb-1 mb-1.5">
                      {labels.to}
                    </h4>
                    <div className="space-y-0.5">
                      <p className="font-semibold text-slate-800">{activeClient.name}</p>
                      {activeClient.address && <p className="text-slate-500 text-[13px]">{activeClient.address}</p>}
                      
                      <div className="pt-1.5 font-mono space-y-0.5 text-[12px] text-slate-600">
                        {activeClient.nif && (
                          <p><strong>{labels.nif}</strong> {activeClient.nif}</p>
                        )}
                        {activeClient.rc && (
                          <p><strong>{labels.rc}</strong> {activeClient.rc}</p>
                        )}
                        {activeClient.cf && (
                          <p><strong>{labels.cf}</strong> {activeClient.cf}</p>
                        )}
                        {activeClient.ai && (
                          <p><strong>{labels.ai}</strong> {activeClient.ai}</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Items Table */}
              <div className="mb-4">
                <table className="w-full text-left border-collapse text-sm" dir={isRtl ? "rtl" : "ltr"}>
                  <thead>
                    <tr className="border-b-2 border-slate-800 bg-slate-100 text-slate-700 font-bold uppercase tracking-wider">
                      <th className={`py-1.5 px-3 ${isRtl ? "text-right" : "text-left"}`}>{labels.desc}</th>
                      <th className={`py-1.5 px-2 text-center`}>{labels.qty}</th>
                      <th className={`py-1.5 px-3 ${isRtl ? "text-left" : "text-right"}`}>{labels.up}</th>
                      <th className={`py-1.5 px-3 ${isRtl ? "text-left" : "text-right"}`}>{labels.totalHt}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, idx) => {
                      const amountHt = (item.quantity || 0) * (item.unitPrice || 0);
                      return (
                        <tr key={item.id} className="border-b border-slate-100 text-slate-800">
                          <td className={`py-1.5 px-3 ${isRtl ? "text-right font-medium" : "text-left font-medium"}`}>
                            {item.description || "—"}
                          </td>
                          <td className="py-1.5 px-2 text-center font-mono">{item.quantity}</td>
                          <td className={`py-1.5 px-3 font-mono ${isRtl ? "text-left" : "text-right"}`}>
                            {(item.unitPrice || 0).toLocaleString("fr-FR", { minimumFractionDigits: 2 })}
                          </td>
                          <td className={`py-1.5 px-3 font-mono ${isRtl ? "text-left" : "text-right"} font-medium text-slate-900`}>
                            {amountHt.toLocaleString("fr-FR", { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Financial calculations panel */}
              <div className="grid grid-cols-12 gap-4 mt-4 pt-2 border-t border-slate-200">
                <div className="col-span-6 text-[12px] text-slate-500 leading-normal">
                  {/* Payment instructions / RIB */}
                  {activeCompany?.rib ? (
                    <div>
                      <p className="font-semibold text-slate-700 uppercase tracking-wider mb-0.5">{labels.rib}</p>
                      <p className="font-mono bg-slate-50 border border-slate-100 rounded px-2.5 py-1 text-[12px] text-slate-600 select-all leading-normal whitespace-pre-wrap">
                        {activeCompany.rib}
                      </p>
                    </div>
                  ) : null}
                </div>

                <div className="col-span-6 space-y-1.5 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>{labels.totalHt}</span>
                    <span className="font-mono font-medium">
                      {totals.totalHt.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} {labels.dzd}
                    </span>
                  </div>
                  
                  <div className="flex justify-between text-slate-600">
                    <span>{labels.totalTva} ({globalTvaRate}%)</span>
                    <span className="font-mono font-medium">
                      {totals.totalTva.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} {labels.dzd}
                    </span>
                  </div>

                  <div className="flex justify-between text-slate-900 font-semibold border-t border-slate-100 pt-1.5">
                    <span>{labels.totalTtc}</span>
                    <span className="font-mono">
                      {totals.totalTtc.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} {labels.dzd}
                    </span>
                  </div>

                  {timbreEnabled && (
                    <div className="flex justify-between text-slate-600">
                      <span>{labels.timbre}</span>
                      <span className="font-mono">
                        {totals.timbreAmount.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} {labels.dzd}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between text-slate-900 font-black text-base border-t-2 border-slate-800 pt-1.5 bg-slate-50 p-1.5 rounded">
                    <span>{labels.final}</span>
                    <span className="font-mono">
                      {totals.totalFinal.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} {labels.dzd}
                    </span>
                  </div>
                </div>

                {/* Algerian standard stopping invoice amount in letters */}
                <div className="col-span-12 mt-2 p-2.5 bg-slate-50 border border-[var(--color-border)] rounded-lg leading-relaxed">
                  <p className="text-[13px] font-semibold text-slate-800 italic">
                    {amountToLetters(totals.totalFinal, invoiceLang)}
                  </p>
                </div>

                {/* Payment method */}
                <div className={`col-span-12 mt-1 text-sm ${isRtl ? "text-right" : "text-left"}`}>
                  <span className="font-semibold text-slate-700">{labels.paymentMethod} </span>
                  <span className="text-slate-800">{labels[paymentMethod]}</span>
                </div>
              </div>

              {/* Stamp space / signature */}
              <div className="mt-8 grid grid-cols-2 text-center text-sm text-slate-400">
                {activeClient ? (
                  !hideClientSignature ? (
                    <div className="group relative py-2 px-1 rounded hover:bg-slate-50/50 transition-colors">
                      {/* Delete button, absolutely positioned, visible only on hover, hidden on print */}
                      <button
                        type="button"
                        onClick={() => setHideClientSignature(true)}
                        className="absolute -top-1.5 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded print:hidden cursor-pointer"
                        title="Hide client signature block"
                      >
                        <X size={12} />
                      </button>
                      <p className="uppercase tracking-wider font-semibold text-[12px] text-slate-500 mb-6">
                        {labels.signatureClient}
                      </p>
                      <div className="border-b border-dashed border-slate-200 w-32 mx-auto"></div>
                    </div>
                  ) : (
                    <div className="print:hidden py-2 px-1">
                      <button
                        type="button"
                        onClick={() => setHideClientSignature(false)}
                        className="mx-auto w-32 py-1.5 border border-dashed border-slate-200 hover:border-primary-light hover:bg-primary-light/30 text-slate-400 hover:text-primary rounded text-[9px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition-all"
                        title="Restore Client Signature"
                      >
                        <Plus size={10} /> {labels.signatureClient}
                      </button>
                    </div>
                  )
                ) : (
                  <div></div>
                )}

                {!hideIssuerSignature ? (
                  <div className="group relative py-2 px-1 rounded hover:bg-slate-50/50 transition-colors">
                    {/* Delete button, absolutely positioned, visible only on hover, hidden on print */}
                    <button
                      type="button"
                      onClick={() => setHideIssuerSignature(true)}
                      className="absolute -top-1.5 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded print:hidden cursor-pointer"
                      title="Hide issuer signature block"
                    >
                      <X size={12} />
                    </button>
                    <p className="uppercase tracking-wider font-semibold text-[12px] text-slate-500 mb-6">
                      {labels.signatureIssuer}
                    </p>
                    <div className="border-b border-dashed border-slate-200 w-32 mx-auto"></div>
                  </div>
                ) : (
                  <div className="print:hidden py-2 px-1">
                    <button
                      type="button"
                      onClick={() => setHideIssuerSignature(false)}
                      className="mx-auto w-32 py-1.5 border border-dashed border-slate-200 hover:border-primary-light hover:bg-primary-light/30 text-slate-400 hover:text-primary rounded text-[9px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition-all"
                      title="Restore Issuer Signature"
                    >
                      <Plus size={10} /> {labels.signatureIssuer}
                    </button>
                  </div>
                )}
              </div>

              {/* Bottom Row: QR Code */}
              {!hideQrCode ? (
                <div className="mt-8 flex justify-end group relative select-none">
                  {/* Delete button to hide the QR code */}
                  <button
                    type="button"
                    onClick={() => setHideQrCode(true)}
                    className="absolute top-1 right-24 opacity-0 group-hover:opacity-100 transition-opacity p-1 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded print:hidden cursor-pointer"
                    title="Hide QR Code"
                  >
                    <X size={12} />
                  </button>
                  <div className="flex flex-col items-center bg-slate-50 border border-slate-200 p-2 rounded-lg print:border-none print:bg-transparent print:p-0">
                    {qrCodeUrl ? (
                      <img
                        src={qrCodeUrl}
                        alt="Invoice QR Code"
                        className="w-24 h-24 mix-blend-multiply"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-24 h-24 bg-slate-100 animate-pulse rounded" />
                    )}
                    <span className="text-[10px] text-slate-400 mt-1 uppercase tracking-wider font-mono print:text-slate-500">
                      Invoice Security QR
                    </span>
                  </div>
                </div>
              ) : (
                <div className="print:hidden mt-8 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setHideQrCode(false)}
                    className="py-1.5 px-3 border border-dashed border-slate-200 hover:border-primary-light hover:bg-primary-light/30 text-slate-400 hover:text-primary rounded text-[9px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition-all"
                    title="Restore QR Code"
                  >
                    <Plus size={10} /> Show QR Code
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* SECTION 5: Saved Invoice Records (History) */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4 print:hidden">
            <div>
              <h3 className="font-semibold text-slate-900 text-sm">{t("historyTitle")}</h3>
              <p className="text-xs text-slate-400 mt-0.5">{t("historyDesc")}</p>
            </div>

            {savedInvoices.length === 0 ? (
              <p className="text-center text-xs text-slate-400 py-6 italic">No invoices recorded in database yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[250px] overflow-y-auto pr-1">
                {savedInvoices.map((inv) => (
                  <div key={inv.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 font-mono">{inv.invoice_number}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold ${
                          inv.invoice_lang === "ar" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-700"
                        }`}>
                          {inv.invoice_lang.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-slate-400 mt-0.5">
                        {inv.date} • {inv.client_name || "Client #" + inv.client_id}
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      {deleteInvoiceId === inv.id ? (
                        <div className="flex items-center gap-1.5 bg-rose-50 px-2 py-1 rounded border border-rose-100 animate-fade-in shrink-0">
                          <span className="text-rose-700 font-semibold text-[10px]">Delete?</span>
                          <button
                            type="button"
                            onClick={() => {
                              handleDeleteInvoice(inv.id!);
                              setDeleteInvoiceId(null);
                            }}
                            className="bg-rose-600 hover:bg-rose-700 text-white text-[9px] px-2 py-0.5 rounded font-bold cursor-pointer"
                          >
                            Yes
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteInvoiceId(null)}
                            className="bg-slate-200 hover:bg-slate-300 text-slate-700 text-[9px] px-2 py-0.5 rounded font-bold cursor-pointer"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="font-mono font-semibold text-slate-900">
                            {inv.total_final.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DA
                          </span>
                          
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleLoadSavedInvoice(inv)}
                              className="p-1.5 text-[var(--color-muted)] hover:text-primary hover:bg-[var(--color-surface)] rounded border border-[var(--color-border)] cursor-pointer"
                              title="Load & Preview"
                            >
                              <FileSpreadsheet size={13} />
                            </button>
                            <button
                              onClick={() => setDeleteInvoiceId(inv.id!)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-50 rounded cursor-pointer"
                              title={t("delete")}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>

      {duplicateInvoicePrompt && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-amber-50 text-amber-600 rounded-lg shrink-0">
                <Info size={24} />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">Invoice Already Saved</h3>
                <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                  An invoice with the number <strong className="font-mono text-slate-700">{duplicateInvoicePrompt.payload.invoice_number}</strong> has already been saved to the database.
                </p>
              </div>
            </div>

            <div className="text-xs text-slate-500 bg-slate-50 p-2.5 rounded border border-slate-100">
              Would you like to overwrite/update the existing invoice record, or save this as a separate copy?
            </div>

            <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDuplicateInvoicePrompt(null)}
                className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer text-center"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const payload = duplicateInvoicePrompt.payload;
                  setDuplicateInvoicePrompt(null);
                  await saveInvoiceDirect(payload);
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-medium cursor-pointer text-center"
              >
                Save as Copy
              </button>
              <button
                type="button"
                onClick={async () => {
                  const existingId = duplicateInvoicePrompt.existingInvoiceId;
                  const payload = duplicateInvoicePrompt.payload;
                  setDuplicateInvoicePrompt(null);
                  await saveInvoiceDirect(payload, existingId);
                }}
                className="px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-medium shadow-sm cursor-pointer text-center"
              >
                Update Existing
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Batch Import Modal */}
      {isBatchImportOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <FileSpreadsheet className="text-primary" size={18} />
                  {t("batchImportTitle")}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t("batchImportDesc")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsBatchImportOpen(false);
                  setBatchInputText("");
                }}
                className="text-slate-400 hover:text-slate-600 p-1.5 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-4">
              
              {/* File Drag and Drop Zone */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => document.getElementById("batch-file-input")?.click()}
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                  isDragOver
                    ? "border-primary bg-primary-light"
                    : "border-slate-200 hover:border-primary-light hover:bg-[var(--color-surface)]"
                }`}
              >
                <input
                  id="batch-file-input"
                  type="file"
                  accept=".csv,.txt"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <Upload className="mx-auto text-slate-400 mb-2" size={24} />
                <p className="text-xs font-semibold text-slate-700">
                  {t("dragAndDropFile")}
                </p>
                <p className="text-[10px] text-slate-400 mt-1">
                  {t("clickToBrowse")}
                </p>
              </div>

              {/* Text Area for Pasting */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">
                    {t("pasteRowsLabel")}
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleDownloadExample}
                      className="text-[10px] font-bold text-primary hover:text-primary-dark flex items-center gap-1 cursor-pointer bg-primary-light hover:bg-primary-light border border-primary-light px-2 py-0.5 rounded transition-all"
                    >
                      <Download size={10} />
                      {t("downloadExample")}
                    </button>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {t("formatHelper")}
                    </span>
                  </div>
                </div>
                <textarea
                  rows={5}
                  value={batchInputText}
                  onChange={(e) => setBatchInputText(e.target.value)}
                  placeholder={`E.g. (Tab, comma, or semicolon separated):\nItem name, 5, 1200\nProfessional Services, 1, 15000\nProduct XYZ, 10, 450`}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                />
              </div>

              {/* Dynamic Parsed Preview list */}
              {getParsedBatchItems().length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-700 flex items-center justify-between">
                    <span>{t("parsedPreview")}</span>
                    <span className="text-[10px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                      {getParsedBatchItems().filter(x => x.isValid).length} ready
                    </span>
                  </h4>
                  <div className="border border-slate-100 rounded-lg max-h-[160px] overflow-y-auto divide-y divide-slate-50 bg-slate-50/30">
                    {getParsedBatchItems().map((item, idx) => (
                      <div key={idx} className="p-2.5 flex items-center justify-between gap-4 text-xs">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-slate-800 truncate">{item.description}</p>
                          {item.error && (
                            <p className="text-[10px] text-rose-500 mt-0.5 font-medium">{item.error}</p>
                          )}
                        </div>
                        <div className="text-right shrink-0 flex items-center gap-3">
                          <div className="text-[10px] text-slate-400">
                            {item.quantity} x {item.unitPrice.toLocaleString("fr-FR")} DZD
                          </div>
                          <div className="font-semibold text-slate-700 min-w-[70px]">
                            {(item.quantity * item.unitPrice).toLocaleString("fr-FR")} DA
                          </div>
                          <div className="w-4 h-4 flex items-center justify-center">
                            {item.isValid ? (
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            ) : (
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Import Options (Mode) */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <label className="text-xs font-semibold text-slate-700 block col-span-2">
                  {t("importMode")}
                </label>
                <button
                  type="button"
                  onClick={() => setBatchImportMode("append")}
                  className={`p-3 border rounded-lg text-left cursor-pointer transition-all ${
                    batchImportMode === "append"
                      ? "border-primary bg-primary-light/20 text-primary-dark"
                      : "border-slate-200 hover:border-slate-300 bg-white text-slate-600"
                  }`}
                >
                  <p className="text-xs font-bold font-sans">{t("appendMode")}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5 font-sans">{t("appendModeDesc")}</p>
                </button>
                <button
                  type="button"
                  onClick={() => setBatchImportMode("replace")}
                  className={`p-3 border rounded-lg text-left cursor-pointer transition-all ${
                    batchImportMode === "replace"
                      ? "border-primary bg-primary-light/20 text-primary-dark"
                      : "border-slate-200 hover:border-slate-300 bg-white text-slate-600"
                  }`}
                >
                  <p className="text-xs font-bold font-sans">{t("replaceMode")}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5 font-sans">{t("replaceModeDesc")}</p>
                </button>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsBatchImportOpen(false);
                  setBatchInputText("");
                }}
                className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t("cancel")}
              </button>
              <button
                type="button"
                onClick={handleExecuteBatchImport}
                disabled={getParsedBatchItems().filter(p => p.isValid).length === 0}
                className="px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-medium shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t("importValidBtn", { count: getParsedBatchItems().filter(p => p.isValid).length })}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
