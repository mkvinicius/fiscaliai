import { useState } from "react";
import { useApp } from "@/lib/store";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Filter, MoreHorizontal } from "lucide-react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export default function ProductsList() {
  const { products, currentUser } = useApp();
  const [search, setSearch] = useState("");

  // Filter products by current org and search
  const filteredProducts = products
    .filter(p => p.orgId === currentUser?.currentOrgId)
    .filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-display tracking-tight">Produtos</h1>
          <p className="text-muted-foreground">Gerencie seu catálogo e níveis de estoque.</p>
        </div>
        <Link href="/app/buyer/products/new">
          <Button className="gap-2">
            <Plus size={16} /> Adicionar Produto
          </Button>
        </Link>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar por nome ou SKU..." 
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
          { header: "Nome", accessorKey: "name", className: "font-medium" },
          { header: "SKU", accessorKey: "sku" },
          { 
            header: "Estoque", 
            cell: (row) => (
              <div className="flex items-center gap-2">
                <span className={row.currentQty <= row.minQty ? "text-destructive font-bold" : ""}>
                  {row.currentQty} {row.unit}
                </span>
                {row.currentQty <= row.minQty && (
                   <Badge variant="destructive" className="text-[10px] h-5 px-1.5">Baixo</Badge>
                )}
              </div>
            )
          },
          { header: "Alvo", accessorKey: "targetQty", cell: (row) => `${row.targetQty} ${row.unit}` },
          { 
            header: "Ações", 
            cell: (row) => (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-8 w-8 p-0">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem>Editar Detalhes</DropdownMenuItem>
                  <DropdownMenuItem>Ver Histórico</DropdownMenuItem>
                  <DropdownMenuItem className="text-destructive">Excluir</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ),
            className: "w-[50px]"
          }
        ]}
        data={filteredProducts}
      />
    </div>
  );
}
