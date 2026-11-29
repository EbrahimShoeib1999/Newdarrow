import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface PaginationProps {
  page?: number;
  pageSize?: number;
  total?: number;
  onPageChange?: (page: number) => void;
  className?: string;
}

const DEFAULT_PAGE_SIZE = 10;

export function Pagination({
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
  total = 0,
  onPageChange,
  className,
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);

  if (total === 0) return null;

  const from = (currentPage - 1) * pageSize + 1;
  const to = Math.min(total, currentPage * pageSize);

  const pages: number[] = [];
  const startPage = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
  for (let p = startPage; p <= Math.min(totalPages, startPage + 4); p += 1) {
    pages.push(p);
  }

  return (
    <div className={cn("flex items-center justify-between gap-2 py-4", className)}>
      <p className="text-xs text-default-500">
        Showing <span className="font-semibold text-foreground">{from}</span>–
        <span className="font-semibold text-foreground">{to}</span> of{" "}
        <span className="font-semibold text-foreground">{total}</span>
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Previous page"
          disabled={currentPage <= 1}
          onClick={() => onPageChange?.(currentPage - 1)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-default-200 bg-background text-default-600 transition-colors hover:bg-default-100 disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            aria-current={p === currentPage ? "page" : undefined}
            onClick={() => onPageChange?.(p)}
            className={cn(
              "inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs font-medium transition-colors",
              p === currentPage
                ? "bg-primary text-primary-foreground"
                : "border border-default-200 bg-background text-default-600 hover:bg-default-100",
            )}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          aria-label="Next page"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange?.(currentPage + 1)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-default-200 bg-background text-default-600 transition-colors hover:bg-default-100 disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
