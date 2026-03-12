import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background">
      <Card className="w-full max-w-md mx-4">
        <CardContent className="pt-6 text-center">
          <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Página não encontrada</h1>
          <p className="text-muted-foreground mb-6">A página que você procura não existe ou foi movida.</p>
          <Link href="/">
            <Button className="bg-emerald-600 hover:bg-emerald-700" data-testid="button-go-home">Voltar ao início</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
