import { useState, useEffect } from "react";
import { useLocation, useRoute } from "wouter";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Loader2, Send, FileSpreadsheet, Clipboard } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

export default function SupplierRFQDetail() {
  const [match, params] = useRoute("/app/supplier/rfqs/:id");
  const [_, setLocation] = useLocation();
  const { rfqs, products, submitQuote, currentUser, quotes } = useApp();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  
  const rfqId = params?.id;
  const rfq = rfqs.find(r => r.id === rfqId);
  const existingQuote = quotes.find(q => q.rfqId === rfqId && q.supplierOrgId === currentUser?.currentOrgId);

  // Initialize quote items with 0 price
  const [quoteItems, setQuoteItems] = useState<{rfqItemId: string, price: number, leadTime: string, notes: string}[]>([]);

  useEffect(() => {
    if (rfq && quoteItems.length === 0) {
      setQuoteItems(rfq.items.map(item => ({
        rfqItemId: item.id,
        price: 0,
        leadTime: '7 dias',
        notes: ''
      })));
    }
  }, [rfq]);

  if (!rfq) return <div>RFQ Não Encontrada</div>;

  const handleUpdateItem = (index: number, field: string, value: any) => {
    const newItems = [...quoteItems];
    newItems[index] = { ...newItems[index], [field]: value };
    setQuoteItems(newItems);
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    
    setTimeout(() => {
      const totalAmount = quoteItems.reduce((sum, item) => {
        const qty = rfq.items.find(i => i.id === item.rfqItemId)?.quantity || 0;
        return sum + (item.price * qty);
      }, 0);

      submitQuote({
        id: `quote-${Date.now()}`,
        rfqId: rfq.id,
        supplierOrgId: currentUser!.currentOrgId,
        status: 'submitted',
        items: quoteItems,
        totalAmount,
        submittedAt: new Date().toISOString()
      });
      
      setIsLoading(false);
      toast({ title: "Cotação enviada com sucesso!" });
      setLocation("/app/supplier/rfqs");
    }, 1000);
  };

  // Helper to get product name (mock lookup, ideally stored in item or fetched via ID)
  const getProductName = (productId: string) => {
    const p = products.find(p => p.id === productId);
    return p ? `${p.name} (${p.sku})` : "Produto Desconhecido";
  };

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
               <CheckCircle2Icon className="h-6 w-6" />
             </div>
             <h3 className="text-xl font-bold">Cotação Enviada</h3>
             <p className="text-muted-foreground max-w-sm mt-2">
               Você enviou uma cotação de {existingQuote.totalAmount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}.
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
                {rfq.items.map((item, index) => (
                  <div key={item.id} className="grid md:grid-cols-12 gap-4 items-end border-b pb-6 last:border-0 last:pb-0">
                    <div className="md:col-span-4 space-y-2">
                      <Label className="text-muted-foreground">Item</Label>
                      <div className="font-medium">{getProductName(item.productId)}</div>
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
                      />
                    </div>
  
                    <div className="md:col-span-3 space-y-2">
                      <Label>Prazo de Entrega</Label>
                      <Input 
                        value={quoteItems[index]?.leadTime || ''}
                        onChange={(e) => handleUpdateItem(index, 'leadTime', e.target.value)}
                        placeholder="ex: 7 dias"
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
              <Button onClick={handleSubmit} disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Enviar Cotação
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

function CheckCircle2Icon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}
