import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardCheck, LayoutDashboard, ScanSearch, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';

const CHIPS = [
  { icon: ScanSearch, label: 'Live seat lookup' },
  { icon: ClipboardCheck, label: 'Room-wise plans' },
  { icon: ShieldCheck, label: 'Allocation validation' },
];

export default function Hero() {
  const hostRef = useRef(null);
  const glowRef = useRef(null);
  const [glowEnabled, setGlowEnabled] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setGlowEnabled(!query.matches);
    update();
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);

  const handlePointerMove = (event) => {
    if (!glowEnabled) return;
    const host = hostRef.current;
    const glow = glowRef.current;
    if (!host || !glow) return;
    const rect = host.getBoundingClientRect();
    glow.style.background = `radial-gradient(620px circle at ${event.clientX - rect.left}px ${event.clientY - rect.top}px, rgba(79,70,229,0.18), rgba(20,184,166,0.08) 45%, transparent 70%)`;
  };

  return (
    <section
      ref={hostRef}
      onPointerMove={handlePointerMove}
      className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white"
    >
      <div ref={glowRef} className="pointer-events-none absolute inset-0 transition-[background] duration-200" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-indigo-200/40 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-16 top-40 h-80 w-80 rounded-full bg-teal-200/30 blur-3xl" aria-hidden="true" />

      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-14 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:py-24 lg:px-8">
        <div className="animate-fade-up motion-reduce:animate-none">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/80 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-indigo-700 shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-500" aria-hidden="true" />
            Examination seating, digitised
          </span>

          <h1 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl lg:text-[56px]">
            Find Your{' '}
            <span className="bg-gradient-to-r from-indigo-600 via-blue-600 to-teal-500 bg-clip-text text-transparent">
              Examination Seat
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Enter your enrollment number and see exactly where you are sitting — building, room, bench, row and seat position — with a
            live seating chart of your hall. No queues, no printed notice boards.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg" className="h-12 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-6 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition-transform hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-500/30 motion-reduce:hover:translate-y-0">
              <a href="#find-seat">
                Find my seat
                <ArrowRight className="h-4 w-4" />
              </a>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 rounded-xl border-slate-200 bg-white/80 px-6 text-sm font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700"
            >
              <Link to="/admin/login">
                <LayoutDashboard className="h-4 w-4" />
                Administrator login
              </Link>
            </Button>
          </div>

          <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-3">
            {CHIPS.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-2 text-sm font-medium text-slate-600">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm ring-1 ring-slate-100">
                  <Icon className="h-4 w-4" />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </div>

        <div className="animate-fade-up motion-reduce:animate-none" style={{ animationDelay: '120ms' }}>
          <HeroSeatCard />
        </div>
      </div>
    </section>
  );
}

function HeroSeatCard() {
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="absolute inset-x-6 -bottom-6 h-24 rounded-3xl bg-indigo-500/10 blur-2xl" aria-hidden="true" />
      <div className="relative rounded-3xl border border-white/70 bg-white/70 p-5 shadow-2xl shadow-slate-900/10 backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">Hall seating</p>
            <p className="font-display text-lg font-bold text-slate-900">Academic Block A · A-101</p>
          </div>
          <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700 ring-1 ring-inset ring-teal-200">
            Seat found
          </span>
        </div>

        <div className="mt-5 space-y-2.5">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="flex items-center gap-3">
              <span className="w-8 text-[11px] font-semibold text-slate-400">R{row}</span>
              <div className="flex flex-1 gap-2">
                {[1, 2, 3].map((bench) => (
                  <div
                    key={bench}
                    className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50/80 px-1.5"
                  >
                    {[1, 2, 3].map((seat) => {
                      const isHero = row === 2 && bench === 2 && seat === 2;
                      const occupied = (row * 3 + bench + seat) % 5 === 0;
                      return (
                        <span
                          key={seat}
                          className={
                            isHero
                              ? 'h-6 flex-1 rounded-md bg-gradient-to-br from-indigo-500 to-blue-600 shadow-sm shadow-indigo-500/40'
                              : occupied
                                ? 'h-6 flex-1 rounded-md bg-slate-200'
                                : 'h-6 flex-1 rounded-md border border-slate-200 bg-white'
                          }
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between rounded-2xl bg-slate-900 px-4 py-3.5 text-white">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/50">Your position</p>
            <p className="font-display text-base font-bold">Row 2 · Bench 2 · Seat 2</p>
          </div>
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-teal-500 font-display text-sm font-bold">
            2
          </span>
        </div>
      </div>

      <div className="absolute -left-4 top-24 hidden rounded-2xl border border-slate-100 bg-white px-3.5 py-2.5 shadow-lg shadow-slate-900/5 sm:block">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">Shift</p>
        <p className="font-display text-sm font-semibold text-slate-800">Morning · 09:30</p>
      </div>
      <div className="absolute -right-3 bottom-16 hidden rounded-2xl border border-slate-100 bg-white px-3.5 py-2.5 shadow-lg shadow-slate-900/5 sm:block">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">Room plan</p>
        <p className="font-display text-sm font-semibold text-slate-800">4 rows · 3 benches</p>
      </div>
    </div>
  );
}