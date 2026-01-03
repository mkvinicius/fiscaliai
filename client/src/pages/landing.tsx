import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight, CheckCircle2, Globe2, ShieldCheck, Zap, Sparkles, Users, BarChart3 } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <nav className="border-b border-border/40 bg-background/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/">
            <div className="flex items-center gap-3 font-display font-bold text-xl tracking-tight cursor-pointer group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/25 transition-transform group-hover:scale-105">
                H
              </div>
              <span>Hub Pedidos</span>
            </div>
          </Link>
          
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Recursos</a>
            <a href="#pricing" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Preços</a>
            <a href="#suppliers" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Fornecedores</a>
          </div>
          
          <div className="flex items-center gap-3">
            <Link href="/auth/login">
              <Button variant="ghost" className="font-medium" data-testid="link-login">Entrar</Button>
            </Link>
            <Link href="/auth/register">
              <Button className="font-medium gap-2 shadow-lg shadow-primary/20" data-testid="link-register">
                Começar Grátis
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      <section className="relative overflow-hidden pt-24 pb-32">
        <div className="max-w-5xl mx-auto px-6 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-semibold mb-8">
            <Sparkles className="h-4 w-4" />
            Plataforma B2B Completa
          </div>
          
          <h1 className="font-display font-bold text-5xl md:text-7xl tracking-tight mb-8 text-balance">
            O Sistema Operacional para{" "}
            <span className="bg-gradient-to-r from-primary via-primary to-primary/60 bg-clip-text text-transparent">
              Compras Modernas
            </span>
          </h1>
          
          <p className="text-xl text-muted-foreground mb-12 max-w-2xl mx-auto leading-relaxed">
            Gerencie cotações (RFQs), pedidos e relacionamentos com fornecedores em uma plataforma unificada. 
            Feito para times que precisam de mais do que planilhas.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <Link href="/auth/register">
              <Button size="lg" className="h-14 px-8 text-base rounded-xl shadow-xl shadow-primary/30 gap-2">
                Comece Gratuitamente
                <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
            <Link href="/auth/login?demo=true">
              <Button size="lg" variant="outline" className="h-14 px-8 text-base rounded-xl bg-background">
                Ver Demonstração
              </Button>
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-8 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-success" />
              <span>Fornecedores usam grátis</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-success" />
              <span>Sem cartão de crédito</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-success" />
              <span>Configuração em minutos</span>
            </div>
          </div>
        </div>

        <div className="absolute top-1/2 left-0 -translate-y-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-primary/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/4 right-0 translate-x-1/2 w-[600px] h-[600px] bg-violet-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[1000px] h-[400px] bg-gradient-to-t from-primary/5 to-transparent blur-3xl pointer-events-none" />
      </section>

      <section id="features" className="py-24 bg-muted/30">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="font-display font-bold text-3xl md:text-4xl tracking-tight mb-4">
              Tudo que você precisa para comprar melhor
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Uma plataforma completa para transformar seu processo de compras
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6">
            <FeatureCard 
              icon={Zap}
              title="Cotações Instantâneas"
              description="Crie e envie pedidos de cotação para centenas de fornecedores em segundos. Compare respostas automaticamente."
              gradient="from-amber-500/20 to-orange-500/20"
              iconColor="text-amber-500"
            />
            <FeatureCard 
              icon={ShieldCheck}
              title="Auditoria & Compliance"
              description="Rastreabilidade total de cada decisão. Mantenha seu processo de compras transparente e pronto para auditorias."
              gradient="from-emerald-500/20 to-teal-500/20"
              iconColor="text-emerald-500"
            />
            <FeatureCard 
              icon={Globe2}
              title="Portal do Fornecedor"
              description="Dê aos seus fornecedores uma interface profissional para enviar propostas, reduzindo o vai-e-vem de emails."
              gradient="from-blue-500/20 to-indigo-500/20"
              iconColor="text-blue-500"
            />
            <FeatureCard 
              icon={BarChart3}
              title="Analytics Avançados"
              description="Dashboards inteligentes que mostram economia, performance de fornecedores e tendências de gastos."
              gradient="from-violet-500/20 to-purple-500/20"
              iconColor="text-violet-500"
            />
            <FeatureCard 
              icon={Users}
              title="Multi-Tenant"
              description="Gerencie múltiplas empresas e filiais em uma única conta. Controle de acesso granular por usuário."
              gradient="from-pink-500/20 to-rose-500/20"
              iconColor="text-pink-500"
            />
            <FeatureCard 
              icon={Sparkles}
              title="Programa de Indicações"
              description="Fornecedores ganham R$ 199,90 por cada comprador indicado. Compradores ganham 1 mês grátis!"
              gradient="from-primary/20 to-primary/10"
              iconColor="text-primary"
            />
          </div>
        </div>
      </section>

      <section id="pricing" className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="font-display font-bold text-3xl md:text-4xl tracking-tight mb-4">
              Preços Simples e Transparentes
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Sem surpresas. Sem taxas escondidas.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            <div className="p-8 rounded-3xl border bg-card premium-shadow-lg relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-success/10 to-transparent rounded-full blur-2xl pointer-events-none" />
              <div className="relative">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-success/10 text-success text-xs font-semibold mb-4">
                  <CheckCircle2 className="h-3 w-3" />
                  Sempre Grátis
                </div>
                <h3 className="font-display font-bold text-2xl mb-2">Fornecedor</h3>
                <p className="text-muted-foreground mb-6">Para empresas que vendem para outras empresas</p>
                <div className="mb-8">
                  <span className="text-5xl font-bold font-display">R$ 0</span>
                  <span className="text-muted-foreground">/mês</span>
                </div>
                <ul className="space-y-4 mb-8">
                  <li className="flex items-center gap-3 text-sm">
                    <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
                    <span>Receba cotações ilimitadas</span>
                  </li>
                  <li className="flex items-center gap-3 text-sm">
                    <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
                    <span>Envie propostas ilimitadas</span>
                  </li>
                  <li className="flex items-center gap-3 text-sm">
                    <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
                    <span>Programa de indicações (R$ 199,90/indicação)</span>
                  </li>
                  <li className="flex items-center gap-3 text-sm">
                    <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
                    <span>Gestão de clientes</span>
                  </li>
                </ul>
                <Link href="/auth/register">
                  <Button variant="outline" size="lg" className="w-full rounded-xl">
                    Criar Conta Grátis
                  </Button>
                </Link>
              </div>
            </div>

            <div className="p-8 rounded-3xl border-2 border-primary bg-card premium-shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-primary/20 to-transparent rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -top-3 right-6">
                <div className="px-4 py-1 rounded-full bg-primary text-primary-foreground text-xs font-semibold">
                  Popular
                </div>
              </div>
              <div className="relative">
                <h3 className="font-display font-bold text-2xl mb-2">Comprador</h3>
                <p className="text-muted-foreground mb-6">Para empresas que fazem compras recorrentes</p>
                <div className="mb-8">
                  <span className="text-5xl font-bold font-display">R$ 199,90</span>
                  <span className="text-muted-foreground">/mês</span>
                </div>
                <ul className="space-y-4 mb-8">
                  <li className="flex items-center gap-3 text-sm">
                    <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
                    <span>Cotações ilimitadas</span>
                  </li>
                  <li className="flex items-center gap-3 text-sm">
                    <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
                    <span>Gestão de estoque</span>
                  </li>
                  <li className="flex items-center gap-3 text-sm">
                    <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
                    <span>Relatórios e analytics</span>
                  </li>
                  <li className="flex items-center gap-3 text-sm">
                    <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
                    <span>Múltiplos usuários</span>
                  </li>
                  <li className="flex items-center gap-3 text-sm">
                    <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
                    <span>1 mês grátis com código de indicação</span>
                  </li>
                </ul>
                <Link href="/auth/register">
                  <Button size="lg" className="w-full rounded-xl shadow-lg shadow-primary/30">
                    Começar Agora
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 border-t">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center text-primary-foreground font-bold">
                H
              </div>
              <span className="font-display font-bold text-lg">Hub Pedidos</span>
            </div>
            <p className="text-sm text-muted-foreground">
              © 2024 Hub Pedidos. Todos os direitos reservados.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

interface FeatureCardProps {
  icon: React.ElementType;
  title: string;
  description: string;
  gradient?: string;
  iconColor?: string;
}

function FeatureCard({ icon: Icon, title, description, gradient = "from-primary/20 to-primary/10", iconColor = "text-primary" }: FeatureCardProps) {
  return (
    <div className="group p-8 rounded-3xl bg-card border premium-shadow-md hover:premium-shadow-xl transition-all duration-300 hover:-translate-y-1">
      <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center ${iconColor} mb-6 transition-transform duration-300 group-hover:scale-110`}>
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="font-display font-semibold text-xl mb-3">{title}</h3>
      <p className="text-muted-foreground leading-relaxed">
        {description}
      </p>
    </div>
  );
}
