import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Calculator, TrendingUp, Loader2, CheckCircle2, Brain, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

const SECTORS = [
  { value: "commerce", label: "Comércio (Anexo I)" },
  { value: "industry", label: "Indústria (Anexo II)" },
  { value: "services", label: "Serviços em geral (Anexo III/V — Fator R)" },
  { value: "services_liberal", label: "Serviços intelectuais/TI/consultoria (Anexo V)" },
  { value: "transport", label: "Transporte de cargas/passageiros (Anexo III)" },
  { value: "construction", label: "Construção civil / Limpeza / Vigilância (Anexo IV — CPP separada)" },
];

const CLIENT_PROFILES = [
  { value: "b2b", label: "B2B — Vendo principalmente para empresas" },
  { value: "b2c", label: "B2C — Vendo principalmente para consumidor final" },
  { value: "mixed", label: "Misto — B2B e B2C" },
];

const REGIMES = [
  { value: "simples", label: "Simples Nacional" },
  { value: "presumido", label: "Lucro Presumido" },
  { value: "real", label: "Lucro Real" },
];

export default function Simulador() {
  const { toast } = useToast();
  const [result, setResult] = useState<any>(null);
  const [form, setForm] = useState({
    annualRevenue: "",
    annualPayroll: "",
    annualExpenses: "",
    sector: "services",
    currentRegime: "simples",
    clientProfile: "mixed",
    cnae: "",
  });

  const { data: companies } = useQuery({
    queryKey: ["companies"],
    queryFn: () => api.getCompanies(),
  });

  const simulateMutation = useMutation({
    mutationFn: () => api.simulateRegime({
      annualRevenue: parseFloat(form.annualRevenue),
      annualPayroll: parseFloat(form.annualPayroll),
      annualExpenses: parseFloat(form.annualExpenses),
      sector: form.sector,
      currentRegime: form.currentRegime,
      clientProfile: form.clientProfile,
      cnae: form.cnae || undefined,
    }),
    onSuccess: (data) => {
      setResult(data.result);
      toast({ title: "Simulação concluída!", description: `Regime ideal: ${data.result.bestRegime}` });
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.annualRevenue || !form.annualPayroll || !form.annualExpenses) {
      toast({ title: "Dados incompletos", description: "Preencha todos os campos obrigatórios", variant: "destructive" });
      return;
    }
    simulateMutation.mutate();
  };

  const formatCurrency = (value: string | number | null | undefined) => {
    if (value === null || value === undefined) return "N/A";
    const num = typeof value === "string" ? parseFloat(value) : value;
    return `R$ ${num.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;
  };

  const loadFromCompany = (companyId: string) => {
    const company = companies?.find((c) => c.id === companyId);
    if (company) {
      setForm(prev => ({
        ...prev,
        annualRevenue: company.monthlyRevenue ? (parseFloat(company.monthlyRevenue) * 12).toString() : "",
        annualPayroll: company.monthlyPayroll ? (parseFloat(company.monthlyPayroll) * 12).toString() : "",
        annualExpenses: company.monthlyExpenses ? (parseFloat(company.monthlyExpenses) * 12).toString() : "",
        sector: company.sector || "services",
        currentRegime: company.regime || "simples",
        cnae: (company as any).cnae || "",
      }));
    }
  };

  const regimeLabel = (regime: string) => {
    if (regime === "simples") return "Simples Nacional";
    if (regime === "presumido") return "Lucro Presumido";
    return "Lucro Real";
  };

  return (
    <div className="space-y-6" data-testid="simulador-page">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Simulador de Regime Tributário</h1>
        <p className="text-muted-foreground mt-1">Compare Simples, Presumido e Real com análise de IA</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5 text-purple-600" /> Dados Financeiros
            </CardTitle>
            <CardDescription>Informe os dados anuais da empresa</CardDescription>
          </CardHeader>
          <CardContent>
            {companies && companies.length > 0 && (
              <div className="mb-6">
                <Label className="text-xs text-muted-foreground">Carregar dados de empresa cadastrada</Label>
                <Select onValueChange={loadFromCompany}>
                  <SelectTrigger><SelectValue placeholder="Selecionar empresa..." /></SelectTrigger>
                  <SelectContent>
                    {companies.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="revenue">Faturamento Anual (R$) *</Label>
                <Input id="revenue" type="number" placeholder="Ex: 1200000" value={form.annualRevenue} onChange={(e) => setForm({ ...form, annualRevenue: e.target.value })} required data-testid="input-revenue" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="payroll">Folha de Pagamento Anual (R$) *</Label>
                <Input id="payroll" type="number" placeholder="Ex: 360000" value={form.annualPayroll} onChange={(e) => setForm({ ...form, annualPayroll: e.target.value })} required data-testid="input-payroll" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="expenses">Despesas Anuais (R$) *</Label>
                <Input id="expenses" type="number" placeholder="Ex: 800000" value={form.annualExpenses} onChange={(e) => setForm({ ...form, annualExpenses: e.target.value })} required data-testid="input-expenses" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Setor</Label>
                  <Select value={form.sector} onValueChange={(v) => setForm({ ...form, sector: v })}>
                    <SelectTrigger data-testid="select-sector"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {SECTORS.map((s) => (
                        <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Regime Atual</Label>
                  <Select value={form.currentRegime} onValueChange={(v) => setForm({ ...form, currentRegime: v })}>
                    <SelectTrigger data-testid="select-regime"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {REGIMES.map((r) => (
                        <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1">
                  Perfil de Clientes
                  <span className="text-xs text-muted-foreground font-normal">(impacta análise da Reforma Tributária)</span>
                </Label>
                <Select value={form.clientProfile} onValueChange={(v) => setForm({ ...form, clientProfile: v })}>
                  <SelectTrigger data-testid="select-client-profile"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CLIENT_PROFILES.map((p) => (
                      <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="cnae" className="flex items-center gap-1">
                  CNAE Principal
                  <span className="text-xs text-muted-foreground font-normal">(opcional — determina setor automaticamente)</span>
                </Label>
                <Input
                  id="cnae"
                  placeholder="Ex: 4711-3/02"
                  value={form.cnae}
                  onChange={(e) => setForm({ ...form, cnae: e.target.value })}
                  className="font-mono"
                  data-testid="input-cnae"
                />
              </div>
              <Button type="submit" className="w-full bg-purple-600 hover:bg-purple-700" disabled={simulateMutation.isPending} data-testid="button-simulate">
                {simulateMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Analisando com IA...
                  </>
                ) : (
                  <>
                    <Brain className="h-4 w-4 mr-2" />
                    Simular com IA
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {result && (
          <div className="space-y-4">
            <Card className={`border-2 ${result.bestRegime === "simples" ? "border-emerald-500" : ""}`}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">Simples Nacional</CardTitle>
                    {result.simplesAnexo && <p className="text-xs text-muted-foreground mt-0.5">{result.simplesAnexo}</p>}
                  </div>
                  {result.bestRegime === "simples" && <Badge className="bg-emerald-600">Recomendado</Badge>}
                </div>
              </CardHeader>
              <CardContent>
                {result.simplesTotal ? (
                  <div className="space-y-2">
                    <div className="flex justify-between"><span className="text-muted-foreground">Imposto Total Estimado</span><span className="font-bold text-lg">{formatCurrency(result.simplesTotal)}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Alíquota Efetiva</span><span>{parseFloat(result.simplesRate).toFixed(2)}%</span></div>
                    {result.details?.fatorRUsed && (
                      <div className="flex justify-between text-sm pt-1 border-t">
                        <span className="text-muted-foreground flex items-center gap-1">
                          Fator R
                          <span className="text-xs text-blue-500">(Folha/Receita)</span>
                        </span>
                        <span className={`font-medium ${parseFloat(result.details.fatorR) >= 28 ? "text-emerald-600" : "text-amber-600"}`}>
                          {result.details.fatorR}% {parseFloat(result.details.fatorR) >= 28 ? "→ Anexo III" : "→ Anexo V"}
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-muted-foreground">Inelegível (faturamento acima de R$ 4,8M)</p>
                )}
              </CardContent>
            </Card>

            <Card className={`border-2 ${result.bestRegime === "presumido" ? "border-emerald-500" : ""}`}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">Lucro Presumido</CardTitle>
                    {result.details?.irpjPresumptionRate && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Presunção IRPJ: {result.details.irpjPresumptionRate}% | CSLL: {result.details.csllPresumptionRate}% | PIS/COFINS: 3,65% cumulativo
                      </p>
                    )}
                  </div>
                  {result.bestRegime === "presumido" && <Badge className="bg-emerald-600">Recomendado</Badge>}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between"><span className="text-muted-foreground">Imposto Total</span><span className="font-bold text-lg">{formatCurrency(result.presumidoTotal)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Alíquota Efetiva</span><span>{result.presumidoRate}%</span></div>
                  {result.details?.lc224Applies && (
                    <div className="flex items-start gap-1 pt-1 border-t">
                      <AlertTriangle className="h-3 w-3 text-amber-500 shrink-0 mt-0.5" />
                      <span className="text-xs text-amber-600 dark:text-amber-400">LC 224/2025 aplicada: receita acima de R$ 5M — presunção majorada (+10%) sobre o excedente</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className={`border-2 ${result.bestRegime === "real" ? "border-emerald-500" : ""}`}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Lucro Real</CardTitle>
                  {result.bestRegime === "real" && <Badge className="bg-emerald-600">Recomendado</Badge>}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between"><span className="text-muted-foreground">Imposto Total</span><span className="font-bold text-lg">{formatCurrency(result.realTotal)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Alíquota Efetiva</span><span>{result.realRate}%</span></div>
                  <div className="flex justify-between text-sm"><span className="text-muted-foreground">Créditos PIS/COFINS</span><span className="text-emerald-600">{formatCurrency(result.details?.creditsPisCofins)}</span></div>
                </div>
              </CardContent>
            </Card>

            {parseFloat(result.potentialSaving) > 0 && (
              <Card className="bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <TrendingUp className="h-8 w-8 text-emerald-600" />
                    <div>
                      <p className="text-sm text-emerald-700 dark:text-emerald-400">Economia potencial ao mudar para {regimeLabel(result.bestRegime)}</p>
                      <p className="text-3xl font-bold text-emerald-700 dark:text-emerald-400" data-testid="text-regime-saving">
                        {formatCurrency(result.potentialSaving)}/ano
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {parseFloat(result.potentialSaving) === 0 && (
              <Card className="bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
                <CardContent className="pt-6 flex items-center gap-3">
                  <CheckCircle2 className="h-8 w-8 text-blue-600" />
                  <div>
                    <p className="text-sm text-blue-700 dark:text-blue-400">Seu regime atual é o mais vantajoso!</p>
                    <p className="font-medium text-blue-700 dark:text-blue-400">Nenhuma mudança necessária</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {result.aiAnalysis && (
              <Card className="border-purple-200 dark:border-purple-800">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-purple-700 dark:text-purple-400">
                    <Brain className="h-5 w-5" /> Análise do Consultor IA
                  </CardTitle>
                  <CardDescription>Recomendação personalizada gerada por inteligência artificial</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3" data-testid="text-ai-analysis">
                    {result.aiAnalysis.split("\n").map((line: string, i: number) => {
                      const trimmed = line.trim();
                      if (!trimmed) return null;
                      if (trimmed.startsWith("# ")) return <h3 key={i} className="text-lg font-bold text-foreground mt-4">{trimmed.replace(/^#+ /, "")}</h3>;
                      if (trimmed.startsWith("## ")) return <h4 key={i} className="text-base font-semibold text-foreground mt-3">{trimmed.replace(/^#+ /, "")}</h4>;
                      if (trimmed.startsWith("### ")) return <h5 key={i} className="text-sm font-semibold text-foreground mt-2">{trimmed.replace(/^#+ /, "")}</h5>;
                      if (/^\d+\./.test(trimmed)) return <p key={i} className="text-sm text-muted-foreground leading-relaxed pl-4">{trimmed.replace(/\*\*(.*?)\*\*/g, "$1")}</p>;
                      return <p key={i} className="text-sm text-muted-foreground leading-relaxed">{trimmed.replace(/\*\*(.*?)\*\*/g, "$1")}</p>;
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {!result && (
          <Card className="border-dashed flex items-center justify-center">
            <CardContent className="py-16 text-center">
              <Brain className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-muted-foreground">Preencha os dados e clique em Simular para ver o comparativo</p>
              <p className="text-xs text-purple-600 mt-2">Inclui análise personalizada de IA</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
