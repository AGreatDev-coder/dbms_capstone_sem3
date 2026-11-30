import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import ErrorBoundary from './components/common/ErrorBoundary';

// Route-level code splitting for fast initial load on low-bandwidth networks
const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const DeveloperDashboard = lazy(() => import('./pages/dashboards/DeveloperDashboard'));
const HospitalAdminDashboard = lazy(() => import('./pages/dashboards/HospitalAdminDashboard'));
const StaffDashboard = lazy(() => import('./pages/dashboards/StaffDashboard'));
const DonorDashboard = lazy(() => import('./pages/dashboards/DonorDashboard'));
const PatientDashboard = lazy(() => import('./pages/dashboards/PatientDashboard'));
const HospitalManagement = lazy(() => import('./pages/HospitalManagement'));
const DonorManagement = lazy(() => import('./pages/DonorManagement'));
const PatientManagement = lazy(() => import('./pages/PatientManagement'));
const BloodBank = lazy(() => import('./pages/BloodBank'));
const BloodRequests = lazy(() => import('./pages/BloodRequests'));
const OrganDonation = lazy(() => import('./pages/OrganDonation'));
const DonationCamps = lazy(() => import('./pages/DonationCamps'));
const SQLLaboratory = lazy(() => import('./pages/SQLLaboratory'));
const DBMSLearningLab = lazy(() => import('./pages/DBMSLearningLab'));
const EERDiagramPage = lazy(() => import('./pages/EERDiagramPage'));

const RouteLoader = () => (
  <div className="flex items-center justify-center min-h-[55vh] text-xs font-mono text-muted">
    <span className="w-2 h-2 rounded-full bg-blood animate-pulse mr-2" />
    <span>Loading clinical module...</span>
  </div>
);

const MainLayout = ({ children }) => (
  <div className="min-h-screen flex flex-col bg-paper text-ink">
    <Navbar />
    <div className="flex flex-1 flex-col md:flex-row">
      <Sidebar />
      <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl mx-auto w-full overflow-y-auto">
        <ErrorBoundary>
          <Suspense fallback={<RouteLoader />}>{children}</Suspense>
        </ErrorBoundary>
      </main>
    </div>
  </div>
);

const AccessDenied = ({ allowedRoles = [], userRole }) => (
  <div className="border border-rule bg-surface p-8 max-w-xl mx-auto my-12 rounded-[2px] text-center space-y-3">
    <p className="font-mono text-xs uppercase tracking-wider text-blood">
      HTTP 403 &bull; Authorization Gate Enforced
    </p>
    <h2 className="font-serif text-2xl font-semibold text-ink">
      Restricted Ledger Module
    </h2>
    <p className="text-xs text-muted max-w-md mx-auto leading-relaxed">
      Your active role (<strong className="text-ink font-mono">{userRole || 'Guest'}</strong>) is not granted access to this operational view.
      Authorized roles for this ledger: <span className="font-mono text-ink">{allowedRoles.join(', ')}</span>.
    </p>
    <div className="pt-4 border-t border-rule">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blood text-paper text-xs font-medium rounded-[2px] hover:bg-blood-hover transition-colors"
      >
        Return to Primary Dashboard
      </Link>
    </div>
  </div>
);

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <RouteLoader />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // DEVELOPER has universal clearance to all frontend ledger modules
  if (allowedRoles && user.role !== 'DEVELOPER' && !allowedRoles.includes(user.role)) {
    return (
      <MainLayout>
        <AccessDenied allowedRoles={allowedRoles} userRole={user.role} />
      </MainLayout>
    );
  }

  return children;
};

const renderProtected = (Component, allowedRoles) => (
  <ProtectedRoute allowedRoles={allowedRoles}>
    <MainLayout>
      <Component />
    </MainLayout>
  </ProtectedRoute>
);

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Router>
          <Suspense fallback={<RouteLoader />}>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/" element={renderProtected(Dashboard, ['DEVELOPER', 'ADMIN', 'STAFF', 'DONOR', 'PATIENT'])} />
              <Route path="/dashboard/developer" element={renderProtected(DeveloperDashboard, ['DEVELOPER'])} />
              <Route path="/dashboard/hospital-admin" element={renderProtected(HospitalAdminDashboard, ['ADMIN'])} />
              <Route path="/dashboard/staff" element={renderProtected(StaffDashboard, ['STAFF'])} />
              <Route path="/dashboard/donor" element={renderProtected(DonorDashboard, ['DONOR'])} />
              <Route path="/dashboard/patient" element={renderProtected(PatientDashboard, ['PATIENT'])} />
              <Route path="/hospitals" element={renderProtected(HospitalManagement, ['ADMIN', 'STAFF'])} />
              <Route path="/donors" element={renderProtected(DonorManagement, ['ADMIN', 'STAFF', 'DONOR'])} />
              <Route path="/patients" element={renderProtected(PatientManagement, ['ADMIN', 'STAFF', 'PATIENT'])} />
              <Route path="/blood-bank" element={renderProtected(BloodBank, ['ADMIN', 'STAFF'])} />
              <Route path="/blood-requests" element={renderProtected(BloodRequests, ['ADMIN', 'STAFF', 'PATIENT'])} />
              <Route path="/organ-donation" element={renderProtected(OrganDonation, ['ADMIN', 'STAFF', 'DONOR', 'PATIENT'])} />
              <Route path="/donation-camps" element={renderProtected(DonationCamps, ['ADMIN', 'STAFF', 'DONOR'])} />
              <Route path="/sql-lab" element={renderProtected(SQLLaboratory, ['ADMIN', 'STAFF'])} />
              <Route path="/dbms-lab" element={renderProtected(DBMSLearningLab, ['ADMIN', 'STAFF', 'DONOR', 'PATIENT'])} />
              <Route path="/eer-diagram" element={renderProtected(EERDiagramPage, ['ADMIN', 'STAFF', 'DONOR', 'PATIENT'])} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </Router>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
