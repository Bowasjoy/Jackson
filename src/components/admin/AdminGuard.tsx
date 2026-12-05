import { Loader2 } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { AdminLayout } from './AdminLayout';
import { SupabaseConfigBanner } from './SupabaseConfigBanner';

export function AdminGuard() {
  const { isConfigured, isLoading, session, isAdmin } = useAdminAuth();
  const location = useLocation();

  if (!isConfigured) {
    return (
      <div className="min-h-screen bg-[#F9F6ED] text-[#40382F] flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-2xl">
          <SupabaseConfigBanner />
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F9F6ED] text-[#123D2B] flex flex-col items-center justify-center p-6">
        <Loader2 className="w-7 h-7 animate-spin text-[#123D2B]" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-[#705C43]">
          Verifying administrator session...
        </p>
      </div>
    );
  }

  if (!session || !isAdmin) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  return (
    <AdminLayout>
      <Outlet />
    </AdminLayout>
  );
}
