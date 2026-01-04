import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Gift, DollarSign, TrendingUp, Clock, ArrowUpRight, ArrowDownRight, Wallet, ChevronRight } from "lucide-react";
import { Link } from "wouter";

const MOCK_TRANSACTIONS = [
  { id: "1", type: "credit", description: "Bônus de indicação - Empresa Alpha", amount: 199.90, date: "2024-01-10" },
  { id: "2", type: "debit", description: "Desconto aplicado - Fatura Janeiro", amount: -50.00, date: "2024-01-15" },
  { id: "3", type: "credit", description: "Bônus de indicação - Indústria Beta", amount: 199.90, date: "2024-01-20" },
];

export default function SupplierCreditsPage() {
  const totalCredits = MOCK_TRANSACTIONS.reduce((acc, t) => acc + t.amount, 0);
  const totalEarned = MOCK_TRANSACTIONS.filter(t => t.type === 'credit').reduce((acc, t) => acc + t.amount, 0);
  const totalUsed = Math.abs(MOCK_TRANSACTIONS.filter(t => t.type === 'debit').reduce((acc, t) => acc + t.amount, 0));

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
                R$ {totalCredits.toFixed(2).replace('.', ',')}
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
          {MOCK_TRANSACTIONS.length === 0 ? (
            <div className="text-center py-8">
              <div className="h-14 w-14 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
                <Gift className="h-7 w-7 text-muted-foreground/50" />
              </div>
              <h3 className="font-semibold text-base mb-2">Nenhuma transação ainda</h3>
              <p className="text-muted-foreground text-sm max-w-md mx-auto">
                Suas transações de créditos aparecerão aqui.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {MOCK_TRANSACTIONS.map((transaction) => (
                <Link key={transaction.id} href={`/app/supplier/credits/${transaction.id}`} className="block">
                  <div 
                    className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 border cursor-pointer hover:border-primary/30 transition-all active:scale-[0.98]"
                    data-testid={`card-transaction-${transaction.id}`}
                  >
                    <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                      transaction.type === 'credit' 
                        ? 'bg-emerald-500/10 text-emerald-500' 
                        : 'bg-amber-500/10 text-amber-500'
                    }`}>
                      {transaction.type === 'credit' ? (
                        <ArrowUpRight className="h-5 w-5" />
                      ) : (
                        <ArrowDownRight className="h-5 w-5" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{transaction.description}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {new Date(transaction.date).toLocaleDateString('pt-BR')}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-sm font-bold ${
                        transaction.type === 'credit' ? 'text-emerald-600' : 'text-amber-600'
                      }`}>
                        {transaction.amount > 0 ? '+' : ''}R$ {Math.abs(transaction.amount).toFixed(2).replace('.', ',')}
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                </Link>
              ))}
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
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
