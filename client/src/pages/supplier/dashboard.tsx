import { KPICard } from "@/components/ui/kpi-card";
import { useApp } from "@/lib/store";
import { FileText, ShoppingCart, Gift, Copy, Users, ArrowRight, CheckCircle } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { WelcomeModal } from "@/components/onboarding/welcome-modal";

export default function SupplierDashboard() {
  const { currentUser } = useApp();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const { data: referralProfile } = useQuery({
    queryKey: ['referral-profile'],
    queryFn: () => api.getReferralProfile(),
  });

  const { data: referralRegistrations = [] } = useQuery({
    queryKey: ['referral-registrations'],
    queryFn: () => api.getReferralRegistrations(),
  });

  const { data: referralCredits } = useQuery({
    queryKey: ['referral-credits'],
    queryFn: () => api.getReferralCredits(),
  });

  const { data: rfqs = [] } = useQuery({
    queryKey: ['rfqs'],
    queryFn: () => api.getRfqs(),
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['orders'],
    queryFn: () => api.getOrders(),
  });

  const pendingOrders = orders.filter((o: any) => o.status === 'pending');
  const openRfqs = rfqs.filter((r: any) => r.status === 'open');

  const copyReferralCode = async () => {
    if (referralProfile?.code) {
      await navigator.clipboard.writeText(referralProfile.code);
      setCopied(true);
      toast({
        title: "Código copiado!",
        description: "Compartilhe com compradores para ganhar R$ 199,90 por indicação.",
      });
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <>
    <WelcomeModal />
    <div className="space-y-6 sm:space-y-8">
      {/* Header - mobile optimizado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight" data-testid="title-supplier-dashboard">
            Painel do Fornecedor
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            Gerencie suas cotações e acompanhe suas vendas
          </p>
        </div>
        <Link href="/app/supplier/rfqs">
          <Button className="w-full sm:w-auto gap-2 shadow-lg shadow-primary/20 h-11 sm:h-10" data-testid="button-view-rfqs">
            <FileText className="h-4 w-4" />
            Ver Cotações
          </Button>
        </Link>
      </div>

      {/* KPIs - 2x2 no mobile, 4 colunas no desktop */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:gap-6 lg:grid-cols-4">
        <Link href="/app/supplier/rfqs" className="block">
          <KPICard 
            title="RFQs Abertas" 
            value={openRfqs.length} 
            icon={FileText}
            description="Aguardando cotação"
            iconClassName={openRfqs.length > 0 ? "bg-blue-500/10 text-blue-500" : undefined}
            className={`cursor-pointer hover:border-primary/30 transition-colors ${openRfqs.length > 0 ? "border-blue-200/50 bg-blue-50/50 dark:bg-blue-900/10" : ""}`}
            data-testid="kpi-open-rfqs"
          />
        </Link>
        <Link href="/app/supplier/orders" className="block">
          <KPICard 
            title="Pedidos Ativos" 
            value={pendingOrders.length} 
            icon={ShoppingCart}
            description="Pendente de entrega"
            iconClassName="bg-amber-500/10 text-amber-500"
            className="cursor-pointer hover:border-primary/30 transition-colors"
            data-testid="kpi-active-orders"
          />
        </Link>
        <Link href="/app/supplier/referrals" className="block">
          <KPICard 
            title="Indicados" 
            value={referralRegistrations.length} 
            icon={Users}
            description="Compradores"
            iconClassName="bg-violet-500/10 text-violet-500"
            className="cursor-pointer hover:border-primary/30 transition-colors"
            data-testid="kpi-referrals"
          />
        </Link>
        <Link href="/app/supplier/credits" className="block">
          <KPICard 
            title="Créditos" 
            value={`R$ ${referralCredits?.totalCredits || '0'}`}
            icon={Gift}
            description="Por indicações"
            className="cursor-pointer hover:border-primary/30 transition-colors border-success/30 bg-success/5"
            iconClassName="bg-success/10 text-success"
            data-testid="kpi-credits"
          />
        </Link>
      </div>

      {/* Card de Indicação - Mobile optimizado */}
      <Card className="overflow-hidden premium-shadow-lg relative">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/5 pointer-events-none" />
        <CardHeader className="relative pb-4 px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl sm:rounded-2xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/25 shrink-0">
                <Gift className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div>
                <CardTitle className="text-lg sm:text-xl font-bold">Programa de Indicações</CardTitle>
                <CardDescription className="mt-0.5 text-xs sm:text-sm">
                  Ganhe R$ 199,90 por cada comprador
                </CardDescription>
              </div>
            </div>
            <Badge variant="secondary" className="text-xs font-semibold w-fit">
              Bônus Ativo
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="relative px-4 sm:px-6">
          <div className="flex flex-col gap-4 p-4 sm:p-6 rounded-xl sm:rounded-2xl bg-muted/50 border">
            {/* Código de referência */}
            <div className="space-y-2">
              <p className="text-xs sm:text-sm font-medium text-muted-foreground">Seu código de indicação:</p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <code className="text-xl sm:text-3xl font-mono font-bold bg-background px-4 sm:px-6 py-3 rounded-xl border-2 border-dashed border-primary/30 text-center" data-testid="text-referral-code">
                  {referralProfile?.code || '...'}
                </code>
                <Button 
                  variant={copied ? "default" : "outline"}
                  size="lg"
                  onClick={copyReferralCode}
                  className="gap-2 rounded-xl h-12 sm:h-auto"
                  data-testid="button-copy-code"
                >
                  {copied ? (
                    <>
                      <CheckCircle className="h-4 w-4" />
                      Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copiar Código
                    </>
                  )}
                </Button>
              </div>
            </div>
            {/* Bônus */}
            <div className="text-center p-4 rounded-xl bg-success/10 border border-success/20">
              <p className="text-xs sm:text-sm text-muted-foreground font-medium">Bônus por indicação</p>
              <p className="text-2xl sm:text-4xl font-bold text-success font-display" data-testid="text-bonus-amount">
                R$ 199,90
              </p>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
            <Gift className="h-4 w-4 text-primary shrink-0" />
            <span>O comprador também ganha <strong className="text-foreground">1 mês grátis</strong>!</span>
          </div>
        </CardContent>
      </Card>

      {/* Cards de oportunidades e indicados */}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        {referralRegistrations.length > 0 && (
          <Card className="premium-shadow-md">
            <CardHeader className="pb-4 px-4 sm:px-6">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base sm:text-lg font-semibold">Compradores Indicados</CardTitle>
                  <CardDescription className="text-xs sm:text-sm">Empresas que usaram seu código</CardDescription>
                </div>
                <Badge variant="outline" className="font-mono">
                  {referralRegistrations.length}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 px-4 sm:px-6">
              {referralRegistrations.slice(0, 5).map((reg: any, index: number) => (
                <div 
                  key={reg.id || index}
                  className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl border transition-all hover:bg-muted/50"
                >
                  <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-semibold shrink-0">
                    {reg.buyerOrgName?.charAt(0) || 'E'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{reg.buyerOrgName}</p>
                    <p className="text-xs text-muted-foreground truncate">{reg.buyerOrgCnpj}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-success">+R$ {reg.bonusAmount}</p>
                    <p className="text-[10px] sm:text-xs text-muted-foreground">
                      {new Date(reg.createdAt).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <Card className="premium-shadow-md">
          <CardHeader className="pb-4 px-4 sm:px-6">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base sm:text-lg font-semibold">Oportunidades Recentes</CardTitle>
                <CardDescription className="text-xs sm:text-sm">RFQs abertas para você responder</CardDescription>
              </div>
              <Link href="/app/supplier/rfqs">
                <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground h-8 px-2 sm:px-3">
                  Ver Todas
                  <ArrowRight className="h-3 w-3" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 px-4 sm:px-6">
            {openRfqs.length > 0 ? (
              openRfqs.slice(0, 5).map((rfq: any) => (
                <Link key={rfq.id} href={`/app/supplier/rfqs/${rfq.id}`}>
                  <div className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl border transition-all hover:bg-muted/50 hover:border-primary/30 cursor-pointer group active:scale-[0.98]">
                    <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 shrink-0">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate group-hover:text-primary transition-colors">
                        {rfq.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {rfq.items?.length || 0} itens • Vence {new Date(rfq.dueDate).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                    <Button size="sm" variant="ghost" className="rounded-lg shrink-0 hidden sm:flex group-hover:bg-primary/10" data-testid={`button-respond-rfq-${rfq.id}`}>
                      Responder
                    </Button>
                    <ArrowRight className="h-4 w-4 text-muted-foreground sm:hidden" />
                  </div>
                </Link>
              ))
            ) : (
              <div className="text-center py-8">
                <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
                  <FileText className="h-7 w-7 sm:h-8 sm:w-8 text-muted-foreground/50" />
                </div>
                <p className="text-sm font-medium text-muted-foreground">Nenhuma oportunidade disponível</p>
                <p className="text-xs text-muted-foreground mt-1">Novas RFQs aparecerão aqui</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
    </>
  );
}
