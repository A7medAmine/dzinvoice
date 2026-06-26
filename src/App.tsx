import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { FileText, Building, Users, Tag, Globe, Settings, CreditCard } from "lucide-react";
import InvoiceBuilder from "./components/InvoiceBuilder";
import CompaniesManager from "./components/CompaniesManager";
import ClientsManager from "./components/ClientsManager";
import ProductsManager from "./components/ProductsManager";

type TabType = "invoice" | "companies" | "clients" | "products";

export default function App() {
  const { t, i18n } = useTranslation();
  const [activeTab, setActiveTab] = useState<TabType>("invoice");

  // Dynamically set document direction depending on App UI language (RTL for Arabic)
  useEffect(() => {
    document.documentElement.dir = i18n.language === "ar" ? "rtl" : "ltr";
  }, [i18n.language]);

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
    localStorage.setItem("user-app-language", lng);
  };

  const menuItems = [
    { id: "invoice" as TabType, label: t("navCreateInvoice"), icon: FileText },
    { id: "companies" as TabType, label: t("navCompanies"), icon: Building },
    { id: "clients" as TabType, label: t("navClients"), icon: Users },
    { id: "products" as TabType, label: t("navProducts"), icon: Tag },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row font-sans selection:bg-slate-900 selection:text-white">
      {/* SIDEBAR (Hidden on Print automatically by print css matching '#printable-invoice-document' only) */}
      <aside className="print:hidden w-full md:w-64 bg-white text-slate-700 flex flex-col justify-between border-r border-slate-200 shadow-sm">
        <div>
          {/* Logo / Title */}
          <div className="p-6 border-b border-slate-100 flex items-center gap-3">
            <div className="h-8 w-8 bg-indigo-600 text-white rounded flex items-center justify-center font-bold shadow-sm">
              DZ
            </div>
            <div>
              <h1 className="font-bold text-slate-800 text-sm tracking-wide uppercase">
                {t("appName")}
              </h1>
              <p className="text-[10px] text-slate-400 font-mono">Algerian Dinars (DZD)</p>
            </div>
          </div>

          {/* Navigation Menu */}
          <nav className="p-4 space-y-4">
            <div className="space-y-1.5">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    id={`nav-link-${item.id}`}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? "bg-indigo-50 text-indigo-700 font-semibold"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <Icon size={18} className={isActive ? "text-indigo-600" : "text-slate-400"} />
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Sidebar Last Item: Interface Language Switcher */}
            <div className="pt-4 border-t border-slate-150">
              <div className="flex items-center gap-2 px-3 mb-2">
                <Globe size={14} className="text-slate-400" />
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                  Interface Language
                </span>
              </div>
              
              <div className="grid grid-cols-3 gap-1 px-1">
                {[
                  { code: "fr", label: "FR" },
                  { code: "ar", label: "العربية" },
                  { code: "en", label: "EN" }
                ].map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => changeLanguage(lang.code)}
                    className={`py-1 px-1 rounded text-xs font-semibold border transition-all cursor-pointer ${
                      i18n.language === lang.code
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                        : "border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>

              <div className="mt-4 text-center">
                <p className="text-[9px] text-slate-400 font-mono">
                  Designed for local Desktop/Electron
                </p>
              </div>
            </div>
          </nav>
        </div>
      </aside>

      {/* MAIN WORKSPACE CONTENT */}
      <main className="flex-1 p-4 sm:p-8 md:p-10 max-w-7xl mx-auto w-full overflow-y-auto print:p-0 print:m-0 print:max-w-none">
        
        {/* Render Active View tab */}
        {activeTab === "invoice" && <InvoiceBuilder />}
        {activeTab === "companies" && <CompaniesManager />}
        {activeTab === "clients" && <ClientsManager />}
        {activeTab === "products" && <ProductsManager />}

      </main>
    </div>
  );
}
