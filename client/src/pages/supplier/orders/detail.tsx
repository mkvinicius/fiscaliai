import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, ShoppingCart, DollarSign, Clock, Package, Building2, Truck, MapPin, FileText } from "lucide-react";
import { Separator } from "@/components/ui/separator";

const MOCK_ORDERS: Record<string, any> = {
  "ord-001": { 
    id: "ord-001", 
    date: "2024-01-10", 
    status: "delivered",
    customer: { name: "Empresa Alpha Ltda", cnpj: "12.345.678/0001-99" },
    items: [
      { id: 1, name: "Parafuso Sextavado M10", quantity: 500, unitPrice: 2.50, total: 1250 },
      { id: 2, name: "Porca M10 Zincada", quantity: 500, unitPrice: 1.80, total: 900 },
      { id: 3, name: "Arruela Lisa M10", quantity: 1000, unitPrice: 0.85, total: 850 },
      { id: 4, name: "Chapa de Aço 2mm", quantity: 10, unitPrice: 120, total: 1200 },
      { id: 5, name: "Barra Roscada M10 1m", quantity: 20, unitPrice: 15, total: 300 },
    ],
    subtotal: 4500,
    shipping: 0,
    total: 4500,
    paymentMethod: "Boleto 30 dias",
    deliveryAddress: "Rua Industrial, 1500 - Distrito Industrial - São Paulo/SP - CEP 04567-000",
    notes: "Entregar no depósito 3. Agendar com antecedência."
  },
  "ord-002": { 
    id: "ord-002", 
    date: "2024-01-08", 
    status: "delivered",
    customer: { name: "Empresa Alpha Ltda", cnpj: "12.345.678/0001-99" },
    items: [
      { id: 1, name: "Tubo de Aço Galvanizado 1\"", quantity: 50, unitPrice: 45, total: 2250 },
      { id: 2, name: "Conexão T 1\"", quantity: 20, unitPrice: 15, total: 300 },
      { id: 3, name: "Conexão Curva 90° 1\"", quantity: 10, unitPrice: 25, total: 250 },
    ],
    subtotal: 2800,
    shipping: 0,
    total: 2800,
    paymentMethod: "PIX",
    deliveryAddress: "Rua Industrial, 1500 - Distrito Industrial - São Paulo/SP - CEP 04567-000",
    notes: ""
  },
  "ord-003": { 
    id: "ord-003", 
    date: "2024-01-05", 
    status: "delivered",
    customer: { name: "Empresa Alpha Ltda", cnpj: "12.345.678/0001-99" },
    items: [
      { id: 1, name: "Motor Elétrico 5CV", quantity: 2, unitPrice: 2500, total: 5000 },
      { id: 2, name: "Cabo Flexível 10mm²", quantity: 100, unitPrice: 8, total: 800 },
      { id: 3, name: "Disjuntor 40A", quantity: 4, unitPrice: 100, total: 400 },
    ],
    subtotal: 6200,
    shipping: 0,
    total: 6200,
    paymentMethod: "Boleto 30/60 dias",
    deliveryAddress: "Rua Industrial, 1500 - Distrito Industrial - São Paulo/SP - CEP 04567-000",
    notes: "Itens frágeis - cuidado no transporte"
  },
  "ord-020": { 
    id: "ord-020", 
    date: "2024-01-09", 
    status: "shipped",
    customer: { name: "Indústria Beta S.A.", cnpj: "98.765.432/0001-11" },
    items: [
      { id: 1, name: "Válvula Esfera 2\"", quantity: 10, unitPrice: 350, total: 3500 },
      { id: 2, name: "Manômetro 0-10 bar", quantity: 5, unitPrice: 280, total: 1400 },
      { id: 3, name: "Pressostato Digital", quantity: 2, unitPrice: 300, total: 600 },
    ],
    subtotal: 5500,
    shipping: 0,
    total: 5500,
    paymentMethod: "Boleto 30 dias",
    deliveryAddress: "Av. das Indústrias, 3200 - Zona Norte - Campinas/SP - CEP 13040-000",
    notes: "Rastreamento: BR123456789"
  },
  "ord-030": { 
    id: "ord-030", 
    date: "2024-01-05", 
    status: "pending",
    customer: { name: "Comércio Gama ME", cnpj: "11.222.333/0001-44" },
    items: [
      { id: 1, name: "Caixa Organizadora 50L", quantity: 20, unitPrice: 85, total: 1700 },
      { id: 2, name: "Prateleira Metálica", quantity: 5, unitPrice: 100, total: 500 },
    ],
    subtotal: 2200,
    shipping: 0,
    total: 2200,
    paymentMethod: "PIX",
    deliveryAddress: "Rua do Comércio, 456 - Centro - Ribeirão Preto/SP - CEP 14015-000",
    notes: "Aguardando confirmação de pagamento"
  },
};

export default function SupplierOrderDetail() {
  const { orderId } = useParams<{ orderId: string }>();
  const order = MOCK_ORDERS[orderId || ""];

  if (!order) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Pedido não encontrado</p>
        <Link href="/app/supplier/orders">
          <Button variant="outline" className="mt-4">Voltar</Button>
        </Link>
      </div>
    );
  }

  const statusConfig: Record<string, { label: string; className: string }> = {
    pending: { label: "Pendente", className: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
    confirmed: { label: "Confirmado", className: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
    shipped: { label: "Enviado", className: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400" },
    delivered: { label: "Entregue", className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
  };

  const config = statusConfig[order.status] || statusConfig.pending;

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex items-start gap-3">
        <Link href="/app/supplier/orders">
          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl shrink-0" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold font-display tracking-tight" data-testid="title-order-detail">
              Pedido #{order.id}
            </h1>
            <Badge variant="secondary" className={`rounded-lg font-medium ${config.className}`}>
              {config.label}
            </Badge>
          </div>
          <p className="text-muted-foreground text-sm mt-1">
            {new Date(order.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4 sm:space-y-6">
          <Card className="premium-shadow-md">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <Package className="h-5 w-5 text-muted-foreground" />
                Itens do Pedido
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {order.items.map((item: any, index: number) => (
                <div key={item.id}>
                  <div className="flex items-start justify-between gap-3 py-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm" data-testid={`text-item-name-${item.id}`}>{item.name}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {item.quantity} x R$ {item.unitPrice.toFixed(2).replace('.', ',')}
                      </p>
                    </div>
                    <p className="font-semibold text-sm shrink-0" data-testid={`text-item-total-${item.id}`}>
                      R$ {item.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  {index < order.items.length - 1 && <Separator />}
                </div>
              ))}
              
              <Separator className="my-4" />
              
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>R$ {order.subtotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Frete</span>
                  <span>{order.shipping === 0 ? 'Grátis' : `R$ ${order.shipping.toFixed(2)}`}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold text-lg pt-2">
                  <span>Total</span>
                  <span className="text-emerald-600" data-testid="text-order-total">
                    R$ {order.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {order.notes && (
            <Card className="premium-shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  Observações
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{order.notes}</p>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card className="premium-shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Building2 className="h-4 w-4 text-muted-foreground" />
                Cliente
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-semibold text-sm" data-testid="text-customer-name">{order.customer.name}</p>
              <p className="text-xs text-muted-foreground mt-1">{order.customer.cnpj}</p>
            </CardContent>
          </Card>

          <Card className="premium-shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                Endereço de Entrega
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground" data-testid="text-delivery-address">{order.deliveryAddress}</p>
            </CardContent>
          </Card>

          <Card className="premium-shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                Pagamento
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-medium text-sm" data-testid="text-payment-method">{order.paymentMethod}</p>
            </CardContent>
          </Card>

          <Card className="premium-shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Truck className="h-4 w-4 text-muted-foreground" />
                Status do Envio
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Badge variant="secondary" className={`rounded-lg font-medium ${config.className}`}>
                {config.label}
              </Badge>
              {order.status === 'shipped' && (
                <p className="text-xs text-muted-foreground mt-2">
                  Em trânsito - previsão de entrega em 2 dias úteis
                </p>
              )}
              {order.status === 'delivered' && (
                <p className="text-xs text-muted-foreground mt-2">
                  Entregue com sucesso
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
