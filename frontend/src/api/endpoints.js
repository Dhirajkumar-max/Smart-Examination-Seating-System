import { CONTRACT } from '@/api/config';
import { ApiError, absoluteUrl, request } from '@/api/client';

/**
 * Every call the frontend makes to the FastAPI backend.
 * UI components never build a URL themselves.
 */
export const api = {
  /* service ---------------------------------------------------------- */
  health: () => request('/'),
  testDb: () => request('/test-db'),

  /* students --------------------------------------------------------- */
  listStudents: (query) => request('/students', { query }),
  importStudents: (file) => {
    const formData = new FormData();
    formData.append(CONTRACT.importFileField, file);
    return request('/students/import', { method: 'POST', formData });
  },

  /* examinations ----------------------------------------------------- */
  listExams: (query) => request('/exams', { query }),
  createExam: (payload) => request('/exams', { method: 'POST', body: payload }),
  deleteExam: (examId) => request(`/exams/${examId}`, { method: 'DELETE' }),
  getExamStudents: (examId) => request(`/exams/${examId}/students`),
  getExamStudentsGrouped: (examId) => request(`/exams/${examId}/students/grouped`),


  /* exam candidate selection------------------------------------*/
  getExamCandidateStudents: (examId, query) =>
    request(`/exams/${examId}/candidate-students`, { query }),

  saveExamCandidates: (examId, studentIds) =>
    request(`/exams/${examId}/candidates`, {
      method: 'PUT',
      body: { student_ids: studentIds },
    }),

  getExamCandidates: (examId) =>
    request(`/exams/${examId}/candidates`),

  removeExamCandidate: (examId, studentId) =>
    request(`/exams/${examId}/candidates/${studentId}`, {
      method: 'DELETE',
    }),

  /* rooms, benches, seats -------------------------------------------- */
  listRooms: (query) => request('/rooms', { query }),
  createRoom: (payload) => request('/rooms', { method: 'POST', body: payload }),
  createBench: (payload) => request('/benches', { method: 'POST', body: payload }),
  generateBenches: (roomId, payload) =>
    request(`/rooms/${roomId}/generate-benches`, { method: 'POST', body: payload }),
  generateSeats: (roomId, payload) =>
    request(`/rooms/${roomId}/generate-seats`, { method: 'POST', body: payload }),
  getAvailableSeats: (roomId, examId) =>
    request(`/rooms/${roomId}/available-seats`, { query: { exam_id: examId } }),

  /* exam groups ------------------------------------------------------ */
  listExamGroups: (query) => request('/exam-groups', { query }),
  createExamGroup: (payload) => request('/exam-groups', { method: 'POST', body: payload }),
  deleteExamGroup: (examGroupId) => request(`/exam-groups/${examGroupId}`, { method: 'DELETE' }),

  /* allocation ------------------------------------------------------- */
  getAllocationPreview: (examId) => request(`/exams/${examId}/allocation/preview`),
  allocate: (examId, payload) => request(`/exams/${examId}/allocate`, { method: 'POST', body: payload }),
  getAllocations: (examId) => request(`/exams/${examId}/allocations`),
  validateAllocation: (examId) => request(`/exams/${examId}/allocation/validate`),

  /* public student lookup -------------------------------------------- */
  findStudentSeat: (examId, enrollmentNumber) =>
    request(`/exams/${examId}/student-seat`, { query: { [CONTRACT.enrollmentParam]: enrollmentNumber } }),

  /* backend-generated PDFs ------------------------------------------- */
  pdfUrl: (examId, roomId, kind) => absoluteUrl(`/exams/${examId}/rooms/${roomId}/pdf/${kind}`),

  /* optional authentication ------------------------------------------ */
  login: (email, password) => {
    if (!CONTRACT.authLoginPath) {
      throw new ApiError('Your backend does not expose an authentication endpoint yet.', {
        code: 'NOT_CONFIGURED',
      });
    }
    return request(CONTRACT.authLoginPath, { method: 'POST', body: { email, password } });
  },
};

/** Opens a backend-generated PDF (the file itself comes from FastAPI). */
export function openPdf(url) {
  const opened = window.open(url, '_blank', 'noopener,noreferrer');
  return !!opened;
}