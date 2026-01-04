import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Gift, DollarSign, TrendingUp, Clock, ArrowUpRight, ArrowDownRight, Wallet, ChevronRight, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";

interface CreditTransaction {
  id: string;
  type: 'credit' | 'debit';
  amount: string;
  description: string;
  createdAt: string;
  metadata?: any;
}

interface CreditsData {
  balance: number;
  totalEarned: number;
  totalUsed: number;
  transactions: CreditTransaction[];
}

export default function SupplierCreditsPage() {
  const { data, isLoading, error } = useQuery<CreditsData>({
    queryKey: ['/api/supplier/credits'],
  });

  if (isLoading) {
    return (
      <div className="space-y-6 sm:space-y-8">
        <div>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64 mt-2" />
        </div>
        <Skeleton className="h-32 w-full rounded-xl" />
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  const balance = data?.balance || 0;
  const totalEarned = data?.totalEarned || 0;
  const totalUsed = data?.totalUsed || 0;
  const transactions = data?.transactions || [];

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight" data-testid="title-credits">
          Meus Créditos
        </h1>
        <p className="text-muted-foreground mt-1 text-sm sm:text-base">
          Acompanhe seus créditos e bônus acumulados
        </p>
      </div>

      <Card className="premium-shadow-lg border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 to-emerald-600/5">
        <CardContent className="p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
            <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl bg-emerald-500/20 flex items-center justify-center text-emerald-500 shrink-0">
              <Wallet className="h-8 w-8 sm:h-10 sm:w-10" />
            </div>
            <div className="text-center sm:text-left">
              <p className="text-sm text-muted-foreground mb-1">Saldo Disponível</p>
              <p className="text-3xl sm:text-4xl font-bold text-emerald-600" data-testid="text-credit-balance">
                R$ {balance.toFixed(2).replace('.', ',')}
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                Utilize seus créditos para descontos nas próximas faturas
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <Card className="premium-shadow-sm">
          <CardContent className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0">
                <ArrowUpRight className="h-6 w-6" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-xs text-muted-foreground">Total Ganho</p>
                <p className="text-xl sm:text-2xl font-bold text-emerald-600" data-testid="text-total-earned">
                  R$ {totalEarned.toFixed(2).replace('.', ',')}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="premium-shadow-sm">
          <CardContent className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 shrink-0">
                <ArrowDownRight className="h-6 w-6" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-xs text-muted-foreground">Total Utilizado</p>
                <p className="text-xl sm:text-2xl font-bold text-amber-600" data-testid="text-total-used">
                  R$ {totalUsed.toFixed(2).replace('.', ',')}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="premium-shadow-md">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="h-5 w-5 text-muted-foreground" />
            Histórico de Transações
          </CardTitle>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <div className="text-center py-8">
              <div className="h-14 w-14 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
                <Gift className="h-7 w-7 text-muted-foreground/50" />
              </div>
              <h3 className="font-semibold text-base mb-2">Nenhuma transação ainda</h3>
              <p className="text-muted-foreground text-sm max-w-md mx-auto">
                Suas transações de créditos aparecerão aqui quando você receber bônus de indicações.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {transactions.map((transaction) => {
                const amount = parseFloat(transaction.amount);
                const isCredit = transaction.type === 'credit';
                
                return (
                  <Link key={transaction.id} href={`/app/supplier/credits/${transaction.id}`} className="block">
                    <div 
                      className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 border cursor-pointer hover:border-primary/30 transition-all active:scale-[0.98]"
                      data-testid={`card-transaction-${transaction.id}`}
                    >
                      <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isCredit 
                          ? 'bg-emerald-500/10 text-emerald-500' 
                          : 'bg-amber-500/10 text-amber-500'
                      }`}>
                        {isCredit ? (
                          <ArrowUpRight className="h-5 w-5" />
                        ) : (
                          <ArrowDownRight className="h-5 w-5" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm truncate">{transaction.description}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {new Date(transaction.createdAt).toLocaleDateString('pt-BR')}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-sm font-bold ${
                          isCredit ? 'text-emerald-600' : 'text-amber-600'
                        }`}>
                          {isCredit ? '+' : '-'}R$ {Math.abs(amount).toFixed(2).replace('.', ',')}
                        </span>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="premium-shadow-sm bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20">
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <Gift className="h-6 w-6" />
            </div>
            <div className="text-center sm:text-left flex-1">
              <h3 className="font-semibold text-base">Ganhe mais créditos!</h3>
              <p className="text-sm text-muted-foreground">
                Indique compradores para o Hub Pedidos e ganhe R$ 199,90 por cada indicação ativa.
              </p>
            </div>
            <Link href="/app/supplier/referrals">
              <button className="text-primary text-sm font-medium hover:underline flex items-center gap-1">
                Ver indicações <ChevronRight className="h-4 w-4" />
              </button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
