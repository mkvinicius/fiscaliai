import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { TrendingUp, Loader2, Brain, AlertTriangle, Building2, FileText, Info, Printer, Clock, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface CreditOpportunity {
  title: string;
  description: string;
  regimes: string[];
  potential: string;
  color: string;
}

const CREDIT_OPPORTUNITIES: CreditOpportunity[] = [
  {
    title: "Exclusão do ICMS da Base PIS/COFINS",
    description: '"Tese do Século" — STF RE 574.706/PR. ICMS não integra a base de cálculo do PIS e COFINS. Retroativo 5 anos com correção SELIC.',
    regimes: ["real"],
    potential: "Alta",
    color: "emerald",
  },
  {
    title: "Créditos PIS/COFINS sobre Insumos",
    description: "Matérias-primas, embalagens, energia elétrica, aluguéis, fretes e serviços utilizados no processo produtivo geram crédito de 9,25% (1,65% PIS + 7,6% COFINS).",
    regimes: ["real"],
    potential: "Alta",
    color: "emerald",
  },
  {
    title: "Produtos Monofásicos",
    description: "Combustíveis (NCM 2710/2711), bebidas (NCM 2202/2203), higiene pessoal e perfumaria. O PIS/COFINS já foi recolhido pelo fabricante — revendedor não deve pagar novamente.",
    regimes: ["simples", "presumido", "real"],
    potential: "Média",
    color: "blue",
  },
  {
    title: "ICMS-ST Recolhido a Maior",
    description: "Quando a operação não se concretiza ou o preço final é inferior ao preço presumido na ST. Direito à restituição junto à SEFAZ estadual.",
    regimes: ["simples", "presumido", "real"],
    potential: "Média",
    color: "blue",
  },
  {
    title: "Crédito Presumido de Estoque",
    description: "Ao migrar do Simples/Presumido para o Lucro Real, direito a crédito de 3,65% sobre o estoque inicial (0,65% PIS + 3% COFINS), aproveitável em 12 parcelas mensais.",
    regimes: ["real"],
    potential: "Média",
    color: "amber",
  },
  {
    title: "Regime Híbrido IBS/CBS (Reforma 2026)",
    description: "Simples Nacional B2B pode optar por recolher IBS/CBS separadamente até setembro/2026, permitindo que clientes aproveitem crédito integral — vantagem competitiva a partir de 2027.",
    regimes: ["simples"],
    potential: "Estratégico",
    color: "purple",
  },
];

function renderMarkdown(text: string) {
  return text.split("\n").map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={i} className="h-2" />;
    if (trimmed.startsWith("**") && trimmed.endsWith("**") && trimmed.length > 4) {
      return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{trimmed.slice(2, -2)}</h4>;
    }
    const formatted = trimmed
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>');
    if (trimmed.match(/^\d+\./)) {
      return <p key={i} className="text-sm text-muted-foreground leading-relaxed pl-4" dangerouslySetInnerHTML={{ __html: formatted }} />;
    }
    if (trimmed.startsWith("- ") || trimmed.startsWith("• ")) {
      return <p key={i} className="text-sm text-muted-foreground leading-relaxed pl-4" dangerouslySetInnerHTML={{ __html: "• " + formatted.slice(2) }} />;
    }
    return <p key={i} className="text-sm text-muted-foreground leading-relaxed" dangerouslySetInnerHTML={{ __html: formatted }} />;
  });
}

const REGIMES = [
  { value: "simples", label: "Simples Nacional" },
  { value: "presumido", label: "Lucro Presumido" },
  { value: "real", label: "Lucro Real" },
];

const CLIENT_PROFILES = [
  { value: "b2b", label: "Principalmente B2B (vendo para empresas)" },
  { value: "b2c", label: "Principalmente B2C (vendo para consumidor final)" },
  { value: "mixed", label: "Misto — B2B e B2C" },
];

export default function Creditos() {
  const { toast } = useToast();
  const [result, setResult] = useState<any>(null);
  const [form, setForm] = useState({
    companyId: "",
    uploadId: "",
    currentRegime: "simples",
    clientProfile: "mixed",
  });

  const { data: companies } = useQuery({
    queryKey: ["companies"],
    queryFn: () => api.getCompanies(),
  });

  const { data: uploads } = useQuery({
    queryKey: ["uploads", form.companyId],
    queryFn: () => api.getNfeUploads(form.companyId),
    enabled: !!form.companyId,
  });

  const analyzeMutation = useMutation({
    mutationFn: () => api.analyzeCredits({
      companyId: form.companyId,
      uploadId: form.uploadId,
      currentRegime: form.currentRegime,
      clientProfile: form.clientProfile,
    }),
    onSuccess: (data) => {
      setResult(data);
      toast({ title: "Análise concluída!", description: `Crédito estimado: R$ ${parseFloat(data.totalEstimatedCredit).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}` });
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.companyId || !form.uploadId) {
      toast({ title: "Dados incompletos", description: "Selecione a empresa e o arquivo de NF-e", variant: "destructive" });
      return;
    }
    analyzeMutation.mutate();
  };

  const formatCurrency = (value: string | number) => {
    const num = typeof value === "string" ? parseFloat(value) : value;
    return `R$ ${num.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;
  };

  return (
    <div className="space-y-6" data-testid="creditos-page">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight">Recuperador de Créditos</h1>
            <Badge variant="secondary" className="text-xs">Beta</Badge>
          </div>
          <p className="text-muted-foreground mt-1">Estime o potencial de créditos tributários com base nas suas NF-es</p>
        </div>
        {result?.uploadId && (
          <a
            href={`/api/reports/credits/${result.uploadId}?regime=${result.currentRegime}&clientProfile=${result.clientProfile}`}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="button-print-credits"
          >
            <Button variant="outline" size="sm" className="gap-2">
              <Printer className="h-4 w-4" />
              Gerar PDF
            </Button>
          </a>
        )}
      </div>

      <Alert className="border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800">
        <AlertTriangle className="h-4 w-4 text-amber-600" />
        <AlertDescription className="text-amber-800 dark:text-amber-300">
          Os valores calculados são <strong>estimativas indicativas</strong> baseadas nos dados das NF-es. Não representam garantia de recuperação. Sempre valide com seu contador e os documentos fiscais originais.
        </AlertDescription>
      </Alert>

      {!result && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="h-4 w-4 text-amber-500" />
              Principais oportunidades de crédito no Brasil
            </CardTitle>
            <CardDescription>Estratégias com base em legislação e jurisprudência vigente</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 gap-3">
              {CREDIT_OPPORTUNITIES.filter(op => op.regimes.includes(form.currentRegime) || op.regimes.includes("all")).map((op, i) => (
                <div key={i} className={`p-3 rounded-lg border bg-${op.color}-50 dark:bg-${op.color}-950/20 border-${op.color}-200 dark:border-${op.color}-800`}>
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <p className="text-xs font-semibold text-foreground leading-tight">{op.title}</p>
                    <Badge variant="outline" className={`text-xs shrink-0 border-${op.color}-300 text-${op.color}-700`}>{op.potential}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{op.description}</p>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 mt-4 pt-3 border-t">
              <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
              <p className="text-xs text-muted-foreground">
                <strong>Prazo de recuperação retroativa: 5 anos</strong> (CTN arts. 165-168) — valores corrigidos pela SELIC desde a data do pagamento.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-amber-600" /> Dados para análise
            </CardTitle>
            <CardDescription>Selecione a empresa, o arquivo e o regime atual</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-muted-foreground" /> Empresa
                </Label>
                {companies && companies.length > 0 ? (
                  <Select value={form.companyId} onValueChange={(v) => setForm({ ...form, companyId: v, uploadId: "" })}>
                    <SelectTrigger data-testid="select-company">
                      <SelectValue placeholder="Selecione a empresa..." />
                    </SelectTrigger>
                    <SelectContent>
                      {companies.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <p className="text-sm text-muted-foreground p-3 border rounded-lg bg-muted/30">Nenhuma empresa cadastrada. Crie uma empresa primeiro.</p>
                )}
              </div>

              {form.companyId && (
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" /> Arquivo de NF-e analisado
                  </Label>
                  {uploads && uploads.length > 0 ? (
                    <Select value={form.uploadId} onValueChange={(v) => setForm({ ...form, uploadId: v })}>
                      <SelectTrigger data-testid="select-upload">
                        <SelectValue placeholder="Selecione o arquivo..." />
                      </SelectTrigger>
                      <SelectContent>
                        {uploads.map((u) => (
                          <SelectItem key={u.id} value={u.id}>
                            {u.fileName} ({u.itemCount} itens)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="text-sm text-muted-foreground p-3 border rounded-lg bg-muted/30">Nenhum arquivo enviado para esta empresa. Vá ao Auditor NCM e faça o upload primeiro.</p>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <Label>Regime tributário atual</Label>
                <Select value={form.currentRegime} onValueChange={(v) => setForm({ ...form, currentRegime: v })}>
                  <SelectTrigger data-testid="select-regime">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REGIMES.map((r) => (
                      <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  Perfil de clientes
                  <span className="text-xs text-muted-foreground font-normal">(impacta análise da Reforma Tributária)</span>
                </Label>
                <Select value={form.clientProfile} onValueChange={(v) => setForm({ ...form, clientProfile: v })}>
                  <SelectTrigger data-testid="select-profile">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CLIENT_PROFILES.map((p) => (
                      <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button type="submit" className="w-full bg-amber-600 hover:bg-amber-700" disabled={analyzeMutation.isPending || !form.companyId || !form.uploadId} data-testid="button-analyze">
                {analyzeMutation.isPending ? (
                  <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Analisando com IA...</>
                ) : (
                  <><Brain className="h-4 w-4 mr-2" /> Analisar Créditos com IA</>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4">
          {result ? (
            <>
              <div className="grid grid-cols-2 gap-4">
                <Card className="bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800">
                  <CardContent className="pt-5">
                    <p className="text-xs text-amber-700 dark:text-amber-400 font-medium mb-1">PIS/COFINS estimado</p>
                    <p className="text-2xl font-bold text-amber-700 dark:text-amber-400" data-testid="text-pis-cofins-credit">
                      {formatCurrency(result.estimatedPisCofinsCredit)}
                    </p>
                    <p className="text-xs text-amber-600/70 dark:text-amber-500 mt-1">crédito potencial</p>
                  </CardContent>
                </Card>
                <Card className="bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
                  <CardContent className="pt-5">
                    <p className="text-xs text-blue-700 dark:text-blue-400 font-medium mb-1">ICMS estimado</p>
                    <p className="text-2xl font-bold text-blue-700 dark:text-blue-400" data-testid="text-icms-credit">
                      {formatCurrency(result.estimatedIcmsCredit)}
                    </p>
                    <p className="text-xs text-blue-600/70 dark:text-blue-500 mt-1">crédito potencial</p>
                  </CardContent>
                </Card>
              </div>

              <Card className="border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/20">
                <CardContent className="pt-5">
                  <div className="flex items-center gap-3">
                    <TrendingUp className="h-8 w-8 text-emerald-600" />
                    <div>
                      <p className="text-sm text-emerald-700 dark:text-emerald-400">Total de créditos estimados</p>
                      <p className="text-3xl font-bold text-emerald-700 dark:text-emerald-400" data-testid="text-total-credit">
                        {formatCurrency(result.totalEstimatedCredit)}
                      </p>
                      <p className="text-xs text-emerald-600/70 dark:text-emerald-500">{result.itemCount} itens em {result.uploadFileName}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-amber-200 dark:border-amber-900">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2 text-amber-700 dark:text-amber-400">
                    <AlertTriangle className="h-4 w-4" /> Impacto da Reforma Tributária 2026
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{result.reformImpact}</p>
                </CardContent>
              </Card>

              {result.aiAnalysis && (
                <Card className="border-purple-200 dark:border-purple-800">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-purple-700 dark:text-purple-400">
                      <Brain className="h-5 w-5" /> Análise do Consultor IA
                    </CardTitle>
                    <CardDescription>Análise personalizada com base no regime, setor e perfil de clientes</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-1" data-testid="text-ai-analysis">
                      {renderMarkdown(result.aiAnalysis)}
                    </div>
                  </CardContent>
                </Card>
              )}
              
              <Card className="border-dashed">
                <CardContent className="pt-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Clock className="h-4 w-4 text-amber-500 shrink-0" />
                    <p className="text-xs font-semibold">Prazo retroativo: 5 anos</p>
                  </div>
                  <p className="text-xs text-muted-foreground">Créditos tributários podem ser recuperados retroativamente por até 5 anos (CTN arts. 165-168), corrigidos pela taxa SELIC. Para valores significativos, avalie ação administrativa via PER/DCOMP ou ação judicial com advogado tributarista.</p>
                </CardContent>
              </Card>

              <Card className="border-dashed border-muted bg-muted/20">
                <CardContent className="pt-4 flex items-start gap-2">
                  <Info className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-muted-foreground">{result.disclaimer}</p>
                </CardContent>
              </Card>
            </>
          ) : (
            <Card className="border-dashed flex items-center justify-center h-full min-h-64">
              <CardContent className="py-16 text-center">
                <TrendingUp className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
                <p className="text-muted-foreground">Selecione a empresa e o arquivo para analisar o potencial de créditos</p>
                <p className="text-xs text-amber-600 mt-2">Inclui análise de impacto da Reforma Tributária 2026</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
