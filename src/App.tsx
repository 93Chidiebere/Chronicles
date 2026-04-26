import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { useEffect } from "react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import Splash from "./pages/Splash";
import Signup from "./pages/Signup";
import Login from "./pages/Login";
import ContactsSync from "./pages/ContactsSync";
import Contacts from "./pages/Contacts";
import Profile from "./pages/Profile";
import Dashboard from "./pages/Dashboard";
import EntryDetail from "./pages/EntryDetail";
import Agreements from "./pages/Agreements";
import AgreementDetail from "./pages/AgreementDetail";
import Goods from "./pages/Goods";
import GoodsDetail from "./pages/GoodsDetail";
import GoodsInvoice from "./pages/GoodsInvoice";
import ComingSoon from "./pages/ComingSoon";
import NotFound from "./pages/NotFound";
import AppShell from "./components/AppShell";
import Ledger from "./pages/Ledger";
import Export from "./pages/Export";
import Diary from "./pages/Diary";
import DiaryStory from "./pages/DiaryStory";
import { useChroniclesStore } from "./store/chroniclesStore";

const queryClient = new QueryClient();

const App = () => {
  // Backfill demo seed for users who signed in before seeding existed.
  useEffect(() => {
    const s = useChroniclesStore.getState();
    if (s.isAuthenticated && s.currentUser) s.seedDemoData();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Splash />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/login" element={<Login />} />
            <Route path="/contacts-sync" element={<ContactsSync />} />
            <Route path="/goods/:id/invoice" element={<GoodsInvoice />} />

            <Route element={<AppShell />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/entry/:id" element={<EntryDetail />} />
              <Route path="/agreements" element={<Agreements />} />
              <Route path="/agreements/:id" element={<AgreementDetail />} />
              <Route path="/goods" element={<Goods />} />
              <Route path="/goods/:id" element={<GoodsDetail />} />
              <Route path="/ledger" element={<Ledger />} />
              <Route path="/export" element={<Export />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/diary" element={<Diary />} />
              <Route path="/diary/:id" element={<DiaryStory />} />
              <Route path="/contacts" element={<Contacts />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
