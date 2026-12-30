import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  INITIAL_CAMPUSES,
  INITIAL_CATEGORIES,
  INITIAL_UNIVERSITY,
} from '@/src/app/config/constants';
import { db } from '@/src/services/firebase/config';
import { handleFirestoreError, OperationType } from '@/src/services/firebase/errors';
import type { Campus, Category, RecordStatus, University } from '@/src/types/domain';

export interface TaxonomyBundle {
  universities: University[];
  campuses: Campus[];
  categories: Category[];
  isSeededInFirestore: boolean;
}

export async function fetchPublicTaxonomy(): Promise<TaxonomyBundle> {
  try {
    const [univSnap, campusSnap, catSnap, bootstrapSnap] = await Promise.all([
      getDocs(query(collection(db, 'universities'), where('status', '==', 'active'), limit(25))),
      getDocs(query(collection(db, 'campuses'), where('status', '==', 'active'), limit(50))),
      getDocs(query(collection(db, 'categories'), where('status', '==', 'active'), limit(50))),
      getDoc(doc(db, 'appConfig', 'bootstrapStatus')),
    ]);

    const universities: University[] = univSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name ?? ''),
        shortName: data.shortName ? String(data.shortName) : undefined,
        slug: String(data.slug ?? d.id),
        description: data.description ? String(data.description) : undefined,
        status: (data.status as RecordStatus) ?? 'active',
      };
    });

    const campuses: Campus[] = campusSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        universityId: String(data.universityId ?? ''),
        name: String(data.name ?? ''),
        slug: String(data.slug ?? d.id),
        locationLabel: data.locationLabel ? String(data.locationLabel) : undefined,
        description: data.description ? String(data.description) : undefined,
        status: (data.status as RecordStatus) ?? 'active',
      };
    });

    const categories: Category[] = catSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name ?? ''),
          shortLabel: String(data.shortLabel ?? data.name ?? ''),
          slug: String(data.slug ?? d.id),
          description: String(data.description ?? ''),
          sortOrder: Number(data.sortOrder ?? 0),
          status: (data.status as RecordStatus) ?? 'active',
        };
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const isSeededInFirestore =
      bootstrapSnap.exists() &&
      Boolean(bootstrapSnap.data()?.seeded) &&
      universities.length > 0 &&
      campuses.length > 0 &&
      categories.length > 0;

    return {
      universities: universities.length > 0 ? universities : [INITIAL_UNIVERSITY],
      campuses: campuses.length > 0 ? campuses : INITIAL_CAMPUSES,
      categories: categories.length > 0 ? categories : INITIAL_CATEGORIES,
      isSeededInFirestore,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'universities/campuses/categories');
  }
}

export async function fetchAllTaxonomyForAdmin(): Promise<TaxonomyBundle> {
  try {
    const [univSnap, campusSnap, catSnap, bootstrapSnap] = await Promise.all([
      getDocs(query(collection(db, 'universities'), limit(25))),
      getDocs(query(collection(db, 'campuses'), limit(50))),
      getDocs(query(collection(db, 'categories'), limit(50))),
      getDoc(doc(db, 'appConfig', 'bootstrapStatus')),
    ]);

    const universities: University[] = univSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name ?? ''),
        shortName: data.shortName ? String(data.shortName) : undefined,
        slug: String(data.slug ?? d.id),
        description: data.description ? String(data.description) : undefined,
        status: (data.status as RecordStatus) ?? 'active',
      };
    });

    const campuses: Campus[] = campusSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        universityId: String(data.universityId ?? ''),
        name: String(data.name ?? ''),
        slug: String(data.slug ?? d.id),
        locationLabel: data.locationLabel ? String(data.locationLabel) : undefined,
        description: data.description ? String(data.description) : undefined,
        status: (data.status as RecordStatus) ?? 'active',
      };
    });

    const categories: Category[] = catSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name ?? ''),
          shortLabel: String(data.shortLabel ?? data.name ?? ''),
          slug: String(data.slug ?? d.id),
          description: String(data.description ?? ''),
          sortOrder: Number(data.sortOrder ?? 0),
          status: (data.status as RecordStatus) ?? 'active',
        };
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const isSeededInFirestore = Boolean(bootstrapSnap.exists() && bootstrapSnap.data()?.seeded);

    return { universities, campuses, categories, isSeededInFirestore };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin/taxonomy');
  }
}

export async function seedInitialInstitutionData(actorUid: string): Promise<{ alreadySeeded: boolean }> {
  const bootstrapRef = doc(db, 'appConfig', 'bootstrapStatus');

  try {
    const existingSentinel = await getDoc(bootstrapRef);
    if (existingSentinel.exists() && existingSentinel.data()?.seeded === true) {
      return { alreadySeeded: true };
    }

    const batch = writeBatch(db);
    const now = serverTimestamp();

    // 1. Southern Delta University
    batch.set(doc(db, 'universities', INITIAL_UNIVERSITY.id), {
      name: INITIAL_UNIVERSITY.name,
      shortName: INITIAL_UNIVERSITY.shortName ?? 'SDU',
      slug: INITIAL_UNIVERSITY.slug,
      description: INITIAL_UNIVERSITY.description ?? '',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    });

    // 2. Ozoro and Orerokpe campuses
    for (const campus of INITIAL_CAMPUSES) {
      batch.set(doc(db, 'campuses', campus.id), {
        universityId: campus.universityId,
        name: campus.name,
        slug: campus.slug,
        locationLabel: campus.locationLabel ?? '',
        description: campus.description ?? '',
        status: 'active',
        createdAt: now,
        updatedAt: now,
      });
    }

    // 3. Six initial editorial categories
    for (const category of INITIAL_CATEGORIES) {
      batch.set(doc(db, 'categories', category.id), {
        name: category.name,
        shortLabel: category.shortLabel,
        slug: category.slug,
        description: category.description,
        sortOrder: category.sortOrder,
        status: 'active',
        createdAt: now,
        updatedAt: now,
      });
    }

    // 4. Sentinel config record
    batch.set(bootstrapRef, {
      key: 'bootstrapStatus',
      seeded: true,
      defaultUniversityId: INITIAL_UNIVERSITY.id,
      updatedBy: actorUid,
      updatedAt: now,
    });

    // 5. Append-only audit log
    const auditRef = doc(collection(db, 'editorialAuditLogs'));
    batch.set(auditRef, {
      actorUid,
      actorRoleSnapshot: 'admin',
      universityId: INITIAL_UNIVERSITY.id,
      action: 'seed_initial_institution_data',
      targetType: 'university',
      targetId: INITIAL_UNIVERSITY.id,
      reason: 'Seeded SDU university, Ozoro & Orerokpe campuses, and 6 initial categories.',
      createdAt: now,
    });

    await batch.commit();
    return { alreadySeeded: false };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'appConfig/bootstrapStatus');
  }
}

export async function toggleCampusStatus(
  actorUid: string,
  campusId: string,
  nextStatus: RecordStatus,
): Promise<void> {
  const campusPath = `campuses/${campusId}`;
  try {
    await updateDoc(doc(db, 'campuses', campusId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
    const auditRef = doc(collection(db, 'editorialAuditLogs'));
    await setDoc(auditRef, {
      actorUid,
      actorRoleSnapshot: 'admin',
      universityId: INITIAL_UNIVERSITY.id,
      action: nextStatus === 'active' ? 'activate_campus' : 'deactivate_campus',
      targetType: 'campus',
      targetId: campusId,
      reason: `Changed campus status to ${nextStatus}`,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, campusPath);
  }
}

export async function toggleCategoryStatus(
  actorUid: string,
  categoryId: string,
  nextStatus: RecordStatus,
): Promise<void> {
  const categoryPath = `categories/${categoryId}`;
  try {
    await updateDoc(doc(db, 'categories', categoryId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
    const auditRef = doc(collection(db, 'editorialAuditLogs'));
    await setDoc(auditRef, {
      actorUid,
      actorRoleSnapshot: 'admin',
      universityId: INITIAL_UNIVERSITY.id,
      action: nextStatus === 'active' ? 'activate_category' : 'deactivate_category',
      targetType: 'category',
      targetId: categoryId,
      reason: `Changed category status to ${nextStatus}`,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, categoryPath);
  }
}
