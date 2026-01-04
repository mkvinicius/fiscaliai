import { useState } from "react";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, FileText, ArrowRight, Sparkles, Clock } from "lucide-react";
import { useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { FilterSheet } from "@/components/ui/filter-sheet";

const STATUS_OPTIONS = [
  { id: 'open', label: 'Aberta' },
  { id: 'closed', label: 'Fechada' },
  { id: 'awarded', label: 'Concluída' },
];

export default function SupplierRFQList() {
  const [search, setSearch] = useState("");
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [_, setLocation] = useLocation();

  const { data: rfqs = [], isLoading } = useQuery({
    queryKey: ['rfqs'],
    queryFn: () => api.getRfqs(),
  });

  const rfqInvites: any[] = [];

  const myRfqs = rfqs.filter((r: any) => {
    const matchesSearch = r.title.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = selectedStatuses.length === 0 || selectedStatuses.includes(r.status);
    return matchesSearch && matchesStatus;
  });

  const handleView = (row: any) => {
    setLocation(`/app/supplier/rfqs/${row.id}`);
  };

  const statusConfig: Record<string, { label: string; className: string }> = {
    draft: { label: "Rascunho", className: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
    open: { label: "Aberta", className: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
    closed: { label: "Fechada", className: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
    awarded: { label: "Concluída", className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
  };

  const MobileRFQCard = (row: any, index: number) => {
    const invite = rfqInvites.find((i: any) => i.rfqId === row.id);
    const isNew = invite?.status === 'pending';
    const isOverdue = new Date(row.dueDate) < new Date();
    const isUrgent = !isOverdue && new Date(row.dueDate) < new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    const config = statusConfig[row.status] || statusConfig.draft;

    return (
      <Card 
        className="premium-shadow-sm active:scale-[0.98] transition-all"
        data-testid={`card-rfq-${row.id}`}
      >
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className={`h-12 w-12 rounded-xl flex items-center justify-center shrink-0 ${isNew ? "bg-primary/10 text-primary" : "bg-blue-500/10 text-blue-500"}`}>
              {isNew ? <Sparkles className="h-6 w-6" /> : <FileText className="h-6 w-6" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-base truncate">{row.title}</h3>
                    {isNew && (
                      <Badge className="bg-primary hover:bg-primary text-[10px] h-5 px-2 rounded-md shrink-0">
                        Novo
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{row.items?.length || 0} itens</p>
                </div>
                <Badge variant="secondary" className={`rounded-md font-medium text-[10px] shrink-0 ${config.className}`}>
                  {config.label}
                </Badge>
              </div>
              
              <div className="flex items-center justify-between mt-3 pt-3 border-t">
                <div className="flex items-center gap-1.5 text-xs">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className={`${isOverdue ? "text-destructive font-medium" : isUrgent ? "text-amber-600 dark:text-amber-400 font-medium" : "text-muted-foreground"}`}>
                    {isOverdue ? "Vencido" : isUrgent ? "Urgente • " : "Vence "} 
                    {new Date(row.dueDate).toLocaleDateString('pt-BR')}
                  </span>
                </div>
                <Button 
                  size="sm" 
                  className="gap-1.5 rounded-lg h-8 px-3 shadow-md shadow-primary/20"
                  onClick={(e) => { e.stopPropagation(); handleView(row); }}
                  data-testid={`button-respond-rfq-${row.id}`}
                >
                  Responder <ArrowRight className="h-3 w-3" />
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
          <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight" data-testid="title-supplier-rfqs">
            Caixa de Entrada
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            Responda a solicitações de potenciais clientes
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar cotações..." 
            className="pl-10 h-11 rounded-xl bg-background" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-testid="input-search-rfqs"
          />
        </div>
        <FilterSheet 
          statusOptions={STATUS_OPTIONS}
          selectedStatuses={selectedStatuses}
          onStatusChange={setSelectedStatuses}
          onClear={() => setSelectedStatuses([])}
        />
      </div>

      <DataTable 
        columns={[
          { 
            header: "Cotação", 
            cell: (row: any) => {
              const invite = rfqInvites.find((i: any) => i.rfqId === row.id);
              const isNew = invite?.status === 'pending';
              
              return (
                <div className="flex items-center gap-3">
                  <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${isNew ? "bg-primary/10 text-primary" : "bg-blue-500/10 text-blue-500"}`}>
                    {isNew ? <Sparkles className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold">{row.title}</p>
                      {isNew && (
                        <Badge className="bg-primary hover:bg-primary text-[10px] h-5 px-2 rounded-md">
                          Novo
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{row.items?.length || 0} itens</p>
                  </div>
                </div>
              )
            }
          },
          { 
            header: "Cliente", 
            cell: (row: any) => (
              <span className="text-muted-foreground">Empresa Compradora</span>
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
            header: "Vencimento", 
            cell: (row: any) => {
              const isOverdue = new Date(row.dueDate) < new Date();
              const isUrgent = !isOverdue && new Date(row.dueDate) < new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
              return (
                <span className={`${isOverdue ? "text-destructive" : isUrgent ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"} ${isUrgent ? "font-medium" : ""}`}>
                  {new Date(row.dueDate).toLocaleDateString('pt-BR')}
                  {isUrgent && !isOverdue && " (Urgente)"}
                </span>
              )
            }
          },
          { 
            header: "", 
            cell: (row: any) => (
              <Button 
                size="sm" 
                className="gap-2 rounded-lg shadow-md shadow-primary/20"
                onClick={(e) => { e.stopPropagation(); handleView(row); }}
                data-testid={`button-respond-rfq-${row.id}`}
              >
                Responder <ArrowRight className="h-3 w-3" />
              </Button>
            ),
            className: "w-[130px]"
          }
        ]}
        data={myRfqs}
        isLoading={isLoading}
        onRowClick={(row: any) => handleView(row)}
        emptyMessage="Nenhuma cotação recebida ainda."
        mobileCard={MobileRFQCard}
      />
    </div>
  );
}
