import i18n from "i18next";
import { initReactI18next } from "react-i18next";

const resources = {
  en: {
    translation: {
      appName: "Algerian Invoicing",
      navCreateInvoice: "Create Invoice",
      navCompanies: "Companies",
      navClients: "Clients",
      navProducts: "Saved Items",
      navHistory: "Invoice History",
      
      // General Fields
      name: "Name",
      address: "Address",
      nif: "NIF (Fiscal ID)",
      nis: "NIS (Statistical ID)",
      rc: "RC (Commercial Register)",
      ai: "AI (Article d'Imposition)",
      cf: "CF (Contribution File)",
      rib: "RIB (Bank Account Number)",
      actions: "Actions",
      save: "Save",
      cancel: "Cancel",
      delete: "Delete",
      edit: "Edit",
      add: "Add New",
      search: "Search...",
      noData: "No records found.",
      success: "Operation successful",
      error: "An error occurred",
      loading: "Loading...",

      // Companies page
      companiesTitle: "My Companies",
      companiesDesc: "Manage the companies issuing your invoices. Fill in your Algerian legal IDs.",
      addCompany: "Create Company Profile",
      editCompany: "Edit Company Profile",
      companyNamePlaceholder: "e.g., SARL Algeria Tech Solutions",

      // Clients page
      clientsTitle: "Client Registry",
      clientsDesc: "Manage saved recurring clients to select them rapidly when creating invoices.",
      addClient: "Add New Client",
      editClient: "Edit Client Details",
      clientNamePlaceholder: "e.g., Spa El-Bahi Import-Export",

      // Products / Items page
      productsTitle: "Saved Items Registry",
      productsDesc: "Manage recurring articles and professional services to load them instantly into any invoice.",
      addProduct: "Save New Item",
      editProduct: "Edit Saved Item",
      productNamePlaceholder: "e.g., Ordinateur Portable HP",
      unitPriceLabel: "Standard Unit Price (DZD)",
      saveToRegistry: "Save to Registry",
      selectSavedItem: "Load from Saved Items",
      amountInLetters: "Total Amount in Letters",
      globalTvaRate: "Global TVA Rate",

      // Create Invoice page
      createInvoiceTitle: "New Invoice Creator",
      createInvoiceDesc: "Build your invoice dynamically with live Algerian Dinar (DZD) totals, TVA, and optional Stamp Duty.",
      selectCompany: "Issuing Company",
      selectClient: "Client (Debtor)",
      noClientOption: "No client (unspecified)",
      invoiceDetails: "Invoice Specifications",
      invoiceNumber: "Invoice Number",
      invoiceDate: "Invoice Date",
      invoiceLanguage: "Document Language",
      invoiceLanguageDesc: "This is independent of the app UI language. Setting Arabic will format the PDF invoice in RTL.",
      
      // Invoice items
      itemsTable: "Invoice Line Items",
      description: "Description / Designation",
      quantity: "Qty",
      unitPrice: "Unit Price (DZD)",
      tvaRate: "TVA Rate",
      amountHt: "Amount HT",
      addItemRow: "Add Item Row",
      
      // Summary / calculations
      financialSummary: "Calculation Panel",
      timbreFiscal: "Timbre Fiscal (Stamp Duty 1%)",
      timbreDesc: "Applies 1% to TTC total for physical transactions paid in cash (max 10,000 DZD).",
      totalHt: "Total HT",
      totalTva: "Total TVA",
      totalTtc: "Total TTC (incl. TVA)",
      stampDuty: "Stamp Duty",
      netToPay: "Net to Pay (Total TTC + Stamp)",
      saveInvoice: "Save Invoice Data",
      printPdf: "Print & Export PDF",

      // Invoice preview labels (Fallback if print language differs from app UI)
      invDocTitle: "INVOICE",
      invDocNo: "Invoice N°",
      invDocDate: "Date",
      invDocFrom: "From (Issuer)",
      invDocTo: "To (Client)",
      invDocItem: "Item Description",
      invDocQty: "Qty",
      invDocPrice: "U.P. (DZD)",
      invDocTva: "TVA",
      invDocTotalHt: "Total HT",
      invDocTotalTva: "Total TVA",
      invDocTotalTtc: "Total TTC",
      invDocStamp: "Timbre",
      invDocFinal: "Net to Pay",
      invDocDzd: "DZD",
      invDocRib: "RIB",
      invDocNif: "NIF",
      invDocNis: "NIS",
      invDocRc: "RC",
      invDocAi: "AI",
      
      // Batch Import
      batchImport: "Batch Import",
      batchImportTitle: "Batch Import Items",
      batchImportDesc: "Import multiple rows of items at once via copy-paste or files.",
      downloadExample: "Download Example CSV",
      dragAndDropFile: "Drag & Drop a CSV or TXT file here",
      clickToBrowse: "Or click to browse your files (supports .csv, .txt formats)",
      pasteRowsLabel: "Paste CSV or Excel Rows:",
      formatHelper: "Format: Description, Qty, Price",
      parsedPreview: "Parsed Items Preview:",
      importMode: "Import Destination Mode:",
      appendMode: "Append to Current",
      appendModeDesc: "Keep existing items and add new ones.",
      replaceMode: "Replace Current",
      replaceModeDesc: "Wipe the current items and use these instead.",
      importValidBtn: "Import {{count}} Valid Items",

      // History section
      historyTitle: "Saved Invoices",
      historyDesc: "Browse previously compiled invoices. Print copies or clean up records.",
      viewLivePreview: "Live PDF Preview",
    }
  },
  fr: {
    translation: {
      appName: "Facturation Algérie",
      navCreateInvoice: "Créer une Facture",
      navCompanies: "Entreprises",
      navClients: "Clients",
      navProducts: "Articles",
      navHistory: "Historique",
      
      // General Fields
      name: "Nom / Raison Sociale",
      address: "Adresse",
      nif: "NIF (Identifiant Fiscal)",
      nis: "NIS (Identifiant Statistique)",
      rc: "RC (Registre du Commerce)",
      ai: "AI (Article d'Imposition)",
      cf: "CF (Fichier de Contribution)",
      rib: "RIB (Compte Bancaire)",
      actions: "Actions",
      save: "Enregistrer",
      cancel: "Annuler",
      delete: "Supprimer",
      edit: "Modifier",
      add: "Ajouter",
      search: "Rechercher...",
      noData: "Aucun enregistrement trouvé.",
      success: "Opération réussie",
      error: "Une erreur est survenue",
      loading: "Chargement...",

      // Companies page
      companiesTitle: "Mes Entreprises émettrices",
      companiesDesc: "Gérez vos profils d'entreprises émettrices de factures avec leurs identifiants légaux algériens.",
      addCompany: "Créer une Entreprise",
      editCompany: "Modifier l'Entreprise",
      companyNamePlaceholder: "Ex: SARL Algeria Tech Solutions",

      // Clients page
      clientsTitle: "Registre des Clients",
      clientsDesc: "Gérez vos clients récurrents pour les sélectionner rapidement lors de la création de factures.",
      addClient: "Ajouter un Client",
      editClient: "Modifier le Client",
      clientNamePlaceholder: "Ex: Spa El-Bahi Import-Export",

      // Products / Items page
      productsTitle: "Registre des Articles & Services",
      productsDesc: "Gérez vos articles et prestations de services récurrents pour les insérer rapidement dans vos factures.",
      addProduct: "Ajouter un Article",
      editProduct: "Modifier l'Article énuméré",
      productNamePlaceholder: "Ex: Ordinateur Portable HP ProBook",
      unitPriceLabel: "Prix Unitaire Standard (DZD)",
      saveToRegistry: "Enregistrer dans le Registre",
      selectSavedItem: "Charger un Article enregistré",
      amountInLetters: "Montant Arrêté en Lettres",
      globalTvaRate: "Taux TVA Global",

      // Create Invoice page
      createInvoiceTitle: "Création de Facture",
      createInvoiceDesc: "Générez vos factures avec calcul automatique de la TVA algérienne (0%, 9%, 19%) et du timbre fiscal.",
      selectCompany: "Entreprise Émettrice",
      selectClient: "Client Destinataire",
      noClientOption: "Aucun client (Non spécifié)",
      invoiceDetails: "Détails de la Facture",
      invoiceNumber: "Numéro de Facture",
      invoiceDate: "Date de Facture",
      invoiceLanguage: "Langue du document imprimé",
      invoiceLanguageDesc: "Indépendant de la langue de l'application. Si l'arabe est choisi, le document s'imprimera de droite à gauche.",
      
      // Invoice items
      itemsTable: "Désignations & Prestations",
      description: "Description / Désignation",
      quantity: "Qté",
      unitPrice: "Prix Unitaire (DZD)",
      tvaRate: "Taux TVA",
      amountHt: "Montant HT",
      addItemRow: "Ajouter une Ligne",
      
      // Summary / calculations
      financialSummary: "Calculs Financiers",
      timbreFiscal: "Droit de Timbre (1%)",
      timbreDesc: "Applique un droit de timbre de 1% sur le total TTC pour les paiements en espèces (max 10 000 DZD).",
      totalHt: "Total Hors Taxes (HT)",
      totalTva: "Total TVA",
      totalTtc: "Total TTC",
      stampDuty: "Droit de Timbre",
      netToPay: "Net à Payer (DZD)",
      saveInvoice: "Enregistrer la Facture",
      printPdf: "Imprimer / Exporter PDF",

      // Invoice preview labels
      invDocTitle: "FACTURE",
      invDocNo: "Facture N°",
      invDocDate: "Date",
      invDocFrom: "Émetteur",
      invDocTo: "Client",
      invDocItem: "Désignation",
      invDocQty: "Qté",
      invDocPrice: "P.U. (DZD)",
      invDocTva: "TVA",
      invDocTotalHt: "Total HT",
      invDocTotalTva: "Total TVA",
      invDocTotalTtc: "Total TTC",
      invDocStamp: "Timbre",
      invDocFinal: "Net à Payer",
      invDocDzd: "DA",
      invDocRib: "RIB",
      invDocNif: "NIF",
      invDocNis: "NIS",
      invDocRc: "RC",
      invDocAi: "AI",
      
      // Batch Import
      batchImport: "Importation par Lot",
      batchImportTitle: "Importer des Articles par Lot",
      batchImportDesc: "Importez plusieurs lignes d'articles à la fois par copier-coller ou par fichier.",
      downloadExample: "Télécharger un exemple CSV",
      dragAndDropFile: "Glissez & Déposez un fichier CSV ou TXT ici",
      clickToBrowse: "Ou cliquez pour parcourir vos fichiers (formats .csv, .txt supportés)",
      pasteRowsLabel: "Coller des lignes CSV ou Excel :",
      formatHelper: "Format : Description, Qté, Prix",
      parsedPreview: "Aperçu des éléments analysés :",
      importMode: "Mode de destination de l'importation :",
      appendMode: "Ajouter au contenu actuel",
      appendModeDesc: "Conserver les articles existants et ajouter les nouveaux.",
      replaceMode: "Remplacer le contenu actuel",
      replaceModeDesc: "Effacer les articles actuels et les remplacer par ceux-ci.",
      importValidBtn: "Importer {{count}} éléments valides",

      // History section
      historyTitle: "Factures Enregistrées",
      historyDesc: "Consultez l'historique des factures enregistrées. Vous pouvez les réimprimer ou les supprimer.",
      viewLivePreview: "Aperçu de la Facture",
    }
  },
  ar: {
    translation: {
      appName: "الفواتير الجزائرية",
      navCreateInvoice: "إنشاء فاتورة",
      navCompanies: "الشركات الإدارية",
      navClients: "الزبائن",
      navProducts: "السلع والخدمات",
      navHistory: "السجل",
      
      // General Fields
      name: "الاسم / الشركة",
      address: "العنوان",
      nif: "المعرف الجبائي (NIF)",
      nis: "الرقم الإحصائي (NIS)",
      rc: "السجل التجاري (RC)",
      ai: "رقم المادة (AI)",
      cf: "ملف المساهمة (CF)",
      rib: "الحساب البنكي (RIB)",
      actions: "العمليات",
      save: "حفظ",
      cancel: "إلغاء",
      delete: "حذف",
      edit: "تعديل",
      add: "إضافة جديد",
      search: "بحث...",
      noData: "لا توجد سجلات.",
      success: "تمت العملية بنجاح",
      error: "حدث خطأ ما",
      loading: "جاري التحميل...",

      // Companies page
      companiesTitle: "شركاتي المصدرة",
      companiesDesc: "إدارة ملفات الشركات الخاصة بك التي تصدر الفواتير ومعلوماتها القانونية الجزائرية.",
      addCompany: "إنشاء ملف شركة",
      editCompany: "تعديل ملف الشركة",
      companyNamePlaceholder: "مثال: ذ.م.م حلول تكنولوجيا الجزائر",

      // Clients page
      clientsTitle: "قائمة الزبائن",
      clientsDesc: "إدارة زبائنك الدائمين لتسهيل اختيارهم السريع عند إعداد الفواتير.",
      addClient: "إضافة زبون جديد",
      editClient: "تعديل معلومات الزبون",
      clientNamePlaceholder: "مثال: شركة الباهي للاستيراد والتصدير",

      // Products / Items page
      productsTitle: "سجل السلع والخدمات المحفوظة",
      productsDesc: "إدارة السلع والخدمات المتكررة لسهولة إدراجها السريع والآلي في أي فاتورة جديدة.",
      addProduct: "حفظ مادة جديدة",
      editProduct: "تعديل المادة المحفوظة",
      productNamePlaceholder: "مثال: حاسوب محمول HP",
      unitPriceLabel: "سعر الوحدة القياسي (دج)",
      saveToRegistry: "حفظ في السجل",
      selectSavedItem: "تحميل مادة محفوظة",
      amountInLetters: "المبلغ الإجمالي بالحروف",
      globalTvaRate: "معدل الرسم الإجمالي (TVA)",

      // Create Invoice page
      createInvoiceTitle: "منشئ الفواتير الجديد",
      createInvoiceDesc: "أنشئ فاتورتك بشكل حيوي مع حساب الرسوم والدمغة الجبائية بالدينار الجزائري.",
      selectCompany: "الشركة المصدرة",
      selectClient: "الزبون المستلم",
      noClientOption: "بدون زبون (غير محدد)",
      invoiceDetails: "تفاصيل الفاتورة",
      invoiceNumber: "رقم الفاتورة",
      invoiceDate: "تاريخ الفاتورة",
      invoiceLanguage: "لغة وثيقة الفاتورة",
      invoiceLanguageDesc: "هذا الخيار مستقل عن لغة واجهة التطبيق. اختيار اللغة العربية سيجعل تصميم الفاتورة المطبوعة بالكامل من اليمين إلى اليسار.",
      
      // Invoice items
      itemsTable: "بنود الفاتورة والخدمات",
      description: "الوصف / التعيين",
      quantity: "الكمية",
      unitPrice: "سعر الوحدة (دج)",
      tvaRate: "نسبة الرسم (TVA)",
      amountHt: "المبلغ الصافي (HT)",
      addItemRow: "إضافة بند",
      
      // Summary / calculations
      financialSummary: "لوحة الحسابات المالية",
      timbreFiscal: "حق الدمغة الجبائية (1%)",
      timbreDesc: "تطبيق رسم دمغة بنسبة 1% على المبلغ الإجمالي للمعاملات النقدية (بحد أقصى 10,000 دج).",
      totalHt: "المبلغ الإجمالي خارج الرسوم (HT)",
      totalTva: "مجموع الرسم على القيمة المضافة (TVA)",
      totalTtc: "المبلغ الإجمالي مع الرسوم (TTC)",
      stampDuty: "حق الدمغة",
      netToPay: "المبلغ الصافي للدفع (دج)",
      saveInvoice: "حفظ الفاتورة في النظام",
      printPdf: "طباعة وتصدير PDF",

      // Invoice preview labels
      invDocTitle: "فاتورة",
      invDocNo: "فاتورة رقم",
      invDocDate: "التاريخ",
      invDocFrom: "المصدر (البائع)",
      invDocTo: "المستلم (الزبون)",
      invDocItem: "البيان / التعيين",
      invDocQty: "الكمية",
      invDocPrice: "سعر الوحدة (دج)",
      invDocTva: "الرسم (TVA)",
      invDocTotalHt: "المبلغ الإجمالي HT",
      invDocTotalTva: "مجموع الرسوم TVA",
      invDocTotalTtc: "المبلغ الإجمالي TTC",
      invDocStamp: "الدمغة",
      invDocFinal: "الصافي للدفع",
      invDocDzd: "دج",
      invDocRib: "الحساب البنكي (RIB)",
      invDocNif: "الرقم الجبائي (NIF)",
      invDocNis: "الرقم الإحصائي (NIS)",
      invDocRc: "السجل التجاري (RC)",
      invDocAi: "رقم المادة (AI)",
      
      // Batch Import
      batchImport: "استيراد دفعة",
      batchImportTitle: "استيراد البنود دفعة واحدة",
      batchImportDesc: "استيراد عدة بنود في نفس الوقت عن طريق نسخ ولصق البيانات أو الملفات.",
      downloadExample: "تحميل نموذج CSV",
      dragAndDropFile: "اسحب وأفلت ملف CSV أو TXT هنا",
      clickToBrowse: "أو انقر لتصفح ملفاتك (صيغ .csv، .txt مدعومة)",
      pasteRowsLabel: "الصق أسطر CSV أو Excel:",
      formatHelper: "الصيغة: البيان، الكمية، السعر",
      parsedPreview: "معاينة العناصر التي تم تحليلها:",
      importMode: "طريقة الاستيراد:",
      appendMode: "إضافة إلى الحالي",
      appendModeDesc: "الاحتفاظ بالبنود الحالية وإضافة البنود الجديدة.",
      replaceMode: "استبدال الحالي",
      replaceModeDesc: "مسح البنود الحالية واستخدام هذه البنود بدلاً منها.",
      importValidBtn: "استيراد {{count}} بنداً صالحاً",

      // History section
      historyTitle: "الفواتير المحفوظة",
      historyDesc: "تصفح الفواتير التي تم إعدادها مسبقاً. يمكنك إعادة طباعتها أو إزالتها من السجل.",
      viewLivePreview: "معاينة الفاتورة الحية",
    }
  }
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: (typeof window !== "undefined" && localStorage.getItem("user-app-language")) || "fr", // Default app language is French as it is heavily used in Algerian administration
    fallbackLng: "fr",
    interpolation: {
      escapeValue: false
    }
  });

export default i18n;
