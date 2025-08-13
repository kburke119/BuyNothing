import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useEffect } from "react";
import { initGA } from "@/lib/analytics";
import { useAnalytics } from "@/hooks/use-analytics";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Product from "@/pages/product";
import Orders from "@/pages/orders";
import Category from "@/pages/category";
import Account from "@/pages/account";
import AddOns from "@/pages/add-ons";
import Resources from "@/pages/resources";
import TestExtension from "@/pages/test-extension";
import Terms from "@/pages/terms";
import Disclaimer from "@/pages/disclaimer";
import AuthPage from "@/pages/auth";
import Clearance from "@/pages/clearance";
import RewardsPage from "@/pages/RewardsPage";
import Support from "@/pages/support";

function Router() {
  // Track page views when routes change
  useAnalytics();
  
  return (
    <Switch>
      <Route path="/auth" component={AuthPage} />
      <Route path="/" component={Home} />
      <Route path="/product/:id" component={Product} />
      <Route path="/orders" component={Orders} />
      <Route path="/category/:category" component={Category} />
      <Route path="/account" component={Account} />
      <Route path="/add-ons" component={AddOns} />
      <Route path="/resources" component={Resources} />
      <Route path="/test-extension" component={TestExtension} />
      <Route path="/terms" component={Terms} />
      <Route path="/disclaimer" component={Disclaimer} />
      <Route path="/clearance" component={Clearance} />
      <Route path="/rewards" component={RewardsPage} />
      <Route path="/support" component={Support} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  return (
    <>
      <Router />
    </>
  );
}

function App() {
  // Initialize Google Analytics when app loads
  useEffect(() => {
    initGA();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <AppContent />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
