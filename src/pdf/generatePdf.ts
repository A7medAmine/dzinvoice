import pdfMake from "pdfmake/build/pdfmake";
import pdfFonts from "pdfmake/build/vfs_fonts";
import type { Company, Client, InvoiceItem } from "../types";

pdfMake.vfs = pdfFonts;
pdfMake.fonts = {
  Roboto: {
    normal: "Roboto-Regular.ttf",
    bold: "Roboto-Medium.ttf",
    italics: "Roboto-Italic.ttf",
    bolditalics: "Roboto-MediumItalic.ttf",
  },
};

const CAIRO_REGULAR_URL =
  "https://fonts.gstatic.com/s/cairo/v31/SLXVc1nY6HkvangtZmpQdkhzfH5lkSscQyyS4J0.woff2";
const CAIRO_BOLD_URL =
  "https://fonts.gstatic.com/s/cairo/v31/SLXVc1nY6HkvangtZmpQdkhzfH5lkSscQyyS4J0.woff2";

let cairoLoaded = false;

async function fetchAsBase64(url: string): Promise<string> {
  const resp = await fetch(url);
  const blob = await resp.blob();
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(",")[1]);
    reader.readAsDataURL(blob);
  });
}

async function ensureCairoFont(): Promise<void> {
  if (cairoLoaded) return;
  try {
    const [regular, bold] = await Promise.all([
      fetchAsBase64(CAIRO_REGULAR_URL),
      fetchAsBase64(CAIRO_BOLD_URL),
    ]);
    pdfMake.vfs["Cairo-Regular.woff2"] = regular;
    pdfMake.vfs["Cairo-Bold.woff2"] = bold;
    pdfMake.fonts["Cairo"] = {
      normal: "Cairo-Regular.woff2",
      bold: "Cairo-Bold.woff2",
    };
    cairoLoaded = true;
  } catch {
    console.warn("Failed to load Cairo font, falling back to Roboto");
  }
}

export interface InvoicePdfData {
  invoiceNumber: string;
  invoiceDate: string;
  invoiceLang: "fr" | "ar" | "en";
  company: Company | null;
  client: Client | null;
  items: InvoiceItem[];
  totals: {
    totalHt: number;
    totalTva: number;
    totalTtc: number;
    timbreAmount: number;
    totalFinal: number;
  };
  globalTvaRate: number;
  timbreEnabled: boolean;
  amountInLetters: string;
  qrText?: string;
  hideQrCode?: boolean;
  hideClientSignature?: boolean;
  hideIssuerSignature?: boolean;
  labels: Record<string, string>;
}

function buildDocDefinition(data: InvoicePdfData): any {
  const isRtl = data.invoiceLang === "ar";
  const font = isRtl ? "Cairo" : "Roboto";

  const header: any[] = [];
  const content: any[] = [];

  // --- Header ---
  header.push(
    isRtl
      ? {
          columns: [
            { text: data.company?.name || "", alignment: "right", bold: true, fontSize: 14 },
            {
              stack: [
                { text: data.labels.docTitle, fontSize: 22, bold: true },
                { text: `${data.labels.num} ${data.invoiceNumber}`, fontSize: 9, color: "#475569" },
                { text: `${data.labels.date} ${data.invoiceDate}`, fontSize: 9, color: "#475569" },
              ],
              alignment: "right",
            },
          ],
          margin: [0, 0, 0, 8],
        }
      : {
          columns: [
            {
              stack: [
                { text: data.labels.docTitle, fontSize: 22, bold: true },
                { text: `${data.labels.num} ${data.invoiceNumber}`, fontSize: 9, color: "#475569" },
                { text: `${data.labels.date} ${data.invoiceDate}`, fontSize: 9, color: "#475569" },
              ],
            },
            { text: data.company?.name || "", alignment: "right", bold: true, fontSize: 14 },
          ],
          margin: [0, 0, 0, 8],
        }
  );

  // Horizontal line
  header.push({ canvas: [{ type: "line", x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 2 }], margin: [0, 0, 0, 6] });
  content.push(...header);

  // --- Company & Client ---
  const issuerBlock = (align: string) => ({
    stack: [
      { text: data.labels.from, bold: true, fontSize: 10, margin: [0, 0, 0, 4] },
      { text: data.company?.name || "", fontSize: 9, bold: true },
      data.company?.address ? { text: data.company.address, fontSize: 8, color: "#64748b", margin: [0, 2, 0, 4] } : null,
      data.company?.nif ? { text: `${data.labels.nif} ${data.company.nif}`, fontSize: 8, color: "#475569" } : null,
      data.company?.nis ? { text: `${data.labels.nis} ${data.company.nis}`, fontSize: 8, color: "#475569" } : null,
      data.company?.rc ? { text: `${data.labels.rc} ${data.company.rc}`, fontSize: 8, color: "#475569" } : null,
      data.company?.ai ? { text: `${data.labels.ai} ${data.company.ai}`, fontSize: 8, color: "#475569" } : null,
    ].filter(Boolean),
    alignment: align as any,
  });

  const clientBlock = (align: string) =>
    data.client
      ? {
          stack: [
            { text: data.labels.to, bold: true, fontSize: 10, margin: [0, 0, 0, 4] },
            { text: data.client.name, fontSize: 9, bold: true },
            data.client.address ? { text: data.client.address, fontSize: 8, color: "#64748b", margin: [0, 2, 0, 4] } : null,
            data.client.nif ? { text: `${data.labels.nif} ${data.client.nif}`, fontSize: 8, color: "#475569" } : null,
            data.client.rc ? { text: `${data.labels.rc} ${data.client.rc}`, fontSize: 8, color: "#475569" } : null,
          ].filter(Boolean),
          alignment: align as any,
        }
      : { text: "" };

  content.push({
    columns: isRtl
      ? [clientBlock("right"), issuerBlock("left")]
      : [issuerBlock("left"), clientBlock("right")],
    margin: [0, 0, 0, 8],
  });

  // --- Items Table ---
  const tableHeader = (text: string, align: string) => ({
    text,
    style: "tableHeader",
    alignment: align as any,
  });

  const tableBody: any[][] = [
    [
      tableHeader(data.labels.desc, isRtl ? "right" : "left"),
      tableHeader(data.labels.qty, "center"),
      tableHeader(data.labels.up, isRtl ? "left" : "right"),
      tableHeader(data.labels.totalHt, isRtl ? "left" : "right"),
    ],
  ];

  for (const item of data.items) {
    const amountHt = (item.quantity || 0) * (item.unitPrice || 0);
    tableBody.push([
      { text: item.description || "—", fontSize: 8, alignment: isRtl ? "right" : "left" },
      { text: String(item.quantity), fontSize: 8, alignment: "center" },
      { text: (item.unitPrice || 0).toLocaleString("fr-FR", { minimumFractionDigits: 2 }), fontSize: 8, alignment: isRtl ? "left" : "right" },
      { text: amountHt.toLocaleString("fr-FR", { minimumFractionDigits: 2 }), fontSize: 8, bold: true, alignment: isRtl ? "left" : "right" },
    ]);
  }

  content.push({
    table: {
      headerRows: 1,
      widths: ["*", "auto", "auto", "auto"],
      body: tableBody,
    },
    layout: {
      hLineWidth: (i: number) => (i === 0 || i === 1 ? 1.5 : 0.5),
      vLineWidth: () => 0,
      hLineColor: () => "#1e293b",
      paddingLeft: () => 6,
      paddingRight: () => 6,
      paddingTop: () => 4,
      paddingBottom: () => 4,
    },
    margin: [0, 4, 0, 6],
  });

  // --- Financial Summary ---
  const currencySuffix = ` ${data.labels.dzd || "DA"}`;
  const totalLines = [
    { label: data.labels.totalHt, value: data.totals.totalHt },
    { label: `${data.labels.totalTva} (${data.globalTvaRate}%)`, value: data.totals.totalTva },
    { label: data.labels.totalTtc, value: data.totals.totalTtc, bold: true },
  ];
  if (data.timbreEnabled) {
    totalLines.push({ label: data.labels.timbre, value: data.totals.timbreAmount });
  }
  totalLines.push({ label: data.labels.final, value: data.totals.totalFinal, bold: true });

  const totalsContent = totalLines.map((line, idx) => ({
    columns: [
      { text: line.label, fontSize: 8, color: idx === totalLines.length - 1 ? "#0f172a" : "#475569", alignment: isRtl ? "right" : "left" },
      { text: `${line.value.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} ${currencySuffix}`, fontSize: 8, bold: line.bold || false, alignment: isRtl ? "left" : "right", color: idx === totalLines.length - 1 ? "#0f172a" : "#475569" },
    ],
    margin: [0, idx === 0 ? 0 : 2, 0, 0],
  }));

  content.push({
    columns: [
      data.company?.rib
        ? {
            stack: [
              { text: data.labels.rib, fontSize: 9, bold: true, margin: [0, 0, 0, 4] },
              { text: data.company.rib, fontSize: 7, color: "#475569", font: "Roboto" },
            ],
            alignment: isRtl ? "right" : "left",
          }
        : { text: "" },
      { stack: totalsContent, alignment: isRtl ? "left" : "right", width: "50%" },
    ],
    margin: [0, 6, 0, 6],
  });

  // --- Amount in Letters ---
  content.push({
    text: data.amountInLetters,
    fontSize: 9,
    italics: true,
    color: "#475569",
    margin: [0, 6, 0, 8],
    alignment: isRtl ? "right" : "left",
  });

  // --- Signatures ---
  const sigLine = { canvas: [{ type: "line", x1: 0, y1: 0, x2: 80, y2: 0, lineWidth: 0.5, lineColor: "#cbd5e1" }], margin: [0, 2, 0, 0] };

  const leftSig = data.client && !data.hideClientSignature
    ? { stack: [{ text: data.labels.signatureClient || "", fontSize: 8, color: "#64748b", alignment: "center", margin: [0, 0, 0, 20] }, sigLine], alignment: "center" }
    : { text: "", width: "*" };

  const rightSig = !data.hideIssuerSignature
    ? { stack: [{ text: data.labels.signatureIssuer || "", fontSize: 8, color: "#64748b", alignment: "center", margin: [0, 0, 0, 20] }, sigLine], alignment: "center" }
    : { text: "", width: "*" };

  content.push({
    columns: isRtl ? [rightSig, leftSig] : [leftSig, rightSig],
    margin: [0, 6, 0, 6],
  });

  // --- QR Code ---
  if (!data.hideQrCode && data.qrText) {
    content.push({
      qr: data.qrText,
      fit: 80,
      alignment: isRtl ? "left" : "right",
      margin: [0, 8, 0, 0],
    });
  }

  return {
    pageSize: "A4",
    pageMargins: [30, 30, 30, 30],
    defaultStyle: { font, fontSize: 9 },
    content,
    styles: {
      tableHeader: {
        bold: true,
        fontSize: 7.5,
        color: "#334155",
      },
    },
  };
}

export async function generateAndDownloadPdf(data: InvoicePdfData): Promise<void> {
  await ensureCairoFont();
  const docDef = buildDocDefinition(data);
  const fontName = data.invoiceLang === "ar" ? "Cairo" : "Roboto";

  docDef.defaultStyle.font = docDef.defaultStyle.font || fontName;

  pdfMake.createPdf(docDef).download(
    `Facture-${data.invoiceNumber || "draft"}-${data.invoiceDate || "date"}.pdf`
  );
}
