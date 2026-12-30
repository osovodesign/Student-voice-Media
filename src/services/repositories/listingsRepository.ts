import {
  Timestamp,
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
  writeBatch,
  type QueryConstraint,
} from 'firebase/firestore';
import { db } from '@/src/services/firebase/config';
import { OperationType, handleFirestoreError } from '@/src/services/firebase/errors';
import { isSafeMediaUrl } from '@/src/services/repositories/articleRepository';
import type { EditorialActor } from '@/src/services/repositories/editorialRepository';
import type { CampusEvent, ListingStatus, StudentBusiness } from '@/src/types/domain';

function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

function mapEvent(id: string, data: Record<string, unknown>): CampusEvent {
  return {
    id,
    universityId: String(data.universityId ?? 'sdu'),
    campusId: typeof data.campusId === 'string' && data.campusId.trim() ? data.campusId : undefined,
    title: String(data.title ?? ''),
    summary: String(data.summary ?? ''),
    description: typeof data.description === 'string' ? data.description : undefined,
    organizer: String(data.organizer ?? ''),
    venue: String(data.venue ?? ''),
    startAt: toDate(data.startAt),
    endAt: toDate(data.endAt),
    imageUrl: typeof data.imageUrl === 'string' && isSafeMediaUrl(data.imageUrl) ? data.imageUrl : undefined,
    publicContact:
      typeof data.publicContact === 'string' && data.publicContact.trim()
        ? data.publicContact
        : undefined,
    registrationUrl:
      typeof data.registrationUrl === 'string' && isSafeMediaUrl(data.registrationUrl)
        ? data.registrationUrl
        : undefined,
    status: (typeof data.status === 'string' ? data.status : 'draft') as ListingStatus,
    createdBy: String(data.createdBy ?? ''),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function mapBusiness(id: string, data: Record<string, unknown>): StudentBusiness {
  return {
    id,
    universityId: String(data.universityId ?? 'sdu'),
    campusId: typeof data.campusId === 'string' && data.campusId.trim() ? data.campusId : undefined,
    name: String(data.name ?? ''),
    categoryLabel: String(data.categoryLabel ?? ''),
    summary: String(data.summary ?? ''),
    description: typeof data.description === 'string' ? data.description : undefined,
    locationLabel:
      typeof data.locationLabel === 'string' && data.locationLabel.trim()
        ? data.locationLabel
        : undefined,
    logoUrl: typeof data.logoUrl === 'string' && isSafeMediaUrl(data.logoUrl) ? data.logoUrl : undefined,
    publicContact:
      typeof data.publicContact === 'string' && data.publicContact.trim()
        ? data.publicContact
        : undefined,
    websiteUrl:
      typeof data.websiteUrl === 'string' && isSafeMediaUrl(data.websiteUrl)
        ? data.websiteUrl
        : undefined,
    status: (typeof data.status === 'string' ? data.status : 'draft') as ListingStatus,
    createdBy: String(data.createdBy ?? ''),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

export async function fetchPublishedEvents(campusId = 'all', maxItems = 24): Promise<CampusEvent[]> {
  try {
    const constraints: QueryConstraint[] = [
      where('status', '==', 'published'),
      limit(Math.min(maxItems, 50)),
    ];
    if (campusId && campusId !== 'all') {
      constraints.push(where('campusId', '==', campusId));
    }
    const snap = await getDocs(query(collection(db, 'events'), ...constraints));
    return snap.docs
      .map((docSnap) => mapEvent(docSnap.id, docSnap.data()))
      .sort((a, b) => (a.startAt?.getTime() ?? 0) - (b.startAt?.getTime() ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'events');
    return [];
  }
}

export async function fetchEditorialEvents(universityId: string, maxItems = 60): Promise<CampusEvent[]> {
  try {
    const q = query(
      collection(db, 'events'),
      where('universityId', '==', universityId),
      limit(Math.min(maxItems, 100)),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => mapEvent(docSnap.id, docSnap.data()))
      .sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'events');
    return [];
  }
}

export interface SaveEventInput {
  universityId: string;
  campusId?: string;
  title: string;
  summary: string;
  description?: string;
  organizer: string;
  venue: string;
  startAt: Date;
  endAt?: Date | null;
  imageUrl?: string;
  publicContact?: string;
  registrationUrl?: string;
  status: ListingStatus;
}

export async function saveCampusEvent(params: {
  existingId?: string;
  input: SaveEventInput;
  actor: EditorialActor;
}): Promise<void> {
  const { existingId, input, actor } = params;
  const title = input.title.trim().slice(0, 140);
  const summary = input.summary.trim().slice(0, 320);
  const organizer = input.organizer.trim().slice(0, 120);
  const venue = input.venue.trim().slice(0, 160);
  const imageUrl = input.imageUrl?.trim() ?? '';
  const registrationUrl = input.registrationUrl?.trim() ?? '';

  if (title.length < 3) throw new Error('Event title must be at least 3 characters.');
  if (summary.length < 10) throw new Error('Summary must be at least 10 characters.');
  if (organizer.length < 2) throw new Error('Enter the event organiser.');
  if (venue.length < 2) throw new Error('Enter the event venue.');
  if (imageUrl && !isSafeMediaUrl(imageUrl)) throw new Error('Image URL must start with https:// or /assets/.');
  if (registrationUrl && !isSafeMediaUrl(registrationUrl)) {
    throw new Error('Registration URL must start with https:// or /assets/.');
  }

  const ref = existingId ? doc(db, 'events', existingId) : doc(collection(db, 'events'));
  const auditRef = doc(collection(db, 'editorialAuditLogs'));

  const payload: Record<string, unknown> = {
    campusId: input.campusId?.trim() ?? '',
    title,
    summary,
    description: input.description?.trim().slice(0, 4000) ?? '',
    organizer,
    venue,
    startAt: Timestamp.fromDate(input.startAt),
    imageUrl,
    publicContact: input.publicContact?.trim().slice(0, 200) ?? '',
    registrationUrl,
    status: input.status,
    updatedAt: serverTimestamp(),
  };
  if (input.endAt) {
    payload.endAt = Timestamp.fromDate(input.endAt);
  }

  try {
    const batch = writeBatch(db);
    if (existingId) {
      batch.update(ref, payload);
    } else {
      batch.set(ref, {
        ...payload,
        universityId: input.universityId,
        createdBy: actor.uid,
        createdAt: serverTimestamp(),
      });
    }
    batch.set(auditRef, {
      actorUid: actor.uid,
      actorRoleSnapshot: actor.roleSnapshot,
      universityId: input.universityId,
      action: existingId ? `event_${input.status}` : 'event_created',
      targetType: 'event',
      targetId: ref.id,
      reason: `${existingId ? 'Updated' : 'Created'} event "${title}"`.slice(0, 400),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `events/${ref.id}`);
    throw err;
  }
}

export async function fetchPublishedBusinesses(campusId = 'all', maxItems = 24): Promise<StudentBusiness[]> {
  try {
    const constraints: QueryConstraint[] = [
      where('status', '==', 'published'),
      limit(Math.min(maxItems, 50)),
    ];
    if (campusId && campusId !== 'all') {
      constraints.push(where('campusId', '==', campusId));
    }
    const snap = await getDocs(query(collection(db, 'businesses'), ...constraints));
    return snap.docs
      .map((docSnap) => mapBusiness(docSnap.id, docSnap.data()))
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'businesses');
    return [];
  }
}

export async function fetchEditorialBusinesses(
  universityId: string,
  maxItems = 60,
): Promise<StudentBusiness[]> {
  try {
    const q = query(
      collection(db, 'businesses'),
      where('universityId', '==', universityId),
      limit(Math.min(maxItems, 100)),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => mapBusiness(docSnap.id, docSnap.data()))
      .sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'businesses');
    return [];
  }
}

export interface SaveBusinessInput {
  universityId: string;
  campusId?: string;
  name: string;
  categoryLabel: string;
  summary: string;
  description?: string;
  locationLabel?: string;
  logoUrl?: string;
  publicContact?: string;
  websiteUrl?: string;
  status: ListingStatus;
}

export async function saveStudentBusiness(params: {
  existingId?: string;
  input: SaveBusinessInput;
  actor: EditorialActor;
}): Promise<void> {
  const { existingId, input, actor } = params;
  const name = input.name.trim().slice(0, 120);
  const categoryLabel = input.categoryLabel.trim().slice(0, 60);
  const summary = input.summary.trim().slice(0, 320);
  const logoUrl = input.logoUrl?.trim() ?? '';
  const websiteUrl = input.websiteUrl?.trim() ?? '';

  if (name.length < 2) throw new Error('Business name must be at least 2 characters.');
  if (categoryLabel.length < 2) throw new Error('Enter a business category.');
  if (summary.length < 10) throw new Error('Summary must be at least 10 characters.');
  if (logoUrl && !isSafeMediaUrl(logoUrl)) throw new Error('Logo URL must start with https:// or /assets/.');
  if (websiteUrl && !isSafeMediaUrl(websiteUrl)) {
    throw new Error('Website URL must start with https:// or /assets/.');
  }

  const ref = existingId ? doc(db, 'businesses', existingId) : doc(collection(db, 'businesses'));
  const auditRef = doc(collection(db, 'editorialAuditLogs'));

  const payload: Record<string, unknown> = {
    campusId: input.campusId?.trim() ?? '',
    name,
    categoryLabel,
    summary,
    description: input.description?.trim().slice(0, 4000) ?? '',
    locationLabel: input.locationLabel?.trim().slice(0, 160) ?? '',
    logoUrl,
    publicContact: input.publicContact?.trim().slice(0, 200) ?? '',
    websiteUrl,
    status: input.status,
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    if (existingId) {
      batch.update(ref, payload);
    } else {
      batch.set(ref, {
        ...payload,
        universityId: input.universityId,
        createdBy: actor.uid,
        createdAt: serverTimestamp(),
      });
    }
    batch.set(auditRef, {
      actorUid: actor.uid,
      actorRoleSnapshot: actor.roleSnapshot,
      universityId: input.universityId,
      action: existingId ? `business_${input.status}` : 'business_created',
      targetType: 'business',
      targetId: ref.id,
      reason: `${existingId ? 'Updated' : 'Created'} business "${name}"`.slice(0, 400),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(
      err,
      existingId ? OperationType.UPDATE : OperationType.CREATE,
      `businesses/${ref.id}`,
    );
    throw err;
  }
}
