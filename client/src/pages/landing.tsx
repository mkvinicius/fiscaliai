import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, CheckCircle2, Shield, Zap, FileSearch, Calculator, TrendingUp, Upload, BarChart3, FileText, AlertTriangle, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { useState } from "react";

const PLANS = [
  {
    name: "Free",
    price: "R$ 0",
    period: "/mês",
    stripePlan: null,
    description: "Diagnóstico inicial gratuito",
    features: ["1 empresa", "5 NF-e por mês", "Auditor NCM básico", "Simulador de regime"],
    cta: "Começar Grátis",
    highlight: false,
  },
  {
    name: "Starter",
    price: "R$ 99",
    period: "/mês",
    stripePlan: "starter",
    description: "Para pequenas empresas",
    features: ["3 empresas", "50 NF-e por mês", "Auditor NCM com IA", "Simulador avançado", "Relatórios PDF", "Suporte por email"],
    cta: "Assinar Starter",
    highlight: false,
  },
  {
    name: "Pro",
    price: "R$ 299",
    period: "/mês",
    stripePlan: "pro",
    description: "Para escritórios contábeis",
    features: ["15 empresas", "NF-e ilimitadas", "Auditor NCM + CFOP + CEST", "Simulador com cenários B2B/B2C", "Relatórios personalizados", "Recuperador de Créditos (em breve)", "Suporte prioritário"],
    cta: "Assinar Pro",
    highlight: true,
  },
  {
    name: "Business",
    price: "R$ 599",
    period: "/mês",
    stripePlan: "business",
    description: "Para grandes operações",
    features: ["Empresas ilimitadas", "NF-e ilimitadas", "Todos os módulos", "Recuperador de Créditos IBS/CBS", "Consultoria tributária IA", "Onboarding dedicado", "SLA garantido"],
    cta: "Assinar Business",
    highlight: false,
  },
];

export default function Landing() {
  const [, setLocation] = useLocation();
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);

  const handlePlanClick = async (plan: typeof PLANS[number]) => {
    if (!plan.stripePlan) {
      setLocation("/auth/register");
      return;
    }
    setCheckoutLoading(plan.name);
    try {
      const { url } = await api.createCheckout(plan.stripePlan);
      if (url) window.location.href = url;
    } catch {
      setLocation("/auth/register");
    } finally {
      setCheckoutLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-background" data-testid="landing-page">
      <nav className="border-b border-border/40 bg-background/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/">
            <div className="flex items-center gap-3 font-bold text-xl tracking-tight cursor-pointer group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-500 flex items-center justify-center text-white shadow-lg shadow-emerald-600/25 transition-transform group-hover:scale-105">
                F
              </div>
              <span>Fiscal<span className="text-emerald-600">AI</span></span>
            </div>
          </Link>
          <div className="hidden md:flex items-center gap-8">
            <a href="#reforma" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Reforma 2026</a>
            <a href="#features" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Recursos</a>
            <a href="#how-it-works" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Como Funciona</a>
            <a href="#pricing" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Planos</a>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/auth/login">
              <Button variant="ghost" data-testid="link-login">Entrar</Button>
            </Link>
            <Link href="/auth/register">
              <Button className="bg-emerald-600 hover:bg-emerald-700" data-testid="link-register">
                Começar Grátis <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      <section className="py-24 px-6">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 text-sm font-medium mb-8 border border-amber-200 dark:border-amber-800">
            <AlertTriangle className="h-4 w-4" />
            Reforma Tributária (EC 132/2023) — IBS e CBS entram em vigor em 2026
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6 leading-tight">
            Descubra em <span className="text-emerald-600">minutos</span> se você está no regime certo
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto mb-10">
            FiscalAI analisa suas notas fiscais com IA, compara os três regimes tributários e identifica oportunidades de revisão. Um diagnóstico inteligente para embasar a conversa com seu contador.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/auth/register">
              <Button size="lg" className="bg-emerald-600 hover:bg-emerald-700 text-lg px-8 py-6" data-testid="button-hero-cta">
                Fazer Diagnóstico Grátis <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <a href="#how-it-works">
              <Button size="lg" variant="outline" className="text-lg px-8 py-6">
                Ver Como Funciona
              </Button>
            </a>
          </div>
          <p className="text-sm text-muted-foreground mt-4">Sem cartão de crédito. Os resultados são estimativas — sempre valide com um contador.</p>
        </div>
      </section>

      <section id="reforma" className="py-16 px-6 bg-amber-50 dark:bg-amber-950/10 border-y border-amber-200 dark:border-amber-900">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/50 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-amber-900 dark:text-amber-300">O que muda com a Reforma Tributária</h2>
              <p className="text-sm text-amber-700 dark:text-amber-500">EC 132/2023 — Impacto para mais de 20 milhões de empresas</p>
            </div>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-amber-950/20 rounded-xl p-5 border border-amber-200 dark:border-amber-800">
              <div className="flex items-center gap-2 mb-3">
                <Clock className="h-4 w-4 text-amber-600" />
                <span className="font-semibold text-sm text-amber-800 dark:text-amber-300">2026–2028</span>
              </div>
              <p className="text-sm text-muted-foreground">Cobrança-teste do <strong>IBS e CBS</strong> — novos tributos que substituirão ICMS, ISS, PIS e COFINS gradualmente.</p>
            </div>
            <div className="bg-white dark:bg-amber-950/20 rounded-xl p-5 border border-amber-200 dark:border-amber-800">
              <div className="flex items-center gap-2 mb-3">
                <Clock className="h-4 w-4 text-amber-600" />
                <span className="font-semibold text-sm text-amber-800 dark:text-amber-300">Simples Nacional</span>
              </div>
              <p className="text-sm text-muted-foreground">Empresas do Simples <strong>não podem transferir créditos de IBS/CBS</strong> para clientes B2B — isso reduz competitividade em vendas entre empresas.</p>
            </div>
            <div className="bg-white dark:bg-amber-950/20 rounded-xl p-5 border border-amber-200 dark:border-amber-800">
              <div className="flex items-center gap-2 mb-3">
                <Zap className="h-4 w-4 text-amber-600" />
                <span className="font-semibold text-sm text-amber-800 dark:text-amber-300">Ação necessária</span>
              </div>
              <p className="text-sm text-muted-foreground">Mais de 70% das empresas do Simples vendem B2B. Pode valer a pena <strong>migrar para Lucro Presumido ou Real</strong> antes de 2027.</p>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Três módulos. Um diagnóstico completo.</h2>
            <p className="text-lg text-muted-foreground">Identifique oportunidades fiscais antes de levar para o contador.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="border-2 hover:border-emerald-600/50 transition-colors">
              <CardHeader>
                <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-950/50 flex items-center justify-center mb-4">
                  <FileSearch className="h-6 w-6 text-blue-600" />
                </div>
                <CardTitle className="text-xl">Auditor NCM</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">Upload do XML da NF-e e análise com IA de classificações NCM e CFOP. Identifica possíveis erros que merecem revisão com seu contador.</p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Análise item a item com IA</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Sugestão de NCM com base legal</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Relatório para o contador</li>
                </ul>
                <p className="text-xs text-muted-foreground mt-3 italic">As sugestões são indicativas — a decisão final é do contador.</p>
              </CardContent>
            </Card>

            <Card className="border-2 hover:border-emerald-600/50 transition-colors">
              <CardHeader>
                <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-950/50 flex items-center justify-center mb-4">
                  <Calculator className="h-6 w-6 text-purple-600" />
                </div>
                <CardTitle className="text-xl">Simulador de Regime</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">Compare Simples Nacional, Lucro Presumido e Lucro Real com base nos seus dados. Inclui análise de impacto B2B/B2C da Reforma Tributária.</p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Comparativo dos 3 regimes</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Impacto B2B vs B2C (reforma)</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Parecer executivo com IA</li>
                </ul>
                <p className="text-xs text-muted-foreground mt-3 italic">Baseado nas tabelas oficiais — não substitui análise contábil.</p>
              </CardContent>
            </Card>

            <Card className="border-2 hover:border-emerald-600/50 transition-colors relative">
              <CardHeader>
                <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-950/50 flex items-center justify-center mb-4">
                  <TrendingUp className="h-6 w-6 text-amber-600" />
                </div>
                <div className="flex items-center gap-2">
                  <CardTitle className="text-xl">Recuperador de Créditos</CardTitle>
                  <Badge variant="secondary" className="text-xs">Em breve</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">Calcula o potencial de créditos tributários de PIS/COFINS que sua empresa deixa de aproveitar com base nas NF-es já analisadas.</p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-muted-foreground" /> Créditos de PIS/COFINS estimados</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-muted-foreground" /> Impacto da migração de regime</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-muted-foreground" /> Relatório para análise contábil</li>
                </ul>
                <p className="text-xs text-muted-foreground mt-3 italic">Disponível em breve nos planos Pro e Business.</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-24 px-6 bg-muted/30">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Como funciona</h2>
            <p className="text-lg text-muted-foreground">3 passos para ter um diagnóstico fiscal completo</p>
          </div>
          <div className="grid md:grid-cols-3 gap-12">
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center mx-auto mb-6">
                <Upload className="h-8 w-8 text-emerald-600" />
              </div>
              <div className="text-sm font-bold text-emerald-600 mb-2">PASSO 1</div>
              <h3 className="text-xl font-bold mb-2">Envie seus dados</h3>
              <p className="text-muted-foreground">Upload do XML das NF-es ou planilha com seus dados financeiros. Aceita XML, CSV e Excel.</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center mx-auto mb-6">
                <BarChart3 className="h-8 w-8 text-emerald-600" />
              </div>
              <div className="text-sm font-bold text-emerald-600 mb-2">PASSO 2</div>
              <h3 className="text-xl font-bold mb-2">IA analisa</h3>
              <p className="text-muted-foreground">Nossa IA verifica NCMs, simula os três regimes e identifica pontos de atenção com base na legislação.</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center mx-auto mb-6">
                <FileText className="h-8 w-8 text-emerald-600" />
              </div>
              <div className="text-sm font-bold text-emerald-600 mb-2">PASSO 3</div>
              <h3 className="text-xl font-bold mb-2">Relatório para o contador</h3>
              <p className="text-muted-foreground">Receba um relatório estruturado para levar à reunião com seu contador e embasar a decisão.</p>
            </div>
          </div>
        </div>
      </section>

      <section id="pricing" className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Planos transparentes</h2>
            <p className="text-lg text-muted-foreground">Comece grátis. Faça upgrade quando precisar.</p>
          </div>
          <div className="grid md:grid-cols-4 gap-6">
            {PLANS.map((plan) => (
              <Card key={plan.name} className={`relative ${plan.highlight ? "border-2 border-emerald-600 shadow-xl shadow-emerald-600/10" : ""}`}>
                {plan.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-emerald-600 text-white text-xs font-bold px-3 py-1 rounded-full">
                    MAIS POPULAR
                  </div>
                )}
                <CardHeader>
                  <CardTitle className="text-lg">{plan.name}</CardTitle>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-bold">{plan.price}</span>
                    <span className="text-muted-foreground">{plan.period}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{plan.description}</p>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 mb-6">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <Button
                    className={`w-full ${plan.highlight ? "bg-emerald-600 hover:bg-emerald-700" : ""}`}
                    variant={plan.highlight ? "default" : "outline"}
                    data-testid={`button-plan-${plan.name.toLowerCase()}`}
                    disabled={checkoutLoading === plan.name}
                    onClick={() => handlePlanClick(plan)}
                  >
                    {checkoutLoading === plan.name ? "Processando..." : plan.cta}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 px-6 bg-emerald-600 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-4">Antecipe, simule e planeje</h2>
          <p className="text-emerald-100 text-lg mb-2">A pior surpresa tributária é a que chega depois que você já pagou.</p>
          <p className="text-emerald-200 text-sm mb-8">Com a Reforma Tributária em andamento, este é o momento de revisar seu regime.</p>
          <Link href="/auth/register">
            <Button size="lg" variant="secondary" className="text-lg px-8 py-6">
              Fazer Diagnóstico Grátis <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>

      <footer className="py-12 px-6 border-t">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-600 to-emerald-500 flex items-center justify-center text-white text-sm font-bold">F</div>
            <span className="font-bold">FiscalAI</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            <Shield className="h-4 w-4" />
            <span>Dados criptografados</span>
            <span>LGPD Compliant</span>
            <span>Resultados são estimativas — consulte seu contador</span>
          </div>
          <p className="text-sm text-muted-foreground">2026 FiscalAI. Todos os direitos reservados.</p>
        </div>
      </footer>
    </div>
  );
}
