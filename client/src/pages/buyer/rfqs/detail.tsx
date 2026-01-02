import { useState } from "react";
import { useRoute } from "wouter";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, CheckCircle2, ShoppingCart, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

export default function BuyerRFQDetail() {
  const [match, params] = useRoute("/app/buyer/rfqs/:id");
  const { rfqs, quotes, orgs, products, createOrder, updateOrderStatus, currentUser } = useApp();
  const { toast } = useToast();
  
  const rfqId = params?.id;
  const rfq = rfqs.find(r => r.id === rfqId);
  const receivedQuotes = quotes.filter(q => q.rfqId === rfqId);

  if (!rfq) return <div>RFQ Not Found</div>;

  const getSupplierName = (orgId: string) => orgs.find(o => o.id === orgId)?.name || "Unknown Supplier";
  const getProductName = (productId: string) => products.find(p => p.id === productId)?.name || "Unknown Product";

  const handleAward = (quoteId: string) => {
    const quote = receivedQuotes.find(q => q.id === quoteId);
    if (!quote) return;

    createOrder({
      id: `po-${Date.now()}`,
      buyerOrgId: currentUser!.currentOrgId,
      supplierOrgId: quote.supplierOrgId,
      rfqId: rfq.id,
      quoteId: quote.id,
      status: 'pending',
      items: quote.items,
      totalAmount: quote.totalAmount,
      createdAt: new Date().toISOString(),
      history: [{ status: 'pending', date: new Date().toISOString(), userId: currentUser!.id }]
    });

    toast({ title: "Order Created", description: `PO sent to ${getSupplierName(quote.supplierOrgId)}` });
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
          <p className="text-muted-foreground">Created {new Date(rfq.createdAt).toLocaleDateString()} • Due {new Date(rfq.dueDate).toLocaleDateString()}</p>
        </div>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="quotes">
            Quotes Received 
            <Badge variant="secondary" className="ml-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-[10px]">
              {receivedQuotes.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="compare" disabled={receivedQuotes.length < 2}>Compare & Award</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Line Items</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rfq.items.map((item, i) => (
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
              <CardTitle>Invited Suppliers</CardTitle>
            </CardHeader>
            <CardContent>
               <div className="flex gap-2 flex-wrap">
                 {rfq.supplierIds.map(id => (
                   <Badge key={id} variant="secondary" className="px-3 py-1">
                     {getSupplierName(id)}
                   </Badge>
                 ))}
               </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="quotes">
           {receivedQuotes.length === 0 ? (
             <div className="text-center py-12 border-2 border-dashed rounded-lg">
               <p className="text-muted-foreground">No quotes received yet.</p>
             </div>
           ) : (
             <div className="grid md:grid-cols-2 gap-4">
               {receivedQuotes.map(quote => (
                 <Card key={quote.id}>
                   <CardHeader className="flex flex-row items-center justify-between pb-2">
                     <CardTitle className="text-lg">{getSupplierName(quote.supplierOrgId)}</CardTitle>
                     <div className="text-xl font-bold font-mono">
                       ${quote.totalAmount.toLocaleString()}
                     </div>
                   </CardHeader>
                   <CardContent>
                     <div className="space-y-2 mb-4">
                       <div className="flex justify-between text-sm">
                         <span className="text-muted-foreground">Items Quoted:</span>
                         <span>{quote.items.length}/{rfq.items.length}</span>
                       </div>
                       <div className="flex justify-between text-sm">
                         <span className="text-muted-foreground">Submitted:</span>
                         <span>{new Date(quote.submittedAt || "").toLocaleDateString()}</span>
                       </div>
                     </div>
                     <Button className="w-full gap-2" onClick={() => handleAward(quote.id)}>
                       <Trophy className="h-4 w-4" /> Award PO
                     </Button>
                   </CardContent>
                 </Card>
               ))}
             </div>
           )}
        </TabsContent>

        <TabsContent value="compare">
          <Card>
            <CardHeader>
              <CardTitle>Side-by-Side Comparison</CardTitle>
              <CardDescription>Compare pricing per item across suppliers.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[300px]">Item</TableHead>
                    {receivedQuotes.map(q => (
                      <TableHead key={q.id}>{getSupplierName(q.supplierOrgId)}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rfq.items.map(item => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">
                        {getProductName(item.productId)}
                        <div className="text-xs text-muted-foreground">x{item.quantity}</div>
                      </TableCell>
                      {receivedQuotes.map(quote => {
                        const quoteItem = quote.items.find(qi => qi.rfqItemId === item.id);
                        const price = quoteItem?.price || 0;
                        const total = price * item.quantity;
                        
                        // Find lowest price for this item to highlight
                        const lowestPrice = Math.min(...receivedQuotes.map(q => {
                           const qi = q.items.find(i => i.rfqItemId === item.id);
                           return (qi?.price || 0) * item.quantity;
                        }));
                        const isCheapest = total === lowestPrice && total > 0;

                        return (
                          <TableCell key={quote.id} className={isCheapest ? "bg-green-50/50 dark:bg-green-900/10" : ""}>
                            <div className="font-mono">${price.toFixed(2)}</div>
                            <div className="text-xs text-muted-foreground">Total: ${total.toFixed(2)}</div>
                            {isCheapest && <Badge variant="outline" className="text-[10px] text-green-600 border-green-200 bg-green-50 h-4 px-1 mt-1">Best Price</Badge>}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  ))}
                  <TableRow className="font-bold bg-muted/30">
                    <TableCell>TOTAL</TableCell>
                    {receivedQuotes.map(q => {
                       const isLowestTotal = q.totalAmount === Math.min(...receivedQuotes.map(x => x.totalAmount));
                       return (
                        <TableCell key={q.id} className="text-lg">
                          ${q.totalAmount.toLocaleString()}
                          {isLowestTotal && <CheckCircle2 className="inline ml-2 h-4 w-4 text-green-600" />}
                        </TableCell>
                       )
                    })}
                  </TableRow>
                  <TableRow>
                    <TableCell></TableCell>
                    {receivedQuotes.map(q => (
                      <TableCell key={q.id}>
                        <Button size="sm" className="w-full" onClick={() => handleAward(q.id)}>
                          Award PO
                        </Button>
                      </TableCell>
                    ))}
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
