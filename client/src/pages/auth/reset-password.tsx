import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Lock, CheckCircle, Eye, EyeOff } from "lucide-react";

export default function ResetPasswordPage() {
  const [, setLocation] = useLocation();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const token = new URLSearchParams(window.location.search).get("token") || "";

  const mutation = useMutation({
    mutationFn: async (data: { token: string; password: string }) => {
      const res = await apiRequest("POST", "/api/auth/reset-password", data);
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Erro ao redefinir senha");
      return json;
    },
    onSuccess: () => {
      setTimeout(() => setLocation("/auth/login"), 3000);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) return;
    mutation.mutate({ token, password });
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-950 flex items-center justify-center p-4">
        <Card className="bg-slate-900/80 border-slate-700 w-full max-w-md">
          <CardContent className="pt-6">
            <Alert className="border-red-500/30 bg-red-500/10">
              <AlertDescription className="text-red-300">
                Token de redefinição inválido. Solicite um novo link.
              </AlertDescription>
            </Alert>
            <Link href="/auth/forgot-password">
              <Button className="mt-4 w-full bg-blue-600 hover:bg-blue-500" data-testid="button-request-new">
                Solicitar Novo Link
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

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
            <CardTitle className="text-white">Nova Senha</CardTitle>
            <CardDescription className="text-slate-400">
              Digite e confirme sua nova senha
            </CardDescription>
          </CardHeader>
          <CardContent>
            {mutation.isSuccess ? (
              <div className="space-y-4">
                <Alert className="border-green-500/30 bg-green-500/10">
                  <CheckCircle className="h-4 w-4 text-green-400" />
                  <AlertDescription className="text-green-300">
                    Senha redefinida com sucesso! Redirecionando para o login...
                  </AlertDescription>
                </Alert>
                <Link href="/auth/login">
                  <Button className="w-full bg-blue-600 hover:bg-blue-500" data-testid="button-go-login">
                    Ir para o Login
                  </Button>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-slate-300">Nova Senha</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Mínimo 6 caracteres"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                      className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-500 pr-10"
                      data-testid="input-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirm" className="text-slate-300">Confirmar Senha</Label>
                  <Input
                    id="confirm"
                    type={showPassword ? "text" : "password"}
                    placeholder="Repita a senha"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    required
                    className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-500"
                    data-testid="input-confirm"
                  />
                  {confirm && password !== confirm && (
                    <p className="text-xs text-red-400">As senhas não coincidem</p>
                  )}
                </div>

                {mutation.isError && (
                  <Alert className="border-red-500/30 bg-red-500/10">
                    <AlertDescription className="text-red-300">
                      {(mutation.error as Error).message}
                    </AlertDescription>
                  </Alert>
                )}

                <Button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-500"
                  disabled={mutation.isPending || password !== confirm || password.length < 6}
                  data-testid="button-submit"
                >
                  <Lock className="mr-2 h-4 w-4" />
                  {mutation.isPending ? "Redefinindo..." : "Redefinir Senha"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
