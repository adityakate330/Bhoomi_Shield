import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/context/ToastContext';
import { ToastContainer } from '@/components/ui/ToastContainer';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { ROLES } from '@/lib/constants';

import LandingPage from '@/pages/LandingPage';
import LoginPage from '@/pages/LoginPage';
import FarmerPortalPage from '@/pages/FarmerPortalPage';
import NewClaimWizardPage from '@/pages/NewClaimWizardPage';
import FarmerClaimDetailPage from '@/pages/FarmerClaimDetailPage';
import WitnessPortalPage from '@/pages/WitnessPortalPage';
import OfficerDashboardPage from '@/pages/OfficerDashboardPage';
import ClaimReviewPage from '@/pages/ClaimReviewPage';
import VerifyPage from '@/pages/VerifyPage';
import MethodologyPage from '@/pages/MethodologyPage';
import NotFoundPage from '@/pages/NotFoundPage';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              {/* Public pages */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/verify" element={<VerifyPage />} />
                <Route path="/verify/:claimId" element={<VerifyPage />} />
                <Route path="/methodology" element={<MethodologyPage />} />
              </Route>

              {/* Farmer workspace */}
              <Route
                element={
                  <ProtectedRoute allowedRoles={[ROLES.FARMER]}>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/farmer" element={<FarmerPortalPage />} />
                <Route path="/farmer/new-claim" element={<NewClaimWizardPage />} />
                <Route path="/farmer/claims/:claimId" element={<FarmerClaimDetailPage />} />
              </Route>

              {/* Witness & Village Official workspace */}
              <Route
                element={
                  <ProtectedRoute allowedRoles={[ROLES.WITNESS, ROLES.OFFICIAL]}>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/witness" element={<WitnessPortalPage />} />
              </Route>

              {/* Government Officer workspace */}
              <Route
                element={
                  <ProtectedRoute allowedRoles={[ROLES.OFFICER]}>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/officer" element={<OfficerDashboardPage />} />
                <Route path="/officer/claims/:claimId" element={<ClaimReviewPage />} />
              </Route>

              {/* Catch-all */}
              <Route element={<PublicLayout />}>
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
          <ToastContainer />
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
