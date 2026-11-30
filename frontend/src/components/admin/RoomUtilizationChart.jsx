import React from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Building2 } from 'lucide-react';
import EmptyState from '@/components/common/EmptyState';

export default function RoomUtilizationChart({ data = [], loading = false }) {
  if (loading) {
    return <div className="h-[280px] w-full animate-pulse rounded-2xl bg-slate-100 motion-reduce:animate-none" />;
  }

  if (!data.length) {
    return (
      <EmptyState
        icon={Building2}
        title="No rooms configured yet"
        description="Add buildings and rooms on the Rooms & benches page to see capacity and utilisation here."
      />
    );
  }

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }} barGap={6}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
          <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#64748b' }} allowDecimals={false} />
          <Tooltip
            cursor={{ fill: 'rgba(79,70,229,0.06)' }}
            contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12, boxShadow: '0 10px 25px -12px rgba(15,23,42,0.25)' }}
          />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
          <Bar dataKey="capacity" name="Capacity" fill="#c7d2fe" radius={[6, 6, 0, 0]} />
          <Bar dataKey="allocated" name="Allocated" fill="#4f46e5" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}