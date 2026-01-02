import { useState } from "react";
import { useApp } from "@/lib/store";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Filter, Eye } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";

export default function SupplierRFQList() {
  const { rfqs, rfqInvites, currentUser, markInviteViewed } = useApp();
  const [search, setSearch] = useState("");
  const [_, setLocation] = useLocation();

  // Filter RFQs where this supplier has an invite
  const myInvites = rfqInvites.filter(inv => inv.supplierOrgId === currentUser?.currentOrgId);
  const myRfqIds = myInvites.map(inv => inv.rfqId);

  const myRfqs = rfqs
    .filter(r => myRfqIds.includes(r.id))
    .filter(r => r.title.toLowerCase().includes(search.toLowerCase()));

  const handleView = (row: any) => {
    markInviteViewed(row.id, currentUser!.currentOrgId);
    setLocation(`/app/supplier/rfqs/${row.id}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-display tracking-tight">Caixa de Entrada (RFQs)</h1>
          <p className="text-muted-foreground">Responda a solicitações de potenciais clientes.</p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar RFQs..." 
            className="pl-9" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button variant="outline" className="gap-2">
          <Filter size={16} /> Filtrar
        </Button>
      </div>

      <DataTable 
        columns={[
          { header: "Cliente", accessorKey: "orgId", cell: () => "Acme Corp (Comprador)" },
          { header: "Título", accessorKey: "title", className: "font-medium" },
          { 
            header: "Status", 
            cell: (row) => {
               const invite = myInvites.find(i => i.rfqId === row.id);
               const isPending = invite?.status === 'pending';
               
               if (isPending) {
                 return <Badge className="bg-blue-500 hover:bg-blue-600">NOVO CONVITE</Badge>;
               }

               const labels = {
                draft: "RASCUNHO",
                open: "ABERTA",
                closed: "FECHADA",
                awarded: "CONCLUÍDA",
              }
              return (
                <Badge variant="secondary">
                  {labels[row.status]}
                </Badge>
              )
            }
          },
          { header: "Itens", cell: (row) => row.items.length },
          { header: "Vencimento", accessorKey: "dueDate", cell: (row) => new Date(row.dueDate).toLocaleDateString('pt-BR') },
          { 
            header: "Ações", 
            cell: (row) => (
              <Button size="sm" onClick={(e) => { e.stopPropagation(); handleView(row); }}>
                Responder
              </Button>
            ),
            className: "w-[100px]"
          }
        ]}
        data={myRfqs}
        onRowClick={(row) => handleView(row)}
      />
    </div>
  );
}
