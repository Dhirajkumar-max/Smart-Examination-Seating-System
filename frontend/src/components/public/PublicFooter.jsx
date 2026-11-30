import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin } from 'lucide-react';
import BrandLogo from '@/components/common/BrandLogo';

const STUDENT_LINKS = [
  { label: 'Find your seat', href: '#find-seat' },
  { label: 'How it works', href: '#how-it-works' },
];

const ADMIN_LINKS = [
  { label: 'Administrator login', to: '/admin/login' },
  { label: 'Seating allocation', to: '/admin/allocation' },
  { label: 'Validation checks', to: '/admin/validation' },
  { label: 'PDF reports', to: '/admin/reports' },
];

export default function PublicFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div className="space-y-4 lg:col-span-2">
          <BrandLogo variant="light" />
          <p className="max-w-sm text-sm leading-relaxed text-slate-400">
            The examination seating frontend for your institution — students look up their own seat, and the examination cell allocates,
            validates and prints room-wise plans.
          </p>
          <div className="flex flex-col gap-2 text-sm text-slate-400">
            <span className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-teal-400" aria-hidden="true" />
              Seating information is published by the examination cell
            </span>
            <span className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-teal-400" aria-hidden="true" />
              For corrections, contact the examination office
            </span>
          </div>
        </div>

        <div>
          <h2 className="font-display text-sm font-semibold uppercase tracking-[0.16em] text-white">Students</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {STUDENT_LINKS.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="text-slate-400 transition-colors hover:text-teal-300">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="font-display text-sm font-semibold uppercase tracking-[0.16em] text-white">Examination cell</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {ADMIN_LINKS.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className="text-slate-400 transition-colors hover:text-teal-300">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} ExamSeat — Smart Examination Seating Allocation and Management System.</p>
          <p>Interface for an existing FastAPI + MySQL backend. Records always come from your own service.</p>
        </div>
      </div>
    </footer>
  );
}