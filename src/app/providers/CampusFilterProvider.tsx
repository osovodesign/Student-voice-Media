import { createContext, useContext, useState, type ReactNode } from 'react';
import { useTaxonomy } from '@/src/app/providers/TaxonomyProvider';
import type { Campus, CampusFilterValue } from '@/src/types/domain';

interface CampusFilterContextValue {
  selectedCampus: CampusFilterValue;
  setSelectedCampus: (value: CampusFilterValue) => void;
  campuses: Campus[];
  activeCampusLabel: string;
}

const CampusFilterContext = createContext<CampusFilterContextValue | undefined>(undefined);

export function CampusFilterProvider({ children }: { children: ReactNode }) {
  const { campuses } = useTaxonomy();
  const [selectedCampus, setSelectedCampus] = useState<CampusFilterValue>('all');

  const activeCampusLabel =
    selectedCampus === 'all'
      ? 'All Campuses'
      : campuses.find((c) => c.id === selectedCampus)?.name ?? 'All Campuses';

  return (
    <CampusFilterContext.Provider
      value={{
        selectedCampus,
        setSelectedCampus,
        campuses,
        activeCampusLabel,
      }}
    >
      {children}
    </CampusFilterContext.Provider>
  );
}

export function useCampusFilter(): CampusFilterContextValue {
  const context = useContext(CampusFilterContext);
  if (!context) {
    throw new Error('useCampusFilter must be used within a CampusFilterProvider');
  }
  return context;
}
