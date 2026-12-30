import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';

interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export function PaginationBar({
  currentPage,
  totalPages,
  onPageChange,
  className = '',
}: PaginationBarProps) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className={`flex items-center justify-between gap-4 border-t border-[#DED8CE] pt-6 ${className}`}
    >
      <Button
        variant="secondary"
        size="sm"
        disabled={currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
      >
        <span className="inline-flex items-center gap-1">
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Previous
        </span>
      </Button>

      <p className="text-[0.875rem] text-[#706C68] tabular-nums">
        Page <span className="font-medium text-[#242323]">{currentPage}</span> of{' '}
        <span className="font-medium text-[#242323]">{totalPages}</span>
      </p>

      <Button
        variant="secondary"
        size="sm"
        disabled={currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
      >
        <span className="inline-flex items-center gap-1">
          Next
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </Button>
    </nav>
  );
}
