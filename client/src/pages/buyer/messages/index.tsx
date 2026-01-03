import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Send, MessageSquare, User, Clock, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const MOCK_CONVERSATIONS = [
  { 
    id: "1", 
    name: "Distribuidora ABC", 
    lastMessage: "Olá! Confirmo o recebimento do pedido #1234. Previsão de entrega para sexta-feira.",
    timestamp: "10:30",
    unread: 2,
    avatar: "D"
  },
  { 
    id: "2", 
    name: "Embalagens Express", 
    lastMessage: "Bom dia! Segue anexo o orçamento atualizado conforme solicitado.",
    timestamp: "Ontem",
    unread: 0,
    avatar: "E"
  },
  { 
    id: "3", 
    name: "TechSupply Ltda", 
    lastMessage: "A nota fiscal foi enviada para o email cadastrado.",
    timestamp: "Seg",
    unread: 0,
    avatar: "T"
  },
  { 
    id: "4", 
    name: "Insumos Brasil", 
    lastMessage: "Podemos agendar uma ligação para discutir os termos?",
    timestamp: "12/01",
    unread: 1,
    avatar: "I"
  },
];

const MOCK_MESSAGES = [
  { id: "1", sender: "supplier", text: "Olá! Confirmo o recebimento do pedido #1234.", time: "10:25" },
  { id: "2", sender: "supplier", text: "Previsão de entrega para sexta-feira.", time: "10:30" },
  { id: "3", sender: "buyer", text: "Perfeito, obrigado pela confirmação!", time: "10:32" },
  { id: "4", sender: "buyer", text: "Podem enviar o código de rastreio quando disponível?", time: "10:33" },
];

export default function MessagesPage() {
  const [search, setSearch] = useState("");
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");

  const filteredConversations = MOCK_CONVERSATIONS.filter((c) => 
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  const selected = MOCK_CONVERSATIONS.find(c => c.id === selectedConversation);

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight" data-testid="title-messages">
          Mensagens
        </h1>
        <p className="text-muted-foreground mt-1 text-sm sm:text-base">
          Comunique-se com seus fornecedores
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3 lg:h-[calc(100vh-280px)] min-h-[500px]">
        <Card className={`premium-shadow-md lg:col-span-1 ${selectedConversation ? 'hidden lg:block' : ''}`}>
          <CardHeader className="pb-4 px-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Buscar conversas..." 
                className="pl-9 h-10 rounded-xl bg-muted/50" 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                data-testid="input-search-messages"
              />
            </div>
          </CardHeader>
          <CardContent className="p-2 space-y-1 overflow-y-auto max-h-[400px] lg:max-h-[calc(100vh-380px)]">
            {filteredConversations.length === 0 ? (
              <div className="text-center py-8">
                <MessageSquare className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Nenhuma conversa encontrada</p>
              </div>
            ) : (
              filteredConversations.map((conv) => (
                <div 
                  key={conv.id}
                  onClick={() => setSelectedConversation(conv.id)}
                  className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all active:scale-[0.98] ${
                    selectedConversation === conv.id 
                      ? 'bg-primary/10 border border-primary/20' 
                      : 'hover:bg-muted/50'
                  }`}
                  data-testid={`conversation-${conv.id}`}
                >
                  <div className="h-11 w-11 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-semibold shrink-0">
                    {conv.avatar}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-sm truncate">{conv.name}</p>
                      <span className="text-[10px] text-muted-foreground shrink-0">{conv.timestamp}</span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">{conv.lastMessage}</p>
                  </div>
                  {conv.unread > 0 && (
                    <Badge className="h-5 w-5 p-0 flex items-center justify-center rounded-full text-[10px] shrink-0">
                      {conv.unread}
                    </Badge>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className={`premium-shadow-md lg:col-span-2 flex flex-col ${!selectedConversation ? 'hidden lg:flex' : ''}`}>
          {selectedConversation && selected ? (
            <>
              <CardHeader className="pb-3 px-4 border-b flex-row items-center gap-3">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="lg:hidden h-8 w-8 shrink-0"
                  onClick={() => setSelectedConversation(null)}
                >
                  <ChevronRight className="h-4 w-4 rotate-180" />
                </Button>
                <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-semibold shrink-0">
                  {selected.avatar}
                </div>
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-base font-semibold truncate">{selected.name}</CardTitle>
                  <p className="text-xs text-muted-foreground">Online</p>
                </div>
              </CardHeader>
              <CardContent className="flex-1 p-4 overflow-y-auto space-y-3">
                {MOCK_MESSAGES.map((msg) => (
                  <div 
                    key={msg.id}
                    className={`flex ${msg.sender === 'buyer' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`max-w-[80%] sm:max-w-[70%] p-3 rounded-2xl ${
                      msg.sender === 'buyer' 
                        ? 'bg-primary text-primary-foreground rounded-br-md' 
                        : 'bg-muted rounded-bl-md'
                    }`}>
                      <p className="text-sm">{msg.text}</p>
                      <p className={`text-[10px] mt-1 ${msg.sender === 'buyer' ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                        {msg.time}
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
              <div className="p-4 border-t">
                <div className="flex items-center gap-2">
                  <Input 
                    placeholder="Digite sua mensagem..." 
                    className="flex-1 h-11 rounded-xl"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    data-testid="input-new-message"
                  />
                  <Button size="icon" className="h-11 w-11 rounded-xl shrink-0" data-testid="button-send-message">
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="h-16 w-16 rounded-2xl bg-muted/50 flex items-center justify-center mb-4">
                <MessageSquare className="h-8 w-8 text-muted-foreground/50" />
              </div>
              <h3 className="font-semibold text-lg mb-1">Selecione uma conversa</h3>
              <p className="text-sm text-muted-foreground max-w-xs">
                Escolha uma conversa da lista para visualizar as mensagens
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
