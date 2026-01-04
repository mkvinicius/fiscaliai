import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DataTable } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import { Search, Building2, Users, TrendingUp, DollarSign, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import type { Org } from "@shared/schema";

interface CustomerData {
  org: Org;
  totalOrders: number;
  totalValue: number;
  lastOrderDate: string | null;
}

export default function SupplierCustomersList() {
  const [search, setSearch] = useState("");

  const { data: customers = [], isLoading } = useQuery<CustomerData[]>({
    queryKey: ['/api/supplier/customers'],
  });

  const filteredCustomers = customers.filter((c) => {
    const matchesSearch = c.org.name.toLowerCase().includes(search.toLowerCase()) ||
      c.org.cnpj.includes(search);
    return matchesSearch;
  });

  const totalRevenue = customers.reduce((acc, c) => acc + c.totalValue, 0);
  const totalOrders = customers.reduce((acc, c) => acc + c.totalOrders, 0);

  if (isLoading) {
    return (
      <div className="space-y-6 sm:space-y-8">
        <div>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64 mt-2" />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
        <Skeleton className="h-11 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  const MobileCustomerCard = (row: CustomerData, index: number) => {
    return (
      <Link href={`/app/supplier/customers/${row.org.id}`} className="block">
        <Card className="premium-shadow-sm active:scale-[0.98] transition-all cursor-pointer hover:border-primary/30" data-testid={`card-customer-${row.org.id}`}>
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold text-lg shrink-0">
                {row.org.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-base truncate">{row.org.name}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{row.org.cnpj}</p>
                  </div>
                  <Badge variant="secondary" className="rounded-md font-medium text-[10px] shrink-0 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                    Ativo
                  </Badge>
                </div>
                
                <div className="flex items-center justify-between mt-3 pt-3 border-t text-sm">
                  <div className="flex items-center gap-4">
                    <div>
                      <span className="text-muted-foreground text-xs">Pedidos</span>
                      <p className="font-semibold">{row.totalOrders}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground text-xs">Total</span>
                      <p className="font-semibold text-emerald-600">R$ {row.totalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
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
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight" data-testid="title-customers">
          Meus Clientes
        </h1>
        <p className="text-muted-foreground mt-1 text-sm sm:text-base">
          Gerencie seus clientes compradores
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <Card className="premium-shadow-sm">
          <CardContent className="p-3 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
              <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 shrink-0">
                <Users className="h-5 w-5" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-xl sm:text-2xl font-bold">{customers.length}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Clientes</p>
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
                <p className="text-xl sm:text-2xl font-bold">{totalOrders}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Pedidos</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="premium-shadow-sm">
          <CardContent className="p-3 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 shrink-0">
                <DollarSign className="h-5 w-5" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-lg sm:text-xl font-bold">R$ {(totalRevenue / 1000).toFixed(0)}k</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Receita</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar clientes..." 
            className="pl-10 h-11 rounded-xl bg-background" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-testid="input-search-customers"
          />
        </div>
      </div>

      {filteredCustomers.length === 0 ? (
        <Card className="premium-shadow-md">
          <CardContent className="py-12 sm:py-16 text-center">
            <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
              <Building2 className="h-7 w-7 sm:h-8 sm:w-8 text-muted-foreground/50" />
            </div>
            <h3 className="font-semibold text-base sm:text-lg mb-2">Nenhum cliente encontrado</h3>
            <p className="text-muted-foreground text-xs sm:text-sm max-w-md mx-auto px-4">
              Seus clientes aparecerão aqui quando você receber pedidos de compradores.
            </p>
          </CardContent>
        </Card>
      ) : (
        <DataTable 
          columns={[
            { 
              header: "Cliente", 
              cell: (row: CustomerData) => (
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-semibold shrink-0">
                    {row.org.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{row.org.name}</p>
                    <p className="text-xs text-muted-foreground">{row.org.cnpj}</p>
                  </div>
                </div>
              )
            },
            { 
              header: "Pedidos", 
              cell: (row: CustomerData) => (
                <span className="font-medium">{row.totalOrders}</span>
              )
            },
            { 
              header: "Total Gasto", 
              cell: (row: CustomerData) => (
                <span className="font-semibold text-emerald-600">R$ {row.totalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
              )
            },
            { 
              header: "Último Pedido", 
              cell: (row: CustomerData) => (
                <span className="text-sm text-muted-foreground">
                  {row.lastOrderDate ? new Date(row.lastOrderDate).toLocaleDateString('pt-BR') : '-'}
                </span>
              )
            },
            { 
              header: "", 
              cell: (row: CustomerData) => (
                <Link href={`/app/supplier/customers/${row.org.id}`}>
                  <Button variant="ghost" size="sm" className="gap-1" data-testid={`button-view-customer-${row.org.id}`}>
                    Ver <ArrowRight className="h-3 w-3" />
                  </Button>
                </Link>
              )
            }
          ]}
          data={filteredCustomers}
          emptyMessage="Nenhum cliente encontrado."
          mobileCard={MobileCustomerCard}
        />
      )}
    </div>
  );
}
