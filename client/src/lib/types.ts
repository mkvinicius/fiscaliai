export interface User {
  id: string;
  email: string;
  name: string;
  plan: string;
  createdAt: string;
}

export interface Company {
  id: string;
  userId: string;
  name: string;
  cnpj: string;
  cnae?: string;
  regime: string;
  state: string;
  sector?: string;
  monthlyRevenue?: string;
  monthlyPayroll?: string;
  monthlyExpenses?: string;
  createdAt: string;
}

export interface NfeUpload {
  id: string;
  companyId: string;
  userId: string;
  fileName: string;
  status: string;
  totalItems: number;
  issuesFound: number;
  potentialSavings: string;
  createdAt: string;
}

export interface NfeItem {
  id: string;
  uploadId: string;
  companyId: string;
  productName: string;
  ncmCurrent: string;
  ncmSuggested?: string;
  cfop?: string;
  cst?: string;
  unitValue: string;
  quantity: string;
  totalValue: string;
  icmsRate?: string;
  icmsValue?: string;
  pisRate?: string;
  cofinsRate?: string;
  ipiRate?: string;
  hasIssue: boolean;
  issueType?: string;
  issueDescription?: string;
  suggestedFix?: string;
  potentialSaving: string;
  createdAt: string;
}

export interface RegimeSimulation {
  id: string;
  companyId?: string;
  userId: string;
  annualRevenue: string;
  annualPayroll: string;
  annualExpenses: string;
  sector: string;
  currentRegime: string;
  simplesTotal?: string;
  simplesRate?: string;
  presumidoTotal?: string;
  presumidoRate?: string;
  realTotal?: string;
  realRate?: string;
  bestRegime?: string;
  potentialSaving?: string;
  details?: any;
  createdAt: string;
}

export interface DashboardStats {
  totalCompanies: number;
  totalUploads: number;
  totalIssues: number;
  totalSavings: string;
  totalSimulations: number;
}
