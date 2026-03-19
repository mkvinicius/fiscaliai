import { useState } from "react";
import { Link } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowLeft, Mail, CheckCircle } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [resetUrl, setResetUrl] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async (data: { email: string }) => {
      const res = await apiRequest("POST", "/api/auth/forgot-password", data);
      return res.json();
    },
    onSuccess: (data) => {
      if (data.resetUrl) setResetUrl(data.resetUrl);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate({ email });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="text-3xl font-bold text-white mb-1">
            Fiscal<span className="text-blue-400">AI</span>
          </div>
          <p className="text-slate-400 text-sm">Inteligência Tributária</p>
        </div>

        <Card className="bg-slate-900/80 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Recuperar Senha</CardTitle>
            <CardDescription className="text-slate-400">
              Digite seu email para receber o link de redefinição
            </CardDescription>
          </CardHeader>
          <CardContent>
            {mutation.isSuccess ? (
              <div className="space-y-4">
                <Alert className="border-green-500/30 bg-green-500/10">
                  <CheckCircle className="h-4 w-4 text-green-400" />
                  <AlertDescription className="text-green-300">
                    Link de redefinição gerado com sucesso!
                  </AlertDescription>
                </Alert>
                {resetUrl && (
                  <div className="rounded-lg bg-slate-800 p-4 space-y-2">
                    <p className="text-xs text-yellow-400 font-medium">⚠️ Ambiente de desenvolvimento</p>
                    <p className="text-xs text-slate-400">Em produção este link seria enviado por email. Use este link para redefinir sua senha:</p>
                    <Link href={resetUrl.replace(window.location.origin, "")}>
                      <a className="text-xs text-blue-400 hover:underline break-all block">{resetUrl}</a>
                    </Link>
                  </div>
                )}
                <Link href="/auth/login">
                  <Button variant="outline" className="w-full border-slate-600 text-slate-300 hover:bg-slate-800" data-testid="button-back-login">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Voltar para o Login
                  </Button>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-slate-300">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="seu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-500"
                    data-testid="input-email"
                  />
                </div>

                {mutation.isError && (
                  <Alert className="border-red-500/30 bg-red-500/10">
                    <AlertDescription className="text-red-300">
                      {(mutation.error as any)?.message || "Erro ao processar solicitação"}
                    </AlertDescription>
                  </Alert>
                )}

                <Button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-500"
                  disabled={mutation.isPending}
                  data-testid="button-submit"
                >
                  <Mail className="mr-2 h-4 w-4" />
                  {mutation.isPending ? "Enviando..." : "Enviar Link de Redefinição"}
                </Button>

                <Link href="/auth/login">
                  <Button variant="ghost" className="w-full text-slate-400 hover:text-white" data-testid="button-back-login-ghost">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Voltar para o Login
                  </Button>
                </Link>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
