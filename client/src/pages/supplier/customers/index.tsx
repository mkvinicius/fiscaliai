import { useState } from "react";
import { DataTable } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import { Search, Building2, Users, TrendingUp, DollarSign, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { FilterSheet } from "@/components/ui/filter-sheet";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "wouter";

const STATUS_OPTIONS = [
  { id: 'active', label: 'Ativo' },
  { id: 'inactive', label: 'Inativo' },
];

const MOCK_CUSTOMERS = [
  { id: "1", name: "Empresa Alpha Ltda", cnpj: "12.345.678/0001-99", totalOrders: 15, totalSpent: 45000, lastOrder: "2024-01-10", status: "active" },
  { id: "2", name: "Indústria Beta S.A.", cnpj: "98.765.432/0001-11", totalOrders: 8, totalSpent: 28000, lastOrder: "2024-01-08", status: "active" },
  { id: "3", name: "Comércio Gama ME", cnpj: "11.222.333/0001-44", totalOrders: 3, totalSpent: 5500, lastOrder: "2024-01-05", status: "inactive" },
];

export default function SupplierCustomersList() {
  const [search, setSearch] = useState("");
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);

  const filteredCustomers = MOCK_CUSTOMERS.filter((c) => {
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.cnpj.includes(search);
    const matchesStatus = selectedStatuses.length === 0 || selectedStatuses.includes(c.status);
    return matchesSearch && matchesStatus;
  });

  const totalRevenue = MOCK_CUSTOMERS.reduce((acc, c) => acc + c.totalSpent, 0);
  const activeCustomers = MOCK_CUSTOMERS.filter(c => c.status === 'active').length;

  const statusConfig: Record<string, { label: string; className: string }> = {
    active: { label: "Ativo", className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
    inactive: { label: "Inativo", className: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
  };

  const MobileCustomerCard = (row: any, index: number) => {
    const config = statusConfig[row.status] || statusConfig.active;
    
    return (
      <Link href={`/app/supplier/customers/${row.id}`} className="block">
        <Card className="premium-shadow-sm active:scale-[0.98] transition-all cursor-pointer hover:border-primary/30" data-testid={`card-customer-${row.id}`}>
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold text-lg shrink-0">
                {row.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-base truncate">{row.name}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{row.cnpj}</p>
                  </div>
                  <Badge variant="secondary" className={`rounded-md font-medium text-[10px] shrink-0 ${config.className}`}>
                    {config.label}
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
                      <p className="font-semibold text-emerald-600">R$ {row.totalSpent.toLocaleString('pt-BR')}</p>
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
                <p className="text-xl sm:text-2xl font-bold">{MOCK_CUSTOMERS.length}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Total</p>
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
                <p className="text-xl sm:text-2xl font-bold">{activeCustomers}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Ativos</p>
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
        <FilterSheet 
          statusOptions={STATUS_OPTIONS}
          selectedStatuses={selectedStatuses}
          onStatusChange={setSelectedStatuses}
          onClear={() => setSelectedStatuses([])}
        />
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
              cell: (row: any) => (
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-semibold shrink-0">
                    {row.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{row.name}</p>
                    <p className="text-xs text-muted-foreground">{row.cnpj}</p>
                  </div>
                </div>
              )
            },
            { 
              header: "Pedidos", 
              cell: (row: any) => (
                <span className="font-medium">{row.totalOrders}</span>
              )
            },
            { 
              header: "Total Gasto", 
              cell: (row: any) => (
                <span className="font-semibold text-emerald-600">R$ {row.totalSpent.toLocaleString('pt-BR')}</span>
              )
            },
            { 
              header: "Status", 
              cell: (row: any) => {
                const config = statusConfig[row.status] || statusConfig.active;
                return (
                  <Badge variant="secondary" className={`rounded-md font-medium ${config.className}`}>
                    {config.label}
                  </Badge>
                )
              }
            },
            { 
              header: "", 
              cell: (row: any) => (
                <Link href={`/app/supplier/customers/${row.id}`}>
                  <Button variant="ghost" size="sm" className="gap-1" data-testid={`button-view-customer-${row.id}`}>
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
