import { useState } from "react";
import { DataTable } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import { Search, ShoppingCart, ArrowRight, Package, TrendingUp, Clock } from "lucide-react";
import { useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FilterSheet } from "@/components/ui/filter-sheet";

const STATUS_OPTIONS = [
  { id: 'pending', label: 'Pendente' },
  { id: 'confirmed', label: 'Confirmado' },
  { id: 'shipped', label: 'Enviado' },
  { id: 'delivered', label: 'Entregue' },
  { id: 'cancelled', label: 'Cancelado' },
];

export default function SupplierOrdersList() {
  const [search, setSearch] = useState("");
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [_, setLocation] = useLocation();

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['/api/orders'],
  });

  const filteredOrders = (orders as any[]).filter((o: any) => {
    const matchesSearch = o.buyerName?.toLowerCase().includes(search.toLowerCase()) ||
      o.id?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = selectedStatuses.length === 0 || selectedStatuses.includes(o.status);
    return matchesSearch && matchesStatus;
  });

  const statusConfig: Record<string, { label: string; className: string }> = {
    pending: { label: "Pendente", className: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
    confirmed: { label: "Confirmado", className: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
    shipped: { label: "Enviado", className: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400" },
    delivered: { label: "Entregue", className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
    cancelled: { label: "Cancelado", className: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" },
  };

  const MobileOrderCard = (row: any, index: number) => {
    const config = statusConfig[row.status] || statusConfig.pending;
    
    return (
      <Card className="premium-shadow-sm active:scale-[0.98] transition-all">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <ShoppingCart className="h-6 w-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-base">#{row.id?.slice(-6) || 'N/A'}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">{row.buyerName || 'Comprador'}</p>
                </div>
                <Badge variant="secondary" className={`rounded-md font-medium text-[10px] shrink-0 ${config.className}`}>
                  {config.label}
                </Badge>
              </div>
              
              <div className="flex items-center justify-between mt-3 pt-3 border-t">
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-sm">
                    R$ {(parseFloat(row.totalAmount) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {row.createdAt ? new Date(row.createdAt).toLocaleDateString('pt-BR') : '-'}
                  </div>
                </div>
                <Button 
                  size="sm" 
                  variant="ghost"
                  className="gap-1 rounded-lg h-8 px-2"
                  onClick={(e) => { e.stopPropagation(); setLocation(`/app/supplier/orders/${row.id}`); }}
                  data-testid={`button-view-order-${row.id}`}
                >
                  Ver <ArrowRight className="h-3 w-3" />
                </Button>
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
          <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight" data-testid="title-orders">
            Pedidos de Venda
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            Gerencie os pedidos recebidos dos compradores
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <Card className="premium-shadow-sm">
          <CardContent className="p-3 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
              <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 shrink-0">
                <ShoppingCart className="h-5 w-5" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-xl sm:text-2xl font-bold">{filteredOrders.length}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Total</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="premium-shadow-sm">
          <CardContent className="p-3 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 shrink-0">
                <Package className="h-5 w-5" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-xl sm:text-2xl font-bold">{filteredOrders.filter((o: any) => o.status === 'pending').length}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Pendentes</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="premium-shadow-sm">
          <CardContent className="p-3 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-xl sm:text-2xl font-bold">{filteredOrders.filter((o: any) => o.status === 'delivered').length}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Entregues</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar pedidos..." 
            className="pl-10 h-11 rounded-xl bg-background" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-testid="input-search-orders"
          />
        </div>
        <FilterSheet 
          statusOptions={STATUS_OPTIONS}
          selectedStatuses={selectedStatuses}
          onStatusChange={setSelectedStatuses}
          onClear={() => setSelectedStatuses([])}
        />
      </div>

      {filteredOrders.length === 0 && !isLoading ? (
        <Card className="premium-shadow-md">
          <CardContent className="py-12 sm:py-16 text-center">
            <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
              <ShoppingCart className="h-7 w-7 sm:h-8 sm:w-8 text-muted-foreground/50" />
            </div>
            <h3 className="font-semibold text-base sm:text-lg mb-2">Nenhum pedido recebido</h3>
            <p className="text-muted-foreground text-xs sm:text-sm max-w-md mx-auto px-4">
              Seus pedidos de venda aparecerão aqui quando compradores aceitarem suas cotações.
            </p>
          </CardContent>
        </Card>
      ) : (
        <DataTable 
          columns={[
            { 
              header: "Pedido", 
              cell: (row: any) => (
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                    <ShoppingCart className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold truncate">#{row.id?.slice(-6) || 'N/A'}</p>
                    <p className="text-xs text-muted-foreground truncate">{row.buyerName || 'Comprador'}</p>
                  </div>
                </div>
              )
            },
            { 
              header: "Valor", 
              cell: (row: any) => (
                <span className="font-semibold">
                  R$ {(parseFloat(row.totalAmount) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              )
            },
            { 
              header: "Status", 
              cell: (row: any) => {
                const config = statusConfig[row.status] || statusConfig.pending;
                return (
                  <Badge variant="secondary" className={`rounded-md font-medium ${config.className}`}>
                    {config.label}
                  </Badge>
                )
              }
            },
            { 
              header: "Data", 
              cell: (row: any) => (
                <span className="text-muted-foreground text-sm">
                  {row.createdAt ? new Date(row.createdAt).toLocaleDateString('pt-BR') : '-'}
                </span>
              )
            },
            { 
              header: "", 
              cell: (row: any) => (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="gap-2 rounded-lg"
                  onClick={(e) => { e.stopPropagation(); setLocation(`/app/supplier/orders/${row.id}`); }}
                  data-testid={`button-view-order-${row.id}`}
                >
                  Ver <ArrowRight className="h-3 w-3" />
                </Button>
              ),
              className: "w-[80px]"
            }
          ]}
          data={filteredOrders}
          isLoading={isLoading}
          onRowClick={(row: any) => setLocation(`/app/supplier/orders/${row.id}`)}
          emptyMessage="Nenhum pedido encontrado."
          mobileCard={MobileOrderCard}
        />
      )}
    </div>
  );
}
