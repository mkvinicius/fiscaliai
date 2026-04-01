import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, CheckCircle2, Clock, Loader2, TrendingUp, ArrowRight, CalendarDays, Zap, Building2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";

const SECTORS = [
  { value: "commerce", label: "Comércio" },
  { value: "industry", label: "Indústria" },
  { value: "services", label: "Serviços em geral" },
  { value: "services_liberal", label: "Serviços intelectuais / TI" },
  { value: "transport", label: "Transporte" },
  { value: "construction", label: "Construção Civil / Limpeza" },
];

const REGIMES = [
  { value: "simples", label: "Simples Nacional" },
  { value: "presumido", label: "Lucro Presumido" },
  { value: "real", label: "Lucro Real" },
];

const formatCurrency = (value: string | number) => {
  const num = typeof value === "string" ? parseFloat(value) : value;
  return `R$ ${num.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
};

const TIMELINE_COLORS: Record<string, string> = {
  current: "bg-emerald-500",
  deadline: "bg-red-500",
  future: "bg-muted-foreground",
};

export default function Reforma2026() {
  const { toast } = useToast();
  const [result, setResult] = useState<any>(null);
  const [b2bPercentage, setB2bPercentage] = useState(50);
  const [form, setForm] = useState({
    annualRevenue: "",
    annualInsumos: "",
    sector: "services",
    currentRegime: "simples",
  });

  const assessMutation = useMutation({
    mutationFn: () => api.assessReforma2026({
      annualRevenue: form.annualRevenue,
      annualInsumos: form.annualInsumos,
      b2bPercentage,
      sector: form.sector,
      currentRegime: form.currentRegime,
    }),
    onSuccess: (data) => {
      setResult(data);
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.annualRevenue) {
      toast({ title: "Informe o faturamento anual", variant: "destructive" });
      return;
    }
    assessMutation.mutate();
  };

  const getRecommendationStyle = (rec: string) => {
    if (rec === "hybrid") return { color: "emerald", icon: CheckCircle2, label: "Regime Híbrido recomendado" };
    if (rec === "unified") return { color: "blue", icon: Building2, label: "Simples Unificado é suficiente" };
    return { color: "amber", icon: TrendingUp, label: "Avalie migração de regime" };
  };

  return (
    <div className="space-y-6 max-w-4xl" data-testid="reforma2026-page">
      <div>
        <div className="flex items-center gap-3 mb-1">
          <h1 className="text-3xl font-bold tracking-tight">Avaliação Reforma Tributária 2026</h1>
          <Badge className="bg-red-600 gap-1"><Clock className="h-3 w-3" /> Decisão: Set/2026</Badge>
        </div>
        <p className="text-muted-foreground">Descubra se sua empresa deve aderir ao Regime Híbrido (IBS/CBS fora do DAS) antes do prazo de setembro de 2026.</p>
      </div>

      <Alert className="border-red-200 bg-red-50 dark:bg-red-950/20 dark:border-red-800">
        <AlertTriangle className="h-4 w-4 text-red-600" />
        <AlertDescription className="text-red-800 dark:text-red-300">
          <strong>Prazo crítico:</strong> Empresas do Simples Nacional têm até <strong>setembro de 2026</strong> para decidir se adotam o Regime Híbrido. Quem não decidir fica automaticamente no Simples unificado e seus clientes B2B perdem o crédito integral de IBS/CBS a partir de 2027.
        </AlertDescription>
      </Alert>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-amber-500" /> Dados da Empresa
            </CardTitle>
            <CardDescription>Preencha para calcular o impacto da reforma no seu negócio</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label>Regime tributário atual</Label>
                <Select value={form.currentRegime} onValueChange={(v) => setForm({ ...form, currentRegime: v })}>
                  <SelectTrigger data-testid="select-regime">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REGIMES.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Setor de atuação</Label>
                <Select value={form.sector} onValueChange={(v) => setForm({ ...form, sector: v })}>
                  <SelectTrigger data-testid="select-sector">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SECTORS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Faturamento anual (R$) *</Label>
                <Input
                  type="number"
                  placeholder="Ex: 1200000"
                  value={form.annualRevenue}
                  onChange={(e) => setForm({ ...form, annualRevenue: e.target.value })}
                  required
                  data-testid="input-revenue"
                />
              </div>

              <div className="space-y-2">
                <Label>Compras/insumos tributáveis por ano (R$)
                  <span className="text-xs text-muted-foreground font-normal ml-2">matérias-primas, mercadorias, serviços</span>
                </Label>
                <Input
                  type="number"
                  placeholder="Ex: 400000"
                  value={form.annualInsumos}
                  onChange={(e) => setForm({ ...form, annualInsumos: e.target.value })}
                  data-testid="input-insumos"
                />
              </div>

              <div className="space-y-3">
                <Label>% de receita proveniente de vendas para empresas (B2B)
                  <span className="ml-3 font-bold text-emerald-600">{b2bPercentage}%</span>
                </Label>
                <Slider
                  value={[b2bPercentage]}
                  onValueChange={(v) => setB2bPercentage(v[0])}
                  min={0}
                  max={100}
                  step={5}
                  className="w-full"
                  data-testid="slider-b2b"
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>0% — Só B2C</span>
                  <span>50% — Misto</span>
                  <span>100% — Só B2B</span>
                </div>
              </div>

              <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700" disabled={assessMutation.isPending} data-testid="button-assess">
                {assessMutation.isPending
                  ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Calculando impacto...</>
                  : <><Zap className="h-4 w-4 mr-2" /> Calcular Impacto da Reforma</>}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4">
          {result ? (
            <>
              {(() => {
                const style = getRecommendationStyle(result.recommendation);
                const Icon = style.icon;
                return (
                  <Card className={`border-${style.color}-300 bg-${style.color}-50 dark:bg-${style.color}-950/20`}>
                    <CardContent className="pt-5">
                      <div className="flex items-start gap-3 mb-3">
                        <Icon className={`h-6 w-6 text-${style.color}-600 shrink-0 mt-0.5`} />
                        <div>
                          <p className={`font-bold text-${style.color}-800 dark:text-${style.color}-300`}>{style.label}</p>
                          <p className="text-sm text-muted-foreground mt-1">{result.recommendationReason}</p>
                        </div>
                      </div>
                      {result.urgency === "high" && (
                        <Badge className="bg-red-600 gap-1 text-xs"><Clock className="h-3 w-3" /> Decisão urgente — prazo: {result.deadline}</Badge>
                      )}
                    </CardContent>
                  </Card>
                );
              })()}

              <div className="grid grid-cols-2 gap-3">
                <Card className="bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200">
                  <CardContent className="pt-4">
                    <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">Crédito gerado p/ clientes B2B</p>
                    <p className="text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1" data-testid="text-credit-clients">
                      {formatCurrency(result.metrics.creditValueToClients)}/ano
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">em IBS/CBS que seus clientes aproveitam</p>
                  </CardContent>
                </Card>
                <Card className="bg-amber-50 dark:bg-amber-950/20 border-amber-200">
                  <CardContent className="pt-4">
                    <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">Impacto Split Payment</p>
                    <p className="text-xl font-bold text-amber-700 dark:text-amber-400 mt-1" data-testid="text-split-payment">
                      {formatCurrency(result.metrics.splitPaymentMonthly)}/mês
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">capital de giro "congelado" no recolhimento</p>
                  </CardContent>
                </Card>
                <Card className="bg-blue-50 dark:bg-blue-950/20 border-blue-200">
                  <CardContent className="pt-4">
                    <p className="text-xs text-blue-700 dark:text-blue-400 font-medium">Crédito s/ insumos comprados</p>
                    <p className="text-xl font-bold text-blue-700 dark:text-blue-400 mt-1" data-testid="text-credit-insumos">
                      {formatCurrency(result.metrics.creditOnInsumos)}/ano
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">a {result.metrics.ibsCbsRate}% sobre insumos tributáveis</p>
                  </CardContent>
                </Card>
                <Card className={`border-${parseFloat(result.metrics.netAnnualBenefit) >= 0 ? "emerald" : "red"}-200 bg-${parseFloat(result.metrics.netAnnualBenefit) >= 0 ? "emerald" : "red"}-50 dark:bg-${parseFloat(result.metrics.netAnnualBenefit) >= 0 ? "emerald" : "red"}-950/20`}>
                  <CardContent className="pt-4">
                    <p className={`text-xs font-medium text-${parseFloat(result.metrics.netAnnualBenefit) >= 0 ? "emerald" : "red"}-700`}>Benefício líquido estimado</p>
                    <p className={`text-xl font-bold text-${parseFloat(result.metrics.netAnnualBenefit) >= 0 ? "emerald" : "red"}-700 mt-1`} data-testid="text-net-benefit">
                      {formatCurrency(result.metrics.netAnnualBenefit)}/ano
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">créditos − custo admin. − custo financeiro</p>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-muted-foreground" /> Cronograma da Reforma
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {result.timeline.map((item: any, i: number) => (
                      <div key={i} className="flex gap-3 items-start">
                        <div className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${TIMELINE_COLORS[item.status] || "bg-muted-foreground"}`} />
                        <div>
                          <p className={`text-xs font-bold ${item.status === "deadline" ? "text-red-600" : item.status === "current" ? "text-emerald-600" : "text-muted-foreground"}`}>{item.date}</p>
                          <p className="text-xs text-muted-foreground leading-relaxed">{item.event}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Alert className="border-dashed">
                <AlertDescription className="text-xs text-muted-foreground">
                  Estimativas baseadas em alíquotas projetadas IBS/CBS (9,25% equivalente a partir de 2027). Os valores reais dependem das alíquotas definitivas a serem publicadas. Sempre tome decisões com orientação do seu contador.
                </AlertDescription>
              </Alert>
            </>
          ) : (
            <>
              <Card className="border-dashed flex items-center justify-center min-h-64">
                <CardContent className="py-16 text-center">
                  <CalendarDays className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
                  <p className="text-muted-foreground font-medium">Preencha os dados para calcular o impacto</p>
                  <p className="text-xs text-muted-foreground mt-2">Analisamos se o Regime Híbrido compensa para o seu negócio</p>
                </CardContent>
              </Card>

              <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/20">
                <CardContent className="pt-4">
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-2">O que é o Regime Híbrido?</p>
                  <div className="space-y-2 text-xs text-muted-foreground">
                    <div className="flex gap-2"><ArrowRight className="h-3 w-3 text-amber-500 shrink-0 mt-0.5" /><span>Simples Nacional mantém IRPJ, CSLL, CPP no DAS</span></div>
                    <div className="flex gap-2"><ArrowRight className="h-3 w-3 text-amber-500 shrink-0 mt-0.5" /><span>IBS e CBS são recolhidos separadamente (por fora do DAS)</span></div>
                    <div className="flex gap-2"><ArrowRight className="h-3 w-3 text-amber-500 shrink-0 mt-0.5" /><span>Clientes B2B podem aproveitar 100% do crédito de IBS/CBS</span></div>
                    <div className="flex gap-2"><ArrowRight className="h-3 w-3 text-amber-500 shrink-0 mt-0.5" /><span>Empresas que não optarem ficam no Simples unificado (sem crédito para clientes)</span></div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
