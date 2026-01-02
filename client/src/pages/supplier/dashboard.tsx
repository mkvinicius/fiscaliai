import { KPICard } from "@/components/ui/kpi-card";
import { useApp } from "@/lib/store";
import { DollarSign, FileText, ShoppingCart, TrendingUp } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";

export default function SupplierDashboard() {
  const { rfqs, orders, currentUser, quotes, rfqInvites } = useApp();

  // Filter for this supplier using invites
  const myInvites = rfqInvites.filter(i => i.supplierOrgId === currentUser!.currentOrgId);
  const myRfqIds = myInvites.map(i => i.rfqId);
  
  const myRfqs = rfqs.filter(r => myRfqIds.includes(r.id) && r.status === 'open');
  const myOrders = orders.filter(o => o.supplierOrgId === currentUser!.currentOrgId);
  
  const pendingOrders = myOrders.filter(o => o.status === 'pending');
  const newInvites = myInvites.filter(i => i.status === 'pending').length;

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
          title="Novos Convites" 
          value={newInvites} 
          icon={FileText}
          description="Aguardando visualização"
          className={newInvites > 0 ? "border-blue-200 bg-blue-50 dark:bg-blue-900/20" : ""}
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
