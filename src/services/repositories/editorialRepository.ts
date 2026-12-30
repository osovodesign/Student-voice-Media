import {
  Timestamp,
  collection,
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
import {
  calculateReadingTimeMinutes,
  isSafeMediaUrl,
} from '@/src/services/repositories/articleRepository';
import type {
  Article,
  ArticleMediaItem,
  ArticleMediaType,
  ArticleStatus,
  EditorialAuditLog,
  NotificationType,
  Submission,
  SubmissionHistoryAction,
  SubmissionHistoryEvent,
  SubmissionInternalNote,
  SubmissionSource,
  SubmissionStatus,
} from '@/src/types/domain';

export const ARTICLE_LIMITS = {
  titleMin: 5,
  titleMax: 180,
  slugMin: 3,
  slugMax: 120,
  summaryMin: 10,
  summaryMax: 420,
  bodyMin: 20,
  bodyMax: 30000,
  coverImageUrlMax: 600,
  coverImageAltMax: 200,
  coverImageCaptionMax: 240,
  feedbackMin: 10,
  feedbackMax: 1500,
  rejectionReasonMin: 10,
  rejectionReasonMax: 800,
  internalNoteMin: 2,
  internalNoteMax: 1500,
} as const;

export const NON_DRAFT_SUBMISSION_STATUSES: SubmissionStatus[] = [
  'submitted',
  'under_review',
  'revision_requested',
  'approved',
  'rejected',
  'published',
];

export interface EditorialActor {
  uid: string;
  username: string;
  roleSnapshot: string;
}

export interface EditorialMetrics {
  pendingSubmissions: number;
  underReview: number;
  revisionRequested: number;
  approvedReadyToPublish: number;
  publishedArticles: number;
  draftArticles: number;
  unpublishedOrArchivedArticles: number;
}

export interface PublishArticleInput {
  universityId: string;
  campusId?: string;
  categoryId: string;
  title: string;
  slug: string;
  summary: string;
  body: string;
  coverImageUrl?: string;
  coverImageAlt?: string;
  coverImageCaption?: string;
  media?: ArticleMediaItem[];
  featured: boolean;
  pinned: boolean;
}

function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

function normalizeMediaType(value: unknown): ArticleMediaType {
  if (value === 'video' || value === 'audio' || value === 'document') return value;
  return 'image';
}

function normalizeMediaList(raw: unknown): ArticleMediaItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      type: normalizeMediaType(item.type),
      url: typeof item.url === 'string' ? item.url.trim() : '',
      caption: typeof item.caption === 'string' && item.caption.trim() ? item.caption.trim() : undefined,
      altText: typeof item.altText === 'string' && item.altText.trim() ? item.altText.trim() : undefined,
      sortOrder: typeof item.sortOrder === 'number' ? item.sortOrder : idx,
      mimeType: typeof item.mimeType === 'string' && item.mimeType.trim() ? item.mimeType.trim() : undefined,
    }))
    .filter((item) => item.url.length > 0 && isSafeMediaUrl(item.url))
    .slice(0, 6);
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
    .slice(0, 10);
}

function mapSubmission(id: string, data: Record<string, unknown>): Submission {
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
    status: (typeof data.status === 'string' ? data.status : 'submitted') as SubmissionStatus,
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

function mapArticle(id: string, data: Record<string, unknown>): Article {
  const body = String(data.body ?? '');
  return {
    id,
    universityId: String(data.universityId ?? 'sdu'),
    campusId: typeof data.campusId === 'string' && data.campusId.trim() ? data.campusId : undefined,
    title: String(data.title ?? ''),
    slug: String(data.slug ?? id),
    summary: String(data.summary ?? ''),
    body,
    categoryId: String(data.categoryId ?? ''),
    authorUid: String(data.authorUid ?? ''),
    authorUsernameSnapshot: String(data.authorUsernameSnapshot ?? 'contributor'),
    editorUid: typeof data.editorUid === 'string' && data.editorUid.trim() ? data.editorUid : undefined,
    coverImageUrl:
      typeof data.coverImageUrl === 'string' && isSafeMediaUrl(data.coverImageUrl)
        ? data.coverImageUrl
        : undefined,
    coverImageCaption:
      typeof data.coverImageCaption === 'string' && data.coverImageCaption.trim()
        ? data.coverImageCaption
        : undefined,
    coverImageAlt:
      typeof data.coverImageAlt === 'string' && data.coverImageAlt.trim()
        ? data.coverImageAlt
        : undefined,
    media: normalizeMediaList(data.media),
    status: (typeof data.status === 'string' ? data.status : 'draft') as ArticleStatus,
    featured: Boolean(data.featured),
    pinned: Boolean(data.pinned),
    readingTimeMinutes:
      typeof data.readingTimeMinutes === 'number' && data.readingTimeMinutes >= 1
        ? data.readingTimeMinutes
        : calculateReadingTimeMinutes(body),
    linkedSubmissionId:
      typeof data.linkedSubmissionId === 'string' && data.linkedSubmissionId.trim()
        ? data.linkedSubmissionId
        : undefined,
    publishedAt: toDate(data.publishedAt),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
    viewCount: typeof data.viewCount === 'number' ? data.viewCount : undefined,
    likeCount: typeof data.likeCount === 'number' ? data.likeCount : undefined,
    commentCount: typeof data.commentCount === 'number' ? data.commentCount : undefined,
  };
}

export function slugifyHeadline(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned.slice(0, ARTICLE_LIMITS.slugMax);
}

export function validateArticleInput(input: PublishArticleInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const title = input.title.trim();
  const slug = input.slug.trim().toLowerCase();
  const summary = input.summary.trim();
  const body = input.body.trim();
  const coverUrl = input.coverImageUrl?.trim() ?? '';

  if (title.length < ARTICLE_LIMITS.titleMin || title.length > ARTICLE_LIMITS.titleMax) {
    errors.title = `Headline must be between ${ARTICLE_LIMITS.titleMin} and ${ARTICLE_LIMITS.titleMax} characters.`;
  }
  if (!/^[a-z0-9-]{3,120}$/.test(slug)) {
    errors.slug = 'Slug must be 3–120 lowercase letters, numbers, or hyphens.';
  }
  if (!input.categoryId.trim()) {
    errors.categoryId = 'Select a category.';
  }
  if (summary.length < ARTICLE_LIMITS.summaryMin || summary.length > ARTICLE_LIMITS.summaryMax) {
    errors.summary = `Summary must be between ${ARTICLE_LIMITS.summaryMin} and ${ARTICLE_LIMITS.summaryMax} characters.`;
  }
  if (body.length < ARTICLE_LIMITS.bodyMin || body.length > ARTICLE_LIMITS.bodyMax) {
    errors.body = `Body must be between ${ARTICLE_LIMITS.bodyMin} and ${ARTICLE_LIMITS.bodyMax} characters.`;
  }
  if (coverUrl && (!isSafeMediaUrl(coverUrl) || coverUrl.length > ARTICLE_LIMITS.coverImageUrlMax)) {
    errors.coverImageUrl = 'Cover image URL must start with https:// or /assets/.';
  }
  return errors;
}

export async function fetchEditorialSubmissions(
  universityId: string,
  maxItems = 80,
): Promise<Submission[]> {
  try {
    const q = query(
      collection(db, 'submissions'),
      where('universityId', '==', universityId),
      where('status', 'in', NON_DRAFT_SUBMISSION_STATUSES),
      limit(Math.min(maxItems, 100)),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => mapSubmission(docSnap.id, docSnap.data()))
      .sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'submissions');
    return [];
  }
}

export async function fetchEditorialMetrics(universityId: string): Promise<EditorialMetrics> {
  const [submissions, articles] = await Promise.all([
    fetchEditorialSubmissions(universityId, 100),
    fetchAllArticlesForEditorial(universityId, 100),
  ]);

  return {
    pendingSubmissions: submissions.filter((s) => s.status === 'submitted').length,
    underReview: submissions.filter((s) => s.status === 'under_review').length,
    revisionRequested: submissions.filter((s) => s.status === 'revision_requested').length,
    approvedReadyToPublish: submissions.filter((s) => s.status === 'approved').length,
    publishedArticles: articles.filter((a) => a.status === 'published').length,
    draftArticles: articles.filter((a) => a.status === 'draft').length,
    unpublishedOrArchivedArticles: articles.filter(
      (a) => a.status === 'unpublished' || a.status === 'archived',
    ).length,
  };
}

export async function fetchSubmissionHistoryForEditor(
  submissionId: string,
  universityId: string,
): Promise<SubmissionHistoryEvent[]> {
  try {
    const q = query(
      collection(db, 'submissionHistory'),
      where('submissionId', '==', submissionId),
      where('universityId', '==', universityId),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          submissionId: String(data.submissionId ?? ''),
          universityId: String(data.universityId ?? universityId),
          authorUid: String(data.authorUid ?? ''),
          actorUid: String(data.actorUid ?? ''),
          actorRoleSnapshot: String(data.actorRoleSnapshot ?? 'editor'),
          action: String(data.action ?? 'note') as SubmissionHistoryAction,
          fromStatus: typeof data.fromStatus === 'string' ? data.fromStatus : undefined,
          toStatus: String(data.toStatus ?? 'submitted') as SubmissionStatus,
          feedback:
            typeof data.feedback === 'string' && data.feedback.trim()
              ? data.feedback
              : undefined,
          createdAt: toDate(data.createdAt),
        };
      })
      .sort((a, b) => (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'submissionHistory');
    return [];
  }
}

export async function fetchSubmissionInternalNotes(
  submissionId: string,
  universityId: string,
): Promise<SubmissionInternalNote[]> {
  try {
    const q = query(
      collection(db, 'submissionInternalNotes'),
      where('submissionId', '==', submissionId),
      where('universityId', '==', universityId),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          submissionId: String(data.submissionId ?? ''),
          universityId: String(data.universityId ?? universityId),
          authorUid: String(data.authorUid ?? ''),
          authorUsernameSnapshot: String(data.authorUsernameSnapshot ?? 'editor'),
          body: String(data.body ?? ''),
          createdAt: toDate(data.createdAt),
        };
      })
      .sort((a, b) => (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'submissionInternalNotes');
    return [];
  }
}

export async function addSubmissionInternalNote(
  submissionId: string,
  universityId: string,
  actor: EditorialActor,
  body: string,
): Promise<void> {
  const trimmed = body.trim().slice(0, ARTICLE_LIMITS.internalNoteMax);
  if (trimmed.length < ARTICLE_LIMITS.internalNoteMin) {
    throw new Error('Write at least 2 characters for an internal editorial note.');
  }
  const noteRef = doc(collection(db, 'submissionInternalNotes'));
  try {
    const batch = writeBatch(db);
    batch.set(noteRef, {
      submissionId,
      universityId,
      authorUid: actor.uid,
      authorUsernameSnapshot: actor.username,
      body: trimmed,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `submissionInternalNotes/${noteRef.id}`);
    throw err;
  }
}

export type ReviewActionKind = 'begin_review' | 'request_revision' | 'reject' | 'approve';

export async function performEditorialReviewAction(params: {
  submission: Submission;
  actor: EditorialActor;
  action: ReviewActionKind;
  feedback?: string;
  rejectionReason?: string;
}): Promise<void> {
  const { submission, actor, action } = params;
  const feedback = (params.feedback ?? '').trim().slice(0, ARTICLE_LIMITS.feedbackMax);
  const rejectionReason = (params.rejectionReason ?? '')
    .trim()
    .slice(0, ARTICLE_LIMITS.rejectionReasonMax);

  let nextStatus: SubmissionStatus;
  let historyAction: SubmissionHistoryAction;
  let auditAction: string;
  let notificationType: NotificationType;
  let notificationTitle: string;
  let notificationMessage: string;

  const submissionUpdate: Record<string, unknown> = {
    assignedEditorUid: actor.uid,
    updatedAt: serverTimestamp(),
  };

  if (action === 'begin_review') {
    nextStatus = 'under_review';
    historyAction = 'review_started';
    auditAction = 'submission_review_started';
    notificationType = 'submission_review_started';
    notificationTitle = 'Editorial review started';
    notificationMessage = `An editor has started reviewing "${submission.title}".`;
    submissionUpdate.status = 'under_review';
    submissionUpdate.reviewStartedAt = serverTimestamp();
  } else if (action === 'request_revision') {
    if (feedback.length < ARTICLE_LIMITS.feedbackMin) {
      throw new Error('Provide clear revision feedback (at least 10 characters) for the contributor.');
    }
    nextStatus = 'revision_requested';
    historyAction = 'revision_requested';
    auditAction = 'submission_revision_requested';
    notificationType = 'submission_revision';
    notificationTitle = 'Revision requested';
    notificationMessage = `Revisions were requested on "${submission.title}". View feedback and resubmit when ready.`;
    submissionUpdate.status = 'revision_requested';
    submissionUpdate.editorFeedback = feedback;
  } else if (action === 'reject') {
    if (rejectionReason.length < ARTICLE_LIMITS.rejectionReasonMin) {
      throw new Error('Provide a rejection reason (at least 10 characters) as required by policy.');
    }
    nextStatus = 'rejected';
    historyAction = 'rejected';
    auditAction = 'submission_rejected';
    notificationType = 'submission_rejected';
    notificationTitle = 'Submission decision';
    notificationMessage = `"${submission.title}" was not selected for publication. View details for the editorial note.`;
    submissionUpdate.status = 'rejected';
    submissionUpdate.rejectionReason = rejectionReason;
  } else {
    nextStatus = 'approved';
    historyAction = 'approved';
    auditAction = 'submission_approved';
    notificationType = 'submission_approved';
    notificationTitle = 'Submission approved';
    notificationMessage = `"${submission.title}" has been approved by an editor and is queued for publication.`;
    submissionUpdate.status = 'approved';
    submissionUpdate.approvedAt = serverTimestamp();
    if (feedback) {
      submissionUpdate.editorFeedback = feedback;
    }
  }

  const submissionRef = doc(db, 'submissions', submission.id);
  const historyRef = doc(collection(db, 'submissionHistory'));
  const auditRef = doc(collection(db, 'editorialAuditLogs'));
  const notificationRef = doc(collection(db, 'notifications'));

  try {
    const batch = writeBatch(db);
    batch.update(submissionRef, submissionUpdate);
    batch.set(historyRef, {
      submissionId: submission.id,
      universityId: submission.universityId,
      authorUid: submission.authorUid,
      actorUid: actor.uid,
      actorRoleSnapshot: actor.roleSnapshot,
      action: historyAction,
      fromStatus: submission.status,
      toStatus: nextStatus,
      feedback: action === 'reject' ? rejectionReason : feedback,
      createdAt: serverTimestamp(),
    });
    batch.set(auditRef, {
      actorUid: actor.uid,
      actorRoleSnapshot: actor.roleSnapshot,
      universityId: submission.universityId,
      action: auditAction,
      targetType: 'submission',
      targetId: submission.id,
      reason: (action === 'reject' ? rejectionReason : feedback || `Status changed to ${nextStatus}`).slice(0, 400),
      createdAt: serverTimestamp(),
    });
    batch.set(notificationRef, {
      recipientUid: submission.authorUid,
      universityId: submission.universityId,
      type: notificationType,
      title: notificationTitle,
      message: notificationMessage.slice(0, 400),
      targetPath: `/account/submissions/${submission.id}`,
      isRead: false,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `submissions/${submission.id}`);
    throw err;
  }
}

export async function publishSubmissionAsArticle(params: {
  submission: Submission;
  actor: EditorialActor;
  article: PublishArticleInput;
}): Promise<string> {
  const { submission, actor, article } = params;
  const slug = article.slug.trim().toLowerCase();

  const validationErrors = validateArticleInput({ ...article, slug });
  if (Object.keys(validationErrors).length > 0) {
    throw new Error(Object.values(validationErrors)[0]);
  }

  // Use sanitized slug as document ID to guarantee unique URLs and direct /stories/:slug resolution
  const articleRef = doc(db, 'articles', slug);
  const existingSnap = await getDoc(articleRef);
  if (existingSnap.exists()) {
    throw new Error(
      `An article with slug "${slug}" already exists. Customize the URL slug before publishing.`,
    );
  }

  const submissionRef = doc(db, 'submissions', submission.id);
  const historyRef = doc(collection(db, 'submissionHistory'));
  const auditRef = doc(collection(db, 'editorialAuditLogs'));
  const notificationRef = doc(collection(db, 'notifications'));

  const sanitizedMedia = normalizeMediaList(article.media ?? []);
  const readingTimeMinutes = calculateReadingTimeMinutes(article.body);

  try {
    const batch = writeBatch(db);
    batch.set(articleRef, {
      universityId: article.universityId,
      campusId: article.campusId?.trim() ?? '',
      title: article.title.trim(),
      slug,
      summary: article.summary.trim(),
      body: article.body.trim(),
      categoryId: article.categoryId.trim(),
      authorUid: submission.authorUid,
      authorUsernameSnapshot: submission.authorUsernameSnapshot,
      editorUid: actor.uid,
      coverImageUrl: article.coverImageUrl?.trim() ?? '',
      coverImageAlt: article.coverImageAlt?.trim() ?? '',
      coverImageCaption: article.coverImageCaption?.trim() ?? '',
      media: sanitizedMedia,
      status: 'published',
      featured: Boolean(article.featured),
      pinned: Boolean(article.pinned),
      readingTimeMinutes,
      linkedSubmissionId: submission.id,
      publishedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      viewCount: 0,
      likeCount: 0,
      commentCount: 0,
    });
    batch.update(submissionRef, {
      status: 'published',
      assignedEditorUid: actor.uid,
      linkedArticleId: slug,
      publishedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(historyRef, {
      submissionId: submission.id,
      universityId: submission.universityId,
      authorUid: submission.authorUid,
      actorUid: actor.uid,
      actorRoleSnapshot: actor.roleSnapshot,
      action: 'published',
      fromStatus: submission.status,
      toStatus: 'published',
      feedback: `Published at /stories/${slug}`,
      createdAt: serverTimestamp(),
    });
    batch.set(auditRef, {
      actorUid: actor.uid,
      actorRoleSnapshot: actor.roleSnapshot,
      universityId: submission.universityId,
      action: 'article_published_from_submission',
      targetType: 'article',
      targetId: slug,
      reason: `Published submission ${submission.id}`,
      createdAt: serverTimestamp(),
    });
    batch.set(notificationRef, {
      recipientUid: submission.authorUid,
      universityId: submission.universityId,
      type: 'story_published',
      title: 'Your story is live',
      message: `"${article.title.trim()}" has been published on Student Voice Media.`.slice(0, 400),
      targetPath: `/stories/${slug}`,
      isRead: false,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return slug;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `articles/${slug}`);
    throw err;
  }
}

export async function fetchAllArticlesForEditorial(
  universityId: string,
  maxItems = 80,
): Promise<Article[]> {
  try {
    const q = query(
      collection(db, 'articles'),
      where('universityId', '==', universityId),
      limit(Math.min(maxItems, 100)),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => mapArticle(docSnap.id, docSnap.data()))
      .sort((a, b) => {
        const tA = (a.publishedAt ?? a.updatedAt ?? a.createdAt)?.getTime() ?? 0;
        const tB = (b.publishedAt ?? b.updatedAt ?? b.createdAt)?.getTime() ?? 0;
        return tB - tA;
      });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'articles');
    return [];
  }
}

export async function fetchArticleForEditor(articleId: string): Promise<Article | null> {
  try {
    const snap = await getDoc(doc(db, 'articles', articleId));
    if (!snap.exists()) return null;
    return mapArticle(snap.id, snap.data());
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `articles/${articleId}`);
    return null;
  }
}

export async function createEditorialArticle(
  actor: EditorialActor,
  input: PublishArticleInput,
  status: 'draft' | 'published',
): Promise<string> {
  const slug = input.slug.trim().toLowerCase();
  const validationErrors = validateArticleInput({ ...input, slug });
  if (Object.keys(validationErrors).length > 0) {
    throw new Error(Object.values(validationErrors)[0]);
  }

  const articleRef = doc(db, 'articles', slug);
  const existingSnap = await getDoc(articleRef);
  if (existingSnap.exists()) {
    throw new Error(`An article with slug "${slug}" already exists. Choose a unique slug.`);
  }

  const auditRef = doc(collection(db, 'editorialAuditLogs'));
  const sanitizedMedia = normalizeMediaList(input.media ?? []);
  const readingTimeMinutes = calculateReadingTimeMinutes(input.body);

  try {
    const batch = writeBatch(db);
    const payload: Record<string, unknown> = {
      universityId: input.universityId,
      campusId: input.campusId?.trim() ?? '',
      title: input.title.trim(),
      slug,
      summary: input.summary.trim(),
      body: input.body.trim(),
      categoryId: input.categoryId.trim(),
      authorUid: actor.uid,
      authorUsernameSnapshot: actor.username,
      editorUid: actor.uid,
      coverImageUrl: input.coverImageUrl?.trim() ?? '',
      coverImageAlt: input.coverImageAlt?.trim() ?? '',
      coverImageCaption: input.coverImageCaption?.trim() ?? '',
      media: sanitizedMedia,
      status,
      featured: Boolean(input.featured),
      pinned: Boolean(input.pinned),
      readingTimeMinutes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      viewCount: 0,
      likeCount: 0,
      commentCount: 0,
    };
    if (status === 'published') {
      payload.publishedAt = serverTimestamp();
    }

    batch.set(articleRef, payload);
    batch.set(auditRef, {
      actorUid: actor.uid,
      actorRoleSnapshot: actor.roleSnapshot,
      universityId: input.universityId,
      action: status === 'published' ? 'article_published_direct' : 'article_draft_created',
      targetType: 'article',
      targetId: slug,
      reason: `Editor created ${status} article`,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return slug;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `articles/${slug}`);
    throw err;
  }
}

export async function updateEditorialArticle(params: {
  articleId: string;
  currentArticle: Article;
  actor: EditorialActor;
  patch: Partial<{
    campusId: string;
    categoryId: string;
    title: string;
    slug: string;
    summary: string;
    body: string;
    coverImageUrl: string;
    coverImageAlt: string;
    coverImageCaption: string;
    media: ArticleMediaItem[];
    featured: boolean;
    pinned: boolean;
    status: ArticleStatus;
  }>;
  auditAction: string;
  reason?: string;
}): Promise<void> {
  const { articleId, currentArticle, actor, patch, auditAction, reason } = params;
  const articleRef = doc(db, 'articles', articleId);
  const auditRef = doc(collection(db, 'editorialAuditLogs'));

  const updatePayload: Record<string, unknown> = {
    editorUid: actor.uid,
    updatedAt: serverTimestamp(),
  };

  if (patch.campusId !== undefined) updatePayload.campusId = patch.campusId.trim();
  if (patch.categoryId !== undefined) updatePayload.categoryId = patch.categoryId.trim();
  if (patch.title !== undefined) updatePayload.title = patch.title.trim();
  if (patch.slug !== undefined) updatePayload.slug = patch.slug.trim().toLowerCase();
  if (patch.summary !== undefined) updatePayload.summary = patch.summary.trim();
  if (patch.body !== undefined) {
    updatePayload.body = patch.body.trim();
    updatePayload.readingTimeMinutes = calculateReadingTimeMinutes(patch.body);
  }
  if (patch.coverImageUrl !== undefined) updatePayload.coverImageUrl = patch.coverImageUrl.trim();
  if (patch.coverImageAlt !== undefined) updatePayload.coverImageAlt = patch.coverImageAlt.trim();
  if (patch.coverImageCaption !== undefined) {
    updatePayload.coverImageCaption = patch.coverImageCaption.trim();
  }
  if (patch.media !== undefined) updatePayload.media = normalizeMediaList(patch.media);
  if (patch.featured !== undefined) updatePayload.featured = Boolean(patch.featured);
  if (patch.pinned !== undefined) updatePayload.pinned = Boolean(patch.pinned);
  if (patch.status !== undefined) {
    updatePayload.status = patch.status;
    if (patch.status === 'published' && !currentArticle.publishedAt) {
      updatePayload.publishedAt = serverTimestamp();
    }
  }

  try {
    const batch = writeBatch(db);
    batch.update(articleRef, updatePayload);
    batch.set(auditRef, {
      actorUid: actor.uid,
      actorRoleSnapshot: actor.roleSnapshot,
      universityId: currentArticle.universityId,
      action: auditAction,
      targetType: 'article',
      targetId: articleId,
      reason: (reason || auditAction).slice(0, 400),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `articles/${articleId}`);
    throw err;
  }
}

export async function fetchEditorialAuditLogs(
  universityId: string,
  maxItems = 40,
): Promise<EditorialAuditLog[]> {
  try {
    const q = query(
      collection(db, 'editorialAuditLogs'),
      where('universityId', '==', universityId),
      limit(Math.min(maxItems, 100)),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          actorUid: String(data.actorUid ?? ''),
          actorRoleSnapshot: String(data.actorRoleSnapshot ?? 'editor'),
          universityId: typeof data.universityId === 'string' ? data.universityId : undefined,
          action: String(data.action ?? ''),
          targetType: String(data.targetType ?? ''),
          targetId: String(data.targetId ?? ''),
          reason: typeof data.reason === 'string' ? data.reason : undefined,
          createdAt: toDate(data.createdAt),
        };
      })
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'editorialAuditLogs');
    return [];
  }
}
