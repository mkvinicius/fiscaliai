import { useState, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { useAppStore } from "@/lib/store";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Gift, CheckCircle } from "lucide-react";

export default function Register() {
  const [_, setLocation] = useLocation();
  const search = useSearch();
  const { setCurrentUser } = useAppStore();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [referralValid, setReferralValid] = useState<{ valid: boolean; supplierName?: string } | null>(null);
  const [validatingCode, setValidatingCode] = useState(false);
  
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    orgName: "",
    cnpj: "",
    orgType: "buyer" as "buyer" | "supplier",
    referralCode: "",
  });

  useEffect(() => {
    const params = new URLSearchParams(search);
    const code = params.get('ref');
    if (code) {
      setFormData(prev => ({ ...prev, referralCode: code.toUpperCase() }));
      validateReferralCode(code);
    }
  }, [search]);

  const validateReferralCode = async (code: string) => {
    if (!code || code.length < 3) {
      setReferralValid(null);
      return;
    }
    setValidatingCode(true);
    try {
      const result = await api.validateReferralCode(code);
      setReferralValid(result);
    } catch {
      setReferralValid({ valid: false });
    } finally {
      setValidatingCode(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (formData.password !== formData.confirmPassword) {
      toast({
        title: "Erro",
        description: "As senhas não coincidem",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const response = await api.register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        orgName: formData.orgName,
        cnpj: formData.cnpj,
        orgType: formData.orgType,
        referralCode: formData.orgType === 'buyer' && formData.referralCode ? formData.referralCode : undefined,
      });

      setCurrentUser(response.user, response.org);

      toast({
        title: "Conta criada com sucesso!",
        description: `Bem-vindo ao Hub Pedidos, ${response.user.name}`,
      });

      // Redirect based on org type
      if (response.org.type === 'buyer') {
        setLocation("/app/buyer/dashboard");
      } else {
        setLocation("/app/supplier/dashboard");
      }
    } catch (error: any) {
      toast({
        title: "Erro no cadastro",
        description: error.message || "Não foi possível criar a conta",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-secondary/30 p-6">
      <Card className="w-full max-w-md shadow-lg border-border/50">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            <div className="w-12 h-12 rounded bg-primary flex items-center justify-center text-primary-foreground font-bold text-xl">
              H
            </div>
          </div>
          <CardTitle className="text-2xl font-display font-bold">Crie sua conta</CardTitle>
          <CardDescription>
            Comece a gerenciar suas compras hoje
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="orgType">Tipo de Organização</Label>
              <Select
                value={formData.orgType}
                onValueChange={(value: "buyer" | "supplier") =>
                  setFormData({ ...formData, orgType: value })
                }
              >
                <SelectTrigger id="orgType" data-testid="select-org-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="buyer">Comprador</SelectItem>
                  <SelectItem value="supplier">Fornecedor</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="name">Seu Nome</Label>
              <Input
                id="name"
                placeholder="João Silva"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                data-testid="input-name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="joao@empresa.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                data-testid="input-email"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
                minLength={6}
                data-testid="input-password"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirmar Senha</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="••••••••"
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                required
                minLength={6}
                data-testid="input-confirm-password"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="orgName">Nome da Empresa</Label>
              <Input
                id="orgName"
                placeholder="Acme Corp"
                value={formData.orgName}
                onChange={(e) => setFormData({ ...formData, orgName: e.target.value })}
                required
                data-testid="input-org-name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cnpj">CNPJ</Label>
              <Input
                id="cnpj"
                placeholder="00.000.000/0000-00"
                value={formData.cnpj}
                onChange={(e) => setFormData({ ...formData, cnpj: e.target.value })}
                required
                data-testid="input-cnpj"
              />
            </div>

            {formData.orgType === 'buyer' && (
              <div className="space-y-2">
                <Label htmlFor="referralCode">Código de Indicação (opcional)</Label>
                <div className="relative">
                  <Input
                    id="referralCode"
                    placeholder="Ex: ACME123"
                    value={formData.referralCode}
                    onChange={(e) => {
                      const code = e.target.value.toUpperCase();
                      setFormData({ ...formData, referralCode: code });
                      validateReferralCode(code);
                    }}
                    data-testid="input-referral-code"
                    className={referralValid?.valid ? "border-green-500" : ""}
                  />
                  {validatingCode && (
                    <Loader2 className="absolute right-3 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />
                  )}
                  {referralValid?.valid && !validatingCode && (
                    <CheckCircle className="absolute right-3 top-2.5 h-4 w-4 text-green-500" />
                  )}
                </div>
                {referralValid?.valid && (
                  <div className="flex items-center gap-2 text-sm text-green-600 bg-green-50 dark:bg-green-900/20 p-2 rounded">
                    <Gift className="h-4 w-4" />
                    <span>Indicado por <strong>{referralValid.supplierName}</strong> - Você ganha 1 mês grátis!</span>
                  </div>
                )}
                {referralValid && !referralValid.valid && formData.referralCode && (
                  <p className="text-sm text-red-500">Código inválido ou expirado</p>
                )}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={isLoading} data-testid="button-register">
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Criar Conta
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex justify-center border-t p-4 bg-muted/20">
          <p className="text-xs text-muted-foreground text-center">
            Já tem uma conta?{" "}
            <button
              type="button"
              onClick={() => setLocation("/auth/login")}
              className="text-primary hover:underline"
              data-testid="link-login"
            >
              Faça login
            </button>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
