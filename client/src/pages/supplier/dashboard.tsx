import { KPICard } from "@/components/ui/kpi-card";
import { useApp } from "@/lib/store";
import { FileText, ShoppingCart, Gift, Copy, Users } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function SupplierDashboard() {
  const { currentUser } = useApp();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const { data: referralProfile } = useQuery({
    queryKey: ['referral-profile'],
    queryFn: () => api.getReferralProfile(),
  });

  const { data: referralRegistrations } = useQuery({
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold font-display tracking-tight" data-testid="title-supplier-dashboard">Painel do Fornecedor</h1>
        <div className="flex gap-2">
          <Link href="/app/supplier/rfqs">
            <Button data-testid="button-view-rfqs">Ver Cotações (RFQs)</Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <KPICard 
          title="RFQs Abertas" 
          value={openRfqs.length} 
          icon={FileText}
          description="Aguardando cotação"
          className={openRfqs.length > 0 ? "border-blue-200 bg-blue-50 dark:bg-blue-900/20" : ""}
          data-testid="kpi-open-rfqs"
        />
        <KPICard 
          title="Pedidos Ativos" 
          value={pendingOrders.length} 
          icon={ShoppingCart}
          description="Pendente de entrega"
          data-testid="kpi-active-orders"
        />
        <KPICard 
          title="Compradores Indicados" 
          value={referralRegistrations?.length || 0} 
          icon={Users}
          description="Total de indicações"
          data-testid="kpi-referrals"
        />
        <KPICard 
          title="Créditos Ganhos" 
          value={`R$ ${referralCredits?.totalCredits || '0,00'}`}
          icon={Gift}
          description="Por indicações"
          className="border-green-200 bg-green-50 dark:bg-green-900/20"
          data-testid="kpi-credits"
        />
      </div>

      <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-transparent">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gift className="h-5 w-5 text-primary" />
            Programa de Indicações
          </CardTitle>
          <CardDescription>
            Indique compradores e ganhe R$ 199,90 de crédito por cada um que se cadastrar usando seu código!
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <div className="flex-1">
              <p className="text-sm text-muted-foreground mb-2">Seu código de indicação:</p>
              <div className="flex items-center gap-2">
                <code className="text-2xl font-mono font-bold bg-muted px-4 py-2 rounded-lg" data-testid="text-referral-code">
                  {referralProfile?.code || '...'}
                </code>
                <Button 
                  variant="outline" 
                  size="icon"
                  onClick={copyReferralCode}
                  data-testid="button-copy-code"
                >
                  <Copy className={`h-4 w-4 ${copied ? 'text-green-500' : ''}`} />
                </Button>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Bônus por indicação</p>
              <p className="text-2xl font-bold text-green-600" data-testid="text-bonus-amount">R$ 199,90</p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground mt-4">
            O comprador também ganha 1 mês grátis de assinatura ao usar seu código!
          </p>
        </CardContent>
      </Card>

      {referralRegistrations && referralRegistrations.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold font-display">Compradores Indicados</h2>
          <DataTable 
            columns={[
              { header: "Empresa", accessorKey: "buyerOrgName" },
              { header: "CNPJ", accessorKey: "buyerOrgCnpj" },
              { header: "Bônus Recebido", accessorKey: "bonusAmount", cell: (row: any) => `R$ ${row.bonusAmount}` },
              { header: "Data", accessorKey: "createdAt", cell: (row: any) => new Date(row.createdAt).toLocaleDateString('pt-BR') },
            ]}
            data={referralRegistrations}
            data-testid="table-referrals"
          />
        </div>
      )}

      <div className="space-y-4">
        <h2 className="text-xl font-bold font-display">Oportunidades Recentes</h2>
        {openRfqs.length > 0 ? (
          <DataTable 
            columns={[
              { header: "Título da RFQ", accessorKey: "title" },
              { header: "Itens", cell: (row: any) => row.items?.length || 0 },
              { header: "Vencimento", accessorKey: "dueDate", cell: (row: any) => new Date(row.dueDate).toLocaleDateString('pt-BR') },
              { 
                header: "Ação", 
                cell: (row: any) => (
                  <Link href={`/app/supplier/rfqs/${row.id}`}>
                    <Button size="sm" data-testid={`button-respond-rfq-${row.id}`}>Responder</Button>
                  </Link>
                )
              }
            ]}
            data={openRfqs.slice(0, 5)}
            data-testid="table-opportunities"
          />
        ) : (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              Nenhuma oportunidade disponível no momento.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
