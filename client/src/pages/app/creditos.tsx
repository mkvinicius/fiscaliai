import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { TrendingUp, Loader2, Brain, AlertTriangle, Building2, FileText, Info, Printer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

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
                    <CardDescription>Recomendação gerada por inteligência artificial</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3" data-testid="text-ai-analysis">
                      {result.aiAnalysis.split("\n").map((line: string, i: number) => {
                        const trimmed = line.trim();
                        if (!trimmed) return null;
                        if (trimmed.startsWith("# ")) return <h3 key={i} className="text-lg font-bold mt-4">{trimmed.replace(/^#+ /, "")}</h3>;
                        if (trimmed.startsWith("## ")) return <h4 key={i} className="text-base font-semibold mt-3">{trimmed.replace(/^#+ /, "")}</h4>;
                        if (/^\d+\./.test(trimmed)) return <p key={i} className="text-sm text-muted-foreground leading-relaxed pl-4">{trimmed.replace(/\*\*(.*?)\*\*/g, "$1")}</p>;
                        return <p key={i} className="text-sm text-muted-foreground leading-relaxed">{trimmed.replace(/\*\*(.*?)\*\*/g, "$1")}</p>;
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}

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
