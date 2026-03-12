import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Building2, Plus, Trash2, Loader2 } from "lucide-react";

const STATES = ["AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO"];

export default function Empresas() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    name: "", cnpj: "", cnae: "", regime: "simples", state: "SP", sector: "services",
    monthlyRevenue: "", monthlyPayroll: "", monthlyExpenses: "",
  });

  const { data: companies, isLoading } = useQuery({
    queryKey: ["companies"],
    queryFn: () => api.getCompanies(),
  });

  const createMutation = useMutation({
    mutationFn: () => api.createCompany({
      name: form.name,
      cnpj: form.cnpj,
      cnae: form.cnae || undefined,
      regime: form.regime,
      state: form.state,
      sector: form.sector,
      monthlyRevenue: form.monthlyRevenue || undefined,
      monthlyPayroll: form.monthlyPayroll || undefined,
      monthlyExpenses: form.monthlyExpenses || undefined,
    }),
    onSuccess: () => {
      toast({ title: "Empresa cadastrada!" });
      queryClient.invalidateQueries({ queryKey: ["companies"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setDialogOpen(false);
      setForm({ name: "", cnpj: "", cnae: "", regime: "simples", state: "SP", sector: "services", monthlyRevenue: "", monthlyPayroll: "", monthlyExpenses: "" });
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteCompany(id),
    onSuccess: () => {
      toast({ title: "Empresa removida" });
      queryClient.invalidateQueries({ queryKey: ["companies"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  return (
    <div className="space-y-6" data-testid="empresas-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Empresas</h1>
          <p className="text-muted-foreground mt-1">Gerencie as empresas vinculadas à sua conta</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-emerald-600 hover:bg-emerald-700" data-testid="button-add-company">
              <Plus className="h-4 w-4 mr-2" /> Nova Empresa
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Cadastrar Empresa</DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate(); }} className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2 col-span-2">
                  <Label>Razão Social *</Label>
                  <Input placeholder="Nome da empresa" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required data-testid="input-company-name" />
                </div>
                <div className="space-y-2">
                  <Label>CNPJ *</Label>
                  <Input placeholder="00.000.000/0000-00" value={form.cnpj} onChange={(e) => setForm({ ...form, cnpj: e.target.value })} required data-testid="input-company-cnpj" />
                </div>
                <div className="space-y-2">
                  <Label>CNAE</Label>
                  <Input placeholder="Ex: 4712-1/00" value={form.cnae} onChange={(e) => setForm({ ...form, cnae: e.target.value })} data-testid="input-company-cnae" />
                </div>
                <div className="space-y-2">
                  <Label>Regime Tributário</Label>
                  <Select value={form.regime} onValueChange={(v) => setForm({ ...form, regime: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="simples">Simples Nacional</SelectItem>
                      <SelectItem value="presumido">Lucro Presumido</SelectItem>
                      <SelectItem value="real">Lucro Real</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>UF</Label>
                  <Select value={form.state} onValueChange={(v) => setForm({ ...form, state: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Setor</Label>
                  <Select value={form.sector} onValueChange={(v) => setForm({ ...form, sector: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="commerce">Comércio</SelectItem>
                      <SelectItem value="industry">Indústria</SelectItem>
                      <SelectItem value="services">Serviços</SelectItem>
                      <SelectItem value="transport">Transporte</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Faturamento Mensal (R$)</Label>
                  <Input type="number" placeholder="Ex: 100000" value={form.monthlyRevenue} onChange={(e) => setForm({ ...form, monthlyRevenue: e.target.value })} data-testid="input-monthly-revenue" />
                </div>
                <div className="space-y-2 col-span-2">
                  <Label>Folha de Pagamento Mensal (R$)</Label>
                  <Input type="number" placeholder="Ex: 30000" value={form.monthlyPayroll} onChange={(e) => setForm({ ...form, monthlyPayroll: e.target.value })} />
                </div>
                <div className="space-y-2 col-span-2">
                  <Label>Despesas Mensais (R$)</Label>
                  <Input type="number" placeholder="Ex: 70000" value={form.monthlyExpenses} onChange={(e) => setForm({ ...form, monthlyExpenses: e.target.value })} />
                </div>
              </div>
              <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700" disabled={createMutation.isPending} data-testid="button-save-company">
                {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Cadastrar Empresa
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <Card key={i} className="h-40 animate-pulse bg-muted" />)}
        </div>
      ) : companies && companies.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {companies.map((company) => (
            <Card key={company.id} data-testid={`card-company-${company.id}`}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center">
                      <Building2 className="h-5 w-5 text-emerald-600" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{company.name}</CardTitle>
                      <p className="text-sm text-muted-foreground">{company.cnpj}</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={() => {
                    if (confirm("Remover esta empresa?")) deleteMutation.mutate(company.id);
                  }} data-testid={`button-delete-company-${company.id}`}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Regime</span><span className="font-medium">{company.regime === "simples" ? "Simples Nacional" : company.regime === "presumido" ? "Lucro Presumido" : "Lucro Real"}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">UF</span><span>{company.state}</span></div>
                  {company.monthlyRevenue && (
                    <div className="flex justify-between"><span className="text-muted-foreground">Faturamento/mês</span><span>R$ {parseFloat(company.monthlyRevenue).toLocaleString("pt-BR")}</span></div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="font-medium mb-2">Nenhuma empresa cadastrada</p>
            <p className="text-sm text-muted-foreground">Clique em "Nova Empresa" para começar</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
