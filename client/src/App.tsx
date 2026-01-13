import { Switch, Route } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppProvider } from "@/lib/store";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { ThemeProvider } from "next-themes";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60,
      retry: 1,
    },
  },
});

// Pages
import Landing from "@/pages/landing";
import Login from "@/pages/auth/login";
import Register from "@/pages/auth/register";
import NotFound from "@/pages/not-found";
import ComingSoon from "@/pages/coming-soon";

// Buyer (MVP core pages)
import BuyerDashboard from "@/pages/buyer/dashboard";
import ProductsList from "@/pages/buyer/products/index";
import NewProduct from "@/pages/buyer/products/new";
import RFQList from "@/pages/buyer/rfqs/index";
import NewRFQ from "@/pages/buyer/rfqs/new";
import BuyerRFQDetail from "@/pages/buyer/rfqs/detail";
import PurchaseOrderDetail from "@/pages/buyer/orders/detail";
import BuyerOrdersList from "@/pages/buyer/orders/index";
import MovementsList from "@/pages/buyer/movements/index";

// Supplier (MVP core pages)
import SupplierDashboard from "@/pages/supplier/dashboard";
import SupplierRFQList from "@/pages/supplier/rfqs/index";
import SupplierRFQDetail from "@/pages/supplier/rfqs/detail";
import SupplierOrdersList from "@/pages/supplier/orders/index";
import SupplierOrderDetail from "@/pages/supplier/orders/detail";
import SupplierReferralsPage from "@/pages/supplier/referrals/index";

function AppRoutes() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/auth/login" component={Login} />
      <Route path="/auth/register" component={Register} />
      <Route path="/auth/signup" component={Register} />
      
      {/* Buyer Routes (MVP) */}
      <Route path="/app/buyer/*">
        <DashboardLayout>
          <Switch>
             <Route path="/app/buyer/dashboard" component={BuyerDashboard} />
             <Route path="/app/buyer/products" component={ProductsList} />
             <Route path="/app/buyer/products/new" component={NewProduct} />
             <Route path="/app/buyer/movements" component={MovementsList} />
             <Route path="/app/buyer/rfqs" component={RFQList} />
             <Route path="/app/buyer/rfqs/new" component={NewRFQ} />
             <Route path="/app/buyer/rfqs/:id" component={BuyerRFQDetail} />
             <Route path="/app/buyer/orders" component={BuyerOrdersList} />
             <Route path="/app/buyer/orders/:id" component={PurchaseOrderDetail} />
             {/* Rotas removidas do MVP - redirecionam para "Em breve" */}
             <Route path="/app/buyer/messages" component={ComingSoon} />
             <Route path="/app/buyer/analytics" component={ComingSoon} />
             <Route path="/app/buyer/suppliers" component={ComingSoon} />
             <Route path="/app/buyer/billing" component={ComingSoon} />
             <Route component={ComingSoon} />
          </Switch>
        </DashboardLayout>
      </Route>

      {/* Supplier Routes (MVP) */}
      <Route path="/app/supplier/*">
        <DashboardLayout>
          <Switch>
             <Route path="/app/supplier/dashboard" component={SupplierDashboard} />
             <Route path="/app/supplier/rfqs" component={SupplierRFQList} />
             <Route path="/app/supplier/rfqs/:id" component={SupplierRFQDetail} />
             <Route path="/app/supplier/orders" component={SupplierOrdersList} />
             <Route path="/app/supplier/orders/:orderId" component={SupplierOrderDetail} />
             <Route path="/app/supplier/referrals" component={SupplierReferralsPage} />
             {/* Rotas removidas do MVP - redirecionam para "Em breve" */}
             <Route path="/app/supplier/quotes" component={ComingSoon} />
             <Route path="/app/supplier/customers" component={ComingSoon} />
             <Route path="/app/supplier/messages" component={ComingSoon} />
             <Route path="/app/supplier/credits" component={ComingSoon} />
             <Route component={ComingSoon} />
          </Switch>
        </DashboardLayout>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <AppProvider>
          <TooltipProvider>
            <AppRoutes />
            <Toaster />
          </TooltipProvider>
        </AppProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
