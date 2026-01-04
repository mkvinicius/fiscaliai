import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Users, Copy, Check, Gift, TrendingUp, Clock, Building2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface ReferralProfile {
  id: string;
  code: string;
  isActive: string;
  totalCredits: string;
}

interface ReferralRegistration {
  id: string;
  buyerOrgName: string;
  buyerOrgCnpj: string;
  bonusAmount: string;
  bonusCredited: string;
  registeredAt: string;
}

export default function SupplierReferralsPage() {
  const [copied, setCopied] = useState(false);
  
  const { data: profile, isLoading: profileLoading } = useQuery<ReferralProfile>({
    queryKey: ['/api/referral/profile'],
  });

  const { data: registrations = [], isLoading: registrationsLoading } = useQuery<ReferralRegistration[]>({
    queryKey: ['/api/referral/registrations'],
  });

  const handleCopy = () => {
    if (profile?.code) {
      navigator.clipboard.writeText(profile.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const isLoading = profileLoading || registrationsLoading;

  if (isLoading) {
    return (
      <div className="space-y-6 sm:space-y-8">
        <div>
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-80 mt-2" />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  const referralCode = profile?.code || "CARREGANDO";
  const totalCredits = parseFloat(profile?.totalCredits || '0');
  const totalReferrals = registrations.length;
  const activeReferrals = registrations.filter(r => r.bonusCredited === 'true').length;

  const statusConfig: Record<string, { label: string; className: string }> = {
    true: { label: "Ativo", className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
    false: { label: "Pendente", className: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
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
                <p className="text-lg sm:text-xl font-bold text-emerald-600" data-testid="text-total-bonus">
                  R$ {totalCredits.toFixed(2).replace('.', ',')}
                </p>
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
          {registrations.length === 0 ? (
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
              {registrations.map((referral) => {
                const config = statusConfig[referral.bonusCredited] || statusConfig.false;
                const bonus = parseFloat(referral.bonusAmount || '199.90');
                
                return (
                  <div 
                    key={referral.id}
                    className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 border"
                  >
                    <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-semibold shrink-0">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{referral.buyerOrgName}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {new Date(referral.registeredAt).toLocaleDateString('pt-BR')}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {referral.bonusCredited === 'true' && (
                        <span className="text-sm font-semibold text-emerald-600">
                          +R$ {bonus.toFixed(2).replace('.', ',')}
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
