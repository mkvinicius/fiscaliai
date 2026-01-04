import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Users, Copy, Check, Gift, TrendingUp, Clock, Building2 } from "lucide-react";
import { useApp } from "@/lib/store";

const MOCK_REFERRALS = [
  { id: "1", name: "Empresa Alpha Ltda", date: "2024-01-10", status: "active", bonus: 199.90 },
  { id: "2", name: "Indústria Beta S.A.", date: "2024-01-05", status: "pending", bonus: 0 },
];

export default function SupplierReferralsPage() {
  const { currentOrg } = useApp();
  const [copied, setCopied] = useState(false);
  
  const referralCode = currentOrg?.referralCode || "FORNJC7N";
  const totalReferrals = MOCK_REFERRALS.length;
  const activeReferrals = MOCK_REFERRALS.filter(r => r.status === 'active').length;
  const totalBonus = MOCK_REFERRALS.reduce((acc, r) => acc + r.bonus, 0);

  const handleCopy = () => {
    navigator.clipboard.writeText(referralCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const statusConfig: Record<string, { label: string; className: string }> = {
    active: { label: "Ativo", className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
    pending: { label: "Pendente", className: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight" data-testid="title-referrals">
          Programa de Indicações
        </h1>
        <p className="text-muted-foreground mt-1 text-sm sm:text-base">
          Indique compradores e ganhe R$ 199,90 por cada indicação ativa
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <Card className="premium-shadow-sm">
          <CardContent className="p-3 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
              <div className="h-10 w-10 rounded-xl bg-violet-500/10 flex items-center justify-center text-violet-500 shrink-0">
                <Users className="h-5 w-5" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-xl sm:text-2xl font-bold" data-testid="text-total-referrals">{totalReferrals}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Indicados</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="premium-shadow-sm">
          <CardContent className="p-3 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-xl sm:text-2xl font-bold">{activeReferrals}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Ativos</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="premium-shadow-sm border-emerald-500/30 bg-emerald-500/5">
          <CardContent className="p-3 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0">
                <Gift className="h-5 w-5" />
              </div>
              <div className="text-center sm:text-left">
                <p className="text-lg sm:text-xl font-bold text-emerald-600" data-testid="text-total-bonus">R$ {totalBonus.toFixed(2)}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">Bônus Total</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="premium-shadow-md">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <Gift className="h-5 w-5 text-primary" />
            Seu Código de Indicação
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Compartilhe este código com compradores. Quando eles assinarem o Hub Pedidos, você recebe R$ 199,90 de crédito!
          </p>
          <div className="flex items-center gap-3">
            <div className="flex-1 relative">
              <Input 
                value={referralCode}
                readOnly
                className="h-12 text-center text-lg font-mono font-bold tracking-widest bg-muted/50"
                data-testid="input-referral-code"
              />
            </div>
            <Button 
              onClick={handleCopy}
              className="h-12 px-6 gap-2"
              data-testid="button-copy-referral-code"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Copiado!" : "Copiar"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="premium-shadow-md">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg">Seus Indicados</CardTitle>
        </CardHeader>
        <CardContent>
          {MOCK_REFERRALS.length === 0 ? (
            <div className="text-center py-8">
              <div className="h-14 w-14 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
                <Users className="h-7 w-7 text-muted-foreground/50" />
              </div>
              <h3 className="font-semibold text-base mb-2">Nenhuma indicação ainda</h3>
              <p className="text-muted-foreground text-sm max-w-md mx-auto">
                Compartilhe seu código de indicação com compradores para começar a ganhar bônus.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {MOCK_REFERRALS.map((referral) => {
                const config = statusConfig[referral.status] || statusConfig.pending;
                return (
                  <div 
                    key={referral.id}
                    className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 border"
                  >
                    <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-semibold shrink-0">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{referral.name}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {new Date(referral.date).toLocaleDateString('pt-BR')}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {referral.bonus > 0 && (
                        <span className="text-sm font-semibold text-emerald-600">
                          +R$ {referral.bonus.toFixed(2)}
                        </span>
                      )}
                      <Badge variant="secondary" className={`rounded-md font-medium text-[10px] ${config.className}`}>
                        {config.label}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
