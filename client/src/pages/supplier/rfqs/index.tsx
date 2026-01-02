import { useState } from "react";
import { useApp } from "@/lib/store";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Filter, Eye } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";

export default function SupplierRFQList() {
  const { rfqs, currentUser } = useApp();
  const [search, setSearch] = useState("");
  const [_, setLocation] = useLocation();

  // Filter RFQs where this supplier is invited
  const myRfqs = rfqs
    .filter(r => r.supplierIds.includes(currentUser!.currentOrgId))
    .filter(r => r.title.toLowerCase().includes(search.toLowerCase()));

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
              const colors = {
                draft: "bg-slate-100 text-slate-700",
                open: "bg-green-100 text-green-700", // Open is good for suppliers
                closed: "bg-orange-100 text-orange-700",
                awarded: "bg-blue-100 text-blue-700",
              };
               const labels = {
                draft: "RASCUNHO",
                open: "ABERTA",
                closed: "FECHADA",
                awarded: "CONCLUÍDA",
              }
              return (
                <Badge variant="secondary" className={colors[row.status] || ""}>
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
              <Button size="sm" onClick={(e) => { e.stopPropagation(); setLocation(`/app/supplier/rfqs/${row.id}`); }}>
                Responder
              </Button>
            ),
            className: "w-[100px]"
          }
        ]}
        data={myRfqs}
        onRowClick={(row) => setLocation(`/app/supplier/rfqs/${row.id}`)}
      />
    </div>
  );
}
