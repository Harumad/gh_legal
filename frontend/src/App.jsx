import { useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import ProtectedRoute from "./Components/ProtectedRoute";

import LegalShell from "./Pages/legal/LegalShell";
import LegalDashboard from "./Pages/legal/LegalDashboard";
import LegalModulePage from "./Pages/legal/LegalModulePage";
import LegalManagerPage from "./Pages/legal/LegalManagerPage";
import LegalCalendarPage from "./Pages/legal/LegalCalendarPage";
import LegalCaseWorkspacePage from "./Pages/legal/LegalCaseWorkspacePage";
import LegalOperationsPage from "./Pages/legal/LegalOperationsPage";
import LegalIntelligencePage from "./Pages/legal/LegalIntelligencePage";
import LegalAssistantPage from "./Pages/legal/LegalAssistantPage";
import LegalResearchPage from "./Pages/legal/LegalResearchPage";
import LegalLibraryPage from "./Pages/legal/LegalLibraryPage";
import DocumentStudioPage from "./Pages/legal/LegalDocumentStudioPage";
import LegalDocumentIntelligencePage from "./Pages/legal/LegalDocumentIntelligencePage";
import LegalWorkspacePage from "./Pages/legal/LegalWorkspacePage";
import LegalBillingPage from "./Pages/legal/LegalBillingPage";
import LegalSettingsPage from "./Pages/legal/LegalSettingsPage";
import LegalHelpPage from "./Pages/legal/LegalHelpPage";
import LegalAdminWorkspace from "./Pages/admin/LegalAdminWorkspace.jsx";
import useAuthStore from "./Store/AuthStore";

import Login from "./Pages/auth/Login";
import Register from "./Pages/auth/Register";
import ForgotPassword from "./Pages/auth/ForgotPassword";
import ResetPassword from "./Pages/auth/ResetPassword";
import ChangePassword from "./Pages/auth/ChangePassword";
import Terms from "./Pages/legal/Terms";
import Privacy from "./Pages/legal/Privacy";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const App = () => {
  const listenToAuth = useAuthStore((state) => state.listenToAuth);

  useEffect(() => {
    listenToAuth();
  }, [listenToAuth]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/privacy-policy" element={<Navigate to="/privacy" replace />} />

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/admin" element={<LegalAdminWorkspace />} />
            <Route path="/dashboard" element={<LegalShell />}>
              <Route index element={<LegalDashboard />} />
              <Route path="assistant" element={<LegalAssistantPage />} />
              <Route path="research" element={<LegalResearchPage />} />
              <Route path="library" element={<LegalLibraryPage />} />
              <Route path="documents" element={<DocumentStudioPage />} />
              <Route path="cases" element={<LegalManagerPage resource="matters" />} />
              <Route path="cases/:matterId" element={<LegalCaseWorkspacePage />} />
              <Route path="clients" element={<LegalManagerPage resource="clients" />} />
              <Route path="calendar" element={<LegalCalendarPage />} />
              <Route path="document-intelligence" element={<LegalDocumentIntelligencePage />} />
              <Route path="case-intelligence" element={<LegalIntelligencePage mode="case" />} />
              <Route path="argument-builder" element={<LegalIntelligencePage mode="arguments" />} />
              <Route path="conflict-checks" element={<LegalOperationsPage mode="conflicts" />} />
              <Route path="audit-log" element={<LegalOperationsPage mode="audit" />} />
              <Route path="workspace" element={<LegalWorkspacePage />} />
              <Route path="billing" element={<LegalBillingPage />} />
              <Route path="settings" element={<LegalSettingsPage />} />
              <Route path="help" element={<LegalHelpPage />} />
              <Route path="activity" element={<LegalModulePage moduleKey="activity" />} />
              <Route path="favourites" element={<LegalModulePage moduleKey="favourites" />} />
              <Route path="pinned" element={<LegalModulePage moduleKey="pinned" />} />
              <Route path="feedback" element={<LegalModulePage moduleKey="feedback" />} />
              <Route path="profile" element={<LegalModulePage moduleKey="profile" />} />
              <Route path="search" element={<LegalModulePage moduleKey="search" />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route path="/change-password" element={<ChangePassword />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

export default App;
