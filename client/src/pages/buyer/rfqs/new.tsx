import { useState } from "react";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Loader2, Plus, Trash2, FileText, Users, Package } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export default function NewRFQ() {
  const [_, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedItems, setSelectedItems] = useState<{productId: string, qty: number, notes: string}[]>([]);
  const [selectedSuppliers, setSelectedSuppliers] = useState<string[]>([]);

  const { data: products = [] } = useQuery({
    queryKey: ['products'],
    queryFn: () => api.getProducts(),
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ['suppliers'],
    queryFn: () => api.getSuppliers?.() || [],
  });

  const mutation = useMutation({
    mutationFn: (data: any) => api.createRfq(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rfqs'] });
      toast({
        title: "Cotação criada!",
        description: "A RFQ foi enviada aos fornecedores selecionados.",
      });
      setLocation("/app/buyer/rfqs");
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao criar cotação",
        description: error.message || "Tente novamente.",
        variant: "destructive",
      });
    }
  });

  const handleAddItem = () => {
    if (products.length > 0) {
      setSelectedItems([...selectedItems, { productId: (products[0] as any).id, qty: 1, notes: '' }]);
    }
  };

  const handleRemoveItem = (index: number) => {
    const newItems = [...selectedItems];
    newItems.splice(index, 1);
    setSelectedItems(newItems);
  };

  const handleUpdateItem = (index: number, field: string, value: any) => {
    const newItems = [...selectedItems];
    newItems[index] = { ...newItems[index], [field]: value };
    setSelectedItems(newItems);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (selectedItems.length === 0) {
      toast({
        title: "Adicione itens",
        description: "Você precisa adicionar pelo menos um item à cotação.",
        variant: "destructive",
      });
      return;
    }
    
    const formData = new FormData(e.currentTarget);
    
    mutation.mutate({
      title: formData.get("title") as string,
      dueDate: formData.get("dueDate") as string,
      items: selectedItems.map((item, idx) => ({
        productId: item.productId,
        quantity: item.qty,
        unit: (products as any[]).find(p => p.id === item.productId)?.unit || 'un',
        notes: item.notes
      })),
      supplierIds: selectedSuppliers,
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      <div className="flex items-center gap-4">
        <Link href="/app/buyer/rfqs">
          <Button variant="ghost" size="icon" className="rounded-xl h-10 w-10">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight" data-testid="title-new-rfq">
            Nova Cotação (RFQ)
          </h1>
          <p className="text-muted-foreground">
            Solicite orçamentos para seus fornecedores
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="premium-shadow-md border-0">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-lg">Informações Básicas</CardTitle>
                <CardDescription>Defina o título e prazo da cotação</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <Label htmlFor="title" className="text-sm font-medium">Título da Cotação *</Label>
              <Input 
                id="title" 
                name="title" 
                required 
                placeholder="ex: Reposição Materiais Q3" 
                className="h-11 rounded-xl"
                data-testid="input-rfq-title"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dueDate" className="text-sm font-medium">Data de Vencimento *</Label>
              <Input 
                id="dueDate" 
                name="dueDate" 
                type="date" 
                required 
                className="h-11 rounded-xl"
                data-testid="input-rfq-due-date"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="premium-shadow-md border-0">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500">
                  <Package className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-lg">Itens da Cotação</CardTitle>
                  <CardDescription>Quais produtos você precisa cotar?</CardDescription>
                </div>
              </div>
              <Button 
                type="button" 
                size="sm" 
                onClick={handleAddItem}
                className="gap-2 rounded-lg"
                disabled={products.length === 0}
                data-testid="button-add-item"
              >
                <Plus className="h-4 w-4" /> Adicionar
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {products.length === 0 ? (
              <div className="text-center py-8 border-2 border-dashed rounded-2xl bg-muted/30">
                <Package className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
                <p className="text-muted-foreground font-medium">Nenhum produto cadastrado</p>
                <p className="text-sm text-muted-foreground mt-1 mb-4">Cadastre produtos primeiro para criar cotações</p>
                <Link href="/app/buyer/products/new">
                  <Button variant="outline" size="sm" className="rounded-lg">
                    Cadastrar Produto
                  </Button>
                </Link>
              </div>
            ) : selectedItems.length === 0 ? (
              <div className="text-center py-8 border-2 border-dashed rounded-2xl bg-muted/30">
                <p className="text-muted-foreground">
                  Clique em "Adicionar" para incluir itens na cotação
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {selectedItems.map((item, index) => (
                  <div 
                    key={index} 
                    className="flex gap-4 items-start p-5 border rounded-2xl bg-card transition-all hover:shadow-md"
                    data-testid={`rfq-item-${index}`}
                  >
                    <div className="flex-1 space-y-2">
                      <Label className="text-xs font-medium text-muted-foreground">Produto</Label>
                      <Select 
                        value={item.productId} 
                        onValueChange={(val) => handleUpdateItem(index, 'productId', val)}
                      >
                        <SelectTrigger className="h-10 rounded-xl">
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                          {(products as any[]).map(p => (
                            <SelectItem key={p.id} value={p.id} className="rounded-lg">
                              {p.name} ({p.sku})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="w-24 space-y-2">
                      <Label className="text-xs font-medium text-muted-foreground">Quantidade</Label>
                      <Input 
                        type="number" 
                        value={item.qty}
                        min={1}
                        onChange={(e) => handleUpdateItem(index, 'qty', Number(e.target.value))}
                        className="h-10 rounded-xl"
                      />
                    </div>
                    <div className="flex-1 space-y-2">
                      <Label className="text-xs font-medium text-muted-foreground">Observações</Label>
                      <Input 
                        placeholder="Requisitos específicos..."
                        value={item.notes} 
                        onChange={(e) => handleUpdateItem(index, 'notes', e.target.value)}
                        className="h-10 rounded-xl"
                      />
                    </div>
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="icon"
                      className="mt-6 h-10 w-10 rounded-xl text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => handleRemoveItem(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="premium-shadow-md border-0">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-violet-500/10 flex items-center justify-center text-violet-500">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-lg">Fornecedores</CardTitle>
                <CardDescription>Quem deve receber esta cotação?</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {(suppliers as any[]).length === 0 ? (
              <div className="text-center py-8 border-2 border-dashed rounded-2xl bg-muted/30">
                <Users className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
                <p className="text-muted-foreground font-medium">Nenhum fornecedor cadastrado</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Fornecedores aparecerão aqui quando se cadastrarem no sistema
                </p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {(suppliers as any[]).map(supplier => (
                  <div 
                    key={supplier.id} 
                    onClick={() => {
                      if (selectedSuppliers.includes(supplier.id)) {
                        setSelectedSuppliers(selectedSuppliers.filter(id => id !== supplier.id));
                      } else {
                        setSelectedSuppliers([...selectedSuppliers, supplier.id]);
                      }
                    }}
                    className={`flex items-start gap-3 p-4 border-2 rounded-2xl cursor-pointer transition-all ${
                      selectedSuppliers.includes(supplier.id) 
                        ? 'border-primary bg-primary/5' 
                        : 'border-border hover:border-primary/50 hover:bg-muted/30'
                    }`}
                    data-testid={`supplier-${supplier.id}`}
                  >
                    <Checkbox 
                      id={supplier.id} 
                      checked={selectedSuppliers.includes(supplier.id)}
                      className="mt-1"
                    />
                    <div className="space-y-1">
                      <Label htmlFor={supplier.id} className="font-semibold cursor-pointer">
                        {supplier.name}
                      </Label>
                      <p className="text-xs text-muted-foreground">{supplier.cnpj}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3 pt-4">
          <Link href="/app/buyer/rfqs">
            <Button type="button" variant="outline" className="h-11 px-6 rounded-xl">
              Cancelar
            </Button>
          </Link>
          <Button 
            type="submit" 
            disabled={mutation.isPending || selectedItems.length === 0}
            className="h-11 px-6 rounded-xl shadow-lg shadow-primary/20 gap-2"
            data-testid="button-send-rfq"
          >
            {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Enviar Cotação
          </Button>
        </div>
      </form>
    </div>
  );
}
