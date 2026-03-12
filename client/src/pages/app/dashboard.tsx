import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Building2, FileSearch, Calculator, TrendingUp, ArrowRight, AlertTriangle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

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
