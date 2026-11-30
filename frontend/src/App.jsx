import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import { ApiProvider } from '@/context/ApiProvider';
import { AdminSessionProvider } from '@/context/AdminSession';
// Add page imports here
import Home from '@/pages/Home';
import AdminLogin from '@/pages/AdminLogin';
import AdminLayout from '@/layouts/AdminLayout';
import Dashboard from '@/pages/admin/Dashboard';
import Students from '@/pages/admin/Students';
import Examinations from '@/pages/admin/Examinations';
import Rooms from '@/pages/admin/Rooms';
import ExamGroups from '@/pages/admin/ExamGroups';
import Allocation from '@/pages/admin/Allocation';
import Validation from '@/pages/admin/Validation';
import Reports from '@/pages/admin/Reports';
import SeatLookup from '@/pages/admin/SeatLookup';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <Routes>
      {/* Public seat finder, how it works and footer */}
      <Route path="/" element={<Home />} />

      {/* Administrator entry point — wired to the backend's own auth route when it exists */}
      <Route path="/admin/login" element={<AdminLogin />} />

      {/* Administration console */}
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="students" element={<Students />} />
        <Route path="examinations" element={<Examinations />} />
        <Route path="rooms" element={<Rooms />} />
        <Route path="exam-groups" element={<ExamGroups />} />
        <Route path="allocation" element={<Allocation />} />
        <Route path="validation" element={<Validation />} />
        <Route path="reports" element={<Reports />} />
        <Route path="seat-lookup" element={<SeatLookup />} />
      </Route>

      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <ApiProvider>
            <AdminSessionProvider>
              <AuthenticatedApp />
            </AdminSessionProvider>
          </ApiProvider>
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App
