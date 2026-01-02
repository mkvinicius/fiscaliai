import { useState, useEffect } from "react";
import { useLocation, useSearch, Link } from "wouter";
import { useAppStore } from "@/lib/store";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Gift, CheckCircle, ArrowRight, Building2, Truck } from "lucide-react";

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
    <div className="min-h-screen flex bg-muted/30">
      <div className="hidden lg:flex lg:flex-1 bg-gradient-to-br from-primary via-primary to-primary/90 relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMtOS45NDEgMC0xOCA4LjA1OS0xOCAxOHM4LjA1OSAxOCAxOCAxOCAxOC04LjA1OSAxOC0xOC04LjA1OS0xOC0xOC0xOHptMCAzMmMtNy43MzIgMC0xNC02LjI2OC0xNC0xNHM2LjI2OC0xNCAxNC0xNCAxNCA2LjI2OCAxNCAxNC02LjI2OCAxNC0xNCAxNHoiIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iLjA1Ii8+PC9nPjwvc3ZnPg==')] opacity-30" />
        <div className="relative z-10 flex flex-col justify-center p-12 text-primary-foreground">
          <Link href="/">
            <div className="flex items-center gap-3 mb-12 cursor-pointer group">
              <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center text-xl font-bold transition-transform group-hover:scale-105">
                H
              </div>
              <span className="font-display font-bold text-2xl">Hub Pedidos</span>
            </div>
          </Link>
          <h2 className="font-display font-bold text-4xl mb-6 leading-tight">
            Comece a economizar<br />em suas compras
          </h2>
          <p className="text-primary-foreground/80 text-lg leading-relaxed max-w-md mb-8">
            Junte-se a centenas de empresas que já transformaram seu processo de compras.
          </p>
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-primary-foreground/90">
              <CheckCircle className="h-5 w-5" />
              <span>Cotações ilimitadas</span>
            </div>
            <div className="flex items-center gap-3 text-primary-foreground/90">
              <CheckCircle className="h-5 w-5" />
              <span>Compare fornecedores facilmente</span>
            </div>
            <div className="flex items-center gap-3 text-primary-foreground/90">
              <CheckCircle className="h-5 w-5" />
              <span>Gestão completa de estoque</span>
            </div>
          </div>
        </div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl" />
        <div className="absolute top-20 right-20 w-64 h-64 bg-white/5 rounded-full blur-3xl" />
      </div>

      <div className="flex-1 flex items-center justify-center p-6 overflow-y-auto">
        <div className="w-full max-w-lg py-8">
          <div className="lg:hidden flex justify-center mb-8">
            <Link href="/">
              <div className="flex items-center gap-3 cursor-pointer">
                <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground font-bold">
                  H
                </div>
                <span className="font-display font-bold text-xl">Hub Pedidos</span>
              </div>
            </Link>
          </div>

          <Card className="border-0 shadow-2xl shadow-black/5">
            <CardHeader className="space-y-1 text-center pb-6">
              <CardTitle className="text-2xl font-display font-bold">Criar sua conta</CardTitle>
              <CardDescription className="text-base">
                Preencha os dados abaixo para começar
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Tipo de Conta</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, orgType: "buyer" })}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        formData.orgType === "buyer" 
                          ? "border-primary bg-primary/5" 
                          : "border-border hover:border-primary/50"
                      }`}
                      data-testid="select-buyer"
                    >
                      <Building2 className={`h-6 w-6 mx-auto mb-2 ${formData.orgType === "buyer" ? "text-primary" : "text-muted-foreground"}`} />
                      <p className={`text-sm font-semibold ${formData.orgType === "buyer" ? "text-primary" : ""}`}>Comprador</p>
                      <p className="text-xs text-muted-foreground mt-1">R$ 199,90/mês</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, orgType: "supplier" })}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        formData.orgType === "supplier" 
                          ? "border-primary bg-primary/5" 
                          : "border-border hover:border-primary/50"
                      }`}
                      data-testid="select-supplier"
                    >
                      <Truck className={`h-6 w-6 mx-auto mb-2 ${formData.orgType === "supplier" ? "text-primary" : "text-muted-foreground"}`} />
                      <p className={`text-sm font-semibold ${formData.orgType === "supplier" ? "text-primary" : ""}`}>Fornecedor</p>
                      <p className="text-xs text-muted-foreground mt-1">Grátis</p>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-sm font-medium">Seu Nome</Label>
                    <Input
                      id="name"
                      placeholder="João Silva"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                      className="h-11 rounded-xl"
                      data-testid="input-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-sm font-medium">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="joao@empresa.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                      className="h-11 rounded-xl"
                      data-testid="input-email"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="password" className="text-sm font-medium">Senha</Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      required
                      minLength={6}
                      className="h-11 rounded-xl"
                      data-testid="input-password"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword" className="text-sm font-medium">Confirmar</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      placeholder="••••••••"
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                      required
                      minLength={6}
                      className="h-11 rounded-xl"
                      data-testid="input-confirm-password"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="orgName" className="text-sm font-medium">Nome da Empresa</Label>
                    <Input
                      id="orgName"
                      placeholder="Acme Corp"
                      value={formData.orgName}
                      onChange={(e) => setFormData({ ...formData, orgName: e.target.value })}
                      required
                      className="h-11 rounded-xl"
                      data-testid="input-org-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cnpj" className="text-sm font-medium">CNPJ</Label>
                    <Input
                      id="cnpj"
                      placeholder="00.000.000/0000-00"
                      value={formData.cnpj}
                      onChange={(e) => setFormData({ ...formData, cnpj: e.target.value })}
                      required
                      className="h-11 rounded-xl"
                      data-testid="input-cnpj"
                    />
                  </div>
                </div>

                {formData.orgType === 'buyer' && (
                  <div className="space-y-2">
                    <Label htmlFor="referralCode" className="text-sm font-medium">Código de Indicação (opcional)</Label>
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
                        className={`h-11 rounded-xl pr-10 ${referralValid?.valid ? "border-success" : ""}`}
                        data-testid="input-referral-code"
                      />
                      {validatingCode && (
                        <Loader2 className="absolute right-3 top-3 h-5 w-5 animate-spin text-muted-foreground" />
                      )}
                      {referralValid?.valid && !validatingCode && (
                        <CheckCircle className="absolute right-3 top-3 h-5 w-5 text-success" />
                      )}
                    </div>
                    {referralValid?.valid && (
                      <div className="flex items-center gap-2 text-sm text-success bg-success/10 p-3 rounded-xl border border-success/20">
                        <Gift className="h-4 w-4 shrink-0" />
                        <span>Indicado por <strong>{referralValid.supplierName}</strong> - Você ganha 1 mês grátis!</span>
                      </div>
                    )}
                    {referralValid && !referralValid.valid && formData.referralCode && (
                      <p className="text-sm text-destructive">Código inválido ou expirado</p>
                    )}
                  </div>
                )}

                <Button 
                  type="submit" 
                  className="w-full h-12 rounded-xl text-base font-semibold gap-2 shadow-lg shadow-primary/20" 
                  disabled={isLoading}
                  data-testid="button-register"
                >
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      Criar Conta
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
            <CardFooter className="flex justify-center border-t py-6 bg-muted/30">
              <p className="text-sm text-muted-foreground">
                Já tem uma conta?{" "}
                <button
                  type="button"
                  onClick={() => setLocation("/auth/login")}
                  className="text-primary font-semibold hover:underline"
                  data-testid="link-login"
                >
                  Fazer login
                </button>
              </p>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
