/**
 * Visibly-labelled demo data.
 *
 * It is used ONLY when the FastAPI backend cannot be reached from the current
 * environment, so the interface can be previewed. Every screen that renders
 * this data shows a "Demo data" badge, and nothing here is ever written back
 * to your database.
 */

export const DEMO_STUDENTS = [
  { id: 'stu-01', enrollment_number: '2022CSE001', roll_number: '22CSE001', name: 'Aarav Sharma', department: 'Computer Science', program: 'B.Tech', semester: 5, section: 'A', batch: '2022-2026', group_name: 'CSE · Semester 5 · Section A' },
  { id: 'stu-02', enrollment_number: '2022CSE002', roll_number: '22CSE002', name: 'Diya Verma', department: 'Computer Science', program: 'B.Tech', semester: 5, section: 'A', batch: '2022-2026', group_name: 'CSE · Semester 5 · Section A' },
  { id: 'stu-03', enrollment_number: '2022CSE003', roll_number: '22CSE003', name: 'Rohan Iyer', department: 'Computer Science', program: 'B.Tech', semester: 5, section: 'A', batch: '2022-2026', group_name: 'CSE · Semester 5 · Section A' },
  { id: 'stu-04', enrollment_number: '2022CSE004', roll_number: '22CSE004', name: 'Ananya Nair', department: 'Computer Science', program: 'B.Tech', semester: 5, section: 'B', batch: '2022-2026', group_name: 'CSE · Semester 5 · Section B' },
  { id: 'stu-05', enrollment_number: '2022ECE001', roll_number: '22ECE001', name: 'Kabir Malhotra', department: 'Electronics', program: 'B.Tech', semester: 5, section: 'A', batch: '2022-2026', group_name: 'ECE · Semester 5 · Section A' },
  { id: 'stu-06', enrollment_number: '2022ECE002', roll_number: '22ECE002', name: 'Meera Krishnan', department: 'Electronics', program: 'B.Tech', semester: 5, section: 'A', batch: '2022-2026', group_name: 'ECE · Semester 5 · Section A' },
  { id: 'stu-07', enrollment_number: '2022ECE003', roll_number: '22ECE003', name: 'Aditya Rao', department: 'Electronics', program: 'B.Tech', semester: 5, section: 'B', batch: '2022-2026', group_name: 'ECE · Semester 5 · Section B' },
  { id: 'stu-08', enrollment_number: '2022MEC001', roll_number: '22MEC001', name: 'Ishaan Gupta', department: 'Mechanical', program: 'B.Tech', semester: 5, section: 'A', batch: '2022-2026', group_name: 'MECH · Semester 5 · Section A' },
  { id: 'stu-09', enrollment_number: '2022MEC002', roll_number: '22MEC002', name: 'Saanvi Joshi', department: 'Mechanical', program: 'B.Tech', semester: 5, section: 'A', batch: '2022-2026', group_name: 'MECH · Semester 5 · Section A' },
  { id: 'stu-10', enrollment_number: '2022CIV001', roll_number: '22CIV001', name: 'Vivaan Desai', department: 'Civil', program: 'B.Tech', semester: 5, section: 'A', batch: '2022-2026', group_name: 'CIVIL · Semester 5 · Section A' },
  { id: 'stu-11', enrollment_number: '2022CIV002', roll_number: '22CIV002', name: 'Aarohi Menon', department: 'Civil', program: 'B.Tech', semester: 5, section: 'A', batch: '2022-2026', group_name: 'CIVIL · Semester 5 · Section A' },
  { id: 'stu-12', enrollment_number: '2023CSE001', roll_number: '23CSE001', name: 'Neel Bansal', department: 'Computer Science', program: 'B.Tech', semester: 3, section: 'B', batch: '2023-2027', group_name: 'CSE · Semester 3 · Section B' },
  { id: 'stu-13', enrollment_number: '2023CSE002', roll_number: '23CSE002', name: 'Tara Bhatt', department: 'Computer Science', program: 'B.Tech', semester: 3, section: 'B', batch: '2023-2027', group_name: 'CSE · Semester 3 · Section B' },
  { id: 'stu-14', enrollment_number: '2022CSE005', roll_number: '22CSE005', name: 'Riya Sengupta', department: 'Computer Science', program: 'B.Tech', semester: 5, section: 'B', batch: '2022-2026', group_name: 'CSE · Semester 5 · Section B' },
];

export const DEMO_EXAMS = [
  { id: 'exam-ds-01', name: 'Data Structures — End Semester', subject: 'Data Structures', exam_date: '2026-10-21', shift: 'Morning', start_time: '09:30', end_time: '12:30', status: 'scheduled', total_students: 68 },
  { id: 'exam-dbms-01', name: 'Database Management Systems — End Semester', subject: 'Database Management Systems', exam_date: '2026-10-23', shift: 'Afternoon', start_time: '13:30', end_time: '16:30', status: 'scheduled', total_students: 54 },
  { id: 'exam-os-01', name: 'Operating Systems — End Semester', subject: 'Operating Systems', exam_date: '2026-10-27', shift: 'Morning', start_time: '09:30', end_time: '12:30', status: 'scheduled', total_students: 62 },
  { id: 'exam-cn-01', name: 'Computer Networks — End Semester', subject: 'Computer Networks', exam_date: '2026-11-03', shift: 'Afternoon', start_time: '13:30', end_time: '16:30', status: 'scheduled', total_students: 47 },
  { id: 'exam-maths-01', name: 'Engineering Mathematics III — Mid Semester', subject: 'Engineering Mathematics III', exam_date: '2026-10-12', shift: 'Morning', start_time: '09:30', end_time: '11:30', status: 'completed', total_students: 71 },
];

export const DEMO_ROOMS = [
  { id: 'room-a101', building: 'Academic Block A', room_number: 'A-101', floor: 1, rows: 4, benches_per_row: 3, seats_per_bench: 3, capacity: 36 },
  { id: 'room-a102', building: 'Academic Block A', room_number: 'A-102', floor: 1, rows: 4, benches_per_row: 3, seats_per_bench: 3, capacity: 36 },
  { id: 'room-b201', building: 'Academic Block B', room_number: 'B-201', floor: 2, rows: 5, benches_per_row: 2, seats_per_bench: 3, capacity: 30 },
  { id: 'room-b202', building: 'Academic Block B', room_number: 'B-202', floor: 2, rows: 4, benches_per_row: 2, seats_per_bench: 3, capacity: 24 },
  { id: 'room-c301', building: 'Examination Hall C', room_number: 'C-301', floor: 3, rows: 4, benches_per_row: 4, seats_per_bench: 3, capacity: 48 },
];

export const DEMO_EXAM_GROUPS = [
  { id: 'grp-01', name: 'CSE · Semester 5 · Section A', department: 'Computer Science', program: 'B.Tech', semester: 5, section: 'A', batch: '2022-2026', student_count: 36 },
  { id: 'grp-02', name: 'CSE · Semester 5 · Section B', department: 'Computer Science', program: 'B.Tech', semester: 5, section: 'B', batch: '2022-2026', student_count: 32 },
  { id: 'grp-03', name: 'ECE · Semester 5 · Section A', department: 'Electronics', program: 'B.Tech', semester: 5, section: 'A', batch: '2022-2026', student_count: 28 },
  { id: 'grp-04', name: 'MECH · Semester 5 · Section A', department: 'Mechanical', program: 'B.Tech', semester: 5, section: 'A', batch: '2022-2026', student_count: 24 },
  { id: 'grp-05', name: 'CIVIL · Semester 5 · Section A', department: 'Civil', program: 'B.Tech', semester: 5, section: 'A', batch: '2022-2026', student_count: 22 },
];

const DEMO_ALLOCATION_LIMIT = 24;

function roomSeats(room) {
  const seats = [];
  for (let row = 1; row <= room.rows; row += 1) {
    for (let bench = 1; bench <= room.benches_per_row; bench += 1) {
      for (let seat = 1; seat <= room.seats_per_bench; seat += 1) {
        seats.push({ row, bench, seat });
      }
    }
  }
  return seats;
}

export function demoAllocations(examId) {
  const rooms = DEMO_ROOMS.slice(0, 3);
  const allocations = [];
  rooms.forEach((room) => {
    roomSeats(room).forEach((position) => {
      if (allocations.length >= DEMO_ALLOCATION_LIMIT) return;
      const student = DEMO_STUDENTS[allocations.length % DEMO_STUDENTS.length];
      allocations.push({
        id: `${examId}-alloc-${allocations.length + 1}`,
        exam_id: examId,
        student_id: student.id,
        student_name: student.name,
        enrollment_number: student.enrollment_number,
        roll_number: student.roll_number,
        department: student.department,
        building: room.building,
        room_id: room.id,
        room_number: room.room_number,
        row_number: position.row,
        bench_number: position.bench,
        seat_number: position.seat,
      });
    });
  });
  return allocations;
}

export function demoAvailableSeats(roomId, examId) {
  const room = DEMO_ROOMS.find((item) => String(item.id) === String(roomId)) || DEMO_ROOMS[0];
  const taken = new Set(
    demoAllocations(examId)
      .filter((item) => String(item.room_id) === String(room.id))
      .map((item) => `${item.row_number}-${item.bench_number}-${item.seat_number}`),
  );
  return roomSeats(room)
    .filter((position) => !taken.has(`${position.row}-${position.bench}-${position.seat}`))
    .map((position) => ({
      row_number: position.row,
      bench_number: position.bench,
      seat_number: position.seat,
      status: 'available',
    }));
}

export function demoSeatLookup(examId, enrollmentNumber) {
  const clean = String(enrollmentNumber || '').trim().toUpperCase();
  if (!clean) return null;
  const allocations = demoAllocations(examId);
  if (!allocations.length) return null;
  let hash = 7;
  for (let i = 0; i < clean.length; i += 1) hash = (hash * 31 + clean.charCodeAt(i)) % 1000003;
  const allocation = allocations[hash % allocations.length];
  const student = DEMO_STUDENTS.find((item) => item.enrollment_number.toUpperCase() === clean);
  const exam = DEMO_EXAMS.find((item) => String(item.id) === String(examId)) || DEMO_EXAMS[0];
  return {
    ...allocation,
    student_name: student ? student.name : 'Demo candidate',
    roll_number: student ? student.roll_number : '',
    enrollment_number: clean,
    exam_id: exam.id,
    exam_name: exam.name,
    subject: exam.subject,
    exam_date: exam.exam_date,
    shift: exam.shift,
    start_time: exam.start_time,
    end_time: exam.end_time,
    exam,
  };
}

export function demoPreview(examId) {
  const allocations = demoAllocations(examId);
  const rooms = DEMO_ROOMS.map((room) => {
    const allocated = allocations.filter((item) => String(item.room_id) === String(room.id)).length;
    return {
      room_id: room.id,
      building: room.building,
      room_number: room.room_number,
      capacity: room.capacity,
      allocated_seats: allocated,
      available_seats: Math.max(0, room.capacity - allocated),
    };
  });
  const totalCapacity = rooms.reduce((sum, room) => sum + room.capacity, 0);
  const allocatedSeats = rooms.reduce((sum, room) => sum + room.allocated_seats, 0);
  return {
    exam_id: examId,
    total_students: 68,
    total_capacity: totalCapacity,
    allocated_seats: allocatedSeats,
    available_seats: totalCapacity - allocatedSeats,
    rooms,
  };
}

export function demoGroupedStudents(examId) {
  const allocations = demoAllocations(examId);
  const groups = new Map();
  allocations.forEach((allocation) => {
    const key = `${allocation.department} · ${allocation.room_number}`;
    if (!groups.has(key)) {
      groups.set(key, { group: key, department: allocation.department, room_number: allocation.room_number, students: [] });
    }
    groups.get(key).students.push(allocation);
  });
  return Array.from(groups.values());
}

export function demoValidation(examId) {
  const allocations = demoAllocations(examId);
  return {
    exam_id: examId,
    total_students: 68,
    allocated: allocations.length,
    unallocated: 68 - allocations.length,
    duplicate_count: 0,
    conflict_count: 1,
    duplicates: [],
    conflicts: [
      {
        enrollment_number: '2022MEC001',
        student_name: 'Ishaan Gupta',
        message: 'Allocated to two rooms in the same shift',
        rooms: ['B-201', 'B-202'],
      },
    ],
  };
}