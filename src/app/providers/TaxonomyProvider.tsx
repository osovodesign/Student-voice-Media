import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  INITIAL_CAMPUSES,
  INITIAL_CATEGORIES,
  INITIAL_UNIVERSITY,
} from '@/src/app/config/constants';
import { fetchPublicTaxonomy } from '@/src/services/repositories/taxonomyRepository';
import type { Campus, Category, University } from '@/src/types/domain';

interface TaxonomyContextValue {
  universities: University[];
  campuses: Campus[];
  categories: Category[];
  isSeededInFirestore: boolean;
  loading: boolean;
  refreshTaxonomy: () => Promise<void>;
}

const TaxonomyContext = createContext<TaxonomyContextValue | undefined>(undefined);

export function TaxonomyProvider({ children }: { children: ReactNode }) {
  const [universities, setUniversities] = useState<University[]>([INITIAL_UNIVERSITY]);
  const [campuses, setCampuses] = useState<Campus[]>(INITIAL_CAMPUSES);
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [isSeededInFirestore, setIsSeededInFirestore] = useState(false);
  const [loading, setLoading] = useState(true);

  const refreshTaxonomy = useCallback(async () => {
    setLoading(true);
    try {
      const bundle = await fetchPublicTaxonomy();
      setUniversities(bundle.universities);
      setCampuses(bundle.campuses);
      setCategories(bundle.categories);
      setIsSeededInFirestore(bundle.isSeededInFirestore);
    } catch (error) {
      console.error('Failed loading public taxonomy from Firestore:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshTaxonomy();
  }, [refreshTaxonomy]);

  return (
    <TaxonomyContext.Provider
      value={{
        universities,
        campuses,
        categories,
        isSeededInFirestore,
        loading,
        refreshTaxonomy,
      }}
    >
      {children}
    </TaxonomyContext.Provider>
  );
}

export function useTaxonomy(): TaxonomyContextValue {
  const ctx = useContext(TaxonomyContext);
  if (!ctx) {
    throw new Error('useTaxonomy must be used within a TaxonomyProvider');
  }
  return ctx;
}
