import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Search } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import TableSkeleton from '@/components/common/TableSkeleton';
import EmptyState from '@/components/common/EmptyState';

/**
 * Reusable table with search, filters, sorting and pagination.
 * `searchFields` accepts field names or accessor functions.
 */
export default function DataTable({
  columns = [],
  rows = [],
  loading = false,
  getRowKey = (row, index) => row?.id ?? `${index}`,
  searchPlaceholder = 'Search…',
  searchFields = [],
  filters = [],
  pageSize = 10,
  emptyTitle = 'No records yet',
  emptyDescription,
  emptyIcon,
  toolbar,
  onRowClick,
  rowClassName,
}) {
  const [term, setTerm] = useState('');
  const [filterValues, setFilterValues] = useState({});
  const [sort, setSort] = useState({ key: null, dir: 'asc' });
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const needle = term.trim().toLowerCase();
    let output = Array.isArray(rows) ? rows : [];

    if (needle && searchFields.length) {
      output = output.filter((row) =>
        searchFields.some((field) => {
          const value = typeof field === 'function' ? field(row) : row?.[field];
          return String(value ?? '').toLowerCase().includes(needle);
        }),
      );
    }

    filters.forEach((filter) => {
      const active = filterValues[filter.key];
      if (!active || active === 'all') return;
      output = output.filter((row) => {
        const value = filter.accessor ? filter.accessor(row) : row?.[filter.key];
        return String(value ?? '') === active;
      });
    });

    if (sort.key) {
      const column = columns.find((item) => item.key === sort.key);
      const read = column?.sortValue || ((row) => row?.[sort.key]);
      output = [...output].sort((a, b) => {
        const left = read(a);
        const right = read(b);
        const compare =
          typeof left === 'number' && typeof right === 'number'
            ? left - right
            : String(left ?? '').localeCompare(String(right ?? ''), undefined, { numeric: true });
        return sort.dir === 'asc' ? compare : -compare;
      });
    }

    return output;
  }, [rows, term, searchFields, filters, filterValues, sort, columns]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(
    () => filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [filtered, currentPage, pageSize],
  );

  const toggleSort = (key) => {
    setSort((prev) => (prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));
  };

  const hasFiltersActive = !!term.trim() || Object.values(filterValues).some((value) => value && value !== 'all');
  const hasToolbar = searchFields.length > 0 || filters.length > 0 || !!toolbar;

  return (
    <div className="space-y-4">
      {hasToolbar && (
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            {searchFields.length > 0 && (
              <div className="relative w-full sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <Input
                  value={term}
                  onChange={(event) => {
                    setTerm(event.target.value);
                    setPage(1);
                  }}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="h-10 border-slate-200 bg-white pl-9"
                />
              </div>
            )}
            {filters.map((filter) => (
              <Select
                key={filter.key}
                value={filterValues[filter.key] ?? 'all'}
                onValueChange={(value) => {
                  setFilterValues((prev) => ({ ...prev, [filter.key]: value }));
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-10 w-full border-slate-200 bg-white sm:w-[196px]" aria-label={filter.label}>
                  <SelectValue placeholder={filter.label} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{filter.label}: All</SelectItem>
                  {(filter.options || []).map((option) => (
                    <SelectItem key={String(option.value)} value={String(option.value)}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ))}
          </div>
          {toolbar && <div className="flex flex-wrap items-center gap-2">{toolbar}</div>}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        {loading ? (
          <TableSkeleton columns={columns.length || 5} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={emptyIcon}
            title={hasFiltersActive ? 'No records match these filters' : emptyTitle}
            description={
              hasFiltersActive
                ? 'Try a different search term, or clear the filters to see everything again.'
                : emptyDescription
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table className="min-w-[720px]">
                <TableHeader>
                  <TableRow className="border-b border-slate-200 bg-slate-50/80 hover:bg-slate-50/80">
                    {columns.map((column) => (
                      <TableHead
                        key={column.key}
                        className={cn(
                          'h-11 whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-slate-500',
                          column.align === 'right' && 'text-right',
                          column.className,
                        )}
                      >
                        {column.sortable ? (
                          <button
                            type="button"
                            onClick={() => toggleSort(column.key)}
                            className="inline-flex items-center gap-1 rounded transition-colors hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                          >
                            {column.header}
                            {sort.key === column.key ? (
                              sort.dir === 'asc' ? (
                                <ChevronUp className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                              )
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5 opacity-30" />
                            )}
                          </button>
                        ) : (
                          column.header
                        )}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paged.map((row, index) => (
                    <TableRow
                      key={getRowKey(row, index)}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      className={cn(
                        'border-b border-slate-100 transition-colors last:border-0 hover:bg-indigo-50/40',
                        onRowClick && 'cursor-pointer',
                        rowClassName?.(row),
                      )}
                    >
                      {columns.map((column) => (
                        <TableCell
                          key={column.key}
                          className={cn('py-3.5 align-middle text-sm text-slate-700', column.align === 'right' && 'text-right', column.cellClassName)}
                        >
                          {column.render ? column.render(row) : String(row?.[column.key] ?? '—')}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">
                Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filtered.length)} of {filtered.length}
              </p>
              <div className="flex items-center gap-1.5">
                <Button variant="outline" size="sm" onClick={() => setPage(Math.max(1, currentPage - 1))} disabled={currentPage === 1} className="border-slate-200">
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <span className="px-1 text-xs font-medium text-slate-600">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className="border-slate-200"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}