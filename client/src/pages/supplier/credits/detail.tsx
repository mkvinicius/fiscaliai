import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, ArrowUpRight, ArrowDownRight, Calendar, Building2, FileText, DollarSign, Clock, CheckCircle } from "lucide-react";
import { Separator } from "@/components/ui/separator";

const MOCK_TRANSACTIONS: Record<string, any> = {
  "1": { 
    id: "1", 
    type: "credit", 
    description: "Bônus de indicação - Empresa Alpha", 
    amount: 199.90, 
    date: "2024-01-10",
    status: "completed",
    details: {
      referredCompany: "Empresa Alpha Ltda",
      referredCnpj: "12.345.678/0001-99",
      referralCode: "FORNJC7N",
      subscriptionPlan: "Plano Mensal - R$ 199,90/mês",
      activationDate: "2024-01-10",
      bonusType: "Indicação de Comprador"
    }
  },
  "2": { 
    id: "2", 
    type: "debit", 
    description: "Desconto aplicado - Fatura Janeiro", 
    amount: -50.00, 
    date: "2024-01-15",
    status: "completed",
    details: {
      invoiceNumber: "FAT-2024-001",
      invoiceDate: "2024-01-15",
      originalValue: 150.00,
      discountApplied: 50.00,
      finalValue: 100.00,
      usageDescription: "Desconto aplicado automaticamente na fatura mensal"
    }
  },
  "3": { 
    id: "3", 
    type: "credit", 
    description: "Bônus de indicação - Indústria Beta", 
    amount: 199.90, 
    date: "2024-01-20",
    status: "completed",
    details: {
      referredCompany: "Indústria Beta S.A.",
      referredCnpj: "98.765.432/0001-11",
      referralCode: "FORNJC7N",
      subscriptionPlan: "Plano Mensal - R$ 199,90/mês",
      activationDate: "2024-01-20",
      bonusType: "Indicação de Comprador"
    }
  },
};

export default function SupplierCreditDetail() {
  const { transactionId } = useParams<{ transactionId: string }>();
  const transaction = MOCK_TRANSACTIONS[transactionId || ""];

  if (!transaction) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Transação não encontrada</p>
        <Link href="/app/supplier/credits">
          <Button variant="outline" className="mt-4">Voltar</Button>
        </Link>
      </div>
    );
  }

  const isCredit = transaction.type === 'credit';

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex items-start gap-3">
        <Link href="/app/supplier/credits">
          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl shrink-0" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold font-display tracking-tight" data-testid="title-transaction-detail">
            Detalhes da Transação
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {new Date(transaction.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
          </p>
        </div>
      </div>

      <Card className={`premium-shadow-lg ${isCredit ? 'border-emerald-500/30 bg-gradient-to-br from-emerald-500/5 to-emerald-600/5' : 'border-amber-500/30 bg-gradient-to-br from-amber-500/5 to-amber-600/5'}`}>
        <CardContent className="p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
            <div className={`h-16 w-16 sm:h-20 sm:w-20 rounded-2xl flex items-center justify-center shrink-0 ${isCredit ? 'bg-emerald-500/20 text-emerald-500' : 'bg-amber-500/20 text-amber-500'}`}>
              {isCredit ? <ArrowUpRight className="h-8 w-8 sm:h-10 sm:w-10" /> : <ArrowDownRight className="h-8 w-8 sm:h-10 sm:w-10" />}
            </div>
            <div className="text-center sm:text-left flex-1">
              <p className="text-sm text-muted-foreground mb-1">{isCredit ? 'Crédito Recebido' : 'Crédito Utilizado'}</p>
              <p className={`text-3xl sm:text-4xl font-bold ${isCredit ? 'text-emerald-600' : 'text-amber-600'}`} data-testid="text-transaction-amount">
                {isCredit ? '+' : ''}R$ {Math.abs(transaction.amount).toFixed(2).replace('.', ',')}
              </p>
              <div className="flex items-center justify-center sm:justify-start gap-2 mt-2">
                <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Concluído
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="premium-shadow-md">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="h-5 w-5 text-muted-foreground" />
            Informações
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-3 py-3">
            <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
              <FileText className="h-5 w-5 text-muted-foreground" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-muted-foreground">Descrição</p>
              <p className="font-medium" data-testid="text-description">{transaction.description}</p>
            </div>
          </div>
          
          <Separator />

          <div className="flex items-start gap-3 py-3">
            <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
              <Calendar className="h-5 w-5 text-muted-foreground" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-muted-foreground">Data</p>
              <p className="font-medium">{new Date(transaction.date).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}</p>
            </div>
          </div>

          <Separator />

          <div className="flex items-start gap-3 py-3">
            <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
              <DollarSign className="h-5 w-5 text-muted-foreground" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-muted-foreground">Tipo de Transação</p>
              <p className="font-medium">{isCredit ? 'Crédito (Entrada)' : 'Débito (Saída)'}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {isCredit && transaction.details.referredCompany && (
        <Card className="premium-shadow-md">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg flex items-center gap-2">
              <Building2 className="h-5 w-5 text-muted-foreground" />
              Detalhes da Indicação
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="p-4 rounded-xl bg-muted/30 border">
                <p className="text-xs text-muted-foreground mb-1">Empresa Indicada</p>
                <p className="font-semibold text-sm" data-testid="text-referred-company">{transaction.details.referredCompany}</p>
                <p className="text-xs text-muted-foreground mt-1">{transaction.details.referredCnpj}</p>
              </div>
              <div className="p-4 rounded-xl bg-muted/30 border">
                <p className="text-xs text-muted-foreground mb-1">Código Utilizado</p>
                <p className="font-semibold text-sm font-mono">{transaction.details.referralCode}</p>
              </div>
              <div className="p-4 rounded-xl bg-muted/30 border">
                <p className="text-xs text-muted-foreground mb-1">Plano Contratado</p>
                <p className="font-semibold text-sm">{transaction.details.subscriptionPlan}</p>
              </div>
              <div className="p-4 rounded-xl bg-muted/30 border">
                <p className="text-xs text-muted-foreground mb-1">Data de Ativação</p>
                <p className="font-semibold text-sm">{new Date(transaction.details.activationDate).toLocaleDateString('pt-BR')}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {!isCredit && transaction.details.invoiceNumber && (
        <Card className="premium-shadow-md">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg flex items-center gap-2">
              <FileText className="h-5 w-5 text-muted-foreground" />
              Detalhes do Uso
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="p-4 rounded-xl bg-muted/30 border">
                <p className="text-xs text-muted-foreground mb-1">Número da Fatura</p>
                <p className="font-semibold text-sm">{transaction.details.invoiceNumber}</p>
              </div>
              <div className="p-4 rounded-xl bg-muted/30 border">
                <p className="text-xs text-muted-foreground mb-1">Data da Fatura</p>
                <p className="font-semibold text-sm">{new Date(transaction.details.invoiceDate).toLocaleDateString('pt-BR')}</p>
              </div>
            </div>
            
            <div className="p-4 rounded-xl bg-muted/30 border space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Valor Original</span>
                <span>R$ {transaction.details.originalValue.toFixed(2).replace('.', ',')}</span>
              </div>
              <div className="flex justify-between text-sm text-emerald-600">
                <span>Desconto Aplicado</span>
                <span>- R$ {transaction.details.discountApplied.toFixed(2).replace('.', ',')}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-bold">
                <span>Valor Final</span>
                <span>R$ {transaction.details.finalValue.toFixed(2).replace('.', ',')}</span>
              </div>
            </div>

            <p className="text-sm text-muted-foreground">{transaction.details.usageDescription}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
