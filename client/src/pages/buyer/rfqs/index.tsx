import { useState } from "react";
import { useApp } from "@/lib/store";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Filter, FileText, Eye } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";

export default function RFQList() {
  const { rfqs, rfqInvites, currentUser } = useApp();
  const [search, setSearch] = useState("");
  const [_, setLocation] = useLocation();

  const filteredRFQs = rfqs
    .filter(r => r.orgId === currentUser?.currentOrgId)
    .filter(r => r.title.toLowerCase().includes(search.toLowerCase()));

  // Helper to count invites per RFQ
  const getInviteCount = (rfqId: string) => rfqInvites.filter(i => i.rfqId === rfqId).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-display tracking-tight">Cotações (RFQs)</h1>
          <p className="text-muted-foreground">Gerencie seus eventos de compras.</p>
        </div>
        <Link href="/app/buyer/rfqs/new">
          <Button className="gap-2">
            <Plus size={16} /> Nova Cotação
          </Button>
        </Link>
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
          { header: "Título", accessorKey: "title", className: "font-medium" },
          { 
            header: "Status", 
            cell: (row) => {
              const colors = {
                draft: "bg-slate-100 text-slate-700",
                open: "bg-blue-100 text-blue-700",
                closed: "bg-orange-100 text-orange-700",
                awarded: "bg-green-100 text-green-700",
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
          { header: "Criado em", accessorKey: "createdAt", cell: (row) => new Date(row.createdAt).toLocaleDateString('pt-BR') },
          { header: "Vencimento", accessorKey: "dueDate", cell: (row) => new Date(row.dueDate).toLocaleDateString('pt-BR') },
          { header: "Itens", cell: (row) => row.items.length },
          { header: "Fornecedores", cell: (row) => getInviteCount(row.id) },
          { 
            header: "Ações", 
            cell: (row) => (
              <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setLocation(`/app/buyer/rfqs/${row.id}`); }}>
                <Eye className="h-4 w-4 mr-2" /> Ver
              </Button>
            ),
            className: "w-[100px]"
          }
        ]}
        data={filteredRFQs}
        onRowClick={(row) => setLocation(`/app/buyer/rfqs/${row.id}`)}
      />
    </div>
  );
}
