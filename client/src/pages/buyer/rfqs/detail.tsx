import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { ArrowLeft, Trophy, Truck, AlertCircle, Clock, Loader2, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";

export default function BuyerRFQDetail() {
  const [match, params] = useRoute("/app/buyer/rfqs/:id");
  const [_, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const rfqId = params?.id;

  const { data: rfqData, isLoading: rfqLoading } = useQuery({
    queryKey: ['/api/rfqs', rfqId],
    enabled: !!rfqId,
  });

  const { data: quotesData = [] } = useQuery({
    queryKey: ['/api/quotes/rfq', rfqId],
    enabled: !!rfqId,
  });

  const { data: products = [] } = useQuery({
    queryKey: ['/api/products'],
  });

  const rfq = rfqData as any;
  const receivedQuotes = quotesData as any[];
  const invites = rfq?.invites || [];

  const createOrderMutation = useMutation({
    mutationFn: (data: any) => api.createOrder(data),
    onSuccess: (order: any) => {
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
      toast({ title: "Pedido Criado", description: "Pedido enviado ao fornecedor" });
      setLocation(`/app/buyer/orders/${order.id}`);
    },
    onError: () => {
      toast({ title: "Erro", description: "Não foi possível criar o pedido", variant: "destructive" });
    }
  });

  if (rfqLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!rfq) return <div className="text-center py-20">RFQ Não Encontrada</div>;

  const getSupplierName = (quote: any) => quote?.supplier?.name || "Fornecedor";
  const getProductName = (productId: string) => (products as any[]).find((p: any) => p.id === productId)?.name || "Produto";

  const handleAward = (quote: any) => {
    const orderItems = quote.items?.map((qi: any) => {
      const rfqItem = rfq.items?.find((ri: any) => ri.id === qi.rfqItemId);
      const product = (products as any[]).find((p: any) => p.id === rfqItem?.productId);
      return {
        productId: rfqItem?.productId,
        productName: product?.name || "Produto",
        quantity: rfqItem?.quantity || 1,
        unitPrice: parseFloat(qi.price),
        unit: rfqItem?.unit || 'un',
        total: parseFloat(qi.price) * (rfqItem?.quantity || 1)
      };
    }) || [];

    createOrderMutation.mutate({
      supplierOrgId: quote.supplierOrgId,
      rfqId: rfq.id,
      quoteId: quote.id,
      items: orderItems,
      totalAmount: parseFloat(quote.totalAmount),
    });
  };

  const calculateScore = (quote: any) => {
    const allPrices = receivedQuotes.map((q: any) => parseFloat(q.totalAmount));
    const minPrice = Math.min(...allPrices);
    const price = parseFloat(quote.totalAmount);
    const priceScore = (minPrice / price) * 100;
    return Math.round(priceScore);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-20">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => window.history.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <div className="flex items-center gap-3">
             <h1 className="text-2xl font-bold font-display">{rfq.title}</h1>
             <Badge variant="outline">{rfq.status.toUpperCase()}</Badge>
          </div>
          <p className="text-muted-foreground">Criado em {new Date(rfq.createdAt).toLocaleDateString('pt-BR')} • Vence em {new Date(rfq.dueDate).toLocaleDateString('pt-BR')}</p>
        </div>
      </div>

      <Tabs defaultValue="compare" className="w-full">
        <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent gap-6">
          <TabsTrigger value="compare" disabled={receivedQuotes.length === 0}
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-2"
          >
            Comparativo Inteligente
            {receivedQuotes.length > 0 && <Badge className="ml-2 bg-primary/20 text-primary hover:bg-primary/20">{receivedQuotes.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="quotes" 
             className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-2"
          >
            Cotações Individuais
          </TabsTrigger>
          <TabsTrigger value="overview"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-2"
          >
            Detalhes da Solicitação
          </TabsTrigger>
        </TabsList>

        <div className="mt-6">
        <TabsContent value="overview" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Itens Solicitados</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produto</TableHead>
                    <TableHead>Quantidade</TableHead>
                    <TableHead>Notas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(rfq.items || []).map((item: any, i: number) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{getProductName(item.productId)}</TableCell>
                      <TableCell>{item.quantity} {item.unit}</TableCell>
                      <TableCell className="text-muted-foreground">{item.notes || '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

           <Card>
            <CardHeader>
              <CardTitle>Status dos Convites</CardTitle>
            </CardHeader>
            <CardContent>
               <div className="flex gap-2 flex-wrap mb-4">
                 {invites.map((invite: any) => (
                   <div key={invite.id} className="flex items-center gap-2 border px-3 py-1 rounded-full text-sm bg-background">
                     <div className={`w-2 h-2 rounded-full ${
                       invite.status === 'quoted' ? 'bg-green-500' : 
                       invite.status === 'viewed' ? 'bg-blue-500' : 'bg-slate-300'
                     }`} />
                     <span className="font-medium">{invite.supplier?.name || 'Fornecedor'}</span>
                     <span className="text-muted-foreground text-xs uppercase ml-1">
                        {invite.status === 'pending' ? 'Pendente' : 
                         invite.status === 'viewed' ? 'Visualizou' : 
                         invite.status === 'quoted' ? 'Cotou' : invite.status}
                     </span>
                   </div>
                 ))}
               </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="quotes">
           {receivedQuotes.length === 0 ? (
             <div className="flex flex-col items-center justify-center py-16 text-center bg-secondary/20 rounded-lg border-2 border-dashed">
               <div className="bg-background p-4 rounded-full mb-4">
                 <Clock className="h-8 w-8 text-muted-foreground" />
               </div>
               <h3 className="text-lg font-semibold">Aguardando Respostas</h3>
               <p className="text-muted-foreground max-w-sm mt-2">
                 Os fornecedores foram notificados. Assim que responderem, as cotações aparecerão aqui.
               </p>
             </div>
           ) : (
             <div className="grid md:grid-cols-2 gap-4">
               {receivedQuotes.map((quote: any) => (
                 <Card key={quote.id} className="hover:shadow-md transition-shadow cursor-pointer border-l-4 border-l-transparent hover:border-l-primary">
                   <CardHeader className="flex flex-row items-center justify-between pb-2">
                     <CardTitle className="text-lg">{getSupplierName(quote)}</CardTitle>
                     <div className="text-xl font-bold font-mono">
                       {parseFloat(quote.totalAmount).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                     </div>
                   </CardHeader>
                   <CardContent>
                     <div className="space-y-3 mb-6">
                       <div className="flex justify-between text-sm py-1 border-b border-dashed">
                         <span className="text-muted-foreground">Itens Cotados</span>
                         <span className="font-medium">{quote.items?.length || 0}/{rfq.items?.length || 0}</span>
                       </div>
                       <div className="flex justify-between text-sm py-1 border-b border-dashed">
                         <span className="text-muted-foreground">Enviado em</span>
                         <span className="font-medium">{quote.submittedAt ? new Date(quote.submittedAt).toLocaleDateString('pt-BR') : '-'}</span>
                       </div>
                       <div className="flex justify-between text-sm py-1 border-b border-dashed">
                         <span className="text-muted-foreground">Frete</span>
                         <span className="font-medium text-green-600">{quote.freightCost ? `R$ ${parseFloat(quote.freightCost).toFixed(2)}` : 'Grátis'}</span>
                       </div>
                     </div>
                     <Button className="w-full gap-2" onClick={() => handleAward(quote)} disabled={createOrderMutation.isPending}>
                       <Trophy className="h-4 w-4" /> Premiar Pedido
                     </Button>
                   </CardContent>
                 </Card>
               ))}
             </div>
           )}
        </TabsContent>

        <TabsContent value="compare">
          {receivedQuotes.length === 0 ? (
             <div className="flex flex-col items-center justify-center py-16 text-center bg-secondary/20 rounded-lg border-2 border-dashed">
               <div className="bg-background p-4 rounded-full mb-4">
                 <AlertCircle className="h-8 w-8 text-muted-foreground" />
               </div>
               <h3 className="text-lg font-semibold">Comparativo Indisponível</h3>
               <p className="text-muted-foreground max-w-sm mt-2">
                 Precisamos de pelo menos uma cotação para gerar o comparativo.
               </p>
             </div>
          ) : (
          <div className="space-y-6">
            {/* Cards de Resumo - AI Insights */}
            <div className="grid md:grid-cols-3 gap-4">
              {receivedQuotes.map((quote: any) => {
                const score = calculateScore(quote);
                const isBestPrice = score === 100;
                
                return (
                  <Card key={quote.id} className={`relative overflow-hidden ${isBestPrice ? 'border-green-500 shadow-md ring-1 ring-green-500/20' : ''}`}>
                    {isBestPrice && (
                      <div className="absolute top-0 right-0 bg-green-500 text-white text-[10px] font-bold px-2 py-1 rounded-bl-lg">
                        MELHOR OPÇÃO
                      </div>
                    )}
                    <CardHeader className="pb-2">
                      <div className="flex justify-between items-start">
                        <CardTitle className="text-base">{getSupplierName(quote)}</CardTitle>
                        {isBestPrice ? <Trophy className="h-4 w-4 text-green-500" /> : <Truck className="h-4 w-4 text-muted-foreground" />}
                      </div>
                      <div className="text-2xl font-bold font-mono">
                         {parseFloat(quote.totalAmount).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                      </div>
                    </CardHeader>
                    <CardContent className="pb-2">
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-muted-foreground">Hub Score</span>
                          <span className="font-bold">{score}/100</span>
                        </div>
                        <Progress value={score} className={isBestPrice ? "bg-green-100 [&>div]:bg-green-500" : ""} />
                      </div>
                    </CardContent>
                    <CardFooter className="pt-2">
                       <Button size="sm" className={`w-full ${isBestPrice ? 'bg-green-600 hover:bg-green-700' : ''}`} onClick={() => handleAward(quote)} disabled={createOrderMutation.isPending}>
                         {isBestPrice ? 'Escolher Vencedor' : 'Selecionar'}
                       </Button>
                    </CardFooter>
                  </Card>
                )
              })}
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Detalhamento Item a Item</CardTitle>
                <CardDescription>O sistema destaca automaticamente o menor preço por linha.</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[300px]">Item</TableHead>
                      {receivedQuotes.map((q: any) => (
                        <TableHead key={q.id}>{getSupplierName(q)}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(rfq.items || []).map((item: any) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded bg-secondary flex items-center justify-center text-xs font-bold text-muted-foreground">
                              {item.quantity}
                            </div>
                            <div>
                              {getProductName(item.productId)}
                              <div className="text-xs text-muted-foreground">{item.unit}</div>
                            </div>
                          </div>
                        </TableCell>
                        {receivedQuotes.map((quote: any) => {
                          const quoteItem = quote.items?.find((qi: any) => qi.rfqItemId === item.id);
                          const price = parseFloat(quoteItem?.price || '0');
                          const total = price * item.quantity;
                          
                          const lowestPrice = Math.min(...receivedQuotes.map((q: any) => {
                             const qi = q.items?.find((i: any) => i.rfqItemId === item.id);
                             return parseFloat(qi?.price || '0') * item.quantity;
                          }));
                          const isCheapest = total === lowestPrice && total > 0;

                          return (
                            <TableCell key={quote.id} className={isCheapest ? "bg-green-50/30 dark:bg-green-900/10 border-green-100 dark:border-green-900/30 border-x" : ""}>
                              <div className="font-mono font-medium">R$ {price.toFixed(2)}</div>
                              <div className="text-xs text-muted-foreground">Total: R$ {total.toFixed(2)}</div>
                              {isCheapest && (
                                <div className="flex items-center gap-1 mt-1 text-[10px] text-green-700 font-bold uppercase tracking-wider">
                                  <CheckCircle2 className="h-3 w-3" /> Melhor Preço
                                </div>
                              )}
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    ))}
                    <TableRow className="font-bold bg-muted/30 border-t-2 border-border">
                      <TableCell>TOTAL DA COTAÇÃO</TableCell>
                      {receivedQuotes.map((q: any) => {
                         const isLowestTotal = parseFloat(q.totalAmount) === Math.min(...receivedQuotes.map((x: any) => parseFloat(x.totalAmount)));
                         return (
                          <TableCell key={q.id} className={`text-lg ${isLowestTotal ? 'text-green-700 bg-green-50/50' : ''}`}>
                            {parseFloat(q.totalAmount).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                          </TableCell>
                         )
                      })}
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
          )}
        </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
