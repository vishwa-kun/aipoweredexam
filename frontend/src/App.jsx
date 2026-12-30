import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import LoadingSpinner from './components/common/LoadingSpinner';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

import AdminDashboard from './pages/admin/AdminDashboard';
import AccountsManagement from './pages/admin/AccountsManagement';
import AssociatesOverview from './pages/admin/AssociatesOverview';
import LearningManagement from './pages/admin/LearningManagement';
import QuestionsManagement from './pages/admin/QuestionsManagement';

import AssociateDashboard from './pages/associate/AssociateDashboard';
import AssociateProfile from './pages/associate/AssociateProfile';
import SkillGapAnalysis from './pages/associate/SkillGapAnalysis';
import LearningModule from './pages/associate/LearningModule';
import AssessmentModule from './pages/associate/AssessmentModule';
import AssociateInterviews from './pages/associate/AssociateInterviews';

import TrainerDashboard from './pages/trainer/TrainerDashboard';
import TrainerInterviews from './pages/trainer/TrainerInterviews';
import InterviewEvaluationPage from './pages/trainer/InterviewEvaluationPage';

import ReadinessReportPage from './pages/shared/ReadinessReportPage';

const ROLE_HOME = {
  Admin: '/admin',
  Associate: '/associate',
  Trainer: '/trainer',
};

function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <LoadingSpinner label="Verifying session..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={ROLE_HOME[user.role] || '/login'} replace />;
  }

  return children;
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={ROLE_HOME[user.role] || '/login'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomeRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Admin Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/accounts"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <AccountsManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/associates"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <AssociatesOverview />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/learning"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <LearningManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/assessments"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <QuestionsManagement />
                </ProtectedRoute>
              }
            />

            {/* Associate Routes */}
            <Route
              path="/associate"
              element={
                <ProtectedRoute allowedRoles={['Associate']}>
                  <AssociateDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/associate/profile"
              element={
                <ProtectedRoute allowedRoles={['Associate']}>
                  <AssociateProfile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/associate/skill-gap"
              element={
                <ProtectedRoute allowedRoles={['Associate']}>
                  <SkillGapAnalysis />
                </ProtectedRoute>
              }
            />
            <Route
              path="/associate/learning"
              element={
                <ProtectedRoute allowedRoles={['Associate']}>
                  <LearningModule />
                </ProtectedRoute>
              }
            />
            <Route
              path="/associate/assessments"
              element={
                <ProtectedRoute allowedRoles={['Associate']}>
                  <AssessmentModule />
                </ProtectedRoute>
              }
            />
            <Route
              path="/associate/interviews"
              element={
                <ProtectedRoute allowedRoles={['Associate']}>
                  <AssociateInterviews />
                </ProtectedRoute>
              }
            />

            {/* Trainer Routes */}
            <Route
              path="/trainer"
              element={
                <ProtectedRoute allowedRoles={['Trainer']}>
                  <TrainerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/trainer/interviews"
              element={
                <ProtectedRoute allowedRoles={['Trainer']}>
                  <TrainerInterviews />
                </ProtectedRoute>
              }
            />
            <Route
              path="/trainer/interviews/:id"
              element={
                <ProtectedRoute allowedRoles={['Trainer']}>
                  <InterviewEvaluationPage />
                </ProtectedRoute>
              }
            />

            {/* Shared Readiness Reports */}
            <Route
              path="/readiness-reports"
              element={
                <ProtectedRoute allowedRoles={['Admin', 'Trainer', 'Associate']}>
                  <ReadinessReportPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
