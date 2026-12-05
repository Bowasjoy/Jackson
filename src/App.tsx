import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminGuard } from './components/admin/AdminGuard';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminMediaPage } from './pages/admin/AdminMediaPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { CreateInvitationPage } from './pages/admin/CreateInvitationPage';
import { GuestManagementPage } from './pages/admin/GuestManagementPage';
import { PersonalInvitationPage } from './pages/PersonalInvitationPage';
import { WeddingInvitationPage } from './pages/WeddingInvitationPage';

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AdminAuthProvider>
          <Routes>
            <Route path="/" element={<WeddingInvitationPage />} />
            <Route path="/i/:token" element={<PersonalInvitationPage />} />

            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={<AdminGuard />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="invitations/new" element={<CreateInvitationPage />} />
              <Route path="guests" element={<GuestManagementPage />} />
              <Route path="media" element={<AdminMediaPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AdminAuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
