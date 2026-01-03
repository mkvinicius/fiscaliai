import { useState } from "react";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Filter, ArrowUpRight, ArrowDownLeft, Plus, Package, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { KPICard } from "@/components/ui/kpi-card";

export default function MovementsList() {
  const [search, setSearch] = useState("");

  const { data: movements = [], isLoading } = useQuery({
    queryKey: ['movements'],
    queryFn: () => api.getMovements(),
  });

  const filteredMovements = (movements as any[]).filter((m: any) => 
    m.productName?.toLowerCase().includes(search.toLowerCase()) ||
    m.reason?.toLowerCase().includes(search.toLowerCase())
  );

  const entriesCount = filteredMovements.filter((m: any) => m.type === 'in').length;
  const exitsCount = filteredMovements.filter((m: any) => m.type === 'out').length;

  const typeConfig: Record<string, { label: string; className: string; icon: any }> = {
    in: { label: "Entrada", className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400", icon: ArrowDownLeft },
    out: { label: "Saída", className: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400", icon: ArrowUpRight },
  };

  const MobileMovementCard = (row: any, index: number) => {
    const config = typeConfig[row.type] || typeConfig.in;
    const Icon = config.icon;
    
    return (
      <Card className="premium-shadow-sm active:scale-[0.98] transition-all">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className={`h-12 w-12 rounded-xl flex items-center justify-center shrink-0 ${row.type === 'in' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'}`}>
              <Icon className="h-6 w-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-base truncate">{row.productName || 'Produto'}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">{row.reason || 'Movimentação'}</p>
                </div>
                <Badge variant="secondary" className={`rounded-md font-medium text-[10px] shrink-0 ${config.className}`}>
                  {config.label}
                </Badge>
              </div>
              
              <div className="flex items-center justify-between mt-3 pt-3 border-t">
                <div className="flex items-center gap-3">
                  <span className={`font-semibold text-sm ${row.type === 'in' ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {row.type === 'in' ? '+' : '-'}{row.quantity} {row.unit || 'un'}
                  </span>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {row.createdAt ? new Date(row.createdAt).toLocaleDateString('pt-BR') : '-'}
                  </div>
                </div>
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
          <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight" data-testid="title-movements">
            Movimentações de Estoque
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            Acompanhe entradas e saídas do seu estoque
          </p>
        </div>
        <Button className="w-full sm:w-auto gap-2 shadow-lg shadow-primary/20 h-11 sm:h-10" data-testid="button-new-movement">
          <Plus className="h-4 w-4" /> Nova Movimentação
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <Card className="premium-shadow-sm">
          <CardContent className="p-3 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
              <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 shrink-0">
                <Package className="h-5 w-5" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-xl sm:text-2xl font-bold">{filteredMovements.length}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Total</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="premium-shadow-sm">
          <CardContent className="p-3 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0">
                <ArrowDownLeft className="h-5 w-5" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-xl sm:text-2xl font-bold">{entriesCount}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Entradas</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="premium-shadow-sm">
          <CardContent className="p-3 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 shrink-0">
                <ArrowUpRight className="h-5 w-5" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-xl sm:text-2xl font-bold">{exitsCount}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Saídas</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar movimentações..." 
            className="pl-10 h-11 rounded-xl bg-background" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-testid="input-search-movements"
          />
        </div>
        <Button variant="outline" className="gap-2 h-11 rounded-xl">
          <Filter className="h-4 w-4" /> Filtrar
        </Button>
      </div>

      {filteredMovements.length === 0 && !isLoading ? (
        <Card className="premium-shadow-md">
          <CardContent className="py-12 sm:py-16 text-center">
            <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
              <Package className="h-7 w-7 sm:h-8 sm:w-8 text-muted-foreground/50" />
            </div>
            <h3 className="font-semibold text-base sm:text-lg mb-2">Nenhuma movimentação registrada</h3>
            <p className="text-muted-foreground text-xs sm:text-sm max-w-md mx-auto px-4">
              As movimentações de estoque aparecerão aqui quando você registrar entradas ou saídas.
            </p>
          </CardContent>
        </Card>
      ) : (
        <DataTable 
          columns={[
            { 
              header: "Produto", 
              cell: (row: any) => {
                const config = typeConfig[row.type] || typeConfig.in;
                const Icon = config.icon;
                return (
                  <div className="flex items-center gap-3">
                    <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${row.type === 'in' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{row.productName || 'Produto'}</p>
                      <p className="text-xs text-muted-foreground truncate">{row.reason || 'Movimentação'}</p>
                    </div>
                  </div>
                )
              }
            },
            { 
              header: "Tipo", 
              cell: (row: any) => {
                const config = typeConfig[row.type] || typeConfig.in;
                return (
                  <Badge variant="secondary" className={`rounded-md font-medium ${config.className}`}>
                    {config.label}
                  </Badge>
                )
              }
            },
            { 
              header: "Quantidade", 
              cell: (row: any) => (
                <span className={`font-semibold ${row.type === 'in' ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {row.type === 'in' ? '+' : '-'}{row.quantity} {row.unit || 'un'}
                </span>
              )
            },
            { 
              header: "Data", 
              cell: (row: any) => (
                <span className="text-muted-foreground text-sm">
                  {row.createdAt ? new Date(row.createdAt).toLocaleDateString('pt-BR') : '-'}
                </span>
              )
            }
          ]}
          data={filteredMovements}
          isLoading={isLoading}
          emptyMessage="Nenhuma movimentação encontrada."
          mobileCard={MobileMovementCard}
        />
      )}
    </div>
  );
}
