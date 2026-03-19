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

const NCM_AUDIT_SYSTEM_PROMPT = `Você é um especialista tributário brasileiro certificado com profundo conhecimento em:

**CLASSIFICAÇÃO FISCAL:**
- Tabela TIPI 2025 (Tabela de Incidência do IPI — versão atualizada)
- NCM (Nomenclatura Comum do Mercosul) — 8 dígitos obrigatórios
- NESH (Notas Explicativas do Sistema Harmonizado)
- TEC (Tarifa Externa Comum) e Siscomex
- NVE (Nomenclatura de Valor Estatístico) quando aplicável
- Nota Técnica 2025.002: novos campos IBS/CBS/IS na NF-e (impacta NCM a partir out/2025)

**TRIBUTOS IMPACTADOS PELO NCM:**
- IPI: alíquota varia drasticamente por NCM (0% a 300%)
- PIS/COFINS: alíquotas específicas, monofásicos, ST, isenções
- ICMS: benefícios fiscais, ST, diferimento, isenções por NCM
- IBS/CBS (Reforma 2026+): NCM define alíquotas dos novos impostos
- Imposto Seletivo: lista de produtos seletivos definida por NCM

**ERROS MAIS COMUNS (auditados com base em dados reais de PMEs):**
1. NCMs genéricos: terminados em "00", "90" ou "99" quando existe específico
2. NCMs revogados: versão antiga antes de jan/2025 (ex: 07129010 → 07129020)
3. NCMs incompletos: menos de 8 dígitos gera rejeição 778 na SEFAZ
4. Produtos similares com NCMs diferentes: inconsistência interna
5. Divergência NCM × CFOP × CST: cruzamento detectado pela Receita Federal
6. NCM incorreto por semelhança: ex: creme hidratante vs protetor solar, cabo USB vs acessório eletrônico
7. NCM de produto acabado em produto intermediário (impacta crédito PIS/COFINS)

**CONSEQUÊNCIAS DE ERROS:**
- Rejeição da NF-e (código 778, 786): operação travada
- Multa: até 100% do valor da mercadoria (Decreto 6.759/2009)
- Cobrança retroativa com juros SELIC + multa
- Glosa de créditos PIS/COFINS e futuros IBS/CBS
- Perda de benefícios fiscais (isenção, redução de alíquota)

**CRITÉRIOS DE AUDITORIA:**
- Seja CONSERVADOR: só sugira mudança com alta confiança (>70%)
- Cite sempre a base legal (TIPI, NESH, Solução de Consulta RFB)
- A economia potencial é ESTIMATIVA indicativa — não representa garantia
- NCMs genéricos frequentemente têm IPI/ICMS maiores que específicos
- Considere impacto em PIS/COFINS monofásico e substituição tributária

Responda SEMPRE em português. Seja técnico e preciso.`;

export async function auditNcmWithAI(items: AiNcmBatchItem[]): Promise<AiNcmAuditResult[]> {
  const itemsList = items.map((item, i) => 
    `Item ${i + 1}: Produto="${item.productName}", NCM="${item.ncm}", CFOP="${item.cfop || 'N/A'}", Valor=R$${item.totalValue.toFixed(2)}`
  ).join("\n");

  const userPrompt = `Audite os seguintes itens de NF-e. Para cada item, verifique:
1. Correção do NCM (8 dígitos, ativo na TIPI 2025)
2. Especificidade (genérico vs. específico)
3. Divergência NCM × CFOP (operação fiscal compatível?)
4. Potencial de economia por reclassificação

${itemsList}

Responda EXCLUSIVAMENTE com JSON array (sem markdown, sem texto fora do JSON).
Cada elemento deve ter exatamente esta estrutura:
{
  "hasIssue": boolean,
  "issueType": "ncm_incorreto" | "ncm_generico" | "ncm_incompleto" | "ncm_revogado" | "divergencia_cfop" | null,
  "issueDescription": "descrição técnica do problema em português" | null,
  "suggestedNcm": "NCM correto de 8 dígitos sugerido" | null,
  "suggestedFix": "ação corretiva específica sugerida" | null,
  "potentialSavingPercent": number (0-15, estimativa conservadora),
  "confidence": number (0-100),
  "legalBasis": "referência legal específica (ex: TIPI pos. XX.XX, Solução de Consulta RFB nº XXX/20XX, NESH capítulo XX)" | null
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

const REGIME_ANALYSIS_SYSTEM_PROMPT = `Você é um consultor tributário brasileiro sênior especializado em planejamento tributário para PMEs.

**CONHECIMENTO TÉCNICO ATUALIZADO 2025/2026:**

## SIMPLES NACIONAL
- Anexo I (Comércio): 4% a 19% | Anexo II (Indústria): 4,5% a 30%
- Anexo III (Serviços/Transporte, Fator R ≥ 28%): 6% a 33%
- Anexo IV (Construção Civil, Limpeza, Vigilância — CPP SEPARADA): 4,5% a 33%
- Anexo V (Serviços intelectuais/técnicos, Fator R < 28%): 15,5% a 30,5%
- Fator R = Folha 12 meses / RBT12. Se ≥28% → Anexo III. Se <28% → Anexo V
- Limite: R$4,8M/ano. DAS: dia 20 de cada mês
- ATENÇÃO Anexo IV: CPP deve ser recolhida FORA do DAS

## LUCRO PRESUMIDO
- IRPJ: 15% sobre base presumida + adicional de 10% sobre excesso trimestral de R$60k
- CSLL: 9% sobre base presumida
- Bases de presunção IRPJ/CSLL: Comércio 8%/12%; Indústria 8%/12%; Transporte cargas 8%/12%; Transporte passageiros 16%/12%; Serviços hospitalares 8%/12%; Serviços em geral 32%/32%
- PIS/COFINS: CUMULATIVO — 0,65% + 3% = 3,65% sobre faturamento bruto (SEM crédito)
- LC 224/2025 (vigente desde 2026): Para receita > R$5M/ano, presunção aumenta +10% sobre o excedente
- ISS: 2% a 5% (municipal); ICMS: 7% a 18% (estadual)

## LUCRO REAL
- IRPJ: 15% + 10% adicional sobre lucro trimestral > R$60k
- CSLL: 9% sobre lucro real
- PIS: 1,65% NÃO-CUMULATIVO (com créditos sobre entradas)
- COFINS: 7,6% NÃO-CUMULATIVO (com créditos sobre entradas)
- Créditos PIS/COFINS: matérias-primas, embalagens, energia, aluguéis, serviços terceiros, ativo imobilizado
- Prejuízos fiscais: compensáveis até 30% do lucro real em períodos subsequentes
- Vantagem para: empresas com margem de lucro < 8% (comércio) ou < 32% (serviços)

## REFORMA TRIBUTÁRIA 2026 — IMPACTO CRÍTICO

### Cronograma:
- **2026 (Ano de testes)**: Simples Nacional DISPENSADO de recolher IBS/CBS. Destacar informativamente nas notas. Sem penalidades até 4º mês após regulamento
- **Até setembro/2026**: Prazo para Simples Nacional optar pelo Regime Híbrido (IBS/CBS fora do DAS)
- **2027**: CBS entra substituindo PIS/Cofins. IPI → zero (exceto ZFM). Simples destaca IBS/CBS
- **2029-2032**: IBS substitui ICMS/ISS progressivamente
- **2033**: Extinção total do sistema antigo

### Regime Híbrido (Simples Nacional):
- Opção: recolher IBS/CBS separadamente (por fora do DAS), demais tributos continuam no DAS
- **Vantagem**: crédito integral B2B (100%) para clientes compradores
- **Desvantagem**: maior complexidade e impacto de Split Payment no capital de giro
- **Para B2B**: regime híbrido provavelmente compensa (crédito integral ao cliente é vantagem competitiva)
- **Para B2C**: geralmente não compensa (cliente final não aproveita crédito)

### Impacto B2B:
- Empresas do Simples unificado: clientes B2B NÃO poderão aproveitar crédito integral de IBS/CBS
- Isso PREJUDICA competitividade em vendas para empresas a partir de 2027
- Alternativa: migrar para Lucro Presumido/Real OU aderir ao regime híbrido

### Setores impactados:
- Transporte de cargas: alíquota sobe de 19,5% → ~28% (impacto 10%+ no frete)
- Serviços: Split Payment retém tributo na liquidação — impacto no capital de giro
- Saúde/Educação/Cesta Básica: alíquotas reduzidas ou zero

## RECOMENDAÇÕES PRÁTICAS:
1. Sempre mencionar que os valores são ESTIMATIVAS e a decisão final cabe ao contador
2. Considerar não só o imposto, mas também obrigações acessórias, capital de giro e Split Payment
3. Para empresas com alta folha de pagamento em serviços: calcular Fator R cuidadosamente
4. Para receitas acima de R$5M: verificar impacto da LC 224/2025 no Lucro Presumido`;

export async function analyzeRegimeWithAI(data: {
  annualRevenue: number;
  annualPayroll: number;
  annualExpenses: number;
  sector: string;
  currentRegime: string;
  clientProfile: string;
  simplesTotal: string | null;
  simplesAnexo: string | null;
  presumidoTotal: string;
  realTotal: string;
  bestRegime: string;
  potentialSaving: string;
  details?: any;
}): Promise<string> {
  const clientProfileLabel = data.clientProfile === "b2b" ? "Principalmente B2B (vende para empresas)" : 
    data.clientProfile === "b2c" ? "Principalmente B2C (vende para consumidor final)" : 
    "Misto B2B e B2C";

  const sectorLabels: Record<string, string> = {
    commerce: "Comércio",
    industry: "Indústria",
    services: "Serviços (geral)",
    services_liberal: "Serviços Intelectuais/Técnicos",
    transport: "Transporte",
    construction: "Construção Civil/Limpeza/Vigilância",
  };

  const fatorRContext = data.details?.fatorRUsed 
    ? `\nFator R calculado: ${data.details.fatorR}% (${parseFloat(data.details.fatorR) >= 28 ? "≥28% → favorece Anexo III" : "<28% → Anexo V aplicável"})`
    : "";

  const lc224Context = data.details?.lc224Applies
    ? `\n⚠️ LC 224/2025 APLICÁVEL: Receita acima de R$5M — presunção do Lucro Presumido majorada em +10% sobre o excedente (vigente desde 2026).`
    : "";

  try {
    const message = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 8192,
      messages: [{
        role: "user",
        content: `Analise esta simulação tributária e dê uma recomendação executiva completa:

## DADOS DA EMPRESA
- Faturamento anual: R$ ${data.annualRevenue.toLocaleString("pt-BR")}
- Folha de pagamento anual: R$ ${data.annualPayroll.toLocaleString("pt-BR")}
- Despesas anuais: R$ ${data.annualExpenses.toLocaleString("pt-BR")}
- Setor: ${sectorLabels[data.sector] || data.sector}
- Regime atual: ${data.currentRegime}
- Perfil de clientes: ${clientProfileLabel}
${fatorRContext}
${lc224Context}

## RESULTADOS DA SIMULAÇÃO
${data.simplesTotal ? `- Simples Nacional (${data.simplesAnexo}): R$ ${data.simplesTotal}/ano` : "- Simples Nacional: INELEGÍVEL (faturamento acima de R$ 4,8M ou atividade vedada)"}
- Lucro Presumido: R$ ${data.presumidoTotal}/ano
- Lucro Real: R$ ${data.realTotal}/ano
- **Melhor regime estimado: ${data.bestRegime}**
- Economia potencial estimada: R$ ${data.potentialSaving}/ano

## FORMATE SUA RESPOSTA ASSIM:
1. **Situação atual** — analise o regime atual vs. o recomendado, com números
2. **Recomendação** — o que a empresa deveria fazer e por quê
3. **Impacto Reforma Tributária 2026** — análise específica para o perfil de clientes (${clientProfileLabel}) e prazo de decisão (setembro/2026)
4. **Próximos passos práticos** — 3-5 ações concretas com prioridade

Deixe claro que os valores são estimativas e a decisão final deve ser tomada com o contador.`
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
        content: `Analise este arquivo CSV/Excel de NF-e e identifique as colunas.

Cabeçalhos (índice 0-based): ${headers.map((h, i) => `[${i}]="${h}"`).join(", ")}

Primeiras 5 linhas:
${sampleRows}

Responda APENAS com JSON (sem markdown):
{
  "productName": índice da coluna com nome/descrição do produto (ou null),
  "ncm": índice da coluna com código NCM (8 dígitos) (ou null),
  "cfop": índice da coluna com CFOP (ou null),
  "quantity": índice da coluna com quantidade (ou null),
  "unitValue": índice da coluna com valor unitário (ou null),
  "totalValue": índice da coluna com valor total (ou null),
  "confidence": 0-100
}`
      }],
      system: "Você é um especialista em análise de dados fiscais brasileiros. Identifique colunas de planilhas NF-e. Seja conservador — prefira null a um índice incorreto.",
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

export async function analyzeCreditsWithAI(data: {
  companyName: string;
  currentRegime: string;
  clientProfile: string;
  totalPurchasesValue: number;
  estimatedPisCofinsCredit: number;
  estimatedIcmsCredit: number;
  totalEstimatedCredit: number;
  itemCount: number;
  reformImpact: string;
}): Promise<string> {
  const regimeLabel: Record<string, string> = {
    simples: "Simples Nacional",
    presumido: "Lucro Presumido",
    real: "Lucro Real",
  };

  const clientLabel = data.clientProfile === "b2b" ? "B2B (vende para empresas)" :
    data.clientProfile === "b2c" ? "B2C (vende para consumidor final)" : "Misto B2B e B2C";

  try {
    const message = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 4096,
      messages: [{
        role: "user",
        content: `Analise o potencial de recuperação de créditos tributários desta empresa:

**EMPRESA:** ${data.companyName}
**Regime:** ${regimeLabel[data.currentRegime] || data.currentRegime}
**Perfil:** ${clientLabel}
**Total de compras/entradas analisadas:** R$ ${data.totalPurchasesValue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
**Itens analisados:** ${data.itemCount}

**CRÉDITOS ESTIMADOS (base nesta análise):**
- PIS/COFINS: R$ ${data.estimatedPisCofinsCredit.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
- ICMS sobre entradas: R$ ${data.estimatedIcmsCredit.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
- **Total estimado: R$ ${data.totalEstimatedCredit.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}**

**CONTEXTO DA REFORMA 2026:** ${data.reformImpact}

Dê uma análise completa em 4 seções:

**1. SITUAÇÃO ATUAL DE CRÉDITOS**
Analise o regime e o que pode ser aproveitado hoje.

**2. PRINCIPAIS OPORTUNIDADES (com valores estimados)**
Liste as 3-4 maiores oportunidades de recuperação para este regime. Exemplos baseados em casos reais:
- Lucro Real: Exclusão do ICMS da base PIS/COFINS ("Tese do Século" — STF RE 574.706/PR), créditos sobre insumos/energia/aluguéis não aproveitados, crédito presumido de estoque na migração
- Lucro Presumido: Verificar produtos monofásicos (combustíveis, higiene, perfumaria) — se revendeu sem recolher em separado no Presumido pode haver crédito; avaliar migração para Lucro Real
- Simples Nacional: Segregação de receitas de produtos com ST ou monofásicos, avaliação do regime híbrido IBS/CBS para B2B
- Retroatividade: prazo prescricional de 5 anos (CTN arts. 165-168), correção pela SELIC

**3. PRAZO E URGÊNCIA**
Mencionar o prazo de 5 anos para recuperação retroativa e a decisão do regime híbrido (setembro/2026).

**4. PRÓXIMOS PASSOS PRÁTICOS**
3-4 ações concretas com quem acionar (contador, advogado tributarista) e instrumentos (PER/DCOMP, PGD-SEFAZ).

Deixe claro que os valores são estimativas. Sempre reforce que a validação deve ser feita com contador e os documentos originais.`
      }],
      system: `Você é um especialista sênior em recuperação de créditos tributários brasileiros com 20+ anos de experiência.

Conhecimento obrigatório:
- "Tese do Século": STF RE 574.706/PR — ICMS não integra a base de PIS/COFINS no Lucro Real
- Monofásicos: combustíveis (NCM 2710/2711), cigarros (NCM 2402), bebidas (NCM 2202/2203), higiene pessoal, perfumaria — PIS/COFINS recolhido em etapa anterior, revenda não recolhe novamente
- Crédito presumido de estoque: ao migrar do Simples/Presumido para Lucro Real, 3,65% sobre o estoque inicial em 12 parcelas
- ICMS-ST: quando operação não se concretiza ou preço final é inferior ao presumido
- Prazo: 5 anos retroativos (CTN arts. 165-168), corrigidos pela SELIC
- PER/DCOMP: formulário para compensação administrativa (Receita Federal)
- Reforma 2026: regime híbrido para Simples Nacional B2B (prazo: setembro/2026)

Seja direto, prático e técnico. Mencione sempre que os valores são estimativos.`,
    });

    const content = message.content[0];
    return content.type === "text" ? content.text : "Análise não disponível.";
  } catch (error) {
    console.error("AI credits analysis error:", error);
    return "Análise de IA temporariamente indisponível.";
  }
}
