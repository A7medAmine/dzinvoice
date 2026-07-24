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
    <div className="min-h-screen bg-[var(--color-surface)] flex flex-col md:flex-row font-sans selection:bg-primary selection:text-white">
      {/* SIDEBAR (Hidden on Print automatically by print css matching '#printable-invoice-document' only) */}
      <aside className="print:hidden w-full md:w-64 bg-white text-[var(--color-muted)] flex flex-col justify-between border-r border-[var(--color-border)] shadow-sm">
        <div>
          {/* Logo / Title */}
          <div className="p-6 border-b border-[var(--color-border)] flex items-center gap-3">
            <div className="h-9 w-9 bg-primary text-white rounded-lg flex items-center justify-center font-bold shadow-sm text-sm">
              DZ
            </div>
            <div>
              <h1 className="font-bold text-primary-dark text-sm uppercase">
                {t("appName")}
              </h1>
              <p className="text-[10px] text-[var(--color-muted)] font-mono">Algerian Dinars (DZD)</p>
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
                        ? "bg-primary-light text-primary font-semibold"
                        : "text-[var(--color-muted)] hover:bg-[var(--color-surface)] hover:text-primary"
                    }`}
                  >
                    <Icon size={18} className={isActive ? "text-primary" : "text-[var(--color-muted)]"} />
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Sidebar Last Item: Interface Language Switcher */}
            <div className="pt-4 border-t border-[var(--color-border)]">
              <div className="flex items-center gap-2 px-3 mb-2">
                <Globe size={14} className="text-[var(--color-muted)]" />
                <span className="text-[10px] uppercase font-bold tracking-wider text-[var(--color-muted)]">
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
                        ? "bg-primary text-white border-primary shadow-sm"
                        : "border-[var(--color-border)] text-[var(--color-muted)] hover:bg-[var(--color-surface)] hover:text-primary"
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>

              <div className="mt-4 text-center">
                <p className="text-[9px] text-[var(--color-muted)] font-mono">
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
