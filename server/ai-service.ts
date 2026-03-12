import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({
  apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
});

export interface AiNcmAuditResult {
  hasIssue: boolean;
  issueType?: string;
  issueDescription?: string;
  suggestedNcm?: string;
  suggestedFix?: string;
  potentialSavingPercent: number;
  confidence: number;
  legalBasis?: string;
}

export interface AiNcmBatchItem {
  index: number;
  productName: string;
  ncm: string;
  cfop?: string;
  totalValue: number;
}

const NCM_AUDIT_SYSTEM_PROMPT = `Você é um especialista tributário brasileiro com profundo conhecimento em:
- Tabela TIPI (Tabela de Incidência do IPI)
- Nomenclatura Comum do Mercosul (NCM)
- CFOP (Código Fiscal de Operações e Prestações)
- Legislação de ICMS, PIS, COFINS e IPI
- Substituição Tributária
- Benefícios fiscais por NCM/CFOP

Sua tarefa é auditar classificações NCM de itens de NF-e (Nota Fiscal Eletrônica).

Para cada item, analise:
1. Se o NCM está correto para o produto descrito
2. Se existe um NCM mais específico que poderia reduzir a carga tributária
3. Se o NCM é genérico (terminando em 00, 90 ou 99) quando existe opção específica
4. Se o NCM está incompleto (menos de 8 dígitos)
5. A economia potencial estimada (em %) caso o NCM seja corrigido

REGRAS IMPORTANTES:
- Seja conservador nas sugestões - só sugira mudança quando tiver alta confiança
- Sempre indique a base legal da sugestão
- A economia potencial é uma ESTIMATIVA baseada na diferença de alíquotas
- NCMs genéricos frequentemente têm alíquotas maiores que específicos
- Considere também impactos em PIS/COFINS e substituição tributária`;

export async function auditNcmWithAI(items: AiNcmBatchItem[]): Promise<AiNcmAuditResult[]> {
  const itemsList = items.map((item, i) => 
    `Item ${i + 1}: Produto="${item.productName}", NCM="${item.ncm}", CFOP="${item.cfop || 'N/A'}", Valor=R$${item.totalValue.toFixed(2)}`
  ).join("\n");

  const userPrompt = `Analise os seguintes itens de NF-e e retorne um JSON array com a auditoria de cada item.

${itemsList}

Responda EXCLUSIVAMENTE com um JSON array (sem markdown, sem explicação fora do JSON).
Cada elemento deve ter exatamente esta estrutura:
{
  "hasIssue": boolean,
  "issueType": "ncm_incorreto" | "ncm_generico" | "ncm_incompleto" | null,
  "issueDescription": "descrição do problema em português" | null,
  "suggestedNcm": "NCM correto sugerido" | null,
  "suggestedFix": "ação sugerida em português" | null,
  "potentialSavingPercent": number (0-15),
  "confidence": number (0-100),
  "legalBasis": "referência legal" | null
}`;

  try {
    const message = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 8192,
      messages: [
        { role: "user", content: userPrompt }
      ],
      system: NCM_AUDIT_SYSTEM_PROMPT,
    });

    const content = message.content[0];
    if (content.type !== "text") {
      throw new Error("Resposta inesperada da IA");
    }

    let jsonText = content.text.trim();
    const jsonMatch = jsonText.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      jsonText = jsonMatch[0];
    }

    const results: AiNcmAuditResult[] = JSON.parse(jsonText);
    
    if (!Array.isArray(results) || results.length !== items.length) {
      throw new Error("Número de resultados não corresponde aos itens");
    }

    return results;
  } catch (error) {
    console.error("AI NCM audit error:", error);
    return items.map(() => ({
      hasIssue: false,
      potentialSavingPercent: 0,
      confidence: 0,
    }));
  }
}

export async function auditNcmBatchWithAI(items: AiNcmBatchItem[]): Promise<AiNcmAuditResult[]> {
  const BATCH_SIZE = 20;
  const results: AiNcmAuditResult[] = [];

  for (let i = 0; i < items.length; i += BATCH_SIZE) {
    const batch = items.slice(i, i + BATCH_SIZE);
    const batchResults = await auditNcmWithAI(batch);
    results.push(...batchResults);
  }

  return results;
}

const REGIME_ANALYSIS_SYSTEM_PROMPT = `Você é um consultor tributário brasileiro especializado em planejamento tributário para PMEs.
Analise os dados financeiros fornecidos e dê uma recomendação detalhada sobre o melhor regime tributário.

Considere:
- Simples Nacional: anexos I a V, fator R, sublimites estaduais, atividades vedadas
- Lucro Presumido: alíquotas de presunção por atividade, PIS/COFINS cumulativo
- Lucro Real: apuração trimestral/anual, créditos PIS/COFINS não-cumulativo, prejuízos fiscais
- Reforma tributária e impactos futuros

Seja prático e objetivo nas recomendações.`;

export async function analyzeRegimeWithAI(data: {
  annualRevenue: number;
  annualPayroll: number;
  annualExpenses: number;
  sector: string;
  currentRegime: string;
  simplesTotal: string | null;
  presumidoTotal: string;
  realTotal: string;
  bestRegime: string;
  potentialSaving: string;
}): Promise<string> {
  try {
    const message = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 8192,
      messages: [{
        role: "user",
        content: `Analise esta simulação tributária e dê uma recomendação executiva em 3-5 parágrafos:

Dados da empresa:
- Faturamento anual: R$ ${data.annualRevenue.toLocaleString("pt-BR")}
- Folha de pagamento anual: R$ ${data.annualPayroll.toLocaleString("pt-BR")}
- Despesas anuais: R$ ${data.annualExpenses.toLocaleString("pt-BR")}
- Setor: ${data.sector}
- Regime atual: ${data.currentRegime}

Resultados da simulação:
${data.simplesTotal ? `- Simples Nacional: R$ ${data.simplesTotal}` : "- Simples Nacional: Inelegível"}
- Lucro Presumido: R$ ${data.presumidoTotal}
- Lucro Real: R$ ${data.realTotal}
- Melhor regime: ${data.bestRegime}
- Economia potencial: R$ ${data.potentialSaving}

Responda em português com recomendação prática, riscos e próximos passos.`
      }],
      system: REGIME_ANALYSIS_SYSTEM_PROMPT,
    });

    const content = message.content[0];
    return content.type === "text" ? content.text : "Análise não disponível";
  } catch (error) {
    console.error("AI regime analysis error:", error);
    return "Análise de IA temporariamente indisponível. Os cálculos acima são baseados nas tabelas oficiais.";
  }
}

export async function analyzeCsvDataWithAI(
  headers: string[],
  rows: string[][],
  fileName: string
): Promise<{
  detectedColumns: {
    productName?: number;
    ncm?: number;
    cfop?: number;
    quantity?: number;
    unitValue?: number;
    totalValue?: number;
  };
  confidence: number;
}> {
  const sampleRows = rows.slice(0, 5).map(r => r.join(" | ")).join("\n");

  try {
    const message = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 8192,
      messages: [{
        role: "user",
        content: `Analise este arquivo CSV/Excel e identifique quais colunas contêm dados de NF-e.

Cabeçalhos (índice 0-based): ${headers.map((h, i) => `[${i}]="${h}"`).join(", ")}

Primeiras 5 linhas de dados:
${sampleRows}

Responda APENAS com JSON (sem markdown):
{
  "productName": número do índice da coluna com nome do produto (ou null),
  "ncm": número do índice da coluna com NCM (ou null),
  "cfop": número do índice da coluna com CFOP (ou null),
  "quantity": número do índice da coluna com quantidade (ou null),
  "unitValue": número do índice da coluna com valor unitário (ou null),
  "totalValue": número do índice da coluna com valor total (ou null),
  "confidence": 0-100
}`
      }],
      system: "Você é um especialista em análise de dados fiscais brasileiros. Identifique colunas de planilhas que contêm dados de NF-e.",
    });

    const content = message.content[0];
    if (content.type !== "text") throw new Error("Resposta inesperada");

    let jsonText = content.text.trim();
    const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
    if (jsonMatch) jsonText = jsonMatch[0];

    const result = JSON.parse(jsonText);
    return {
      detectedColumns: {
        productName: result.productName ?? undefined,
        ncm: result.ncm ?? undefined,
        cfop: result.cfop ?? undefined,
        quantity: result.quantity ?? undefined,
        unitValue: result.unitValue ?? undefined,
        totalValue: result.totalValue ?? undefined,
      },
      confidence: result.confidence || 0,
    };
  } catch (error) {
    console.error("AI CSV analysis error:", error);
    return { detectedColumns: {}, confidence: 0 };
  }
}
