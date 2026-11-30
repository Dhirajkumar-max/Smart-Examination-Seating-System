import { useMemo } from 'react';
import { api } from '@/api/endpoints';
import { DEMO_EXAMS } from '@/api/demoData';
import { asList, pick } from '@/api/normalize';
import { useApiQuery } from '@/hooks/useApiQuery';
import { daysUntil } from '@/lib/format';

export function examLabel(exam) {
  if (!exam) return '';
  return [pick(exam, ['name', 'exam_name', 'subject'], 'Examination'), pick(exam, ['exam_date', 'date'], ''), pick(exam, ['shift'], '')]
    .filter(Boolean)
    .join(' · ');
}

/** Loads the examination list once for every admin screen that needs it. */
export function useExams() {
  const query = useApiQuery(() => api.listExams(), [], { demo: () => DEMO_EXAMS });
  const exams = useMemo(() => asList(query.data), [query.data]);

  const options = useMemo(
    () =>
      exams.map((exam) => ({
        value: String(pick(exam, ['id', 'exam_id'], '')),
        label: examLabel(exam),
        exam,
      })),
    [exams],
  );

  /** Nearest upcoming examination, falling back to the first record. */
  const defaultExamId = useMemo(() => {
    if (!exams.length) return '';
    const upcoming = exams.filter((exam) => {
      const days = daysUntil(pick(exam, ['exam_date', 'date'], ''));
      return days === null || days >= 0;
    });
    const pool = upcoming.length ? upcoming : exams;
    const sorted = [...pool].sort((a, b) =>
      String(pick(a, ['exam_date', 'date'], '')).localeCompare(String(pick(b, ['exam_date', 'date'], ''))),
    );
    return String(pick(sorted[0], ['id', 'exam_id'], ''));
  }, [exams]);

  return { ...query, exams, options, defaultExamId };
}