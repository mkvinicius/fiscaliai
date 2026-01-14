import { useState, useEffect } from "react";
import { useLocation, useRoute } from "wouter";
import { useApp } from "@/lib/store";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Loader2, Send, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";

export default function SupplierRFQDetail() {
  const [match, params] = useRoute("/app/supplier/rfqs/:id");
  const [_, setLocation] = useLocation();
  const { currentUser } = useApp();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const rfqId = params?.id;

  const { data: rfqData, isLoading, error } = useQuery({
    queryKey: ['supplier-rfq-detail', rfqId],
    queryFn: () => api.getSupplierRfqDetail(rfqId!),
    enabled: !!rfqId,
  });

  const rfq = rfqData?.rfq;
  const existingQuote = rfqData?.existingQuote;
  const items = rfqData?.items || [];

  const [quoteItems, setQuoteItems] = useState<{rfqItemId: string, price: number, leadTime: string, notes: string}[]>([]);

  useEffect(() => {
    if (items.length > 0 && quoteItems.length === 0) {
      setQuoteItems(items.map((item: any) => ({
        rfqItemId: item.id,
        price: 0,
        leadTime: '7 dias',
        notes: ''
      })));
    }
  }, [items]);

  const submitMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/supplier/rfqs/${rfqId}/quote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ items: quoteItems }),
      });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message || 'Erro ao enviar cotação');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Cotação enviada com sucesso!" });
      queryClient.invalidateQueries({ queryKey: ['supplier-rfq-detail', rfqId] });
      setLocation("/app/supplier/rfqs");
    },
    onError: (err: any) => {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    },
  });

  const handleUpdateItem = (index: number, field: string, value: any) => {
    const newItems = [...quoteItems];
    newItems[index] = { ...newItems[index], [field]: value };
    setQuoteItems(newItems);
  };

  const handleSubmit = () => {
    submitMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto space-y-6 pb-20">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !rfq) {
    return (
      <div className="max-w-5xl mx-auto py-20 text-center">
        <h2 className="text-xl font-bold text-destructive">RFQ não encontrada</h2>
        <p className="text-muted-foreground mt-2">Você pode não ter acesso a esta cotação.</p>
        <Button variant="outline" className="mt-4" onClick={() => setLocation("/app/supplier/rfqs")}>
          Voltar
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => window.history.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <div className="flex items-center gap-3">
             <h1 className="text-2xl font-bold font-display">{rfq.title}</h1>
             <Badge variant={existingQuote ? "default" : "secondary"}>
                {existingQuote ? "Respondida" : "Pendente"}
             </Badge>
          </div>
          <p className="text-muted-foreground">Vence em {new Date(rfq.dueDate).toLocaleDateString('pt-BR')}</p>
        </div>
      </div>

      {existingQuote ? (
         <Card className="bg-primary/5 border-primary/20">
           <CardContent className="pt-6 flex flex-col items-center justify-center py-12 text-center">
             <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center text-primary mb-4">
               <CheckCircle2 className="h-6 w-6" />
             </div>
             <h3 className="text-xl font-bold">Cotação Enviada</h3>
             <p className="text-muted-foreground max-w-sm mt-2">
               Você enviou uma cotação de {Number(existingQuote.totalAmount).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}.
               Aguardando decisão do comprador.
             </p>
           </CardContent>
         </Card>
      ) : (
        <Tabs defaultValue="manual" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-8">
            <TabsTrigger value="manual">Preenchimento Manual</TabsTrigger>
            <TabsTrigger value="csv" disabled className="opacity-50">Upload CSV (Pro)</TabsTrigger>
            <TabsTrigger value="paste" disabled className="opacity-50">Colar Texto (IA)</TabsTrigger>
          </TabsList>
  
          <TabsContent value="manual">
            <Card>
              <CardHeader>
                <CardTitle>Inserir Preços</CardTitle>
                <CardDescription>Preencha seu preço unitário e prazo de entrega para cada item.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {items.map((item: any, index: number) => (
                  <div key={item.id} className="grid md:grid-cols-12 gap-4 items-end border-b pb-6 last:border-0 last:pb-0">
                    <div className="md:col-span-4 space-y-2">
                      <Label className="text-muted-foreground">Item</Label>
                      <div className="font-medium">{item.productName || item.description || 'Produto'}</div>
                      <div className="text-sm text-muted-foreground">Qtd: {item.quantity} {item.unit}</div>
                      {item.notes && <div className="text-xs bg-secondary p-2 rounded">{item.notes}</div>}
                    </div>
                    
                    <div className="md:col-span-3 space-y-2">
                      <Label>Preço Unit. (R$)</Label>
                      <Input 
                        type="number" 
                        min="0"
                        step="0.01"
                        value={quoteItems[index]?.price || 0}
                        onChange={(e) => handleUpdateItem(index, 'price', Number(e.target.value))}
                        data-testid={`input-price-${index}`}
                      />
                    </div>
  
                    <div className="md:col-span-3 space-y-2">
                      <Label>Prazo de Entrega</Label>
                      <Input 
                        value={quoteItems[index]?.leadTime || ''}
                        onChange={(e) => handleUpdateItem(index, 'leadTime', e.target.value)}
                        placeholder="ex: 7 dias"
                        data-testid={`input-leadtime-${index}`}
                      />
                    </div>
  
                     <div className="md:col-span-2 space-y-2">
                      <Label>Total</Label>
                      <div className="h-10 flex items-center px-3 bg-secondary/50 rounded-md font-mono text-sm">
                        R$ {((quoteItems[index]?.price || 0) * item.quantity).toFixed(2)}
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
  
            <div className="flex justify-end gap-4 mt-6">
              <Button variant="outline" onClick={() => window.history.back()}>
                Cancelar
              </Button>
              <Button onClick={handleSubmit} disabled={submitMutation.isPending} data-testid="button-submit-quote">
                {submitMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Enviar Cotação
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
