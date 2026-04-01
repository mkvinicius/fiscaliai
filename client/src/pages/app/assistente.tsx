import { useState, useRef, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Brain, Send, Loader2, RotateCcw, Sparkles, User } from "lucide-react";
import { useApp } from "@/lib/store";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const QUICK_QUESTIONS = [
  "Qual a diferença entre Simples Nacional e Lucro Presumido para a minha empresa?",
  "O que é Fator R e como ele impacta meu enquadramento no Simples?",
  "O que é o Regime Híbrido da Reforma 2026 e preciso decidir agora?",
  "Como funciona a 'Tese do Século' para recuperar créditos de PIS/COFINS?",
  "Quais são os prazos para declarar impostos no Simples Nacional?",
  "Quando vale a pena migrar para o Lucro Real?",
];

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";
  const lines = message.content.split("\n");

  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${isUser ? "bg-emerald-100 dark:bg-emerald-950" : "bg-purple-100 dark:bg-purple-950"}`}>
        {isUser
          ? <User className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
          : <Brain className="h-4 w-4 text-purple-700 dark:text-purple-400" />}
      </div>
      <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${isUser
        ? "bg-emerald-600 text-white rounded-tr-sm"
        : "bg-muted rounded-tl-sm"}`}>
        <div className="space-y-1">
          {lines.map((line, i) => {
            const trimmed = line.trim();
            if (!trimmed) return <div key={i} className="h-1" />;
            const formatted = trimmed
              .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
              .replace(/\*(.*?)\*/g, '<em>$1</em>');
            const className = isUser ? "text-sm leading-relaxed" : "text-sm leading-relaxed text-foreground";
            return <p key={i} className={className} dangerouslySetInnerHTML={{ __html: formatted }} />;
          })}
        </div>
      </div>
    </div>
  );
}

export default function Assistente() {
  const { currentUser } = useApp();
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: `Olá, ${currentUser?.name?.split(" ")[0] || ""}! Sou o FiscalAI Assistant — seu consultor tributário virtual.\n\nTenho acesso às suas empresas cadastradas e simulações recentes para dar respostas mais precisas. Pode me perguntar sobre:\n\n**Regimes tributários** (Simples, Presumido, Real)\n**Reforma Tributária 2026** (IBS, CBS, Regime Híbrido)\n**Recuperação de créditos** (Tese do Século, monofásicos)\n**Prazos e obrigações** (PGDAS-D, DCTF, ECF)\n\nO que você quer saber?`,
    },
  ]);
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const chatMutation = useMutation({
    mutationFn: async (userMessage: string) => {
      const updatedMessages: Message[] = [...messages, { role: "user", content: userMessage }];
      return api.chat(updatedMessages);
    },
    onMutate: (userMessage) => {
      setMessages(prev => [...prev, { role: "user", content: userMessage }]);
      setInput("");
    },
    onSuccess: (data) => {
      setMessages(prev => [...prev, { role: "assistant", content: data.reply }]);
    },
    onError: () => {
      setMessages(prev => [...prev, { role: "assistant", content: "Ops, tive um problema ao processar sua pergunta. Tente novamente." }]);
    },
  });

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || chatMutation.isPending) return;
    chatMutation.mutate(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleReset = () => {
    setMessages([{
      role: "assistant",
      content: `Nova conversa iniciada! Como posso ajudar com suas dúvidas tributárias?`,
    }]);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)] max-w-4xl mx-auto space-y-4" data-testid="assistente-page">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight">FiscalAI Assistant</h1>
            <Badge variant="secondary" className="gap-1"><Sparkles className="h-3 w-3" /> Beta</Badge>
          </div>
          <p className="text-muted-foreground mt-1">Consultor tributário virtual com contexto das suas empresas</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleReset} className="gap-2" data-testid="button-reset-chat">
          <RotateCcw className="h-4 w-4" /> Nova conversa
        </Button>
      </div>

      {messages.length <= 1 && (
        <Card className="border-dashed">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground">Perguntas frequentes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 gap-2">
              {QUICK_QUESTIONS.map((q, i) => (
                <button
                  key={i}
                  onClick={() => chatMutation.mutate(q)}
                  disabled={chatMutation.isPending}
                  className="text-left text-xs p-3 rounded-lg border hover:bg-muted hover:border-emerald-300 transition-colors leading-relaxed"
                  data-testid={`quick-question-${i}`}
                >
                  {q}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg, i) => (
            <MessageBubble key={i} message={msg} />
          ))}
          {chatMutation.isPending && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-950 flex items-center justify-center">
                <Brain className="h-4 w-4 text-purple-700 dark:text-purple-400" />
              </div>
              <div className="bg-muted rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Consultando base tributária...</span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="border-t p-4">
          <div className="flex gap-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Pergunte sobre tributos, regimes, reforma 2026, créditos... (Enter para enviar)"
              className="min-h-[52px] max-h-32 resize-none"
              disabled={chatMutation.isPending}
              data-testid="input-chat-message"
            />
            <Button
              onClick={handleSend}
              disabled={!input.trim() || chatMutation.isPending}
              className="bg-emerald-600 hover:bg-emerald-700 h-auto px-4"
              data-testid="button-send-message"
            >
              {chatMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            As respostas são baseadas na legislação vigente e nos dados das suas empresas. Sempre valide decisões importantes com seu contador.
          </p>
        </div>
      </Card>
    </div>
  );
}
