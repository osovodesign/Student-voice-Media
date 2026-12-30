import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '@/src/services/firebase/config';
import { OperationType, handleFirestoreError } from '@/src/services/firebase/errors';
import { isSafeMediaUrl } from '@/src/services/repositories/articleRepository';
import type {
  ArticleMediaItem,
  ArticleMediaType,
  Submission,
  SubmissionHistoryAction,
  SubmissionHistoryEvent,
  SubmissionSource,
  SubmissionStatus,
} from '@/src/types/domain';

export const SUBMISSION_LIMITS = {
  titleMinDraft: 3,
  titleMinSubmit: 5,
  titleMax: 180,
  summaryMinSubmit: 10,
  summaryMax: 420,
  bodyMinSubmit: 20,
  bodyMax: 30000,
  coverImageUrlMax: 600,
  coverImageAltMax: 200,
  coverImageCaptionMax: 240,
  maxMediaItems: 6,
  maxSources: 10,
  sourceLabelMax: 160,
  sourceUrlMax: 600,
  sourceNoteMax: 300,
} as const;

export interface SubmissionDraftInput {
  universityId: string;
  campusId?: string;
  categoryId: string;
  title: string;
  summary: string;
  body: string;
  coverImageUrl?: string;
  coverImageAlt?: string;
  coverImageCaption?: string;
  media?: ArticleMediaItem[];
  sources?: SubmissionSource[];
  editorialDeclarationAccepted: boolean;
}

export interface SubmissionAuthorContext {
  uid: string;
  username: string;
  roleSnapshot: string;
}

function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

function normalizeMediaType(value: unknown): ArticleMediaType {
  if (value === 'video' || value === 'audio' || value === 'document') {
    return value;
  }
  return 'image';
}

function normalizeMediaList(raw: unknown): ArticleMediaItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      type: normalizeMediaType(item.type),
      url: typeof item.url === 'string' ? item.url.trim() : '',
      caption: typeof item.caption === 'string' ? item.caption.trim() : undefined,
      altText: typeof item.altText === 'string' ? item.altText.trim() : undefined,
      sortOrder: typeof item.sortOrder === 'number' ? item.sortOrder : idx,
      mimeType: typeof item.mimeType === 'string' ? item.mimeType.trim() : undefined,
    }))
    .filter((item) => item.url.length > 0)
    .slice(0, SUBMISSION_LIMITS.maxMediaItems);
}

function normalizeSourcesList(raw: unknown): SubmissionSource[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      label: typeof item.label === 'string' ? item.label.trim() : '',
      url: typeof item.url === 'string' && item.url.trim() ? item.url.trim() : undefined,
      note: typeof item.note === 'string' && item.note.trim() ? item.note.trim() : undefined,
    }))
    .filter((item) => item.label.length > 0)
    .slice(0, SUBMISSION_LIMITS.maxSources);
}

function mapSubmission(id: string, data: Record<string, unknown>): Submission {
  const validStatuses: SubmissionStatus[] = [
    'draft',
    'submitted',
    'under_review',
    'revision_requested',
    'approved',
    'rejected',
    'published',
  ];
  const rawStatus = typeof data.status === 'string' ? data.status : 'draft';
  const status = (validStatuses.includes(rawStatus as SubmissionStatus)
    ? rawStatus
    : 'draft') as SubmissionStatus;

  return {
    id,
    universityId: String(data.universityId ?? 'sdu'),
    campusId: typeof data.campusId === 'string' && data.campusId.trim() ? data.campusId : undefined,
    authorUid: String(data.authorUid ?? ''),
    authorUsernameSnapshot: String(data.authorUsernameSnapshot ?? ''),
    categoryId: String(data.categoryId ?? ''),
    title: String(data.title ?? ''),
    summary: typeof data.summary === 'string' ? data.summary : '',
    body: typeof data.body === 'string' ? data.body : '',
    coverImageUrl:
      typeof data.coverImageUrl === 'string' && data.coverImageUrl.trim()
        ? data.coverImageUrl
        : undefined,
    coverImageAlt:
      typeof data.coverImageAlt === 'string' && data.coverImageAlt.trim()
        ? data.coverImageAlt
        : undefined,
    coverImageCaption:
      typeof data.coverImageCaption === 'string' && data.coverImageCaption.trim()
        ? data.coverImageCaption
        : undefined,
    media: normalizeMediaList(data.media),
    sources: normalizeSourcesList(data.sources),
    editorialDeclarationAccepted: Boolean(data.editorialDeclarationAccepted),
    status,
    assignedEditorUid:
      typeof data.assignedEditorUid === 'string' && data.assignedEditorUid.trim()
        ? data.assignedEditorUid
        : undefined,
    editorFeedback:
      typeof data.editorFeedback === 'string' && data.editorFeedback.trim()
        ? data.editorFeedback
        : undefined,
    rejectionReason:
      typeof data.rejectionReason === 'string' && data.rejectionReason.trim()
        ? data.rejectionReason
        : undefined,
    linkedArticleId:
      typeof data.linkedArticleId === 'string' && data.linkedArticleId.trim()
        ? data.linkedArticleId
        : undefined,
    submittedAt: toDate(data.submittedAt),
    reviewStartedAt: toDate(data.reviewStartedAt),
    approvedAt: toDate(data.approvedAt),
    publishedAt: toDate(data.publishedAt),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function mapSubmissionHistory(id: string, data: Record<string, unknown>): SubmissionHistoryEvent {
  return {
    id,
    submissionId: String(data.submissionId ?? ''),
    universityId: String(data.universityId ?? 'sdu'),
    authorUid: String(data.authorUid ?? ''),
    actorUid: String(data.actorUid ?? ''),
    actorRoleSnapshot: String(data.actorRoleSnapshot ?? 'contributor'),
    action: (typeof data.action === 'string' ? data.action : 'note') as SubmissionHistoryAction,
    fromStatus: typeof data.fromStatus === 'string' ? data.fromStatus : undefined,
    toStatus: (typeof data.toStatus === 'string' ? data.toStatus : 'draft') as SubmissionStatus,
    feedback:
      typeof data.feedback === 'string' && data.feedback.trim() ? data.feedback : undefined,
    createdAt: toDate(data.createdAt),
  };
}

function sanitizeMediaForWrite(items: ArticleMediaItem[] | undefined): ArticleMediaItem[] {
  if (!items) return [];
  return items
    .map((item, idx) => {
      const url = item.url.trim();
      const cleaned: ArticleMediaItem = {
        type: normalizeMediaType(item.type),
        url,
        sortOrder: idx,
      };
      if (item.caption?.trim()) cleaned.caption = item.caption.trim().slice(0, 240);
      if (item.altText?.trim()) cleaned.altText = item.altText.trim().slice(0, 200);
      if (item.mimeType?.trim()) cleaned.mimeType = item.mimeType.trim().slice(0, 100);
      return cleaned;
    })
    .filter((item) => item.url.length > 0 && isSafeMediaUrl(item.url))
    .slice(0, SUBMISSION_LIMITS.maxMediaItems);
}

function sanitizeSourcesForWrite(items: SubmissionSource[] | undefined): SubmissionSource[] {
  if (!items) return [];
  return items
    .map((item) => {
      const cleaned: SubmissionSource = {
        label: item.label.trim().slice(0, SUBMISSION_LIMITS.sourceLabelMax),
      };
      if (item.url?.trim() && isSafeMediaUrl(item.url.trim())) {
        cleaned.url = item.url.trim().slice(0, SUBMISSION_LIMITS.sourceUrlMax);
      }
      if (item.note?.trim()) {
        cleaned.note = item.note.trim().slice(0, SUBMISSION_LIMITS.sourceNoteMax);
      }
      return cleaned;
    })
    .filter((item) => item.label.length > 0)
    .slice(0, SUBMISSION_LIMITS.maxSources);
}

export function validateSubmissionForDraft(input: SubmissionDraftInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const title = input.title.trim();
  const summary = input.summary.trim();
  const body = input.body.trim();
  const coverUrl = input.coverImageUrl?.trim() ?? '';

  if (title.length < SUBMISSION_LIMITS.titleMinDraft) {
    errors.title = `Enter a working headline of at least ${SUBMISSION_LIMITS.titleMinDraft} characters to save a draft.`;
  } else if (title.length > SUBMISSION_LIMITS.titleMax) {
    errors.title = `Headline must be ${SUBMISSION_LIMITS.titleMax} characters or fewer.`;
  }

  if (!input.categoryId.trim()) {
    errors.categoryId = 'Select a story category.';
  }

  if (summary.length > SUBMISSION_LIMITS.summaryMax) {
    errors.summary = `Summary must be ${SUBMISSION_LIMITS.summaryMax} characters or fewer.`;
  }

  if (body.length > SUBMISSION_LIMITS.bodyMax) {
    errors.body = `Story content must be ${SUBMISSION_LIMITS.bodyMax} characters or fewer.`;
  }

  if (coverUrl && (!isSafeMediaUrl(coverUrl) || coverUrl.length > SUBMISSION_LIMITS.coverImageUrlMax)) {
    errors.coverImageUrl = 'Cover image URL must start with https:// or /assets/.';
  }

  if (input.media && input.media.length > SUBMISSION_LIMITS.maxMediaItems) {
    errors.media = `You can attach up to ${SUBMISSION_LIMITS.maxMediaItems} supporting media items.`;
  } else if (input.media) {
    const invalidMedia = input.media.find((item) => item.url.trim() && !isSafeMediaUrl(item.url.trim()));
    if (invalidMedia) {
      errors.media = 'All supporting media URLs must start with https:// or /assets/.';
    }
  }

  if (input.sources && input.sources.length > SUBMISSION_LIMITS.maxSources) {
    errors.sources = `You can list up to ${SUBMISSION_LIMITS.maxSources} sources or references.`;
  } else if (input.sources) {
    const invalidSource = input.sources.find(
      (item) => item.url?.trim() && !isSafeMediaUrl(item.url.trim())
    );
    if (invalidSource) {
      errors.sources = 'Optional source URLs must start with https:// or /assets/.';
    }
  }

  return errors;
}

export function validateSubmissionForSubmit(input: SubmissionDraftInput): Record<string, string> {
  const errors = validateSubmissionForDraft(input);
  const title = input.title.trim();
  const summary = input.summary.trim();
  const body = input.body.trim();

  if (title.length < SUBMISSION_LIMITS.titleMinSubmit) {
    errors.title = `Headline must be at least ${SUBMISSION_LIMITS.titleMinSubmit} characters before submitting.`;
  }

  if (summary.length < SUBMISSION_LIMITS.summaryMinSubmit) {
    errors.summary = `Write a short summary (at least ${SUBMISSION_LIMITS.summaryMinSubmit} characters) before submitting.`;
  }

  if (body.length < SUBMISSION_LIMITS.bodyMinSubmit) {
    errors.body = `Story content must be at least ${SUBMISSION_LIMITS.bodyMinSubmit} characters before submitting.`;
  }

  if (!input.editorialDeclarationAccepted) {
    errors.editorialDeclarationAccepted =
      'Please confirm the editorial declaration before submitting your story for review.';
  }

  return errors;
}

function buildEditablePayload(
  input: SubmissionDraftInput,
  username: string
): Record<string, unknown> {
  return {
    campusId: input.campusId?.trim() ?? '',
    categoryId: input.categoryId.trim(),
    authorUsernameSnapshot: username,
    title: input.title.trim(),
    summary: input.summary.trim(),
    body: input.body.trim(),
    coverImageUrl: input.coverImageUrl?.trim() ?? '',
    coverImageAlt: input.coverImageAlt?.trim() ?? '',
    coverImageCaption: input.coverImageCaption?.trim() ?? '',
    media: sanitizeMediaForWrite(input.media),
    sources: sanitizeSourcesForWrite(input.sources),
    editorialDeclarationAccepted: Boolean(input.editorialDeclarationAccepted),
  };
}

export function formatSubmissionDate(date: Date | null | undefined, includeTime = false): string {
  if (!date) return 'Just now';
  if (includeTime) {
    return date.toLocaleString('en-NG', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return date.toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export async function fetchOwnSubmissions(authorUid: string): Promise<Submission[]> {
  try {
    const q = query(
      collection(db, 'submissions'),
      where('authorUid', '==', authorUid),
      limit(50)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((docSnap) => mapSubmission(docSnap.id, docSnap.data()))
      .sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'submissions');
    return [];
  }
}

export async function fetchSubmissionById(submissionId: string): Promise<Submission | null> {
  try {
    const docSnap = await getDoc(doc(db, 'submissions', submissionId));
    if (!docSnap.exists()) return null;
    return mapSubmission(docSnap.id, docSnap.data());
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `submissions/${submissionId}`);
    return null;
  }
}

export async function fetchSubmissionHistory(
  submissionId: string,
  authorUid: string
): Promise<SubmissionHistoryEvent[]> {
  try {
    const q = query(
      collection(db, 'submissionHistory'),
      where('submissionId', '==', submissionId),
      where('authorUid', '==', authorUid),
      limit(50)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((docSnap) => mapSubmissionHistory(docSnap.id, docSnap.data()))
      .sort((a, b) => (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'submissionHistory');
    return [];
  }
}

export async function createSubmissionDraft(
  author: SubmissionAuthorContext,
  input: SubmissionDraftInput
): Promise<string> {
  const submissionRef = doc(collection(db, 'submissions'));
  const historyRef = doc(collection(db, 'submissionHistory'));
  try {
    const batch = writeBatch(db);
    batch.set(submissionRef, {
      universityId: input.universityId || 'sdu',
      authorUid: author.uid,
      ...buildEditablePayload(input, author.username),
      status: 'draft',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(historyRef, {
      submissionId: submissionRef.id,
      universityId: input.universityId || 'sdu',
      authorUid: author.uid,
      actorUid: author.uid,
      actorRoleSnapshot: author.roleSnapshot,
      action: 'created_draft',
      fromStatus: '',
      toStatus: 'draft',
      feedback: '',
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return submissionRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `submissions/${submissionRef.id}`);
    throw err;
  }
}

export async function createAndSubmitNewSubmission(
  author: SubmissionAuthorContext,
  input: SubmissionDraftInput
): Promise<string> {
  const submissionRef = doc(collection(db, 'submissions'));
  const historyRef = doc(collection(db, 'submissionHistory'));
  try {
    const batch = writeBatch(db);
    batch.set(submissionRef, {
      universityId: input.universityId || 'sdu',
      authorUid: author.uid,
      ...buildEditablePayload(input, author.username),
      editorialDeclarationAccepted: true,
      status: 'submitted',
      submittedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(historyRef, {
      submissionId: submissionRef.id,
      universityId: input.universityId || 'sdu',
      authorUid: author.uid,
      actorUid: author.uid,
      actorRoleSnapshot: author.roleSnapshot,
      action: 'submitted',
      fromStatus: '',
      toStatus: 'submitted',
      feedback: '',
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return submissionRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `submissions/${submissionRef.id}`);
    throw err;
  }
}

export async function updateSubmissionDraft(
  submissionId: string,
  author: SubmissionAuthorContext,
  input: SubmissionDraftInput
): Promise<void> {
  const submissionRef = doc(db, 'submissions', submissionId);
  try {
    const batch = writeBatch(db);
    batch.update(submissionRef, {
      ...buildEditablePayload(input, author.username),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `submissions/${submissionId}`);
    throw err;
  }
}

export async function submitExistingDraftForReview(
  submissionId: string,
  currentStatus: 'draft' | 'revision_requested',
  author: SubmissionAuthorContext,
  input: SubmissionDraftInput
): Promise<void> {
  const submissionRef = doc(db, 'submissions', submissionId);
  const historyRef = doc(collection(db, 'submissionHistory'));
  const action: SubmissionHistoryAction =
    currentStatus === 'revision_requested' ? 'resubmitted' : 'submitted';
  try {
    const batch = writeBatch(db);
    batch.update(submissionRef, {
      ...buildEditablePayload(input, author.username),
      editorialDeclarationAccepted: true,
      status: 'submitted',
      submittedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(historyRef, {
      submissionId,
      universityId: input.universityId || 'sdu',
      authorUid: author.uid,
      actorUid: author.uid,
      actorRoleSnapshot: author.roleSnapshot,
      action,
      fromStatus: currentStatus,
      toStatus: 'submitted',
      feedback: '',
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `submissions/${submissionId}`);
    throw err;
  }
}

export async function deleteOwnDraft(submissionId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'submissions', submissionId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `submissions/${submissionId}`);
    throw err;
  }
}
