import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronsLeft, ChevronsRight, LogOut, Menu, UserRound } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import ConnectBar from '@/components/common/ConnectBar';
import { useAdminSession } from '@/context/AdminSession';
import { initials } from '@/lib/format';
import { cn } from '@/lib/utils';

const SECTION_TITLES = {
  '/admin': 'Dashboard',
  '/admin/students': 'Students',
  '/admin/examinations': 'Examinations',
  '/admin/rooms': 'Rooms & benches',
  '/admin/exam-groups': 'Exam groups',
  '/admin/allocation': 'Seating allocation',
  '/admin/validation': 'Validation',
  '/admin/reports': 'Reports',
  '/admin/seat-lookup': 'Student seat lookup',
};

export default function AdminTopbar({ onOpenMobileNav, collapsed, onToggleCollapse }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isPreview, signOut } = useAdminSession();
  const section = SECTION_TITLES[location.pathname] || 'Administration';

  const handleSignOut = () => {
    signOut();
    navigate('/admin/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/85 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition-colors hover:border-indigo-200 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:border-indigo-200 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 lg:flex"
        >
          {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
        </button>

        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex items-center gap-2 text-sm">
            <li className="hidden text-slate-400 sm:block">Administration</li>
            <li className="hidden text-slate-300 sm:block" aria-hidden="true">
              /
            </li>
            <li className="truncate font-display font-semibold text-slate-800">{section}</li>
          </ol>
        </nav>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          {isPreview && (
            <span className="hidden rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200 sm:inline-flex">
              Preview mode
            </span>
          )}
          <ConnectBar className="hidden sm:inline-flex" />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-10 gap-2 rounded-xl px-2 hover:bg-slate-100">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 font-display text-xs font-bold text-white">
                  {initials(user?.name || user?.email)}
                </span>
                <span className="hidden text-left sm:block">
                  <span className="block text-xs font-semibold leading-tight text-slate-800">{user?.name || 'Administrator'}</span>
                  <span className="block text-[10px] uppercase tracking-wider text-slate-400">{user?.role || 'admin'}</span>
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 rounded-xl">
              <DropdownMenuLabel className="font-normal">
                <span className="block text-sm font-semibold text-slate-800">{user?.name || 'Administrator'}</span>
                <span className="block truncate text-xs text-slate-500">{user?.email || 'Signed in for this session'}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="gap-2 text-slate-600" onSelect={() => navigate('/admin/seat-lookup')}>
                <UserRound className="h-4 w-4" />
                Student seat lookup
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-2 text-rose-600 focus:text-rose-700" onSelect={handleSignOut}>
                <LogOut className="h-4 w-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <div className={cn('border-t border-slate-100 px-4 py-2 sm:hidden', 'flex items-center justify-end')}>
        <ConnectBar />
      </div>
    </header>
  );
}