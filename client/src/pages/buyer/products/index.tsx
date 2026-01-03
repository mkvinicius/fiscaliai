import { useState } from "react";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Filter, MoreHorizontal, Package, AlertTriangle } from "lucide-react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";

export default function ProductsList() {
  const [search, setSearch] = useState("");

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products'],
    queryFn: () => api.getProducts(),
  });

  const filteredProducts = products.filter((p: any) => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.sku.toLowerCase().includes(search.toLowerCase())
  );

  const MobileProductCard = (row: any, index: number) => {
    const isLowStock = row.currentQty <= row.minQty;
    
    return (
      <Card className={`premium-shadow-sm active:scale-[0.98] transition-all ${isLowStock ? 'border-destructive/30' : ''}`}>
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className={`h-12 w-12 rounded-xl flex items-center justify-center shrink-0 ${isLowStock ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'}`}>
              {isLowStock ? <AlertTriangle className="h-6 w-6" /> : <Package className="h-6 w-6" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-base truncate">{row.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{row.sku}</p>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-8 w-8 p-0 rounded-lg shrink-0" data-testid={`button-product-menu-${row.id}`}>
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="rounded-xl">
                    <DropdownMenuItem className="rounded-lg">Editar Detalhes</DropdownMenuItem>
                    <DropdownMenuItem className="rounded-lg">Ver Histórico</DropdownMenuItem>
                    <DropdownMenuItem className="rounded-lg text-destructive">Excluir</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              
              <div className="flex items-center justify-between mt-3 pt-3 border-t">
                <div className="flex items-center gap-4">
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase">Estoque</p>
                    <p className={`font-semibold text-sm ${isLowStock ? 'text-destructive' : ''}`}>
                      {row.currentQty} {row.unit}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase">Mínimo</p>
                    <p className="text-sm text-muted-foreground">{row.minQty} {row.unit}</p>
                  </div>
                </div>
                {isLowStock && (
                  <Badge variant="destructive" className="text-[10px] h-5 px-2 rounded-md">
                    Baixo
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight" data-testid="title-products">
            Produtos
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            Gerencie seu catálogo e níveis de estoque
          </p>
        </div>
        <Link href="/app/buyer/products/new">
          <Button className="w-full sm:w-auto gap-2 shadow-lg shadow-primary/20 h-11 sm:h-10" data-testid="button-new-product">
            <Plus className="h-4 w-4" /> Adicionar Produto
          </Button>
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar por nome ou SKU..." 
            className="pl-10 h-11 rounded-xl bg-background" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-testid="input-search-products"
          />
        </div>
        <Button variant="outline" className="gap-2 h-11 rounded-xl">
          <Filter className="h-4 w-4" /> Filtrar
        </Button>
      </div>

      <DataTable 
        columns={[
          { 
            header: "Produto", 
            cell: (row: any) => (
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <Package className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold">{row.name}</p>
                  <p className="text-xs text-muted-foreground">{row.sku}</p>
                </div>
              </div>
            )
          },
          { 
            header: "Estoque", 
            cell: (row: any) => (
              <div className="flex items-center gap-2">
                <span className={`font-semibold ${row.currentQty <= row.minQty ? "text-destructive" : ""}`}>
                  {row.currentQty}
                </span>
                <span className="text-muted-foreground">{row.unit}</span>
                {row.currentQty <= row.minQty && (
                   <Badge variant="destructive" className="text-[10px] h-5 px-2 rounded-md">
                     Baixo
                   </Badge>
                )}
              </div>
            )
          },
          { 
            header: "Mínimo", 
            cell: (row: any) => (
              <span className="text-muted-foreground">{row.minQty} {row.unit}</span>
            )
          },
          { 
            header: "Alvo", 
            cell: (row: any) => (
              <span className="text-muted-foreground">{row.targetQty} {row.unit}</span>
            )
          },
          { 
            header: "", 
            cell: (row: any) => (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-8 w-8 p-0 rounded-lg" data-testid={`button-product-menu-${row.id}`}>
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="rounded-xl">
                  <DropdownMenuItem className="rounded-lg">Editar Detalhes</DropdownMenuItem>
                  <DropdownMenuItem className="rounded-lg">Ver Histórico</DropdownMenuItem>
                  <DropdownMenuItem className="rounded-lg text-destructive">Excluir</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ),
            className: "w-[50px]"
          }
        ]}
        data={filteredProducts}
        isLoading={isLoading}
        emptyMessage="Nenhum produto cadastrado ainda."
        mobileCard={MobileProductCard}
      />
    </div>
  );
}
