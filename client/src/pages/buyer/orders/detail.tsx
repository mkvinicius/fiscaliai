import { useParams, Link, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Printer, Download, Mail, Building2, MapPin, Phone, CreditCard, Calendar, Truck, Send, Copy, CheckCircle2, Loader2 } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";
import { useState } from "react";
import type { PurchaseOrder, Org } from "@shared/schema";

interface OrderItem {
  productName: string;
  productId?: string;
  quantity: number;
  unit?: string;
  unitPrice: number;
  total?: number;
}

interface OrderDetailData {
  order: PurchaseOrder;
  buyerOrg: Org;
  supplierOrg: Org;
}

export default function PurchaseOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const [_, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [sendDialogOpen, setSendDialogOpen] = useState(false);
  const [copyText, setCopyText] = useState('');
  const [copied, setCopied] = useState(false);
  
  const { data, isLoading, error } = useQuery({
    queryKey: ['order-detail', id],
    queryFn: () => api.getBuyerOrderDetail(id!),
    enabled: !!id,
  });

  const sendOrderMutation = useMutation({
    mutationFn: () => api.sendOrder(id!),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['order-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['buyer-orders'] });
      setCopyText(result.copyText);
      setSendDialogOpen(true);
      toast({ 
        title: "Pedido Enviado!", 
        description: `Pedido marcado como enviado para ${result.supplierName}` 
      });
    },
    onError: (error: any) => {
      toast({ 
        title: "Erro", 
        description: error.message || "Não foi possível enviar o pedido", 
        variant: "destructive" 
      });
    }
  });

  const handleCopyText = () => {
    navigator.clipboard.writeText(copyText);
    setCopied(true);
    toast({ title: "Copiado!", description: "Texto copiado para a área de transferência" });
    setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 pb-20">
        <div className="flex items-center gap-4">
          <Skeleton className="h-9 w-9 rounded-xl" />
          <div>
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-32 mt-2" />
          </div>
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  if (!data || error) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Pedido não encontrado</p>
        <Link href="/app/buyer/orders">
          <Button variant="outline" className="mt-4">Voltar</Button>
        </Link>
      </div>
    );
  }

  const { order, buyerOrg, supplierOrg } = data;
  const items = (order.items as OrderItem[]) || [];
  const totalAmount = parseFloat(order.totalAmount);

  const statusLabels: Record<string, string> = {
    draft: 'RASCUNHO',
    pending: 'PENDENTE',
    sent: 'ENVIADO',
    confirmed: 'CONFIRMADO',
    shipped: 'EM TRANSPORTE',
    delivered: 'ENTREGUE',
    canceled: 'CANCELADO',
  };

  const statusColors: Record<string, string> = {
    draft: 'bg-slate-100 text-slate-700 border-slate-200',
    pending: 'bg-amber-100 text-amber-700 border-amber-200',
    sent: 'bg-blue-100 text-blue-700 border-blue-200',
    confirmed: 'bg-indigo-100 text-indigo-700 border-indigo-200',
    shipped: 'bg-violet-100 text-violet-700 border-violet-200',
    delivered: 'bg-green-100 text-green-700 border-green-200',
    canceled: 'bg-red-100 text-red-700 border-red-200',
  };

  const canSend = order.status === 'draft' || order.status === 'pending';

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div className="flex items-center justify-between print:hidden">
        <div className="flex items-center gap-4">
          <Link href="/app/buyer/orders">
            <Button variant="ghost" size="icon" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold font-display">Pedido de Compra</h1>
            <p className="text-muted-foreground">PO #{order.id.slice(0, 8).toUpperCase()}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {canSend && (
            <Button 
              className="gap-2 bg-green-600 hover:bg-green-700"
              onClick={() => sendOrderMutation.mutate()}
              disabled={sendOrderMutation.isPending}
              data-testid="button-send-order"
            >
              {sendOrderMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Enviar Pedido
            </Button>
          )}
          <Button variant="outline" className="gap-2" data-testid="button-print">
            <Printer className="h-4 w-4" /> Imprimir
          </Button>
          <Button variant="outline" className="gap-2" data-testid="button-download">
            <Download className="h-4 w-4" /> PDF
          </Button>
        </div>
      </div>

      <Dialog open={sendDialogOpen} onOpenChange={setSendDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-500" />
              Pedido Enviado!
            </DialogTitle>
            <DialogDescription>
              Copie o texto abaixo para enviar via WhatsApp ou e-mail
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-muted/50 rounded-xl p-4 font-mono text-sm whitespace-pre-wrap max-h-[300px] overflow-y-auto">
              {copyText}
            </div>
            <Button onClick={handleCopyText} className="w-full gap-2" data-testid="button-copy-text">
              {copied ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copiado!' : 'Copiar Texto'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Card className="border shadow-lg print:shadow-none print:border-none overflow-hidden">
        <div className="h-4 bg-primary w-full" />
        
        <CardContent className="p-10 space-y-10">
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
                <p>ID do Pedido: <span className="font-mono text-foreground font-medium">#{order.id.slice(0, 8).toUpperCase()}</span></p>
              </div>
            </div>
            
            <div className="text-right">
              <Badge className={`text-lg px-4 py-1 mb-2 ${statusColors[order.status] || statusColors.pending}`}>
                {statusLabels[order.status] || order.status.toUpperCase()}
              </Badge>
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Status Oficial</p>
            </div>
          </div>

          <Separator />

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
                {items.map((item, i) => {
                  const itemTotal = item.total || (item.quantity * item.unitPrice);
                  return (
                    <TableRow key={i}>
                      <TableCell>
                        <span className="font-medium text-foreground">{item.productName}</span>
                        {item.productId && (
                          <p className="text-xs text-muted-foreground">SKU: {item.productId.slice(0, 8).toUpperCase()}</p>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono">{item.quantity} {item.unit || 'un'}</TableCell>
                      <TableCell className="text-right font-mono">
                        {item.unitPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium">
                        {itemTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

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
                <span>{totalAmount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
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
                  {totalAmount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </span>
              </div>
            </div>
          </div>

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
