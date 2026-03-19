import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Building2, FileSearch, Calculator, TrendingUp, ArrowRight, AlertTriangle, CheckCircle2, Circle, ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

function OnboardingChecklist({ stats }: { stats: any }) {
  const steps = [
    {
      id: "company",
      label: "Cadastre sua primeira empresa",
      done: (stats?.totalCompanies || 0) > 0,
      href: "/app/empresas",
      cta: "Cadastrar Empresa",
    },
    {
      id: "upload",
      label: "Faça upload de uma NF-e para auditoria",
      done: (stats?.totalUploads || 0) > 0,
      href: "/app/auditor",
      cta: "Ir para Auditor",
    },
    {
      id: "simulation",
      label: "Rode sua primeira simulação de regime",
      done: (stats?.totalSimulations || 0) > 0,
      href: "/app/simulador",
      cta: "Simular Regime",
    },
  ];

  const allDone = steps.every((s) => s.done);
  if (allDone) return null;

  const doneCount = steps.filter((s) => s.done).length;

  return (
    <Card className="border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20" data-testid="card-onboarding">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            Primeiros Passos
          </CardTitle>
          <Badge variant="secondary" className="text-xs">{doneCount}/{steps.length} concluídos</Badge>
        </div>
        <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1.5 mt-2">
          <div
            className="bg-emerald-500 h-1.5 rounded-full transition-all"
            style={{ width: `${(doneCount / steps.length) * 100}%` }}
          />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {steps.map((step) => (
            <div key={step.id} className="flex items-center justify-between gap-3" data-testid={`onboarding-step-${step.id}`}>
              <div className="flex items-center gap-3">
                {step.done ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                ) : (
                  <Circle className="h-5 w-5 text-slate-300 dark:text-slate-600 shrink-0" />
                )}
                <span className={`text-sm ${step.done ? "line-through text-muted-foreground" : ""}`}>
                  {step.label}
                </span>
              </div>
              {!step.done && (
                <Link href={step.href}>
                  <Button size="sm" variant="outline" className="shrink-0 text-xs h-7 px-2" data-testid={`button-onboarding-${step.id}`}>
                    {step.cta} <ChevronRight className="h-3 w-3 ml-1" />
                  </Button>
                </Link>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api.getDashboard(),
  });

  if (isLoading) {
    return (
      <div className="space-y-6" data-testid="dashboard-loading">
        <Skeleton className="h-8 w-48" />
        <div className="grid md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32" />)}
        </div>
      </div>
    );
  }

  const stats = data?.stats;
  const hasCompanies = (stats?.totalCompanies || 0) > 0;

  return (
    <div className="space-y-8" data-testid="dashboard-page">
      <div>
        <h1 className="text-3xl font-bold tracking-tight" data-testid="text-dashboard-title">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Visão geral da saúde fiscal das suas empresas</p>
      </div>

      <OnboardingChecklist stats={stats} />

      {!hasCompanies ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Building2 className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Comece cadastrando sua empresa</h3>
            <p className="text-muted-foreground mb-6 max-w-md">Adicione sua primeira empresa para fazer upload de NF-e e começar a encontrar economia fiscal.</p>
            <Link href="/app/empresas">
              <Button className="bg-emerald-600 hover:bg-emerald-700" data-testid="button-add-first-company">
                Cadastrar Empresa <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Empresas</CardTitle>
                <Building2 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold" data-testid="text-total-companies">{stats?.totalCompanies || 0}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">NF-e Analisadas</CardTitle>
                <FileSearch className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold" data-testid="text-total-uploads">{stats?.totalUploads || 0}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Problemas Encontrados</CardTitle>
                <AlertTriangle className="h-4 w-4 text-amber-500" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-amber-600" data-testid="text-total-issues">{stats?.totalIssues || 0}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Economia Potencial</CardTitle>
                <TrendingUp className="h-4 w-4 text-emerald-500" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-emerald-600" data-testid="text-total-savings">
                  R$ {parseFloat(stats?.totalSavings || "0").toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileSearch className="h-5 w-5 text-blue-600" />
                  Auditor NCM
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">Faça upload de NF-e para identificar classificações incorretas de NCM e oportunidades de economia.</p>
                <Link href="/app/auditor">
                  <Button className="bg-blue-600 hover:bg-blue-700" data-testid="button-go-auditor">
                    Ir para Auditor <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="h-5 w-5 text-purple-600" />
                  Simulador de Regime
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">Compare Simples, Lucro Presumido e Lucro Real para encontrar o regime tributário ideal.</p>
                <Link href="/app/simulador">
                  <Button className="bg-purple-600 hover:bg-purple-700" data-testid="button-go-simulator">
                    Ir para Simulador <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>

          {data?.recentSimulations && data.recentSimulations.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Simulações Recentes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {data.recentSimulations.map((sim) => {
                    const regimeLabel = (r: string | undefined) => {
                      if (r === "simples") return "Simples Nacional";
                      if (r === "presumido") return "Lucro Presumido";
                      if (r === "real") return "Lucro Real";
                      return r || "-";
                    };
                    return (
                      <div key={sim.id} className="flex items-center justify-between py-2 border-b last:border-0">
                        <div>
                          <p className="font-medium">Receita: R$ {parseFloat(sim.annualRevenue).toLocaleString("pt-BR")}</p>
                          <p className="text-sm text-muted-foreground">
                            {regimeLabel(sim.currentRegime)} → {regimeLabel(sim.bestRegime)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-emerald-600">
                            {parseFloat(sim.potentialSaving || "0") > 0 ? `R$ ${parseFloat(sim.potentialSaving || "0").toLocaleString("pt-BR", { minimumFractionDigits: 2 })}/ano` : "Regime ideal"}
                          </p>
                          <p className="text-xs text-muted-foreground">{new Date(sim.createdAt).toLocaleDateString("pt-BR")}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
