export interface ParsedNfeItem {
  productName: string;
  ncm: string;
  cfop: string;
  cst: string;
  unitValue: number;
  quantity: number;
  totalValue: number;
  icmsRate: number;
  icmsValue: number;
  pisRate: number;
  cofinsRate: number;
  ipiRate: number;
}

export interface ParsedNfe {
  emitente: { nome: string; cnpj: string };
  destinatario: { nome: string; cnpj: string };
  numero: string;
  serie: string;
  dataEmissao: string;
  items: ParsedNfeItem[];
  totalValue: number;
}

function getTagValue(xml: string, tag: string): string {
  const regex = new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`, "i");
  const match = xml.match(regex);
  return match ? match[1].trim() : "";
}

function getSection(xml: string, tag: string): string {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i");
  const match = xml.match(regex);
  return match ? match[0] : "";
}

function getAllSections(xml: string, tag: string): string[] {
  const regex = new RegExp(`<${tag}[^>]*>[\\s\\S]*?</${tag}>`, "gi");
  return xml.match(regex) || [];
}

export function parseNfeXml(xmlContent: string): ParsedNfe {
  const emit = getSection(xmlContent, "emit");
  const dest = getSection(xmlContent, "dest");
  const ide = getSection(xmlContent, "ide");

  const emitente = {
    nome: getTagValue(emit, "xNome") || getTagValue(emit, "xFant"),
    cnpj: getTagValue(emit, "CNPJ"),
  };

  const destinatario = {
    nome: getTagValue(dest, "xNome"),
    cnpj: getTagValue(dest, "CNPJ"),
  };

  const detSections = getAllSections(xmlContent, "det");
  const items: ParsedNfeItem[] = detSections.map((det) => {
    const prod = getSection(det, "prod");
    const icms = getSection(det, "ICMS");
    const pis = getSection(det, "PIS");
    const cofins = getSection(det, "COFINS");
    const ipi = getSection(det, "IPI");

    const unitValue = parseFloat(getTagValue(prod, "vUnCom") || "0");
    const quantity = parseFloat(getTagValue(prod, "qCom") || "0");

    return {
      productName: getTagValue(prod, "xProd"),
      ncm: getTagValue(prod, "NCM"),
      cfop: getTagValue(prod, "CFOP"),
      cst: getTagValue(icms, "CST") || getTagValue(icms, "CSOSN"),
      unitValue,
      quantity,
      totalValue: parseFloat(getTagValue(prod, "vProd") || "0"),
      icmsRate: parseFloat(getTagValue(icms, "pICMS") || "0"),
      icmsValue: parseFloat(getTagValue(icms, "vICMS") || "0"),
      pisRate: parseFloat(getTagValue(pis, "pPIS") || "0"),
      cofinsRate: parseFloat(getTagValue(cofins, "pCOFINS") || "0"),
      ipiRate: parseFloat(getTagValue(ipi, "pIPI") || "0"),
    };
  });

  const totalValue = items.reduce((sum, item) => sum + item.totalValue, 0);

  return {
    emitente,
    destinatario,
    numero: getTagValue(ide, "nNF"),
    serie: getTagValue(ide, "serie"),
    dataEmissao: getTagValue(ide, "dhEmi") || getTagValue(ide, "dEmi"),
    items,
    totalValue,
  };
}
