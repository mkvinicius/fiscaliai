import { useLocation } from "wouter";
import { ArrowLeft, Construction, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/store";

export default function ComingSoon() {
  const [, setLocation] = useLocation();
  const { currentOrg } = useApp();
  const dashboardPath = currentOrg?.type === 'buyer' ? '/app/buyer/dashboard' : '/app/supplier/dashboard';

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-6 px-4">
      <div className="relative">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
          <Construction className="w-10 h-10 text-primary" />
        </div>
        <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center">
          <Clock className="w-4 h-4 text-amber-600" />
        </div>
      </div>
      
      <div className="space-y-2 max-w-md">
        <h1 className="text-2xl font-bold font-display">Em breve</h1>
        <p className="text-muted-foreground">
          Esta funcionalidade está em desenvolvimento e estará disponível em breve. 
          Estamos trabalhando para trazer a melhor experiência para você.
        </p>
      </div>

      <Button 
        variant="outline" 
        onClick={() => setLocation(dashboardPath)}
        className="gap-2"
        data-testid="button-back-dashboard"
      >
        <ArrowLeft className="w-4 h-4" />
        Voltar ao Painel
      </Button>
    </div>
  );
}
