import * as XLSX from "xlsx";

export interface ParsedFileItem {
  productName: string;
  ncm: string;
  cfop?: string;
  cst?: string;
  unitValue: number;
  quantity: number;
  totalValue: number;
  icmsRate?: number;
  icmsValue?: number;
  pisRate?: number;
  cofinsRate?: number;
  ipiRate?: number;
}

export interface ParsedFileResult {
  items: ParsedFileItem[];
  headers: string[];
  rawRows: string[][];
  fileType: "csv" | "xlsx";
  totalRows: number;
}

function normalizeHeader(header: string): string {
  return header
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "")
    .trim();
}

function detectColumn(headers: string[], patterns: string[]): number {
  for (const pattern of patterns) {
    const idx = headers.findIndex(h => normalizeHeader(h).includes(pattern));
    if (idx >= 0) return idx;
  }
  return -1;
}

function parseNumber(value: any): number {
  if (typeof value === "number") return value;
  if (!value) return 0;
  const str = String(value).replace(/[R$\s]/g, "").replace(/\./g, "").replace(",", ".");
  const num = parseFloat(str);
  return isNaN(num) ? 0 : num;
}

function cleanNcm(value: any): string {
  if (!value) return "";
  return String(value).replace(/[.\-\/\s]/g, "").trim();
}

export function parseSpreadsheet(buffer: Buffer, fileName: string): ParsedFileResult {
  const isXlsx = fileName.endsWith(".xlsx") || fileName.endsWith(".xls");
  const isCsv = fileName.endsWith(".csv");

  const workbook = XLSX.read(buffer, {
    type: "buffer",
    codepage: 65001,
    cellDates: true,
  });

  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];

  const rawData: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
  if (rawData.length < 2) {
    throw new Error("Arquivo vazio ou sem dados suficientes");
  }

  const headers = rawData[0].map(String);
  const dataRows = rawData.slice(1).filter(row => row.some((cell: any) => cell !== "" && cell !== null));

  const colProduct = detectColumn(headers, ["produto", "descricao", "nome", "item", "mercadoria", "descproduto", "xprod"]);
  const colNcm = detectColumn(headers, ["ncm", "ncmsh", "codigoncm"]);
  const colCfop = detectColumn(headers, ["cfop", "codigocfop"]);
  const colCst = detectColumn(headers, ["cst", "csticms", "csosn"]);
  const colQty = detectColumn(headers, ["quantidade", "qtd", "qtde", "qcom"]);
  const colUnitValue = detectColumn(headers, ["valorunitario", "vlunitario", "vuncom", "precounitario", "precoun"]);
  const colTotalValue = detectColumn(headers, ["valortotal", "vltotal", "vprod", "total", "subtotal"]);
  const colIcmsRate = detectColumn(headers, ["aliqicms", "picms", "icmsaliq"]);
  const colIcmsValue = detectColumn(headers, ["valoricms", "vicms"]);
  const colPisRate = detectColumn(headers, ["aliqpis", "ppis"]);
  const colCofinsRate = detectColumn(headers, ["aliqcofins", "pcofins"]);
  const colIpiRate = detectColumn(headers, ["aliqipi", "pipi"]);

  if (colProduct < 0 || colNcm < 0) {
    return {
      items: [],
      headers,
      rawRows: dataRows.map(r => r.map(String)),
      fileType: isXlsx ? "xlsx" : "csv",
      totalRows: dataRows.length,
    };
  }

  const items: ParsedFileItem[] = [];

  for (const row of dataRows) {
    const productName = String(row[colProduct] || "").trim();
    const ncm = cleanNcm(row[colNcm]);

    if (!productName || !ncm) continue;

    const quantity = colQty >= 0 ? parseNumber(row[colQty]) : 1;
    const unitValue = colUnitValue >= 0 ? parseNumber(row[colUnitValue]) : 0;
    let totalValue = colTotalValue >= 0 ? parseNumber(row[colTotalValue]) : 0;

    if (totalValue === 0 && unitValue > 0 && quantity > 0) {
      totalValue = unitValue * quantity;
    }
    if (unitValue === 0 && totalValue > 0 && quantity > 0) {
    }

    items.push({
      productName,
      ncm,
      cfop: colCfop >= 0 ? String(row[colCfop] || "").trim() : undefined,
      cst: colCst >= 0 ? String(row[colCst] || "").trim() : undefined,
      unitValue: unitValue || (totalValue / (quantity || 1)),
      quantity: quantity || 1,
      totalValue: totalValue || unitValue,
      icmsRate: colIcmsRate >= 0 ? parseNumber(row[colIcmsRate]) || undefined : undefined,
      icmsValue: colIcmsValue >= 0 ? parseNumber(row[colIcmsValue]) || undefined : undefined,
      pisRate: colPisRate >= 0 ? parseNumber(row[colPisRate]) || undefined : undefined,
      cofinsRate: colCofinsRate >= 0 ? parseNumber(row[colCofinsRate]) || undefined : undefined,
      ipiRate: colIpiRate >= 0 ? parseNumber(row[colIpiRate]) || undefined : undefined,
    });
  }

  return {
    items,
    headers,
    rawRows: dataRows.map(r => r.map(String)),
    fileType: isXlsx ? "xlsx" : "csv",
    totalRows: dataRows.length,
  };
}
