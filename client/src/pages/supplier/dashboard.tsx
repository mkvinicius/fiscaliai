import { KPICard } from "@/components/ui/kpi-card";
import { useApp } from "@/lib/store";
import { DollarSign, FileText, ShoppingCart, TrendingUp } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";

export default function SupplierDashboard() {
  const { rfqs, orders, currentUser, quotes } = useApp();

  // Filter for this supplier
  const myRfqs = rfqs.filter(r => r.supplierIds.includes(currentUser!.currentOrgId) && r.status === 'open');
  const myOrders = orders.filter(o => o.supplierOrgId === currentUser!.currentOrgId);
  const myQuotes = quotes.filter(q => q.supplierOrgId === currentUser!.currentOrgId);

  const pendingOrders = myOrders.filter(o => o.status === 'pending');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold font-display tracking-tight">Painel do Fornecedor</h1>
        <div className="flex gap-2">
          <Link href="/app/supplier/rfqs">
            <Button>Ver Cotações (RFQs)</Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <KPICard 
          title="Oportunidades Abertas" 
          value={myRfqs.length} 
          icon={FileText}
          description="RFQs aguardando resposta"
          className="border-primary/20 bg-primary/5"
        />
        <KPICard 
          title="Pedidos Ativos" 
          value={pendingOrders.length} 
          icon={ShoppingCart}
          description="Pendente de entrega"
        />
        <KPICard 
          title="Taxa de Conversão" 
          value="32%" 
          icon={TrendingUp}
          trend={{ value: 2.5, isPositive: true }}
        />
        <KPICard 
          title="Vendas Totais (Ano)" 
          value="R$ 45.230" 
          icon={DollarSign}
        />
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-bold font-display">Oportunidades Recentes</h2>
        <DataTable 
          columns={[
            { header: "Cliente", accessorKey: "orgId", cell: () => "Acme Corp (Comprador)" }, // Mock name lookup
            { header: "Título da RFQ", accessorKey: "title" },
            { header: "Itens", cell: (row) => row.items.length },
            { header: "Vencimento", accessorKey: "dueDate", cell: (row) => new Date(row.dueDate).toLocaleDateString('pt-BR') },
            { 
              header: "Ação", 
              cell: (row) => (
                <Link href={`/app/supplier/rfqs/${row.id}`}>
                  <Button size="sm">Responder</Button>
                </Link>
              )
            }
          ]}
          data={myRfqs.slice(0, 5)}
        />
      </div>
    </div>
  );
}
