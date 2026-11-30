import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  Armchair,
  Building2,
  CalendarDays,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  Layers,
  LogOut,
  ScanSearch,
  Users,
} from 'lucide-react';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import BrandLogo from '@/components/common/BrandLogo';
import StatusBadge from '@/components/common/StatusBadge';
import { useApiConfig } from '@/context/ApiProvider';
import { useAdminSession } from '@/context/AdminSession';
import { cn } from '@/lib/utils';

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/students', label: 'Students', icon: Users },
  { to: '/admin/examinations', label: 'Examinations', icon: CalendarDays },
  { to: '/admin/rooms', label: 'Rooms & benches', icon: Building2 },
  { to: '/admin/exam-groups', label: 'Exam groups', icon: Layers },
  { to: '/admin/allocation', label: 'Seating allocation', icon: Armchair },
  { to: '/admin/validation', label: 'Validation', icon: ClipboardCheck },
  { to: '/admin/reports', label: 'Reports', icon: FileText },
  { to: '/admin/seat-lookup', label: 'Student seat lookup', icon: ScanSearch },
];

function NavList({ collapsed = false, onNavigate }) {
  return (
    <nav className="flex flex-col gap-1 px-3" aria-label="Administration">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          title={collapsed ? label : undefined}
          className={({ isActive }) =>
            cn(
              'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400',
              collapsed && 'justify-center px-2',
              isActive
                ? 'bg-indigo-50 text-indigo-700 shadow-sm ring-1 ring-inset ring-indigo-100'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
            )
          }
        >
          {({ isActive }) => (
            <>
              <Icon className={cn('h-[18px] w-[18px] shrink-0 transition-colors', isActive ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-600')} />
              {!collapsed && <span className="truncate">{label}</span>}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function SidebarFooter({ collapsed = false }) {
  const { status, demoMode, baseUrl } = useApiConfig();
  const { signOut } = useAdminSession();

  return (
    <div className="mt-auto space-y-3 border-t border-slate-100 p-3">
      {!collapsed && (
        <div className="rounded-2xl bg-slate-50 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">Data source</p>
            <StatusBadge
              status={status === 'connected' && !demoMode ? 'active' : demoMode ? 'pending' : 'failed'}
              label={status === 'connected' && !demoMode ? 'Live' : demoMode ? 'Demo' : 'Offline'}
            />
          </div>
          <p className="mt-2 truncate text-[11px] text-slate-500" title={baseUrl}>
            {baseUrl || 'No backend URL configured'}
          </p>
        </div>
      )}
      <button
        type="button"
        onClick={signOut}
        className={cn(
          'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300',
          collapsed && 'justify-center px-2',
        )}
        title={collapsed ? 'Sign out' : undefined}
      >
        <LogOut className="h-[18px] w-[18px] shrink-0" />
        {!collapsed && 'Sign out'}
      </button>
    </div>
  );
}

export default function AdminSidebar({ collapsed = false, mobileOpen = false, onCloseMobile }) {
  return (
    <>
      <aside
        className={cn(
          'hidden shrink-0 border-r border-slate-200 bg-white transition-[width] duration-300 ease-out motion-reduce:transition-none lg:flex lg:flex-col',
          collapsed ? 'w-[78px]' : 'w-[264px]',
        )}
      >
        <div className={cn('flex h-16 items-center border-b border-slate-100', collapsed ? 'justify-center px-2' : 'px-5')}>
          <Link to="/admin" className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400">
            <BrandLogo size="sm" showText={!collapsed} subtitle={false} />
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto py-4">
          <NavList collapsed={collapsed} />
        </div>
        <SidebarFooter collapsed={collapsed} />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={(open) => !open && onCloseMobile?.()}>
        <SheetContent side="left" className="w-[290px] border-slate-200 bg-white p-0">
          <SheetTitle className="sr-only">Administration navigation</SheetTitle>
          <div className="flex h-16 items-center border-b border-slate-100 px-5">
            <BrandLogo size="sm" subtitle={false} />
          </div>
          <div className="overflow-y-auto py-4">
            <NavList onNavigate={onCloseMobile} />
          </div>
          <SidebarFooter />
        </SheetContent>
      </Sheet>
    </>
  );
}