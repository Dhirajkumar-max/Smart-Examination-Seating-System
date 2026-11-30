/**
 * Small readers that keep the UI resilient while a backend response shape is
 * still being confirmed. They never invent data: if a field is absent the UI
 * shows an empty state, not a fabricated value.
 */

const LIST_KEYS = [
  'items', 'data', 'results', 'records', 'rows', 'list',
  'students', 'exams', 'rooms', 'allocations', 'groups', 'exam_groups',
  'benches', 'seats', 'duplicates', 'conflicts', 'unallocated', 'available_seats',
];

export function asList(data) {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== 'object') return [];
  for (const key of LIST_KEYS) {
    if (Array.isArray(data[key])) return data[key];
  }
  return [];
}

/** Unwraps a single record from common envelope shapes. */
export function asRecord(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const inner = data.data ?? data.result ?? data.payload;
  if (inner && typeof inner === 'object' && !Array.isArray(inner)) return inner;
  return data;
}

export function pick(source, keys, fallback = '') {
  if (!source || typeof source !== 'object') return fallback;
  for (const key of keys) {
    const value = source[key];
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return fallback;
}

/** Like pick, but keeps meaningful falsy values such as 0 and false. */
export function pickValue(source, keys, fallback = null) {
  if (!source || typeof source !== 'object') return fallback;
  for (const key of keys) {
    const value = source[key];
    if (value !== undefined && value !== null) return value;
  }
  return fallback;
}

export function num(value, fallback = 0) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : fallback;
  const parsed = parseFloat(String(value ?? '').replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(parsed) ? parsed : fallback;
}

/** Counts a summary field that may be a number or an array of items. */
export function countValue(source, keys, fallback = 0) {
  const value = pickValue(source, keys, null);
  if (Array.isArray(value)) return value.length;
  if (value === null) return fallback;
  return num(value, fallback);
}

export function text(value) {
  return value === undefined || value === null ? '' : String(value);
}

export const SEAT_ROW_KEYS = ['row_number', 'row_no', 'row', 'row_index', 'rowNo'];
export const SEAT_BENCH_KEYS = ['bench_number', 'bench_no', 'bench', 'bench_index', 'benchNo'];
export const SEAT_NUMBER_KEYS = ['seat_number', 'seat_no', 'seat', 'seat_index', 'seat_position', 'seatNo'];

const OCCUPIED_WORDS = ['occupied', 'allocated', 'assigned', 'booked', 'reserved', 'used', 'filled'];
const FREE_WORDS = ['available', 'free', 'vacant', 'empty', 'open', 'unallocated', 'unassigned'];

export function isOccupied(entry) {
  if (!entry || typeof entry !== 'object') return false;
  const status = String(pick(entry, ['status', 'seat_status', 'allocation_status'], '')).toLowerCase();
  if (OCCUPIED_WORDS.includes(status)) return true;
  if (FREE_WORDS.includes(status)) return false;
  return pickValue(entry, ['is_occupied', 'occupied', 'is_allocated', 'allocated'], false) === true;
}

export function seatKey(row, bench, seat) {
  return `${row}-${bench}-${seat}`;
}

/** Normalises one seat object from any of the plausible backend shapes. */
export function normalizeSeat(entry, index = 0) {
  const row = num(pick(entry, SEAT_ROW_KEYS, null), 0);
  const bench = num(pick(entry, SEAT_BENCH_KEYS, null), 0);
  const seat = num(pick(entry, SEAT_NUMBER_KEYS, null), index + 1);
  const key = String(pick(entry, ['seat_key', 'seat_id', 'label'], seatKey(row, bench, seat)));
  return {
    raw: entry,
    key,
    id: pick(entry, ['id', 'seat_id', 'seat_key'], key),
    row,
    bench,
    seat,
    occupied: isOccupied(entry),
  };
}

export function normalizeSeats(list) {
  return asList(list).map((entry, index) => normalizeSeat(entry, index));
}

/** Largest row / bench / seat numbers found in a seat list. */
export function seatGeometry(seats) {
  let rows = 0;
  let benchesPerRow = 0;
  const perBench = {};
  seats.forEach((seat) => {
    rows = Math.max(rows, seat.row);
    benchesPerRow = Math.max(benchesPerRow, seat.bench);
    const key = `${seat.row}-${seat.bench}`;
    perBench[key] = (perBench[key] || 0) + 1;
  });
  const seatsPerBench = Object.values(perBench).reduce((max, count) => Math.max(max, count), 0);
  return { rows, benchesPerRow, seatsPerBench };
}