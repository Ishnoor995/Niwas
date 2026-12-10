import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Toast from './components/Toast';
import AuthDialog from './components/AuthDialog';

const Home = lazy(() => import('./pages/Home'));
const Search = lazy(() => import('./pages/Search'));
const PropertyDetail = lazy(() => import('./pages/PropertyDetail'));
const SavedProperties = lazy(() => import('./pages/SavedProperties'));
const PostProperty = lazy(() => import('./pages/PostProperty'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const Listings = lazy(() => import('./pages/admin/Listings'));
const VerificationQueue = lazy(() => import('./pages/admin/VerificationQueue'));
const VerifierConsole = lazy(() => import('./pages/admin/VerifierConsole'));
const Reports = lazy(() => import('./pages/admin/Reports'));
const Users = lazy(() => import('./pages/admin/Users'));
const VerificationHistory = lazy(() => import('./pages/admin/VerificationHistory'));
const Leads = lazy(() => import('./pages/admin/Leads'));

function AnimatedRoutes() {
  const location = useLocation();
  const routeKey = location.pathname.startsWith('/admin') ? '/admin' : location.pathname;

  return (
    <div key={routeKey} className="animate-page-slide">
      <Routes location={location}>
        {/* Public Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/search" element={<Search />} />
        <Route path="/property/:id" element={<PropertyDetail />} />
        <Route path="/saved" element={<SavedProperties />} />
        <Route path="/post" element={<PostProperty />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />

        {/* Admin Routes */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="listings" element={<Listings />} />
          <Route path="verification" element={<VerificationQueue />} />
          <Route path="queue" element={<Navigate to="/admin/verification" replace />} />
          <Route path="verifier" element={<VerifierConsole />} />
          <Route path="documents" element={<Navigate to="/admin/verifier" replace />} />
          <Route path="reports" element={<Reports />} />
          <Route path="leads" element={<Leads />} />
          <Route path="users" element={<Users />} />
          <Route path="history" element={<VerificationHistory />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </div>
  );
}

function App() {
  return (
    <>
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#0B0E0D] flex items-center justify-center text-[#A1ABA5]" role="status">
            Loading Niwas...
          </div>
        }
      >
        <AnimatedRoutes />
      </Suspense>
      <Toast />
      <AuthDialog />
    </>
  );
}

export default App;
