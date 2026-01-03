import { useState } from "react";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Filter, FileCheck, ArrowRight, DollarSign } from "lucide-react";
import { useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function SupplierQuotesList() {
  const [search, setSearch] = useState("");
  const [_, setLocation] = useLocation();

  const { data: quotes = [], isLoading } = useQuery({
    queryKey: ['quotes'],
    queryFn: async () => [],
  });

  const filteredQuotes = (quotes as any[]).filter((q: any) => 
    q.rfqTitle?.toLowerCase().includes(search.toLowerCase()) ||
    q.buyerName?.toLowerCase().includes(search.toLowerCase())
  );

  const statusConfig: Record<string, { label: string; className: string }> = {
    draft: { label: "Rascunho", className: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
    submitted: { label: "Enviada", className: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
    accepted: { label: "Aceita", className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
    rejected: { label: "Recusada", className: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" },
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight" data-testid="title-quotes">
            Minhas Cotações
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            Acompanhe as propostas enviadas aos compradores
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="premium-shadow-sm">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                <FileCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold">{filteredQuotes.length}</p>
                <p className="text-xs text-muted-foreground">Total de cotações</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="premium-shadow-sm">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                <DollarSign className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold">{filteredQuotes.filter((q: any) => q.status === 'accepted').length}</p>
                <p className="text-xs text-muted-foreground">Aceitas</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="premium-shadow-sm">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500">
                <FileCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold">{filteredQuotes.filter((q: any) => q.status === 'submitted').length}</p>
                <p className="text-xs text-muted-foreground">Aguardando</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar cotações..." 
            className="pl-10 h-11 rounded-xl bg-background" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-testid="input-search-quotes"
          />
        </div>
        <Button variant="outline" className="gap-2 h-11 rounded-xl">
          <Filter className="h-4 w-4" /> Filtrar
        </Button>
      </div>

      {filteredQuotes.length === 0 && !isLoading ? (
        <Card className="premium-shadow-md">
          <CardContent className="py-16 text-center">
            <div className="h-16 w-16 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
              <FileCheck className="h-8 w-8 text-muted-foreground/50" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Nenhuma cotação enviada</h3>
            <p className="text-muted-foreground text-sm max-w-md mx-auto">
              Suas cotações aparecerão aqui quando você responder a RFQs de compradores.
            </p>
          </CardContent>
        </Card>
      ) : (
        <DataTable 
          columns={[
            { 
              header: "RFQ", 
              cell: (row: any) => (
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 shrink-0">
                    <FileCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{row.rfqTitle || 'Cotação'}</p>
                    <p className="text-xs text-muted-foreground truncate">{row.buyerName || 'Comprador'}</p>
                  </div>
                </div>
              )
            },
            { 
              header: "Valor", 
              cell: (row: any) => (
                <span className="font-semibold">
                  R$ {(row.totalValue || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              )
            },
            { 
              header: "Status", 
              cell: (row: any) => {
                const config = statusConfig[row.status] || statusConfig.draft;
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
                  data-testid={`button-view-quote-${row.id}`}
                >
                  Ver <ArrowRight className="h-3 w-3" />
                </Button>
              ),
              className: "w-[80px]"
            }
          ]}
          data={filteredQuotes}
          isLoading={isLoading}
          emptyMessage="Nenhuma cotação encontrada."
        />
      )}
    </div>
  );
}
