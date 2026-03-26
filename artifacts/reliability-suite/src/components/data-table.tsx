import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, ArrowUpDown, ArrowUp, ArrowDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ColDef<T> {
  key: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  sortValue?: (row: T) => string | number;
  className?: string;
  headerClassName?: string;
}

export interface FilterTab {
  label: string;
  value: string;
}

export interface DataTableProps<T> {
  columns: ColDef<T>[];
  data: T[];
  rowKey: (row: T) => string | number;
  isLoading?: boolean;
  searchPlaceholder?: string;
  searchFn?: (row: T, query: string) => boolean;
  filterTabs?: FilterTab[];
  filterFn?: (row: T, activeFilter: string) => boolean;
  onRowClick?: (row: T) => void;
  rowActions?: (row: T) => React.ReactNode;
  emptyMessage?: string;
  className?: string;
}

const SKELETON_ROWS = 5;

export function DataTable<T>({
  columns,
  data,
  rowKey,
  isLoading,
  searchPlaceholder = "Search...",
  searchFn,
  filterTabs,
  filterFn,
  onRowClick,
  rowActions,
  emptyMessage = "No records found.",
  className,
}: DataTableProps<T>) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [activeFilter, setActiveFilter] = useState<string>(filterTabs?.[0]?.value ?? "all");

  const visible = useMemo(() => {
    let rows = data ?? [];

    if (query.trim() && searchFn) {
      rows = rows.filter(r => searchFn(r, query.trim()));
    }

    if (filterTabs && filterFn && activeFilter && activeFilter !== "all") {
      rows = rows.filter(r => filterFn(r, activeFilter));
    }

    if (sortKey) {
      const col = columns.find(c => c.key === sortKey);
      if (col?.sortValue) {
        rows = [...rows].sort((a, b) => {
          const av = col.sortValue!(a);
          const bv = col.sortValue!(b);
          const cmp = typeof av === "string" && typeof bv === "string"
            ? av.localeCompare(bv)
            : (av as number) - (bv as number);
          return sortDir === "asc" ? cmp : -cmp;
        });
      }
    }

    return rows;
  }, [data, query, sortKey, sortDir, activeFilter, filterTabs, filterFn, searchFn, columns]);

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir(d => d === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const hasSearch = Boolean(searchFn);
  const hasTabs = Boolean(filterTabs?.length);
  const showToolbar = hasSearch || hasTabs;

  const colCount = columns.length + (rowActions ? 1 : 0) + (onRowClick ? 0 : 0);

  return (
    <div className={cn("space-y-3", className)}>
      {showToolbar && (
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          {hasSearch && (
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="pl-9 h-9 text-sm bg-background"
              />
            </div>
          )}
          {hasTabs && (
            <div className="flex items-center gap-1 p-1 bg-secondary/60 rounded-lg flex-wrap shrink-0">
              {filterTabs!.map(tab => (
                <button
                  key={tab.value}
                  onClick={() => setActiveFilter(tab.value)}
                  className={cn(
                    "px-3 py-1 rounded-md text-xs font-mono font-medium transition-all duration-150",
                    activeFilter === tab.value
                      ? "bg-background text-foreground shadow-sm border border-border/50"
                      : "text-muted-foreground hover:text-foreground hover:bg-background/50"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <Card className="border-border/50 shadow-sm overflow-hidden">
        {!isLoading && (
          <div className="px-4 py-2 border-b border-border/40 bg-secondary/20 flex items-center justify-between">
            <span className="text-xs font-mono text-muted-foreground">
              {visible.length} {visible.length === 1 ? "record" : "records"}
              {query && ` matching "${query}"`}
            </span>
            {sortKey && (
              <button
                onClick={() => { setSortKey(null); setSortDir("asc"); }}
                className="text-xs font-mono text-muted-foreground hover:text-foreground transition-colors"
              >
                Clear sort
              </button>
            )}
          </div>
        )}
        <Table>
          <TableHeader className="bg-secondary/30">
            <TableRow className="hover:bg-transparent border-border/40">
              {columns.map(col => (
                <TableHead
                  key={col.key}
                  className={cn(
                    "text-xs font-mono uppercase tracking-wider text-muted-foreground font-semibold py-3",
                    col.sortValue && "cursor-pointer select-none hover:text-foreground transition-colors",
                    col.headerClassName
                  )}
                  onClick={() => col.sortValue && toggleSort(col.key)}
                >
                  <div className="flex items-center gap-1.5">
                    {col.header}
                    {col.sortValue && (
                      <span className="text-muted-foreground/50">
                        {sortKey === col.key
                          ? sortDir === "asc"
                            ? <ArrowUp className="w-3 h-3 text-primary" />
                            : <ArrowDown className="w-3 h-3 text-primary" />
                          : <ArrowUpDown className="w-3 h-3" />}
                      </span>
                    )}
                  </div>
                </TableHead>
              ))}
              {(rowActions || onRowClick) && <TableHead className="w-10" />}
            </TableRow>
          </TableHeader>

          <TableBody>
            {isLoading ? (
              Array.from({ length: SKELETON_ROWS }).map((_, i) => (
                <TableRow key={i} className="border-border/30">
                  {Array.from({ length: colCount }).map((_, j) => (
                    <TableCell key={j}>
                      <div className="h-4 bg-secondary/60 rounded animate-pulse" style={{ width: `${60 + Math.random() * 30}%` }} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : visible.length === 0 ? (
              <TableRow>
                <TableCell colSpan={colCount} className="text-center py-16 text-muted-foreground font-mono text-sm">
                  <div className="flex flex-col items-center gap-2">
                    <Search className="w-8 h-8 text-muted-foreground/30" />
                    <span>{query ? `No results for "${query}"` : emptyMessage}</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              visible.map(row => (
                <TableRow
                  key={rowKey(row)}
                  className={cn(
                    "border-border/30 transition-colors group",
                    onRowClick && "cursor-pointer hover:bg-secondary/30"
                  )}
                  onClick={() => onRowClick?.(row)}
                >
                  {columns.map(col => (
                    <TableCell key={col.key} className={col.className}>
                      {col.cell(row)}
                    </TableCell>
                  ))}
                  {(rowActions || onRowClick) && (
                    <TableCell className="w-10 text-right" onClick={e => rowActions && e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        {rowActions?.(row)}
                        {onRowClick && (
                          <ChevronRight className="w-4 h-4 text-muted-foreground/30 group-hover:text-primary/60 transition-colors" />
                        )}
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
