import { useState } from "react";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Loader2, Package, Info } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export default function NewProduct() {
  const [_, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (data: any) => api.createProduct(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast({
        title: "Produto criado!",
        description: "O produto foi adicionado ao seu catálogo.",
      });
      setLocation("/app/buyer/products");
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao criar produto",
        description: error.message || "Tente novamente.",
        variant: "destructive",
      });
    }
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    mutation.mutate({
      name: formData.get("name") as string,
      sku: formData.get("sku") as string,
      description: formData.get("description") as string,
      unit: formData.get("unit") as string,
      minQty: Number(formData.get("minQty")),
      targetQty: Number(formData.get("targetQty")),
      currentQty: Number(formData.get("currentQty")),
      price: formData.get("price") ? Number(formData.get("price")) : undefined,
    });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-20">
      <div className="flex items-center gap-4">
        <Link href="/app/buyer/products">
          <Button variant="ghost" size="icon" className="rounded-xl h-10 w-10">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight" data-testid="title-new-product">
            Novo Produto
          </h1>
          <p className="text-muted-foreground">
            Adicione um novo item ao seu catálogo
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="premium-shadow-md border-0">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                <Package className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-lg">Detalhes do Produto</CardTitle>
                <CardDescription>Informações básicas do item</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-sm font-medium">Nome do Produto *</Label>
                <Input 
                  id="name" 
                  name="name" 
                  required 
                  placeholder="ex: Tubo de Aço 20mm" 
                  className="h-11 rounded-xl"
                  data-testid="input-product-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sku" className="text-sm font-medium">SKU / Código *</Label>
                <Input 
                  id="sku" 
                  name="sku" 
                  required 
                  placeholder="ex: SP-20-X" 
                  className="h-11 rounded-xl"
                  data-testid="input-product-sku"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description" className="text-sm font-medium">Descrição</Label>
              <Textarea 
                id="description" 
                name="description" 
                placeholder="Especificações técnicas, detalhes do produto..." 
                className="min-h-[100px] rounded-xl resize-none"
                data-testid="input-product-description"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label htmlFor="unit" className="text-sm font-medium">Unidade de Medida *</Label>
                <Input 
                  id="unit" 
                  name="unit" 
                  required 
                  placeholder="ex: kg, m, pçs, un" 
                  className="h-11 rounded-xl"
                  data-testid="input-product-unit"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="price" className="text-sm font-medium">Preço Unitário Estimado</Label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">R$</span>
                  <Input 
                    id="price" 
                    name="price" 
                    type="number" 
                    step="0.01" 
                    placeholder="0,00" 
                    className="h-11 rounded-xl pl-10"
                    data-testid="input-product-price"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="premium-shadow-md border-0">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500">
                <Info className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-lg">Regras de Estoque</CardTitle>
                <CardDescription>Defina os níveis para alertas automáticos</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="space-y-2">
                <Label htmlFor="currentQty" className="text-sm font-medium">Estoque Inicial</Label>
                <Input 
                  id="currentQty" 
                  name="currentQty" 
                  type="number" 
                  defaultValue={0} 
                  className="h-11 rounded-xl"
                  data-testid="input-product-current-qty"
                />
                <p className="text-xs text-muted-foreground">Quantidade atual em estoque</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="minQty" className="text-sm font-medium">Estoque Mínimo</Label>
                <Input 
                  id="minQty" 
                  name="minQty" 
                  type="number" 
                  defaultValue={10} 
                  className="h-11 rounded-xl"
                  data-testid="input-product-min-qty"
                />
                <p className="text-xs text-muted-foreground">Ponto de reposição</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="targetQty" className="text-sm font-medium">Estoque Alvo</Label>
                <Input 
                  id="targetQty" 
                  name="targetQty" 
                  type="number" 
                  defaultValue={100} 
                  className="h-11 rounded-xl"
                  data-testid="input-product-target-qty"
                />
                <p className="text-xs text-muted-foreground">Nível ideal de estoque</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3 pt-4">
          <Link href="/app/buyer/products">
            <Button type="button" variant="outline" className="h-11 px-6 rounded-xl">
              Cancelar
            </Button>
          </Link>
          <Button 
            type="submit" 
            disabled={mutation.isPending}
            className="h-11 px-6 rounded-xl shadow-lg shadow-primary/20 gap-2"
            data-testid="button-create-product"
          >
            {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Criar Produto
          </Button>
        </div>
      </form>
    </div>
  );
}
