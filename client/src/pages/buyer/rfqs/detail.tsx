import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { ArrowLeft, Trophy, Truck, AlertCircle, Clock, Loader2, CheckCircle2, ShoppingCart, Send, Users, Copy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useState } from "react";

export default function BuyerRFQDetail() {
  const [match, params] = useRoute("/app/buyer/rfqs/:id");
  const [_, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const rfqId = params?.id;
  const [selectedInviteSuppliers, setSelectedInviteSuppliers] = useState<string[]>([]);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);

  const { data: rfqData, isLoading: rfqLoading } = useQuery({
    queryKey: ['rfq-detail', rfqId],
    queryFn: () => api.getRfqDetail(rfqId!),
    enabled: !!rfqId,
  });

  const { data: quotesData = [] } = useQuery({
    queryKey: ['rfq-quotes', rfqId],
    queryFn: () => api.getQuotesByRfq(rfqId!),
    enabled: !!rfqId,
  });

  const { data: analysisData, isLoading: analysisLoading } = useQuery({
    queryKey: ['rfq-analysis', rfqId],
    queryFn: () => api.getRfqAnalysis(rfqId!),
    enabled: !!rfqId,
  });

  const { data: products = [] } = useQuery({
    queryKey: ['products'],
    queryFn: () => api.getProducts(),
  });

  const { data: allSuppliers = [] } = useQuery({
    queryKey: ['suppliers'],
    queryFn: () => api.getSuppliers(),
  });

  const rfq = rfqData as any;
  const receivedQuotes = quotesData as any[];
  const invites = rfq?.invites || [];
  const analysis = analysisData as any;

  const invitedSupplierIds = new Set(invites.map((inv: any) => inv.supplierOrgId));
  const availableSuppliers = (allSuppliers as any[]).filter(s => !invitedSupplierIds.has(s.id));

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

  const generateOrdersMutation = useMutation({
    mutationFn: () => api.generateOrdersFromRfq(rfqId!),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
      queryClient.invalidateQueries({ queryKey: ['/api/rfqs'] });
      toast({ 
        title: "Pedidos Gerados!", 
        description: result.message 
      });
      setLocation("/app/buyer/orders");
    },
    onError: (error: any) => {
      toast({ 
        title: "Erro", 
        description: error.message || "Não foi possível gerar pedidos", 
        variant: "destructive" 
      });
    }
  });

  const inviteSuppliersMutation = useMutation({
    mutationFn: (supplierIds: string[]) => api.inviteSuppliersToRfq(rfqId!, supplierIds),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['/api/rfqs'] });
      toast({ title: "Sucesso", description: result.message });
      setInviteDialogOpen(false);
      setSelectedInviteSuppliers([]);
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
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
      <div className="flex items-center justify-between">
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
        
        <div className="flex gap-2">
          {availableSuppliers.length > 0 && (
            <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2" data-testid="button-invite-more">
                  <Users className="h-4 w-4" />
                  Convidar Mais
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Convidar Fornecedores</DialogTitle>
                  <DialogDescription>
                    Selecione fornecedores adicionais para esta cotação
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-3 max-h-[300px] overflow-y-auto py-4">
                  {availableSuppliers.map((supplier: any) => (
                    <div 
                      key={supplier.id}
                      onClick={() => {
                        if (selectedInviteSuppliers.includes(supplier.id)) {
                          setSelectedInviteSuppliers(selectedInviteSuppliers.filter(id => id !== supplier.id));
                        } else {
                          setSelectedInviteSuppliers([...selectedInviteSuppliers, supplier.id]);
                        }
                      }}
                      className={`flex items-center gap-3 p-3 border rounded-xl cursor-pointer transition-all ${
                        selectedInviteSuppliers.includes(supplier.id) 
                          ? 'border-primary bg-primary/5' 
                          : 'border-border hover:border-primary/50'
                      }`}
                    >
                      <Checkbox checked={selectedInviteSuppliers.includes(supplier.id)} />
                      <div>
                        <Label className="font-medium cursor-pointer">{supplier.name}</Label>
                        <p className="text-xs text-muted-foreground">{supplier.cnpj}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <Button 
                  onClick={() => inviteSuppliersMutation.mutate(selectedInviteSuppliers)}
                  disabled={selectedInviteSuppliers.length === 0 || inviteSuppliersMutation.isPending}
                  className="w-full"
                >
                  {inviteSuppliersMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                  Convidar ({selectedInviteSuppliers.length})
                </Button>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      <Tabs defaultValue="analysis" className="w-full">
        <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent gap-6">
          <TabsTrigger value="analysis"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-2"
            data-testid="tab-analysis"
          >
            Análise Comparativa
            {analysis?.summary?.suppliersResponded > 0 && (
              <Badge className="ml-2 bg-green-500/20 text-green-700 hover:bg-green-500/20">
                {analysis.summary.suppliersResponded} cotação(ões)
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="compare" disabled={receivedQuotes.length === 0}
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-2"
          >
            Comparativo Detalhado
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
        
        <TabsContent value="analysis" className="space-y-6">
          {analysisLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : !analysis || analysis.summary?.suppliersResponded === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center bg-secondary/20 rounded-lg border-2 border-dashed">
              <div className="bg-background p-4 rounded-full mb-4">
                <Clock className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold">Aguardando Cotações</h3>
              <p className="text-muted-foreground max-w-sm mt-2">
                {invites.length} fornecedor(es) convidado(s). Assim que responderem, a análise aparecerá aqui.
              </p>
            </div>
          ) : (
            <>
              <div className="grid md:grid-cols-3 gap-4">
                <Card className="border-l-4 border-l-blue-500">
                  <CardHeader className="pb-2">
                    <CardDescription>Fornecedores Responderam</CardDescription>
                    <CardTitle className="text-3xl">{analysis.summary.suppliersResponded}</CardTitle>
                  </CardHeader>
                </Card>
                <Card className="border-l-4 border-l-green-500">
                  <CardHeader className="pb-2">
                    <CardDescription>Itens Cotados</CardDescription>
                    <CardTitle className="text-3xl">{analysis.summary.itemsQuotedPercent}%</CardTitle>
                  </CardHeader>
                </Card>
                <Card className="border-l-4 border-l-emerald-500">
                  <CardHeader className="pb-2">
                    <CardDescription>Melhor Total (melhores preços)</CardDescription>
                    <CardTitle className="text-3xl text-emerald-600">
                      R$ {parseFloat(analysis.summary.grandTotalBest).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </CardTitle>
                  </CardHeader>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-amber-500" />
                    Sugestão de Pedidos por Fornecedor
                  </CardTitle>
                  <CardDescription>
                    Baseado nos melhores preços por item, sugerimos os seguintes pedidos:
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {analysis.suggestedOrders?.map((order: any, idx: number) => (
                    <div key={idx} className="border rounded-xl p-4 bg-card">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                            {order.supplierName?.charAt(0) || 'F'}
                          </div>
                          <div>
                            <p className="font-semibold">{order.supplierName}</p>
                            <p className="text-sm text-muted-foreground">{order.lines?.length || 0} itens</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold text-emerald-600">
                            R$ {order.totalAmount?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </p>
                        </div>
                      </div>
                      <div className="space-y-1 text-sm">
                        {order.lines?.slice(0, 3).map((line: any, lineIdx: number) => (
                          <div key={lineIdx} className="flex justify-between py-1 border-b last:border-0">
                            <span>{line.name}</span>
                            <span className="text-muted-foreground">
                              {line.quantity} {line.unit} x R$ {line.unitPrice?.toFixed(2)}
                            </span>
                          </div>
                        ))}
                        {(order.lines?.length || 0) > 3 && (
                          <p className="text-muted-foreground text-xs">
                            + {order.lines.length - 3} item(s)
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </CardContent>
                <CardFooter>
                  <Button 
                    className="w-full gap-2 h-12" 
                    onClick={() => generateOrdersMutation.mutate()}
                    disabled={generateOrdersMutation.isPending || rfq.status === 'closed'}
                    data-testid="button-generate-orders"
                  >
                    {generateOrdersMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ShoppingCart className="h-5 w-5" />
                    )}
                    Gerar {analysis.suggestedOrders?.length || 0} Pedido(s) Automaticamente
                  </Button>
                </CardFooter>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Análise Item a Item</CardTitle>
                  <CardDescription>Comparação detalhada de cada item</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Item</TableHead>
                        <TableHead>Qtd</TableHead>
                        <TableHead>Cotações</TableHead>
                        <TableHead>Melhor Preço</TableHead>
                        <TableHead>Fornecedor</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {analysis.items?.map((item: any) => (
                        <TableRow key={item.rfqItemId}>
                          <TableCell className="font-medium">{item.name}</TableCell>
                          <TableCell>{item.quantity} {item.unit}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{item.quotedCount} cotação(ões)</Badge>
                          </TableCell>
                          <TableCell>
                            {item.best ? (
                              <span className="font-mono font-bold text-emerald-600">
                                R$ {item.best.unitPrice?.toFixed(2)}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {item.best ? (
                              <div className="flex items-center gap-2">
                                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                                {item.best.supplierName}
                              </div>
                            ) : (
                              <span className="text-muted-foreground">Sem cotação</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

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
