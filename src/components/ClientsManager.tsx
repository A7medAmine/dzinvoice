import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Client } from "../types";
import { api } from "../api";
import { Plus, Edit2, Trash2, User, ShieldAlert, CheckCircle } from "lucide-react";

export default function ClientsManager() {
  const { t } = useTranslation();
  const [clients, setClients] = useState<Client[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Form State
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [nif, setNif] = useState("");
  const [rc, setRc] = useState("");
  const [rib, setRib] = useState("");
  const [cf, setCf] = useState("");
  const [ai, setAi] = useState("");

  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);

  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    try {
      setLoading(true);
      const data = await api.getClients();
      setClients(data);
    } catch (err) {
      showNotification("error", "Failed to load clients");
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (type: "success" | "error", message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleOpenAdd = () => {
    setEditingClient(null);
    setName("");
    setAddress("");
    setNif("");
    setRc("");
    setRib("");
    setCf("");
    setAi("");
    setIsFormOpen(true);
  };

  const handleOpenEdit = (cli: Client) => {
    setEditingClient(cli);
    setName(cli.name);
    setAddress(cli.address);
    setNif(cli.nif);
    setRc(cli.rc);
    setRib(cli.rib);
    setCf(cli.cf);
    setAi(cli.ai);
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showNotification("error", "Client Name is required");
      return;
    }

    const payload = { name, address, nif, rc, rib, cf, ai };

    try {
      if (editingClient) {
        await api.updateClient(editingClient.id, payload);
        showNotification("success", t("success"));
        setIsFormOpen(false);
        fetchClients();
      } else {
        await api.createClient(payload);
        showNotification("success", t("success"));
        setIsFormOpen(false);
        fetchClients();
      }
    } catch (err) {
      showNotification("error", t("error"));
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.deleteClient(id);
      showNotification("success", "Client deleted successfully");
      fetchClients();
    } catch (err) {
      showNotification("error", t("error"));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t("clientsTitle")}</h1>
          <p className="text-sm text-slate-500 mt-1">{t("clientsDesc")}</p>
        </div>
        {!isFormOpen && (
          <button
            id="add-client-btn"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2.5 rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <Plus size={16} />
            {t("addClient")}
          </button>
        )}
      </div>

      {/* Notification Toast */}
      {notification && (
        <div
          id="toast-notification-client"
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
        <div id="client-form-card" className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="border-b border-slate-100 bg-slate-50 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              {editingClient ? t("editClient") : t("addClient")}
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
                  placeholder={t("clientNamePlaceholder")}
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
                  placeholder="e.g., Cité des 1200 Logements, Bab Ezzouar, Alger"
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
                  placeholder="e.g., 000416092019876"
                  maxLength={20}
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
                  placeholder="e.g., 16/00-7654321B12"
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
                  placeholder="Bank & RIB (20-digit bank account details)"
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  CF
                </label>
                <input
                  type="text"
                  value={cf}
                  onChange={(e) => setCf(e.target.value)}
                  placeholder="N° CF"
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  N° AI
                </label>
                <input
                  type="text"
                  value={ai}
                  onChange={(e) => setAi(e.target.value)}
                  placeholder="N° Article d'Imposition"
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

      {/* Grid of Client profiles */}
      {loading ? (
        <div className="flex items-center justify-center p-12 text-slate-500">
          <div className="animate-pulse flex space-x-2">
            <div className="h-2 w-2 bg-slate-400 rounded-full"></div>
            <div className="h-2 w-2 bg-slate-400 rounded-full"></div>
            <div className="h-2 w-2 bg-slate-400 rounded-full"></div>
          </div>
          <span className="ml-3 text-sm">{t("loading")}</span>
        </div>
      ) : clients.length === 0 ? (
        <div className="text-center p-12 bg-white border border-dashed border-slate-200 rounded-xl">
          <User className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-2 text-sm font-medium text-slate-900">{t("noData")}</h3>
          <p className="mt-1 text-xs text-slate-500">Add clients to start invoicing them instantly.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {clients.map((cli) => (
            <div
              key={cli.id}
              className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow flex flex-col justify-between relative overflow-hidden"
            >
              {deleteTargetId === cli.id && (
                <div className="absolute inset-0 bg-white/95 backdrop-blur-[1px] p-6 flex flex-col items-center justify-center text-center z-20">
                  <p className="text-sm font-semibold text-slate-800 mb-4">
                    Delete client "{cli.name}"? This cannot be undone.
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
                        handleDelete(cli.id);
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
                      <User size={20} />
                    </div>
                    <h3 className="font-semibold text-slate-900 text-base">{cli.name}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(cli)}
                      className="p-1.5 text-slate-400 hover:text-slate-600 rounded-md hover:bg-slate-50 cursor-pointer"
                      title={t("edit")}
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => setDeleteTargetId(cli.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md hover:bg-slate-50 cursor-pointer"
                      title={t("delete")}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-slate-500 mb-4">{cli.address || "No address provided"}</p>

                <div className="grid grid-cols-2 gap-y-3 gap-x-4 border-t border-slate-100 pt-4 text-xs">
                  <div>
                    <span className="block text-slate-400 font-medium">{t("nif")}</span>
                    <span className="font-mono text-slate-700 font-medium">{cli.nif || "N/A"}</span>
                  </div>
                  <div>
                    <span className="block text-slate-400 font-medium">{t("rc")}</span>
                    <span className="font-mono text-slate-700 font-medium">{cli.rc || "N/A"}</span>
                  </div>
                  <div>
                    <span className="block text-slate-400 font-medium">CF</span>
                    <span className="font-mono text-slate-700 font-medium">{cli.cf || "N/A"}</span>
                  </div>
                  <div>
                    <span className="block text-slate-400 font-medium">N° AI</span>
                    <span className="font-mono text-slate-700 font-medium">{cli.ai || "N/A"}</span>
                  </div>
                </div>
              </div>

              {cli.rib && (
                <div className="mt-4 pt-3 border-t border-slate-100">
                  <span className="block text-[10px] uppercase font-semibold text-slate-400 tracking-wider mb-0.5">
                    {t("rib")}
                  </span>
                  <p className="text-xs font-mono text-slate-600 bg-slate-50 px-2 py-1 rounded border border-slate-100 overflow-x-auto whitespace-nowrap">
                    {cli.rib}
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
