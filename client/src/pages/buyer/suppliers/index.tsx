import { useState } from "react";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Filter, Building2, Plus, Star, Phone, Mail, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

const MOCK_SUPPLIERS = [
  { id: "1", name: "Distribuidora ABC", cnpj: "12.345.678/0001-99", category: "Matéria Prima", rating: 4.8, city: "São Paulo, SP", phone: "(11) 99999-9999", email: "contato@abc.com", status: "active" },
  { id: "2", name: "Embalagens Express", cnpj: "98.765.432/0001-11", category: "Embalagens", rating: 4.5, city: "Rio de Janeiro, RJ", phone: "(21) 88888-8888", email: "vendas@express.com", status: "active" },
  { id: "3", name: "TechSupply Ltda", cnpj: "11.222.333/0001-44", category: "Equipamentos", rating: 4.2, city: "Curitiba, PR", phone: "(41) 77777-7777", email: "comercial@techsupply.com", status: "active" },
  { id: "4", name: "Insumos Brasil", cnpj: "55.666.777/0001-88", category: "Insumos", rating: 4.9, city: "Belo Horizonte, MG", phone: "(31) 66666-6666", email: "contato@insumosbrasil.com", status: "pending" },
];

export default function SuppliersList() {
  const [search, setSearch] = useState("");

  const filteredSuppliers = MOCK_SUPPLIERS.filter((s) => 
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.category.toLowerCase().includes(search.toLowerCase()) ||
    s.city.toLowerCase().includes(search.toLowerCase())
  );

  const statusConfig: Record<string, { label: string; className: string }> = {
    active: { label: "Ativo", className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
    pending: { label: "Pendente", className: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
    inactive: { label: "Inativo", className: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
  };

  const MobileSupplierCard = (row: any, index: number) => {
    const config = statusConfig[row.status] || statusConfig.active;
    
    return (
      <Card className="premium-shadow-sm active:scale-[0.98] transition-all">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold text-lg shrink-0">
              {row.name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-base truncate">{row.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{row.category}</p>
                </div>
                <Badge variant="secondary" className={`rounded-md font-medium text-[10px] shrink-0 ${config.className}`}>
                  {config.label}
                </Badge>
              </div>
              
              <div className="flex items-center gap-2 mt-2">
                <div className="flex items-center gap-1">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <span className="text-sm font-medium">{row.rating}</span>
                </div>
                <span className="text-muted-foreground">•</span>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3 w-3" />
                  <span className="truncate">{row.city}</span>
                </div>
              </div>
              
              <div className="flex items-center gap-2 mt-3 pt-3 border-t">
                <Button size="sm" variant="outline" className="h-8 px-3 rounded-lg flex-1 gap-1.5">
                  <Phone className="h-3.5 w-3.5" /> Ligar
                </Button>
                <Button size="sm" variant="outline" className="h-8 px-3 rounded-lg flex-1 gap-1.5">
                  <Mail className="h-3.5 w-3.5" /> Email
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
          <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight" data-testid="title-suppliers">
            Diretório de Fornecedores
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            Gerencie seus fornecedores e parceiros comerciais
          </p>
        </div>
        <Button className="w-full sm:w-auto gap-2 shadow-lg shadow-primary/20 h-11 sm:h-10" data-testid="button-add-supplier">
          <Plus className="h-4 w-4" /> Adicionar Fornecedor
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <Card className="premium-shadow-sm">
          <CardContent className="p-3 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
              <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 shrink-0">
                <Building2 className="h-5 w-5" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-xl sm:text-2xl font-bold">{MOCK_SUPPLIERS.length}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Total</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="premium-shadow-sm">
          <CardContent className="p-3 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0">
                <Star className="h-5 w-5" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-xl sm:text-2xl font-bold">{MOCK_SUPPLIERS.filter(s => s.status === 'active').length}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Ativos</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="premium-shadow-sm">
          <CardContent className="p-3 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 shrink-0">
                <Building2 className="h-5 w-5" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-xl sm:text-2xl font-bold">{MOCK_SUPPLIERS.filter(s => s.status === 'pending').length}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Pendentes</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar fornecedores..." 
            className="pl-10 h-11 rounded-xl bg-background" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-testid="input-search-suppliers"
          />
        </div>
        <Button variant="outline" className="gap-2 h-11 rounded-xl">
          <Filter className="h-4 w-4" /> Filtrar
        </Button>
      </div>

      <DataTable 
        columns={[
          { 
            header: "Fornecedor", 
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
            header: "Categoria", 
            cell: (row: any) => (
              <span className="text-muted-foreground">{row.category}</span>
            )
          },
          { 
            header: "Avaliação", 
            cell: (row: any) => (
              <div className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span className="font-medium">{row.rating}</span>
              </div>
            )
          },
          { 
            header: "Cidade", 
            cell: (row: any) => (
              <span className="text-muted-foreground">{row.city}</span>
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
          }
        ]}
        data={filteredSuppliers}
        emptyMessage="Nenhum fornecedor encontrado."
        mobileCard={MobileSupplierCard}
      />
    </div>
  );
}
