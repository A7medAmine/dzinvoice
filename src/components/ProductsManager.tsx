import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Product } from "../types";
import { Plus, Edit2, Trash2, Package, ShieldAlert, CheckCircle, Search, Tag, Upload, X, FileSpreadsheet, Download } from "lucide-react";

export default function ProductsManager() {
  const { t } = useTranslation();
  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);

  // Form State
  const [description, setDescription] = useState("");
  const [unitPrice, setUnitPrice] = useState<string>("");

  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);

  // Batch Import State
  const [isBatchOpen, setIsBatchOpen] = useState(false);
  const [batchText, setBatchText] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/products");
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
      }
    } catch (err) {
      showNotification("error", "Failed to load products registry");
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (type: "success" | "error", message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setDescription("");
    setUnitPrice("");
    setIsFormOpen(true);
  };

  const handleOpenEdit = (prod: Product) => {
    setEditingProduct(prod);
    setDescription(prod.description);
    setUnitPrice(prod.unit_price.toString());
    setIsFormOpen(true);
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
      if (res.ok) {
        showNotification("success", "Item removed from saved registry.");
        setProducts(products.filter((p) => p.id !== id));
      } else {
        showNotification("error", "Failed to delete item.");
      }
    } catch (err) {
      showNotification("error", "Network error.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      showNotification("error", "Description is required.");
      return;
    }
    const priceValue = parseFloat(unitPrice);
    if (isNaN(priceValue) || priceValue < 0) {
      showNotification("error", "Please enter a valid non-negative unit price.");
      return;
    }

    const payload = {
      description: description.trim(),
      unit_price: priceValue,
    };

    try {
      if (editingProduct) {
        // Update
        const res = await fetch(`/api/products/${editingProduct.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          showNotification("success", "Item updated successfully.");
          const updated = await res.json();
          setProducts(products.map((p) => (p.id === editingProduct.id ? updated : p)));
          setIsFormOpen(false);
        } else {
          showNotification("error", "Failed to update item details.");
        }
      } else {
        // Create
        const res = await fetch("/api/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          showNotification("success", "Item registered successfully.");
          const newlyAdded = await res.json();
          setProducts([newlyAdded, ...products]);
          setIsFormOpen(false);
        } else {
          showNotification("error", "Failed to save item in registry.");
        }
      }
    } catch (err) {
      showNotification("error", "Network error communicating with SQLite.");
    }
  };

  // Batch parser for Saved Items
  interface ParsedProductItem {
    description: string;
    unitPrice: number;
    isValid: boolean;
    error?: string;
  }

  const getParsedProductItems = (): ParsedProductItem[] => {
    if (!batchText.trim()) return [];
    const lines = batchText.split(/\r?\n/);
    const parsed: ParsedProductItem[] = [];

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
      let unitPrice = 0;

      if (parts.length >= 3) {
        unitPrice = parseFloat(parts[2].replace(/\s/g, "").replace(/,/g, ".")) || 0;
      } else if (parts.length === 2) {
        unitPrice = parseFloat(parts[1].replace(/\s/g, "").replace(/,/g, ".")) || 0;
      }

      const isValid = !!description && !isNaN(unitPrice) && unitPrice >= 0;

      parsed.push({
        description: description || "Unnamed Item",
        unitPrice: isNaN(unitPrice) || unitPrice < 0 ? 0 : unitPrice,
        isValid,
        error: !description ? "Description is required" : (isNaN(unitPrice) || unitPrice < 0 ? "Invalid Unit Price" : undefined)
      });
    });

    return parsed;
  };

  const handleExecuteBatchImport = async () => {
    const parsed = getParsedProductItems();
    const validItems = parsed.filter(p => p.isValid);

    if (validItems.length === 0) {
      showNotification("error", "No valid items found to import.");
      return;
    }

    setIsImporting(true);
    try {
      const payload = {
        items: validItems.map(item => ({
          description: item.description,
          unit_price: item.unitPrice
        }))
      };

      const res = await fetch("/api/products/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const updatedProducts = await res.json();
        setProducts(updatedProducts);
        showNotification("success", `Successfully imported ${validItems.length} items to saved registry!`);
        setIsBatchOpen(false);
        setBatchText("");
      } else {
        showNotification("error", "Failed to import items.");
      }
    } catch (err) {
      showNotification("error", "Network error during batch import.");
    } finally {
      setIsImporting(false);
    }
  };

  // Drag & drop handlers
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
        setBatchText(text);
        showNotification("success", `Loaded file: ${file.name}`);
      }
    };
    reader.onerror = () => {
      showNotification("error", "Failed to read CSV/TXT file.");
    };
    reader.readAsText(file);
  };

  const handleDownloadExample = () => {
    const csvContent = "\uFEFFDescription,UnitPrice\n" + 
      "Dell Latitude Laptop,125000\n" + 
      "Office Desk Chair,18500\n" + 
      "Logitech Wireless Mouse,4500\n" +
      "Professional Services,150000";
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "example_saved_products.csv");
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredProducts = products.filter((p) =>
    p.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t("productsTitle")}</h2>
          <p className="text-xs text-slate-500 mt-1">{t("productsDesc")}</p>
        </div>
        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setIsBatchOpen(true)}
            className="inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium px-4 py-2.5 rounded-lg shadow-sm transition-all cursor-pointer border border-slate-200"
          >
            <FileSpreadsheet size={16} className="text-slate-500" />
            {t("batchImport")}
          </button>
          <button
            id="add-product-btn"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2.5 rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <Plus size={16} />
            {t("addProduct")}
          </button>
        </div>
      </div>

      {/* Notifications */}
      {notification && (
        <div
          id="product-notification-toast"
          className={`flex items-center gap-3 p-4 rounded-xl border shadow-sm transition-all duration-300 ${
            notification.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {notification.type === "success" ? <CheckCircle size={18} /> : <ShieldAlert size={18} />}
          <span className="text-sm font-medium">{notification.message}</span>
        </div>
      )}

      {/* Form Card */}
      {isFormOpen && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 max-w-xl">
          <h3 className="font-semibold text-slate-900 text-sm border-b border-slate-100 pb-2 mb-4">
            {editingProduct ? t("editProduct") : t("addProduct")}
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600 block">{t("description")}</label>
              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t("productNamePlaceholder")}
                className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600 block">{t("unitPriceLabel")}</label>
              <input
                type="number"
                step="0.01"
                required
                min="0"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                placeholder="e.g., 45000.00"
                className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
              />
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t("cancel")}
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium shadow-sm cursor-pointer"
              >
                {t("save")}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search Input Bar */}
      <div className="relative max-w-md">
        <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400">
          <Search size={16} />
        </span>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t("search")}
          className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
        />
      </div>

      {/* Grid of Product cards */}
      {loading ? (
        <div className="flex items-center justify-center p-12 text-slate-500">
          <div className="animate-pulse flex space-x-2">
            <div className="h-2 w-2 bg-slate-400 rounded-full"></div>
            <div className="h-2 w-2 bg-slate-400 rounded-full"></div>
            <div className="h-2 w-2 bg-slate-400 rounded-full"></div>
          </div>
          <span className="ml-3 text-sm">{t("loading")}</span>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="text-center p-12 bg-white border border-dashed border-slate-200 rounded-xl">
          <Package className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-2 text-sm font-medium text-slate-900">{t("noData")}</h3>
          <p className="mt-1 text-xs text-slate-500">Add saved products to select them easily in invoice line items.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((prod) => (
            <div
              key={prod.id}
              className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow flex flex-col justify-between relative overflow-hidden"
            >
              {deleteTargetId === prod.id && (
                <div className="absolute inset-0 bg-white/95 backdrop-blur-[1px] p-6 flex flex-col items-center justify-center text-center z-20">
                  <p className="text-sm font-semibold text-slate-800 mb-4">
                    Delete saved item? This cannot be undone.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setDeleteTargetId(null)}
                      className="px-3.5 py-1.5 border border-slate-200 rounded text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleDelete(prod.id);
                        setDeleteTargetId(null);
                      }}
                      className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-semibold cursor-pointer"
                    >
                      Confirm Delete
                    </button>
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                      <Tag size={18} />
                    </div>
                    <h3 className="font-semibold text-slate-900 text-sm line-clamp-2">{prod.description}</h3>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      onClick={() => handleOpenEdit(prod)}
                      className="p-1.5 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-50 cursor-pointer"
                      title={t("edit")}
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={() => setDeleteTargetId(prod.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md hover:bg-slate-50 cursor-pointer"
                      title={t("delete")}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">{t("unitPrice")}</span>
                <p className="text-sm font-bold font-mono text-slate-900">
                  {prod.unit_price.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DA
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Batch Import Modal */}
      {isBatchOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <FileSpreadsheet className="text-indigo-600" size={18} />
                  {t("batchImportTitle")}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t("batchImportDesc")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsBatchOpen(false);
                  setBatchText("");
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
                onClick={() => document.getElementById("batch-product-file-input")?.click()}
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                  isDragOver
                    ? "border-indigo-500 bg-indigo-50/50"
                    : "border-slate-200 hover:border-indigo-400 hover:bg-slate-50/50"
                }`}
              >
                <input
                  id="batch-product-file-input"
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
                      className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer bg-indigo-50/50 hover:bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded transition-all"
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
                  value={batchText}
                  onChange={(e) => setBatchText(e.target.value)}
                  placeholder={`E.g. (Tab, comma, or semicolon separated):\nItem/Product name, 45000\nProfessional Consulting, 150000\nInstallation Service, 7500`}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              {/* Dynamic Parsed Preview list */}
              {getParsedProductItems().length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-700 flex items-center justify-between">
                    <span>{t("parsedPreview")}</span>
                    <span className="text-[10px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                      {getParsedProductItems().filter(x => x.isValid).length} ready
                    </span>
                  </h4>
                  <div className="border border-slate-100 rounded-lg max-h-[160px] overflow-y-auto divide-y divide-slate-50 bg-slate-50/30">
                    {getParsedProductItems().map((item, idx) => (
                      <div key={idx} className="p-2.5 flex items-center justify-between gap-4 text-xs">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-slate-800 truncate">{item.description}</p>
                          {item.error && (
                            <p className="text-[10px] text-rose-500 mt-0.5 font-medium">{item.error}</p>
                          )}
                        </div>
                        <div className="text-right shrink-0 flex items-center gap-3">
                          <div className="font-semibold text-slate-700 min-w-[70px]">
                            {item.unitPrice.toLocaleString("fr-FR")} DA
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

            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={isImporting}
                onClick={() => {
                  setIsBatchOpen(false);
                  setBatchText("");
                }}
                className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
              >
                {t("cancel")}
              </button>
              <button
                type="button"
                onClick={handleExecuteBatchImport}
                disabled={isImporting || getParsedProductItems().filter(p => p.isValid).length === 0}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-medium shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
              >
                {isImporting && (
                  <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                )}
                {isImporting ? t("loading") : t("importValidBtn", { count: getParsedProductItems().filter(p => p.isValid).length })}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
