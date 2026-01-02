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
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-display tracking-tight" data-testid="title-supplier-dashboard">
            Painel do Fornecedor
          </h1>
          <p className="text-muted-foreground mt-1">
            Gerencie suas cotações e acompanhe suas vendas
          </p>
        </div>
        <Link href="/app/supplier/rfqs">
          <Button className="gap-2 shadow-lg shadow-primary/20" data-testid="button-view-rfqs">
            <FileText className="h-4 w-4" />
            Ver Cotações
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <KPICard 
          title="RFQs Abertas" 
          value={openRfqs.length} 
          icon={FileText}
          description="Aguardando cotação"
          iconClassName={openRfqs.length > 0 ? "bg-blue-500/10 text-blue-500" : undefined}
          className={openRfqs.length > 0 ? "border-blue-200/50 bg-blue-50/50 dark:bg-blue-900/10" : ""}
          data-testid="kpi-open-rfqs"
        />
        <KPICard 
          title="Pedidos Ativos" 
          value={pendingOrders.length} 
          icon={ShoppingCart}
          description="Pendente de entrega"
          iconClassName="bg-amber-500/10 text-amber-500"
          data-testid="kpi-active-orders"
        />
        <KPICard 
          title="Compradores Indicados" 
          value={referralRegistrations.length} 
          icon={Users}
          description="Total de indicações"
          iconClassName="bg-violet-500/10 text-violet-500"
          data-testid="kpi-referrals"
        />
        <KPICard 
          title="Créditos Ganhos" 
          value={`R$ ${referralCredits?.totalCredits || '0,00'}`}
          icon={Gift}
          description="Por indicações"
          className="border-success/30 bg-success/5"
          iconClassName="bg-success/10 text-success"
          data-testid="kpi-credits"
        />
      </div>

      <Card className="overflow-hidden premium-shadow-lg">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/5 pointer-events-none" />
        <CardHeader className="relative pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/25">
                <Gift className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-xl font-bold">Programa de Indicações</CardTitle>
                <CardDescription className="mt-0.5">
                  Ganhe R$ 199,90 por cada comprador que usar seu código
                </CardDescription>
              </div>
            </div>
            <Badge variant="secondary" className="text-xs font-semibold">
              Bônus Ativo
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="relative">
          <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-center justify-between p-6 rounded-2xl bg-muted/50 border">
            <div className="space-y-3">
              <p className="text-sm font-medium text-muted-foreground">Seu código de indicação:</p>
              <div className="flex items-center gap-3">
                <code className="text-3xl font-mono font-bold bg-background px-6 py-3 rounded-xl border-2 border-dashed border-primary/30" data-testid="text-referral-code">
                  {referralProfile?.code || '...'}
                </code>
                <Button 
                  variant={copied ? "default" : "outline"}
                  size="lg"
                  onClick={copyReferralCode}
                  className="gap-2 rounded-xl"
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
                      Copiar
                    </>
                  )}
                </Button>
              </div>
            </div>
            <div className="text-center lg:text-right p-4 rounded-xl bg-success/10 border border-success/20">
              <p className="text-sm text-muted-foreground font-medium">Bônus por indicação</p>
              <p className="text-4xl font-bold text-success font-display" data-testid="text-bonus-amount">
                R$ 199,90
              </p>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <Gift className="h-4 w-4 text-primary" />
            <span>O comprador também ganha <strong className="text-foreground">1 mês grátis</strong> de assinatura!</span>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {referralRegistrations.length > 0 && (
          <Card className="premium-shadow-md">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-semibold">Compradores Indicados</CardTitle>
                  <CardDescription>Empresas que usaram seu código</CardDescription>
                </div>
                <Badge variant="outline" className="font-mono">
                  {referralRegistrations.length}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {referralRegistrations.slice(0, 5).map((reg: any, index: number) => (
                <div 
                  key={reg.id || index}
                  className="flex items-center gap-4 p-4 rounded-xl border transition-all hover:bg-muted/50"
                >
                  <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-semibold shrink-0">
                    {reg.buyerOrgName?.charAt(0) || 'E'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{reg.buyerOrgName}</p>
                    <p className="text-xs text-muted-foreground">{reg.buyerOrgCnpj}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-success">+R$ {reg.bonusAmount}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(reg.createdAt).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <Card className="premium-shadow-md">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg font-semibold">Oportunidades Recentes</CardTitle>
                <CardDescription>RFQs abertas para você responder</CardDescription>
              </div>
              <Link href="/app/supplier/rfqs">
                <Button variant="ghost" size="sm" className="gap-1 text-muted-foreground">
                  Ver Todas
                  <ArrowRight className="h-3 w-3" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {openRfqs.length > 0 ? (
              openRfqs.slice(0, 5).map((rfq: any) => (
                <Link key={rfq.id} href={`/app/supplier/rfqs/${rfq.id}`}>
                  <div className="flex items-center gap-4 p-4 rounded-xl border transition-all hover:bg-muted/50 hover:border-primary/30 cursor-pointer group">
                    <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 shrink-0">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate group-hover:text-primary transition-colors">
                        {rfq.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {rfq.items?.length || 0} itens • Vence em {new Date(rfq.dueDate).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                    <Button size="sm" variant="ghost" className="rounded-lg shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" data-testid={`button-respond-rfq-${rfq.id}`}>
                      Responder
                    </Button>
                  </div>
                </Link>
              ))
            ) : (
              <div className="text-center py-8">
                <div className="h-16 w-16 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
                  <FileText className="h-8 w-8 text-muted-foreground/50" />
                </div>
                <p className="text-sm font-medium text-muted-foreground">Nenhuma oportunidade disponível</p>
                <p className="text-xs text-muted-foreground mt-1">Novas RFQs aparecerão aqui</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
