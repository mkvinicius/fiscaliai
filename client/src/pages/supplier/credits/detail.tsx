import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, ArrowUpRight, ArrowDownRight, Calendar, Building2, FileText, DollarSign, Clock, CheckCircle } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

interface CreditTransaction {
  id: string;
  type: 'credit' | 'debit';
  amount: string;
  description: string;
  createdAt: string;
  referralRegistrationId?: string;
  invoiceId?: string;
  metadata?: {
    referredCompany?: string;
    referredCnpj?: string;
    referralCode?: string;
    subscriptionPlan?: string;
    bonusType?: string;
    invoiceNumber?: string;
    invoiceDate?: string;
    originalValue?: number;
    discountApplied?: number;
    finalValue?: number;
    usageDescription?: string;
  };
}

export default function SupplierCreditDetail() {
  const { transactionId } = useParams<{ transactionId: string }>();
  
  const { data: transaction, isLoading, error } = useQuery<CreditTransaction>({
    queryKey: [`/api/supplier/credits/${transactionId}`],
    enabled: !!transactionId,
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-start gap-3">
          <Skeleton className="h-9 w-9 rounded-xl" />
          <div className="flex-1">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-32 mt-2" />
          </div>
        </div>
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  if (!transaction || error) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Transação não encontrada</p>
        <Link href="/app/supplier/credits">
          <Button variant="outline" className="mt-4">Voltar</Button>
        </Link>
      </div>
    );
  }

  const amount = parseFloat(transaction.amount);
  const isCredit = transaction.type === 'credit';
  const metadata = transaction.metadata || {};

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
            {new Date(transaction.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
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
                {isCredit ? '+' : '-'}R$ {Math.abs(amount).toFixed(2).replace('.', ',')}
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
              <p className="font-medium">{new Date(transaction.createdAt).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}</p>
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

      {isCredit && metadata.referredCompany && (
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
                <p className="font-semibold text-sm" data-testid="text-referred-company">{metadata.referredCompany}</p>
                {metadata.referredCnpj && (
                  <p className="text-xs text-muted-foreground mt-1">{metadata.referredCnpj}</p>
                )}
              </div>
              {metadata.referralCode && (
                <div className="p-4 rounded-xl bg-muted/30 border">
                  <p className="text-xs text-muted-foreground mb-1">Código Utilizado</p>
                  <p className="font-semibold text-sm font-mono">{metadata.referralCode}</p>
                </div>
              )}
              {metadata.subscriptionPlan && (
                <div className="p-4 rounded-xl bg-muted/30 border">
                  <p className="text-xs text-muted-foreground mb-1">Plano Contratado</p>
                  <p className="font-semibold text-sm">{metadata.subscriptionPlan}</p>
                </div>
              )}
              <div className="p-4 rounded-xl bg-muted/30 border">
                <p className="text-xs text-muted-foreground mb-1">Data de Ativação</p>
                <p className="font-semibold text-sm">{new Date(transaction.createdAt).toLocaleDateString('pt-BR')}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {!isCredit && metadata.invoiceNumber && (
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
                <p className="font-semibold text-sm">{metadata.invoiceNumber}</p>
              </div>
              {metadata.invoiceDate && (
                <div className="p-4 rounded-xl bg-muted/30 border">
                  <p className="text-xs text-muted-foreground mb-1">Data da Fatura</p>
                  <p className="font-semibold text-sm">{new Date(metadata.invoiceDate).toLocaleDateString('pt-BR')}</p>
                </div>
              )}
            </div>
            
            {metadata.originalValue !== undefined && (
              <div className="p-4 rounded-xl bg-muted/30 border space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Valor Original</span>
                  <span>R$ {metadata.originalValue.toFixed(2).replace('.', ',')}</span>
                </div>
                <div className="flex justify-between text-sm text-emerald-600">
                  <span>Desconto Aplicado</span>
                  <span>- R$ {(metadata.discountApplied || 0).toFixed(2).replace('.', ',')}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold">
                  <span>Valor Final</span>
                  <span>R$ {(metadata.finalValue || 0).toFixed(2).replace('.', ',')}</span>
                </div>
              </div>
            )}

            {metadata.usageDescription && (
              <p className="text-sm text-muted-foreground">{metadata.usageDescription}</p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
