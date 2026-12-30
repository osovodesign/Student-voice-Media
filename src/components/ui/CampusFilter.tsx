import { INITIAL_CAMPUSES } from '@/src/app/config/constants';
import type { Campus, CampusFilterValue } from '@/src/types/domain';

interface CampusFilterProps {
  value: CampusFilterValue;
  onChange: (value: CampusFilterValue) => void;
  campuses?: Campus[];
  label?: string;
  className?: string;
}

export function CampusFilter({
  value,
  onChange,
  campuses = INITIAL_CAMPUSES,
  label = 'Filter stories by campus',
  className = '',
}: CampusFilterProps) {
  const options: { id: CampusFilterValue; name: string }[] = [
    { id: 'all', name: 'All Campuses' },
    ...campuses.filter((c) => c.status === 'active').map((c) => ({ id: c.id, name: c.name })),
  ];

  return (
    <div
      role="group"
      aria-label={label}
      className={`inline-flex flex-wrap items-center gap-1 rounded-[8px] bg-[#E8E1D6] p-1 ${className}`}
    >
      {options.map((option) => {
        const isActive = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(option.id)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-[5px] text-[0.875rem] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
              isActive
                ? 'bg-[#702B3A] text-white'
                : 'text-[#242323] hover:bg-white/60'
            }`}
          >
            {option.name}
          </button>
        );
      })}
    </div>
  );
}
