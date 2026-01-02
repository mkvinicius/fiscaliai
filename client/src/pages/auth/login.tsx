import { useState } from "react";
import { useLocation } from "wouter";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2 } from "lucide-react";

export default function Login() {
  const [_, setLocation] = useLocation();
  const { login } = useApp();
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("buyer@acme.com");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    // Simulate network delay
    setTimeout(() => {
      login(email);
      setIsLoading(false);
      
      // Determine redirect based on email (hacky for prototype)
      if (email.includes("buyer")) {
        setLocation("/app/buyer/dashboard");
      } else {
        setLocation("/app/supplier/dashboard");
      }
    }, 1000);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-secondary/30 p-6">
      <Card className="w-full max-w-md shadow-lg border-border/50">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            <div className="w-12 h-12 rounded bg-primary flex items-center justify-center text-primary-foreground font-bold text-xl">
              P
            </div>
          </div>
          <CardTitle className="text-2xl font-display font-bold">Bem-vindo de volta</CardTitle>
          <CardDescription>
            Digite seu email para acessar seu workspace
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="buyer" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="buyer" onClick={() => setEmail("buyer@acme.com")}>Demo Comprador</TabsTrigger>
              <TabsTrigger value="supplier" onClick={() => setEmail("sales@global.com")}>Demo Fornecedor</TabsTrigger>
            </TabsList>
            
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input 
                  id="email" 
                  type="email" 
                  placeholder="nome@empresa.com" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required 
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Senha</Label>
                  <a href="#" className="text-xs text-primary hover:underline">Esqueceu a senha?</a>
                </div>
                <Input id="password" type="password" value="password" disabled />
                <p className="text-[10px] text-muted-foreground">Qualquer senha funciona no modo demo</p>
              </div>
              
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Entrar
              </Button>
            </form>
          </Tabs>
        </CardContent>
        <CardFooter className="flex justify-center border-t p-4 bg-muted/20">
          <p className="text-xs text-muted-foreground text-center">
            Não tem uma conta? <a href="/auth/signup" className="text-primary hover:underline">Teste grátis</a>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
