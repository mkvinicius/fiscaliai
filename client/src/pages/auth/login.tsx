import { useState, useEffect } from "react";
import { useLocation, Link, useSearch } from "wouter";
import { useAppStore } from "@/lib/store";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ArrowRight, Building2, Truck } from "lucide-react";

const DEMO_ACCOUNTS = [
  { type: 'buyer', label: 'Empresa Compradora', email: 'comprador@demo.com', password: 'demo123', icon: Building2 },
  { type: 'supplier', label: 'Fornecedor', email: 'fornecedor@demo.com', password: 'demo123', icon: Truck },
];

export default function Login() {
  const [_, setLocation] = useLocation();
  const search = useSearch();
  const { setCurrentUser } = useAppStore();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showDemo, setShowDemo] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(search);
    if (params.get('demo') === 'true') {
      setShowDemo(true);
    }
  }, [search]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const response = await api.login({ email, password });
      setCurrentUser(response.user, response.org);
      
      toast({
        title: "Bem-vindo de volta!",
        description: `Logado como ${response.user.name}`,
      });

      if (response.org.type === 'buyer') {
        setLocation("/app/buyer/dashboard");
      } else {
        setLocation("/app/supplier/dashboard");
      }
    } catch (error: any) {
      toast({
        title: "Erro no login",
        description: error.message || "Email ou senha incorretos",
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
            Gerencie suas compras<br />de forma inteligente
          </h2>
          <p className="text-primary-foreground/80 text-lg leading-relaxed max-w-md">
            Centralize cotações, compare fornecedores e otimize seu processo de compras em uma única plataforma.
          </p>
          <div className="mt-12 flex items-center gap-4">
            <div className="flex -space-x-3">
              {['A', 'B', 'C', 'D'].map((letter, i) => (
                <div key={i} className="w-10 h-10 rounded-full bg-white/20 backdrop-blur border-2 border-white/30 flex items-center justify-center text-sm font-semibold">
                  {letter}
                </div>
              ))}
            </div>
            <p className="text-sm text-primary-foreground/70">
              +500 empresas já usam
            </p>
          </div>
        </div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl" />
        <div className="absolute top-20 right-20 w-64 h-64 bg-white/5 rounded-full blur-3xl" />
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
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
              <CardTitle className="text-2xl font-display font-bold">Entrar na sua conta</CardTitle>
              <CardDescription className="text-base">
                Digite suas credenciais para continuar
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {showDemo && (
                <div className="space-y-3">
                  <p className="text-sm font-medium text-center text-muted-foreground">
                    Clique em uma conta para testar:
                  </p>
                  <div className="grid gap-3">
                    {DEMO_ACCOUNTS.map((account) => (
                      <button
                        key={account.type}
                        type="button"
                        onClick={() => {
                          setEmail(account.email);
                          setPassword(account.password);
                        }}
                        className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all text-left hover:border-primary/50 hover:bg-primary/5 ${
                          email === account.email ? 'border-primary bg-primary/5' : 'border-border'
                        }`}
                        data-testid={`demo-account-${account.type}`}
                      >
                        <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${
                          account.type === 'buyer' ? 'bg-blue-500/10 text-blue-500' : 'bg-amber-500/10 text-amber-500'
                        }`}>
                          <account.icon className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-sm">{account.label}</p>
                          <p className="text-xs text-muted-foreground">{account.email}</p>
                        </div>
                        {email === account.email && (
                          <div className="h-2 w-2 rounded-full bg-primary" />
                        )}
                      </button>
                    ))}
                  </div>
                  <div className="relative py-2">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-card px-2 text-muted-foreground">ou entre manualmente</span>
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="seu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="h-12 rounded-xl"
                    data-testid="input-email"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password" className="text-sm font-medium">Senha</Label>
                    <button type="button" className="text-xs text-primary hover:underline">
                      Esqueceu a senha?
                    </button>
                  </div>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-12 rounded-xl"
                    data-testid="input-password"
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full h-12 rounded-xl text-base font-semibold gap-2 shadow-lg shadow-primary/20" 
                  disabled={isLoading}
                  data-testid="button-login"
                >
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      Entrar
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
            <CardFooter className="flex justify-center border-t py-6 bg-muted/30">
              <p className="text-sm text-muted-foreground">
                Não tem uma conta?{" "}
                <button 
                  type="button" 
                  onClick={() => setLocation("/auth/register")} 
                  className="text-primary font-semibold hover:underline"
                  data-testid="link-register"
                >
                  Criar conta grátis
                </button>
              </p>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
