import { useRoute } from "wouter";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { ArrowLeft, Printer, Download, Mail, Building2, MapPin, Phone, CreditCard, Calendar, CheckCircle2, Truck } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function PurchaseOrderDetail() {
  const [match, params] = useRoute("/app/buyer/orders/:id");
  const { orders, orgs } = useApp();
  
  const orderId = params?.id;
  const order = orders.find(o => o.id === orderId);

  if (!order) return <div>Pedido Não Encontrado</div>;

  const buyerOrg = orgs.find(o => o.id === order.buyerOrgId);
  const supplierOrg = orgs.find(o => o.id === order.supplierOrgId);

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      {/* Header Actions */}
      <div className="flex items-center justify-between print:hidden">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => window.history.back()}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
             <h1 className="text-2xl font-bold font-display">Pedido de Compra</h1>
             <p className="text-muted-foreground">PO #{order.id.toUpperCase()}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2">
            <Printer className="h-4 w-4" /> Imprimir
          </Button>
          <Button variant="outline" className="gap-2">
            <Download className="h-4 w-4" /> PDF
          </Button>
          <Button className="gap-2">
            <Mail className="h-4 w-4" /> Reenviar Email
          </Button>
        </div>
      </div>

      {/* The "Paper" Document */}
      <Card className="border shadow-lg print:shadow-none print:border-none overflow-hidden">
        {/* Document Header with Brand Color Bar */}
        <div className="h-4 bg-primary w-full" />
        
        <CardContent className="p-10 space-y-10">
          
          {/* Top Section: Logos and Status */}
          <div className="flex justify-between items-start">
            <div className="space-y-4">
              <div className="flex items-center gap-2 font-display font-bold text-2xl tracking-tight text-primary">
                <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-primary-foreground">
                  H
                </div>
                Hub pedidos
              </div>
              <div className="space-y-1 text-sm text-muted-foreground">
                <p>Emitido em: {new Date(order.createdAt).toLocaleDateString('pt-BR')}</p>
                <p>ID do Pedido: <span className="font-mono text-foreground font-medium">#{order.id.split('-')[1].toUpperCase()}</span></p>
              </div>
            </div>
            
            <div className="text-right">
              <Badge className="text-lg px-4 py-1 mb-2 bg-green-100 text-green-700 hover:bg-green-100 border-green-200">
                {order.status === 'pending' ? 'APROVADO' : order.status.toUpperCase()}
              </Badge>
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Status Oficial</p>
            </div>
          </div>

          <Separator />

          {/* Companies Grid */}
          <div className="grid md:grid-cols-2 gap-12">
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <Building2 className="h-3 w-3" /> Comprador (Faturar Para)
              </h3>
              <div>
                <p className="font-bold text-lg">{buyerOrg?.name}</p>
                <p className="text-sm text-muted-foreground">CNPJ: {buyerOrg?.cnpj}</p>
                <div className="flex items-start gap-2 mt-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4 mt-0.5 shrink-0" />
                  <p>Av. Paulista, 1000 - Bela Vista<br/>São Paulo, SP - 01310-100</p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <Truck className="h-3 w-3" /> Fornecedor (Vendedor)
              </h3>
              <div>
                <p className="font-bold text-lg">{supplierOrg?.name}</p>
                <p className="text-sm text-muted-foreground">CNPJ: {supplierOrg?.cnpj}</p>
                <div className="flex items-start gap-2 mt-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4 mt-0.5 shrink-0" />
                  <p>Rua da Indústria, 500 - Distrito Industrial<br/>Campinas, SP - 13000-000</p>
                </div>
                <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                   <Phone className="h-4 w-4" /> (11) 99999-9999
                </div>
              </div>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="rounded-lg border overflow-hidden">
            <Table>
              <TableHeader className="bg-secondary/30">
                <TableRow>
                  <TableHead className="w-[40%]">Descrição do Produto</TableHead>
                  <TableHead className="text-right">Quantidade</TableHead>
                  <TableHead className="text-right">Preço Unit.</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.items.map((item, i) => (
                  <TableRow key={i}>
                    <TableCell>
                      <span className="font-medium text-foreground">{item.productName}</span>
                      {/* Using mock sku since OrderItem doesn't enforce storing SKU yet, assuming it is in name or derived */}
                      <p className="text-xs text-muted-foreground">SKU: {item.productId.split('-')[1] || 'GEN'}</p>
                    </TableCell>
                    <TableCell className="text-right font-mono">{item.quantity} {item.unit}</TableCell>
                    <TableCell className="text-right font-mono">
                      {item.unitPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </TableCell>
                    <TableCell className="text-right font-mono font-medium">
                      {item.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Totals and Terms */}
          <div className="grid md:grid-cols-2 gap-12">
             <div className="space-y-4">
               <h3 className="text-sm font-semibold mb-2">Termos e Condições</h3>
               <div className="space-y-2 text-sm text-muted-foreground">
                 <div className="flex items-center gap-2">
                   <CreditCard className="h-4 w-4" />
                   <span>Pagamento: 28 dias líquidos</span>
                 </div>
                 <div className="flex items-center gap-2">
                   <Truck className="h-4 w-4" />
                   <span>Frete: CIF (Pago pelo fornecedor)</span>
                 </div>
                 <div className="flex items-center gap-2">
                   <Calendar className="h-4 w-4" />
                   <span>Entrega estimada: 7 dias úteis</span>
                 </div>
               </div>
             </div>

             <div className="space-y-2">
               <div className="flex justify-between text-sm">
                 <span className="text-muted-foreground">Subtotal</span>
                 <span>{order.totalAmount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
               </div>
               <div className="flex justify-between text-sm">
                 <span className="text-muted-foreground">Impostos (Est.)</span>
                 <span>R$ 0,00</span>
               </div>
               <div className="flex justify-between text-sm">
                 <span className="text-muted-foreground">Frete</span>
                 <span>R$ 0,00</span>
               </div>
               <Separator className="my-2" />
               <div className="flex justify-between items-end">
                 <span className="font-bold text-lg">Total do Pedido</span>
                 <span className="font-bold text-2xl text-primary">
                   {order.totalAmount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                 </span>
               </div>
             </div>
          </div>

          {/* Signature Area (Mock) */}
          <div className="pt-12 mt-12 border-t border-dashed">
             <div className="grid grid-cols-2 gap-24">
               <div className="space-y-2">
                 <div className="h-12 border-b-2 border-foreground/20"></div>
                 <p className="text-xs text-muted-foreground uppercase">Assinatura Autorizada (Comprador)</p>
               </div>
               <div className="space-y-2">
                  <div className="h-12 border-b-2 border-foreground/20"></div>
                  <p className="text-xs text-muted-foreground uppercase">Data</p>
               </div>
             </div>
          </div>

        </CardContent>
        
        <div className="bg-secondary/30 p-4 text-center text-xs text-muted-foreground print:hidden">
          Este documento foi gerado automaticamente pelo sistema Hub pedidos. A validade jurídica depende da assinatura digital (não inclusa nesta demo).
        </div>
      </Card>
    </div>
  );
}
