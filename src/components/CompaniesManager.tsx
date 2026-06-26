import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Company } from "../types";
import { Plus, Edit2, Trash2, Building, ShieldAlert, CheckCircle, FileText } from "lucide-react";

export default function CompaniesManager() {
  const { t } = useTranslation();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Form State
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [nif, setNif] = useState("");
  const [nis, setNis] = useState("");
  const [rc, setRc] = useState("");
  const [ai, setAi] = useState("");
  const [rib, setRib] = useState("");

  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);

  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    fetchCompanies();
  }, []);

  const fetchCompanies = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/companies");
      if (res.ok) {
        const data = await res.json();
        setCompanies(data);
      }
    } catch (err) {
      showNotification("error", "Failed to load companies");
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (type: "success" | "error", message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleOpenAdd = () => {
    setEditingCompany(null);
    setName("");
    setAddress("");
    setNif("");
    setNis("");
    setRc("");
    setAi("");
    setRib("");
    setIsFormOpen(true);
  };

  const handleOpenEdit = (comp: Company) => {
    setEditingCompany(comp);
    setName(comp.name);
    setAddress(comp.address);
    setNif(comp.nif);
    setNis(comp.nis);
    setRc(comp.rc);
    setAi(comp.ai);
    setRib(comp.rib);
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showNotification("error", "Company Name is required");
      return;
    }

    const payload = { name, address, nif, nis, rc, ai, rib };

    try {
      if (editingCompany) {
        // Edit existing
        const res = await fetch(`/api/companies/${editingCompany.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          showNotification("success", t("success"));
          setIsFormOpen(false);
          fetchCompanies();
        } else {
          const err = await res.json();
          showNotification("error", err.error || "Failed to update company");
        }
      } else {
        // Add new
        const res = await fetch("/api/companies", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          showNotification("success", t("success"));
          setIsFormOpen(false);
          fetchCompanies();
        } else {
          const err = await res.json();
          showNotification("error", err.error || "Failed to create company");
        }
      }
    } catch (err) {
      showNotification("error", t("error"));
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`/api/companies/${id}`, { method: "DELETE" });
      if (res.ok) {
        showNotification("success", "Company deleted successfully");
        fetchCompanies();
      } else {
        showNotification("error", "Failed to delete company");
      }
    } catch (err) {
      showNotification("error", t("error"));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t("companiesTitle")}</h1>
          <p className="text-sm text-slate-500 mt-1">{t("companiesDesc")}</p>
        </div>
        {!isFormOpen && (
          <button
            id="add-company-btn"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2.5 rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <Plus size={16} />
            {t("addCompany")}
          </button>
        )}
      </div>

      {/* Notification Toast */}
      {notification && (
        <div
          id="toast-notification"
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
        <div id="company-form-card" className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="border-b border-slate-100 bg-slate-50 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              {editingCompany ? t("editCompany") : t("addCompany")}
            </h2>
          </div>
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="col-span-1 md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  {t("name")} *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t("companyNamePlaceholder")}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              <div className="col-span-1 md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  {t("address")}
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g., 05 Route de Dély Ibrahim, Alger"
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  {t("nif")}
                </label>
                <input
                  type="text"
                  value={nif}
                  onChange={(e) => setNif(e.target.value)}
                  placeholder="e.g., 001516091023456"
                  maxLength={20}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  {t("nis")}
                </label>
                <input
                  type="text"
                  value={nis}
                  onChange={(e) => setNis(e.target.value)}
                  placeholder="e.g., 19151609102345611000"
                  maxLength={25}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  {t("rc")}
                </label>
                <input
                  type="text"
                  value={rc}
                  onChange={(e) => setRc(e.target.value)}
                  placeholder="e.g., 16/00-1234567B15"
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  {t("ai")}
                </label>
                <input
                  type="text"
                  value={ai}
                  onChange={(e) => setAi(e.target.value)}
                  placeholder="e.g., 16012345678"
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              <div className="col-span-1 md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  {t("rib")}
                </label>
                <input
                  type="text"
                  value={rib}
                  onChange={(e) => setRib(e.target.value)}
                  placeholder="Bank Name & RIB (20-digit Algerian bank account number)"
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>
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

      {/* Grid of Company profiles */}
      {loading ? (
        <div className="flex items-center justify-center p-12 text-slate-500">
          <div className="animate-pulse flex space-x-2">
            <div className="h-2 w-2 bg-slate-400 rounded-full"></div>
            <div className="h-2 w-2 bg-slate-400 rounded-full"></div>
            <div className="h-2 w-2 bg-slate-400 rounded-full"></div>
          </div>
          <span className="ml-3 text-sm">{t("loading")}</span>
        </div>
      ) : companies.length === 0 ? (
        <div className="text-center p-12 bg-white border border-dashed border-slate-200 rounded-xl">
          <Building className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-2 text-sm font-medium text-slate-900">{t("noData")}</h3>
          <p className="mt-1 text-xs text-slate-500">Get started by creating your first company profile.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {companies.map((comp) => (
            <div
              key={comp.id}
              className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow flex flex-col justify-between relative overflow-hidden"
            >
              {deleteTargetId === comp.id && (
                <div className="absolute inset-0 bg-white/95 backdrop-blur-[1px] p-6 flex flex-col items-center justify-center text-center z-20">
                  <p className="text-sm font-semibold text-slate-800 mb-4">
                    Delete "{comp.name}"? This cannot be undone.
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
                        handleDelete(comp.id);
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
                      <Building size={20} />
                    </div>
                    <h3 className="font-semibold text-slate-900 text-base">{comp.name}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(comp)}
                      className="p-1.5 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-50 cursor-pointer"
                      title={t("edit")}
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => setDeleteTargetId(comp.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md hover:bg-slate-50 cursor-pointer"
                      title={t("delete")}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-slate-500 mb-4">{comp.address || "No address provided"}</p>

                <div className="grid grid-cols-2 gap-y-3 gap-x-4 border-t border-slate-100 pt-4 text-xs">
                  <div>
                    <span className="block text-slate-400 font-medium">{t("nif")}</span>
                    <span className="font-mono text-slate-700 font-medium">{comp.nif || "N/A"}</span>
                  </div>
                  <div>
                    <span className="block text-slate-400 font-medium">{t("nis")}</span>
                    <span className="font-mono text-slate-700 font-medium">{comp.nis || "N/A"}</span>
                  </div>
                  <div>
                    <span className="block text-slate-400 font-medium">{t("rc")}</span>
                    <span className="font-mono text-slate-700 font-medium">{comp.rc || "N/A"}</span>
                  </div>
                  <div>
                    <span className="block text-slate-400 font-medium">{t("ai")}</span>
                    <span className="font-mono text-slate-700 font-medium">{comp.ai || "N/A"}</span>
                  </div>
                </div>
              </div>

              {comp.rib && (
                <div className="mt-4 pt-3 border-t border-slate-100">
                  <span className="block text-[10px] uppercase font-semibold text-slate-400 tracking-wider mb-0.5">
                    {t("rib")}
                  </span>
                  <p className="text-xs font-mono text-slate-600 bg-slate-50 px-2 py-1 rounded border border-slate-100 overflow-x-auto whitespace-nowrap">
                    {comp.rib}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
