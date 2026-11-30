import React, { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminTopbar from '@/components/admin/AdminTopbar';
import ApiStatusBanner from '@/components/common/ApiStatusBanner';
import { useAdminSession } from '@/context/AdminSession';

export default function AdminLayout() {
  const { isSignedIn } = useAdminSession();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  if (!isSignedIn) return <Navigate to="/admin/login" replace />;

  return (
    <div className="flex min-h-screen bg-slate-50">
      <AdminSidebar collapsed={collapsed} mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <AdminTopbar
          onOpenMobileNav={() => setMobileOpen(true)}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((value) => !value)}
        />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1440px] space-y-6">
            <ApiStatusBanner />
            <div key={location.pathname} className="animate-fade-in motion-reduce:animate-none">
              <Outlet />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}