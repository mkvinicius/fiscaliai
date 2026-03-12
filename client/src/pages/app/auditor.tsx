import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Upload, FileSearch, AlertTriangle, CheckCircle2, Loader2, TrendingUp, Brain, FileSpreadsheet, FileText, Download } from "lucide-react";
import type { NfeItem } from "@/lib/types";

export default function Auditor() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedCompany, setSelectedCompany] = useState<string>("");
  const [selectedUpload, setSelectedUpload] = useState<string>("");
  const [dragActive, setDragActive] = useState(false);

  const { data: companies } = useQuery({
    queryKey: ["companies"],
    queryFn: () => api.getCompanies(),
  });

  const { data: uploads } = useQuery({
    queryKey: ["nfe-uploads", selectedCompany],
    queryFn: () => api.getNfeUploads(selectedCompany),
    enabled: !!selectedCompany,
  });

  const { data: uploadDetail } = useQuery({
    queryKey: ["nfe-items", selectedUpload],
    queryFn: () => api.getNfeItems(selectedUpload),
    enabled: !!selectedUpload,
  });

  const uploadMutation = useMutation({
    mutationFn: (file: File) => api.uploadNfe(selectedCompany, file),
    onSuccess: (data) => {
      const aiLabel = data.summary?.aiPowered ? " (IA)" : "";
      toast({ title: `Análise concluída!${aiLabel}`, description: `${data.summary.issuesFound} problemas encontrados. Economia potencial: R$ ${parseFloat(data.summary.potentialSavings).toLocaleString("pt-BR")}` });
      queryClient.invalidateQueries({ queryKey: ["nfe-uploads"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setSelectedUpload(data.upload.id);
    },
    onError: (error: any) => {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    },
  });

  const handleFileUpload = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (!selectedCompany) {
      toast({ title: "Selecione uma empresa", description: "Escolha a empresa antes de fazer upload", variant: "destructive" });
      return;
    }
    const file = files[0];
    const validExtensions = [".xml", ".csv", ".xlsx", ".xls"];
    const hasValidExt = validExtensions.some(ext => file.name.toLowerCase().endsWith(ext));
    if (!hasValidExt) {
      toast({ title: "Formato inválido", description: "Envie XML, CSV ou Excel (.xlsx)", variant: "destructive" });
      return;
    }
    uploadMutation.mutate(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    handleFileUpload(e.dataTransfer.files);
  };

  const items = uploadDetail?.items || [];
  const issueItems = items.filter((i: NfeItem) => i.hasIssue);
  const okItems = items.filter((i: NfeItem) => !i.hasIssue);

  return (
    <div className="space-y-6" data-testid="auditor-page">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Auditor NCM</h1>
        <p className="text-muted-foreground mt-1">Analise suas NF-e e encontre classificações incorretas com IA</p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-medium mb-2 block">Empresa</label>
          <Select value={selectedCompany} onValueChange={(v) => { setSelectedCompany(v); setSelectedUpload(""); }}>
            <SelectTrigger data-testid="select-company">
              <SelectValue placeholder="Selecione a empresa" />
            </SelectTrigger>
            <SelectContent>
              {companies?.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name} ({c.cnpj})</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {uploads && uploads.length > 0 && (
          <div>
            <label className="text-sm font-medium mb-2 block">Análises anteriores</label>
            <Select value={selectedUpload} onValueChange={setSelectedUpload}>
              <SelectTrigger data-testid="select-upload">
                <SelectValue placeholder="Selecione uma análise" />
              </SelectTrigger>
              <SelectContent>
                {uploads.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.fileName} - {u.issuesFound} problemas ({new Date(u.createdAt).toLocaleDateString("pt-BR")})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {selectedCompany && (
        <Card className={`border-2 border-dashed transition-colors ${dragActive ? "border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20" : ""}`}>
          <CardContent className="py-12"
            onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
          >
            <div className="flex flex-col items-center text-center">
              {uploadMutation.isPending ? (
                <>
                  <div className="relative mb-4">
                    <Loader2 className="h-12 w-12 text-emerald-600 animate-spin" />
                    <Brain className="h-5 w-5 text-purple-600 absolute -top-1 -right-1 animate-pulse" />
                  </div>
                  <p className="font-medium">Analisando com IA...</p>
                  <p className="text-sm text-muted-foreground mt-1">Claude está auditando cada item da nota fiscal</p>
                </>
              ) : (
                <>
                  <Upload className="h-12 w-12 text-muted-foreground mb-4" />
                  <p className="font-medium mb-2">Arraste o arquivo aqui</p>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                    <FileText className="h-4 w-4" /> XML
                    <span className="text-muted-foreground/50">|</span>
                    <FileSpreadsheet className="h-4 w-4" /> CSV
                    <span className="text-muted-foreground/50">|</span>
                    <FileSpreadsheet className="h-4 w-4" /> Excel
                  </div>
                  <label>
                    <input type="file" accept=".xml,.csv,.xlsx,.xls" className="hidden" onChange={(e) => handleFileUpload(e.target.files)} data-testid="input-file-upload" />
                    <Button variant="outline" className="cursor-pointer" asChild>
                      <span>Selecionar Arquivo</span>
                    </Button>
                  </label>
                  <div className="mt-3 flex items-center gap-1.5 text-xs text-purple-600">
                    <Brain className="h-3.5 w-3.5" />
                    <span>Análise potencializada por IA (Claude)</span>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {!selectedCompany && (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <FileSearch className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="font-medium mb-2">Selecione uma empresa para começar</p>
            <p className="text-sm text-muted-foreground">Se você ainda não cadastrou nenhuma empresa, vá para a página de Empresas.</p>
          </CardContent>
        </Card>
      )}

      {uploadDetail && items.length > 0 && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">Total de Itens</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold" data-testid="text-audit-total">{items.length}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">Com Problemas</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-amber-600" data-testid="text-audit-issues">{issueItems.length}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">Economia Potencial</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-emerald-600" data-testid="text-audit-savings">
                  R$ {items.reduce((sum: number, i: NfeItem) => sum + parseFloat(i.potentialSaving || "0"), 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">Motor</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-1.5">
                  <Brain className="h-5 w-5 text-purple-600" />
                  <span className="text-sm font-medium text-purple-600">Claude IA</span>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => window.open(api.getAuditReportUrl(selectedUpload), '_blank')}
              data-testid="button-download-report"
            >
              <Download className="h-4 w-4 mr-2" /> Relatório PDF
            </Button>
          </div>

          {issueItems.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-amber-600">
                  <AlertTriangle className="h-5 w-5" /> Itens com Problemas ({issueItems.length})
                </CardTitle>
                <CardDescription>Classificações que precisam de atenção - identificadas por IA</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {issueItems.map((item: NfeItem) => (
                    <div key={item.id} className="border rounded-lg p-4" data-testid={`audit-issue-${item.id}`}>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="font-medium">{item.productName}</p>
                          <div className="flex items-center gap-3 mt-1 text-sm flex-wrap">
                            <span>NCM atual: <code className="bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 px-1.5 py-0.5 rounded">{item.ncmCurrent}</code></span>
                            {item.ncmSuggested && (
                              <span>Sugerido: <code className="bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 px-1.5 py-0.5 rounded">{item.ncmSuggested}</code></span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mt-2">{item.issueDescription}</p>
                          {item.suggestedFix && (
                            <p className="text-sm text-emerald-700 dark:text-emerald-400 mt-1 flex items-center gap-1">
                              <TrendingUp className="h-3 w-3 shrink-0" /> {item.suggestedFix}
                            </p>
                          )}
                        </div>
                        <div className="text-right ml-4 shrink-0">
                          <Badge variant="outline" className="text-amber-600 border-amber-300">
                            {item.issueType === "ncm_incorreto" ? "NCM Incorreto" : item.issueType === "ncm_generico" ? "NCM Genérico" : "NCM Incompleto"}
                          </Badge>
                          <p className="text-sm font-bold text-emerald-600 mt-2">
                            Economia: R$ {parseFloat(item.potentialSaving).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                          </p>
                          <p className="text-xs text-muted-foreground">Valor item: R$ {parseFloat(item.totalValue).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {okItems.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-emerald-600">
                  <CheckCircle2 className="h-5 w-5" /> Itens Corretos ({okItems.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {okItems.map((item: NfeItem) => (
                    <div key={item.id} className="flex items-center justify-between py-2 border-b last:border-0">
                      <div>
                        <p className="text-sm font-medium">{item.productName}</p>
                        <p className="text-xs text-muted-foreground">NCM: {item.ncmCurrent}</p>
                      </div>
                      <p className="text-sm text-muted-foreground">R$ {parseFloat(item.totalValue).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
