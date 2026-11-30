import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

export default function ExamSelect({ value, onChange, options = [], loading = false, label = 'Examination', id = 'exam-select', className }) {
  return (
    <div className={cn('space-y-2', className)}>
      {label && <Label htmlFor={id}>{label}</Label>}
      <Select value={value || ''} onValueChange={onChange} disabled={loading}>
        <SelectTrigger id={id} className="h-11 w-full border-slate-200 bg-white text-left">
          <SelectValue placeholder={loading ? 'Loading examinations…' : 'Select an examination'} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {!loading && !options.length && <p className="text-xs text-slate-500">No examinations returned by the backend yet.</p>}
    </div>
  );
}