
import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  RefreshCw,
  Save,
  Search,
  Layers,
  Loader2,
  CheckSquare,
} from 'lucide-react';

import { api } from '@/api/endpoints';
import { useExams } from '@/hooks/useExams';
import { useAdminSession } from '@/context/AdminSession';
import { useToast } from '@/components/ui/use-toast';

import PageHeader from '@/components/common/PageHeader';
import Panel from '@/components/common/Panel';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

// Supports API responses returned as arrays or wrapped objects.
function getList(response, possibleKeys = []) {
  if (Array.isArray(response)) return response;

  for (const key of possibleKeys) {
    if (Array.isArray(response?.[key])) {
      return response[key];
    }
  }

  if (Array.isArray(response?.data)) {
    return response.data;
  }

  return [];
}

function getStudentId(student) {
  return Number(student.id ?? student.student_id);
}

function getStudentName(student) {
  return student.name ?? student.student_name ?? '—';
}

function getStudentValue(student, keys) {
  for (const key of keys) {
    if (student[key] !== undefined && student[key] !== null) {
      return String(student[key]);
    }
  }

  return '';
}

function getGroupStudentCount(group) {
  return Number(
    group.student_count ??
    group.total_students ??
    group.count ??
    group.students?.length ??
    0
  );
}

export default function ExamGroups() {
  const { toast } = useToast();
  const { pushActivity } = useAdminSession();

  const {
    options: examOptions,
    defaultExamId,
    loading: examsLoading,
  } = useExams();

  const [examId, setExamId] = useState('');

  const [students, setStudents] = useState([]);
  const [groups, setGroups] = useState([]);

  const [selectedIds, setSelectedIds] = useState([]);

  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [program, setProgram] = useState('');
  const [semester, setSemester] = useState('');
  const [section, setSection] = useState('');
  const [batch, setBatch] = useState('');

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Set the default examination.
  useEffect(() => {
    if (defaultExamId && !examId) {
      setExamId(String(defaultExamId));
    }
  }, [defaultExamId, examId]);

  // Load students and automatically generated groups.
  const loadData = async () => {
    if (!examId) {
      setStudents([]);
      setGroups([]);
      setSelectedIds([]);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const [candidateResponse, groupResponse] = await Promise.all([
        api.getExamCandidateStudents(Number(examId)),
        api.getExamStudentsGrouped(Number(examId)),
      ]);

      const candidateList = getList(candidateResponse, [
        'students',
        'candidates',
        'results',
      ]);

      const groupList = getList(groupResponse, [
        'groups',
        'exam_groups',
        'results',
      ]);

      setStudents(candidateList);
      setGroups(groupList);

      // Restore the candidates already saved for this examination.
      const savedIds = candidateList
        .filter((student) =>
          student.selected === true ||
          student.is_selected === true
        )
        .map(getStudentId)
        .filter((id) => Number.isFinite(id) && id > 0);

      setSelectedIds(savedIds);
    } catch (err) {
      setError(err.message || 'Could not load examination candidates.');
      setStudents([]);
      setGroups([]);

      toast({
        variant: 'destructive',
        title: 'Unable to load candidates',
        description: err.message || 'Please check the backend connection.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // Reload whenever the selected examination changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examId]);

  // Generate dropdown options from the available students.
  const filterOptions = useMemo(() => {
    const getUniqueValues = (field) =>
      [...new Set(
        students
          .map((student) => getStudentValue(student, [field]))
          .filter(Boolean)
      )].sort();

    return {
      departments: getUniqueValues('department'),
      programs: getUniqueValues('program'),
      semesters: getUniqueValues('semester'),
      sections: getUniqueValues('section'),
      batches: getUniqueValues('batch'),
    };
  }, [students]);

  // Apply search and academic filters.
  const filteredStudents = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return students.filter((student) => {
      const matchesSearch =
        !searchValue ||
        [
          getStudentName(student),
          student.enrollment_no,
          student.roll_no,
          student.department,
          student.program,
        ]
          .filter(Boolean)
          .some((value) =>
            String(value).toLowerCase().includes(searchValue)
          );

      return (
        matchesSearch &&
        (!department || String(student.department ?? '') === department) &&
        (!program || String(student.program ?? '') === program) &&
        (!semester || String(student.semester ?? '') === semester) &&
        (!section || String(student.section ?? '') === section) &&
        (!batch || String(student.batch ?? '') === batch)
      );
    });
  }, [
    students,
    search,
    department,
    program,
    semester,
    section,
    batch,
  ]);

  const visibleIds = filteredStudents
    .map(getStudentId)
    .filter((id) => Number.isFinite(id) && id > 0);

  const selectedCount = selectedIds.length;

  const visibleSelectedCount = visibleIds.filter((id) =>
    selectedIds.includes(id)
  ).length;

  const allVisibleSelected =
    visibleIds.length > 0 &&
    visibleSelectedCount === visibleIds.length;

  const handleStudentToggle = (studentId, checked) => {
    setSelectedIds((previous) => {
      if (checked) {
        return previous.includes(studentId)
          ? previous
          : [...previous, studentId];
      }

      return previous.filter((id) => id !== studentId);
    });
  };

  // Select or deselect only the currently visible students.
  const handleToggleVisible = (checked) => {
    setSelectedIds((previous) => {
      if (checked) {
        return [...new Set([...previous, ...visibleIds])];
      }

      return previous.filter((id) => !visibleIds.includes(id));
    });
  };

  const handleSave = async () => {
    if (!examId) {
      toast({
        variant: 'destructive',
        title: 'Select an examination first',
      });
      return;
    }

    setSaving(true);

    try {
      await api.saveExamCandidates(
        Number(examId),
        selectedIds
      );

      toast({
        title: 'Candidates saved successfully',
        description: `${selectedIds.length} student(s) selected for this examination.`,
      });

      pushActivity(
        `Saved ${selectedIds.length} examination candidates`
      );

      // Reload saved candidates and automatically generated groups.
      await loadData();
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Could not save candidates',
        description: err.message || 'Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setDepartment('');
    setProgram('');
    setSemester('');
    setSection('');
    setBatch('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Exam groups"
        breadcrumbs={[
          { label: 'Administration' },
          { label: 'Exam groups' },
        ]}
        description="Select examination candidates. Academic groups are generated automatically from the saved candidates."
        actions={
          <Button
            variant="outline"
            className="rounded-xl"
            onClick={loadData}
            disabled={loading || !examId}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${
                loading ? 'animate-spin' : ''
              }`}
            />
            Refresh
          </Button>
        }
      />

      {/* Examination selector */}
      <Panel
        title="Select examination"
        description="Choose the examination for which you want to manage candidates."
      >
        <div className="max-w-xl space-y-2">
          <Label htmlFor="candidate-exam">Examination</Label>

          <select
            id="candidate-exam"
            value={examId}
            onChange={(event) => setExamId(event.target.value)}
            disabled={examsLoading || examOptions.length === 0}
            className="h-11 w-full rounded-md border border-slate-200 bg-background px-3 text-sm"
          >
            <option value="">Select examination</option>

            {examOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          {!examsLoading && examOptions.length === 0 && (
            <p className="text-sm text-rose-600">
              No examinations found. Create an examination first.
            </p>
          )}
        </div>
      </Panel>

      {/* Candidate statistics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-4">
          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 text-blue-600" />
            <span className="text-sm text-slate-500">
              Available students
            </span>
          </div>
          <p className="mt-3 text-2xl font-semibold">
            {students.length}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-4">
          <div className="flex items-center gap-3">
            <CheckSquare className="h-5 w-5 text-emerald-600" />
            <span className="text-sm text-slate-500">
              Selected candidates
            </span>
          </div>
          <p className="mt-3 text-2xl font-semibold">
            {selectedCount}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-4">
          <div className="flex items-center gap-3">
            <Layers className="h-5 w-5 text-violet-600" />
            <span className="text-sm text-slate-500">
              Generated groups
            </span>
          </div>
          <p className="mt-3 text-2xl font-semibold">
            {groups.length}
          </p>
        </div>
      </div>

      {/* Candidate selection */}
      <Panel
        title="Candidate selection"
        description="Select students who are eligible to appear in this examination."
      >
        <div className="space-y-5">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, enrollment number or roll number..."
              className="h-11 pl-9"
            />
          </div>

          {/* Academic filters */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-1">
              <Label>Department</Label>
              <select
                value={department}
                onChange={(event) => setDepartment(event.target.value)}
                className="h-10 w-full rounded-md border border-slate-200 bg-background px-2 text-sm"
              >
                <option value="">All departments</option>
                {filterOptions.departments.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <Label>Program</Label>
              <select
                value={program}
                onChange={(event) => setProgram(event.target.value)}
                className="h-10 w-full rounded-md border border-slate-200 bg-background px-2 text-sm"
              >
                <option value="">All programs</option>
                {filterOptions.programs.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <Label>Semester</Label>
              <select
                value={semester}
                onChange={(event) => setSemester(event.target.value)}
                className="h-10 w-full rounded-md border border-slate-200 bg-background px-2 text-sm"
              >
                <option value="">All semesters</option>
                {filterOptions.semesters.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <Label>Section</Label>
              <select
                value={section}
                onChange={(event) => setSection(event.target.value)}
                className="h-10 w-full rounded-md border border-slate-200 bg-background px-2 text-sm"
              >
                <option value="">All sections</option>
                {filterOptions.sections.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <Label>Batch</Label>
              <select
                value={batch}
                onChange={(event) => setBatch(event.target.value)}
                className="h-10 w-full rounded-md border border-slate-200 bg-background px-2 text-sm"
              >
                <option value="">All batches</option>
                {filterOptions.batches.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-slate-500">
              Showing {filteredStudents.length} of {students.length} students
              {' · '}
              {selectedCount} selected
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={clearFilters}
              >
                Clear filters
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => handleToggleVisible(!allVisibleSelected)}
                disabled={visibleIds.length === 0}
              >
                {allVisibleSelected
                  ? 'Deselect visible'
                  : 'Select visible'}
              </Button>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {/* Students table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="w-12 px-4 py-3">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={(event) =>
                        handleToggleVisible(event.target.checked)
                      }
                      disabled={visibleIds.length === 0 || loading}
                      aria-label="Select all visible students"
                      className="h-4 w-4 rounded"
                    />
                  </th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Enrollment No.</th>
                  <th className="px-4 py-3">Roll No.</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Program</th>
                  <th className="px-4 py-3">Semester</th>
                  <th className="px-4 py-3">Section</th>
                  <th className="px-4 py-3">Batch</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center">
                      <Loader2 className="mx-auto h-5 w-5 animate-spin text-slate-500" />
                      <p className="mt-2 text-sm text-slate-500">
                        Loading students...
                      </p>
                    </td>
                  </tr>
                ) : filteredStudents.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-4 py-10 text-center text-slate-500"
                    >
                      No students found for the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student) => {
                    const id = getStudentId(student);

                    return (
                      <tr
                        key={id}
                        className="hover:bg-slate-50"
                      >
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(id)}
                            onChange={(event) =>
                              handleStudentToggle(id, event.target.checked)
                            }
                            className="h-4 w-4 rounded"
                            aria-label={`Select ${getStudentName(student)}`}
                          />
                        </td>

                        <td className="px-4 py-3 font-medium text-slate-800">
                          {getStudentName(student)}
                        </td>

                        <td className="px-4 py-3">
                          {student.enrollment_no || '—'}
                        </td>

                        <td className="px-4 py-3">
                          {student.roll_no || '—'}
                        </td>

                        <td className="px-4 py-3">
                          {student.department || '—'}
                        </td>

                        <td className="px-4 py-3">
                          {student.program || '—'}
                        </td>

                        <td className="px-4 py-3">
                          {student.semester || '—'}
                        </td>

                        <td className="px-4 py-3">
                          {student.section || '—'}
                        </td>

                        <td className="px-4 py-3">
                          {student.batch || '—'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Save candidates */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <p className="text-sm text-slate-500">
              Save your selection before proceeding to seating allocation.
            </p>

            <Button
              onClick={handleSave}
              disabled={saving || loading || !examId}
              className="rounded-xl"
            >
              {saving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              {saving ? 'Saving...' : 'Save candidates'}
            </Button>
          </div>
        </div>
      </Panel>

      {/* Automatically generated groups */}
      <Panel
        title="Automatically generated academic groups"
        description="Groups are generated from the candidates saved for the selected examination."
      >
        {groups.length === 0 ? (
          <div className="py-8 text-center">
            <Layers className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 font-medium text-slate-700">
              No groups available
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Select and save examination candidates to generate groups.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((group, index) => {
              const groupName = [
                group.department,
                group.program,
                group.semester ? `Semester ${group.semester}` : '',
                group.section ? `Section ${group.section}` : '',
                group.batch ? `Batch ${group.batch}` : '',
              ]
                .filter(Boolean)
                .join(' · ');

              return (
                <div
                  key={`${group.department}-${group.program}-${group.semester}-${group.section}-${group.batch}-${index}`}
                  className="rounded-xl border border-slate-200 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-800">
                        {groupName || `Group ${index + 1}`}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Academic group
                      </p>
                    </div>

                    <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700">
                      {getGroupStudentCount(group)} students
                    </span>
                  </div>

                  {Array.isArray(group.students) && (
                    <div className="mt-3 border-t pt-3">
                      <p className="text-xs font-medium text-slate-500">
                        Students in this group
                      </p>

                      <div className="mt-2 space-y-1">
                        {group.students.map((student, studentIndex) => (
                          <p
                            key={student.id ?? student.student_id ?? studentIndex}
                            className="text-sm text-slate-600"
                          >
                            {getStudentName(student)}
                            {student.roll_no
                              ? ` (${student.roll_no})`
                              : ''}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Panel>
    </div>
  );
}
