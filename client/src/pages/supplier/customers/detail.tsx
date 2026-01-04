import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Building2, ShoppingCart, DollarSign, Clock, TrendingUp, ArrowRight, ChevronRight } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import type { Org, PurchaseOrder } from "@shared/schema";

interface CustomerDetailData {
  customer: Org;
  orders: PurchaseOrder[];
  totalOrders: number;
  totalValue: number;
}

export default function SupplierCustomerDetail() {
  const { id } = useParams<{ id: string }>();
  
  const { data, isLoading, error } = useQuery<CustomerDetailData>({
    queryKey: [`/api/supplier/customers/${id}`],
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-9 rounded-xl" />
          <div className="flex-1">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-32 mt-2" />
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-20 rounded-xl" />
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (!data || error) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Cliente não encontrado</p>
        <Link href="/app/supplier/customers">
          <Button variant="outline" className="mt-4">Voltar</Button>
        </Link>
      </div>
    );
  }

  const { customer, orders, totalOrders, totalValue } = data;

  const statusConfig: Record<string, { label: string; className: string }> = {
    pending: { label: "Pendente", className: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
    confirmed: { label: "Confirmado", className: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
    shipped: { label: "Enviado", className: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400" },
    delivered: { label: "Entregue", className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
    canceled: { label: "Cancelado", className: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" },
  };

  const pendingOrders = orders.filter(o => o.status === 'pending' || o.status === 'confirmed' || o.status === 'shipped').length;
  const deliveredOrders = orders.filter(o => o.status === 'delivered').length;

  const MobileOrderCard = (row: PurchaseOrder, index: number) => {
    const config = statusConfig[row.status] || statusConfig.pending;
    const items = (row.items as any[]) || [];
    
    return (
      <Link href={`/app/supplier/orders/${row.id}`} className="block">
        <Card className="premium-shadow-sm cursor-pointer hover:border-primary/30 transition-all active:scale-[0.98]" data-testid={`card-order-${row.id}`}>
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                <ShoppingCart className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-sm">#{row.id.slice(0, 8)}</p>
                  <Badge variant="secondary" className={`rounded-md font-medium text-[10px] ${config.className}`}>
                    {config.label}
                  </Badge>
                </div>
                <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                  <span>{items.length} itens</span>
                  <span>•</span>
                  <span>{new Date(row.createdAt).toLocaleDateString('pt-BR')}</span>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <p className="font-semibold text-emerald-600">
                    R$ {parseFloat(row.totalAmount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </Link>
    );
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex items-center gap-3">
        <Link href="/app/supplier/customers">
          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-xl sm:text-2xl font-bold font-display tracking-tight" data-testid="title-customer-detail">
            {customer.name}
          </h1>
          <p className="text-muted-foreground text-sm">{customer.cnpj}</p>
        </div>
        <Badge variant="secondary" className="rounded-lg font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
          Ativo
        </Badge>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <Card className="premium-shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 shrink-0">
                <ShoppingCart className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xl font-bold" data-testid="text-total-orders">{totalOrders}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Total Pedidos</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="premium-shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0">
                <DollarSign className="h-5 w-5" />
              </div>
              <div>
                <p className="text-lg font-bold text-emerald-600" data-testid="text-total-spent">
                  R$ {totalValue >= 1000 ? (totalValue / 1000).toFixed(1) + 'k' : totalValue.toFixed(2).replace('.', ',')}
                </p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Total Gasto</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="premium-shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 shrink-0">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xl font-bold">{pendingOrders}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Em Andamento</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="premium-shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xl font-bold">{deliveredOrders}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Entregues</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="premium-shadow-md">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-muted-foreground" />
            Histórico de Pedidos
          </CardTitle>
        </CardHeader>
        <CardContent>
          {orders.length === 0 ? (
            <div className="text-center py-8">
              <ShoppingCart className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground">Nenhum pedido encontrado</p>
            </div>
          ) : (
            <DataTable 
              columns={[
                { 
                  header: "Pedido", 
                  cell: (row: PurchaseOrder) => {
                    const items = (row.items as any[]) || [];
                    return (
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                          <ShoppingCart className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-semibold">#{row.id.slice(0, 8)}</p>
                          <p className="text-xs text-muted-foreground">{items.length} itens</p>
                        </div>
                      </div>
                    );
                  }
                },
                { 
                  header: "Data", 
                  cell: (row: PurchaseOrder) => (
                    <span className="text-sm">{new Date(row.createdAt).toLocaleDateString('pt-BR')}</span>
                  )
                },
                { 
                  header: "Valor", 
                  cell: (row: PurchaseOrder) => (
                    <span className="font-semibold text-emerald-600">
                      R$ {parseFloat(row.totalAmount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                  )
                },
                { 
                  header: "Status", 
                  cell: (row: PurchaseOrder) => {
                    const config = statusConfig[row.status] || statusConfig.pending;
                    return (
                      <Badge variant="secondary" className={`rounded-md font-medium ${config.className}`}>
                        {config.label}
                      </Badge>
                    )
                  }
                },
                { 
                  header: "", 
                  cell: (row: PurchaseOrder) => (
                    <Link href={`/app/supplier/orders/${row.id}`}>
                      <Button variant="ghost" size="sm" className="gap-1" data-testid={`button-view-order-${row.id}`}>
                        Ver <ArrowRight className="h-3 w-3" />
                      </Button>
                    </Link>
                  )
                }
              ]}
              data={orders}
              emptyMessage="Nenhum pedido encontrado."
              mobileCard={MobileOrderCard}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
