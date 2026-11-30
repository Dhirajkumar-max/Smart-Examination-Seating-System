import React from 'react';
import { Armchair, ClipboardList, Hash, MapPinned } from 'lucide-react';

const STEPS = [
  {
    icon: Hash,
    title: 'Enter your enrollment number',
    description: 'Choose the examination and type the enrollment number exactly as it appears on your hall ticket.',
  },
  {
    icon: ClipboardList,
    title: 'We match your allocation',
    description: 'The seating record stored by your examination cell is looked up for that examination and shift.',
  },
  {
    icon: MapPinned,
    title: 'See your exact position',
    description: 'Building, room, bench, row and seat number — with a live chart of the room highlighting your seat.',
  },
  {
    icon: Armchair,
    title: 'Walk in and sit down',
    description: 'Seat numbers are printed on every bench by the examination cell, matching the chart you just saw.',
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-24 border-t border-slate-100 bg-slate-50/70">
      <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:py-20 lg:px-8">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">How it works</span>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Four steps from enrollment number to your seat
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            The seat finder reads directly from the allocation records maintained by the examination cell, so what you see is the same
            plan the invigilators use.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, description }, index) => (
            <div
              key={title}
              className="group relative animate-fade-up overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-500/10 motion-reduce:animate-none motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              style={{ animationDelay: `${index * 90}ms` }}
            >
              <span className="absolute right-4 top-4 font-display text-4xl font-bold text-slate-100 transition-colors group-hover:text-indigo-100">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-md shadow-indigo-500/25">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="relative mt-5 font-display text-base font-semibold text-slate-900">{title}</h3>
              <p className="relative mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}