import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Package, FileText, ShoppingCart, Users, Sparkles } from "lucide-react";
import { useApp } from "@/lib/store";

const ONBOARDING_KEY = "hub-pedidos-onboarding-completed";

interface Step {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  href?: string;
}

const buyerSteps: Step[] = [
  {
    id: "products",
    title: "Cadastre seus produtos",
    description: "Adicione os produtos que você compra regularmente para facilitar as cotações.",
    icon: <Package className="w-5 h-5 text-primary" />,
    href: "/app/buyer/products/new"
  },
  {
    id: "rfq",
    title: "Crie sua primeira cotação",
    description: "Selecione produtos e convide fornecedores para cotar.",
    icon: <FileText className="w-5 h-5 text-primary" />,
    href: "/app/buyer/rfqs/new"
  },
  {
    id: "compare",
    title: "Compare e feche o pedido",
    description: "Analise as propostas recebidas e escolha a melhor opção.",
    icon: <ShoppingCart className="w-5 h-5 text-primary" />,
  }
];

const supplierSteps: Step[] = [
  {
    id: "referral",
    title: "Compartilhe seu código",
    description: "Indique compradores e ganhe R$ 199,90 por cada cadastro.",
    icon: <Sparkles className="w-5 h-5 text-primary" />,
    href: "/app/supplier/referrals"
  },
  {
    id: "quote",
    title: "Responda cotações",
    description: "Acompanhe as solicitações recebidas e envie suas propostas.",
    icon: <FileText className="w-5 h-5 text-primary" />,
    href: "/app/supplier/rfqs"
  }
];

export function WelcomeModal() {
  const { currentOrg, currentUser } = useApp();
  const [open, setOpen] = useState(false);
  
  const isBuyer = currentOrg?.type === 'buyer';
  const steps = isBuyer ? buyerSteps : supplierSteps;

  useEffect(() => {
    if (!currentUser || !currentOrg) return;
    
    const key = `${ONBOARDING_KEY}-${currentUser.id}-${currentOrg.id}`;
    const completed = localStorage.getItem(key);
    
    if (!completed) {
      const timer = setTimeout(() => setOpen(true), 500);
      return () => clearTimeout(timer);
    }
  }, [currentUser, currentOrg]);

  const handleComplete = () => {
    if (currentUser && currentOrg) {
      const key = `${ONBOARDING_KEY}-${currentUser.id}-${currentOrg.id}`;
      localStorage.setItem(key, "true");
    }
    setOpen(false);
  };

  if (!currentUser || !currentOrg) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-lg" data-testid="modal-welcome">
        <DialogHeader>
          <DialogTitle className="text-xl font-display">
            Bem-vindo ao Hub Pedidos!
          </DialogTitle>
          <DialogDescription>
            {isBuyer 
              ? "Simplifique suas compras B2B. Veja como começar:"
              : "Conecte-se com compradores e ganhe comissões. Veja como começar:"
            }
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-3">
          {steps.map((step, index) => (
            <div 
              key={step.id}
              className="flex items-start gap-4 p-3 rounded-xl bg-muted/50 hover:bg-muted transition-colors"
            >
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary">
                {index + 1}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  {step.icon}
                  <h4 className="font-medium text-sm">{step.title}</h4>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        <DialogFooter>
          <Button 
            onClick={handleComplete} 
            className="w-full"
            data-testid="button-start-onboarding"
          >
            Começar agora
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
