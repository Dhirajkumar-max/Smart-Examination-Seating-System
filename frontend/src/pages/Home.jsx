import React from 'react';
import PublicNavbar from '@/components/public/PublicNavbar';
import PublicFooter from '@/components/public/PublicFooter';
import Hero from '@/components/public/Hero';
import SeatFinder from '@/components/public/SeatFinder';
import HowItWorks from '@/components/public/HowItWorks';

export default function Home() {
  return (
    <div className="min-h-screen bg-white">
      <PublicNavbar />
      <main>
        <Hero />
        <SeatFinder />
        <HowItWorks />
      </main>
      <PublicFooter />
    </div>
  );
}