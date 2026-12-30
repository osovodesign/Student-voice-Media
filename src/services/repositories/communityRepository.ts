import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '@/src/services/firebase/config';
import { OperationType, handleFirestoreError } from '@/src/services/firebase/errors';
import type { EditorialActor } from '@/src/services/repositories/editorialRepository';
import type {
  Article,
  ArticleBookmark,
  ArticleComment,
  CommentStatus,
  ContentReport,
  ReportReason,
  ReportStatus,
  ReportTargetType,
} from '@/src/types/domain';

export const COMMUNITY_LIMITS = {
  commentMin: 2,
  commentMax: 1500,
  guestNameMin: 2,
  guestNameMax: 32,
  guestEmailMax: 254,
  reportDetailsMax: 600,
  moderationReasonMax: 400,
  resolutionNoteMax: 500,
} as const;

export const REPORT_REASON_OPTIONS: { value: ReportReason; label: string }[] = [
  { value: 'harassment', label: 'Harassment or personal attack' },
  { value: 'spam', label: 'Spam or self-promotion' },
  { value: 'misinformation', label: 'Misinformation or unverified claim' },
  { value: 'hate_speech', label: 'Hate speech or abusive language' },
  { value: 'privacy', label: 'Privacy or personal data concern' },
  { value: 'other', label: 'Other policy concern' },
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

function mapComment(id: string, data: Record<string, unknown>): ArticleComment {
  return {
    id,
    articleId: String(data.articleId ?? ''),
    universityId: String(data.universityId ?? 'sdu'),
    campusId: typeof data.campusId === 'string' && data.campusId.trim() ? data.campusId : undefined,
    authorType: data.authorType === 'guest' ? 'guest' : 'member',
    authorUid: typeof data.authorUid === 'string' && data.authorUid.trim() ? data.authorUid : undefined,
    authorUsernameSnapshot: String(data.authorUsernameSnapshot ?? 'reader'),
    body: String(data.body ?? ''),
    status: (typeof data.status === 'string' ? data.status : 'pending') as CommentStatus,
    moderatedBy:
      typeof data.moderatedBy === 'string' && data.moderatedBy.trim() ? data.moderatedBy : undefined,
    moderationReason:
      typeof data.moderationReason === 'string' && data.moderationReason.trim()
        ? data.moderationReason
        : undefined,
    moderatedAt: toDate(data.moderatedAt),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function mapReport(id: string, data: Record<string, unknown>): ContentReport {
  return {
    id,
    universityId: String(data.universityId ?? 'sdu'),
    targetType: data.targetType === 'comment' ? 'comment' : 'article',
    targetId: String(data.targetId ?? ''),
    articleId: String(data.articleId ?? ''),
    reason: (typeof data.reason === 'string' ? data.reason : 'other') as ReportReason,
    details: typeof data.details === 'string' && data.details.trim() ? data.details : undefined,
    reporterUid:
      typeof data.reporterUid === 'string' && data.reporterUid.trim() ? data.reporterUid : undefined,
    status: (typeof data.status === 'string' ? data.status : 'open') as ReportStatus,
    resolutionNote:
      typeof data.resolutionNote === 'string' && data.resolutionNote.trim()
        ? data.resolutionNote
        : undefined,
    resolvedBy:
      typeof data.resolvedBy === 'string' && data.resolvedBy.trim() ? data.resolvedBy : undefined,
    resolvedAt: toDate(data.resolvedAt),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

export function makeEngagementDocId(articleId: string, uid: string): string {
  return `${articleId}_${uid}`;
}

export async function fetchVisibleComments(articleId: string, maxItems = 100): Promise<ArticleComment[]> {
  try {
    const q = query(
      collection(db, 'comments'),
      where('articleId', '==', articleId),
      where('status', '==', 'visible'),
      limit(Math.min(maxItems, 100)),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => mapComment(docSnap.id, docSnap.data()))
      .sort((a, b) => (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'comments');
    return [];
  }
}

export async function createMemberComment(params: {
  article: Article;
  authorUid: string;
  authorUsername: string;
  body: string;
}): Promise<ArticleComment> {
  const trimmed = params.body.trim().slice(0, COMMUNITY_LIMITS.commentMax);
  if (trimmed.length < COMMUNITY_LIMITS.commentMin) {
    throw new Error('Write at least 2 characters before posting your comment.');
  }

  const commentRef = doc(collection(db, 'comments'));
  const payload: Record<string, unknown> = {
    articleId: params.article.id,
    universityId: params.article.universityId,
    authorType: 'member',
    authorUid: params.authorUid,
    authorUsernameSnapshot: params.authorUsername.slice(0, 32),
    body: trimmed,
    status: 'visible',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (params.article.campusId) {
    payload.campusId = params.article.campusId;
  }

  try {
    await setDoc(commentRef, payload);
    return {
      id: commentRef.id,
      articleId: params.article.id,
      universityId: params.article.universityId,
      campusId: params.article.campusId,
      authorType: 'member',
      authorUid: params.authorUid,
      authorUsernameSnapshot: params.authorUsername.slice(0, 32),
      body: trimmed,
      status: 'visible',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `comments/${commentRef.id}`);
    throw err;
  }
}

export async function createGuestComment(params: {
  article: Article;
  displayName: string;
  email: string;
  body: string;
}): Promise<void> {
  const name = params.displayName.trim().slice(0, COMMUNITY_LIMITS.guestNameMax);
  const email = params.email.trim().toLowerCase().slice(0, COMMUNITY_LIMITS.guestEmailMax);
  const body = params.body.trim().slice(0, COMMUNITY_LIMITS.commentMax);

  if (name.length < COMMUNITY_LIMITS.guestNameMin) {
    throw new Error('Enter a display name between 2 and 32 characters.');
  }
  if (!EMAIL_REGEX.test(email)) {
    throw new Error('Enter a valid email address (kept private for moderation only).');
  }
  if (body.length < COMMUNITY_LIMITS.commentMin) {
    throw new Error('Write at least 2 characters before submitting your comment.');
  }

  const commentRef = doc(collection(db, 'comments'));
  const privateRef = doc(db, 'guestCommentPrivate', commentRef.id);

  const commentPayload: Record<string, unknown> = {
    articleId: params.article.id,
    universityId: params.article.universityId,
    authorType: 'guest',
    authorUsernameSnapshot: name,
    body,
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (params.article.campusId) {
    commentPayload.campusId = params.article.campusId;
  }

  try {
    const batch = writeBatch(db);
    batch.set(commentRef, commentPayload);
    batch.set(privateRef, {
      commentId: commentRef.id,
      articleId: params.article.id,
      email,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `comments/${commentRef.id}`);
    throw err;
  }
}

export async function fetchMemberEngagementState(
  articleId: string,
  uid: string,
): Promise<{ liked: boolean; bookmarked: boolean }> {
  const docId = makeEngagementDocId(articleId, uid);
  try {
    const [likeSnap, bookmarkSnap] = await Promise.all([
      getDoc(doc(db, 'likes', docId)),
      getDoc(doc(db, 'bookmarks', docId)),
    ]);
    return {
      liked: likeSnap.exists(),
      bookmarked: bookmarkSnap.exists(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `likes/${docId}`);
    return { liked: false, bookmarked: false };
  }
}

export async function toggleArticleLike(params: {
  article: Article;
  uid: string;
  currentlyLiked: boolean;
}): Promise<boolean> {
  const likeId = makeEngagementDocId(params.article.id, params.uid);
  const likeRef = doc(db, 'likes', likeId);
  const articleRef = doc(db, 'articles', params.article.id);

  try {
    const batch = writeBatch(db);
    if (params.currentlyLiked) {
      batch.delete(likeRef);
      batch.update(articleRef, { likeCount: increment(-1) });
      await batch.commit();
      return false;
    } else {
      batch.set(likeRef, {
        articleId: params.article.id,
        universityId: params.article.universityId,
        uid: params.uid,
        createdAt: serverTimestamp(),
      });
      batch.update(articleRef, { likeCount: increment(1) });
      await batch.commit();
      return true;
    }
  } catch (err) {
    handleFirestoreError(
      err,
      params.currentlyLiked ? OperationType.DELETE : OperationType.CREATE,
      `likes/${likeId}`,
    );
    throw err;
  }
}

export async function toggleArticleBookmark(params: {
  article: Article;
  uid: string;
  currentlyBookmarked: boolean;
}): Promise<boolean> {
  const bookmarkId = makeEngagementDocId(params.article.id, params.uid);
  const bookmarkRef = doc(db, 'bookmarks', bookmarkId);

  try {
    if (params.currentlyBookmarked) {
      await deleteDoc(bookmarkRef);
      return false;
    } else {
      await setDoc(bookmarkRef, {
        articleId: params.article.id,
        articleSlug: params.article.slug,
        universityId: params.article.universityId,
        uid: params.uid,
        createdAt: serverTimestamp(),
      });
      return true;
    }
  } catch (err) {
    handleFirestoreError(
      err,
      params.currentlyBookmarked ? OperationType.DELETE : OperationType.CREATE,
      `bookmarks/${bookmarkId}`,
    );
    throw err;
  }
}

export async function removeBookmarkById(bookmarkId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'bookmarks', bookmarkId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `bookmarks/${bookmarkId}`);
    throw err;
  }
}

export async function fetchOwnBookmarks(uid: string, maxItems = 50): Promise<ArticleBookmark[]> {
  try {
    const q = query(
      collection(db, 'bookmarks'),
      where('uid', '==', uid),
      limit(Math.min(maxItems, 100)),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          articleId: String(data.articleId ?? ''),
          articleSlug: String(data.articleSlug ?? ''),
          universityId: String(data.universityId ?? 'sdu'),
          uid: String(data.uid ?? uid),
          createdAt: toDate(data.createdAt),
        };
      })
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'bookmarks');
    return [];
  }
}

export async function submitContentReport(params: {
  universityId: string;
  targetType: ReportTargetType;
  targetId: string;
  articleId: string;
  reason: ReportReason;
  details?: string;
  reporterUid?: string;
}): Promise<void> {
  const reportRef = doc(collection(db, 'reports'));
  const details = params.details?.trim().slice(0, COMMUNITY_LIMITS.reportDetailsMax) ?? '';

  const payload: Record<string, unknown> = {
    universityId: params.universityId,
    targetType: params.targetType,
    targetId: params.targetId,
    articleId: params.articleId,
    reason: params.reason,
    status: 'open',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (details) {
    payload.details = details;
  }
  if (params.reporterUid) {
    payload.reporterUid = params.reporterUid;
  }

  try {
    await setDoc(reportRef, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `reports/${reportRef.id}`);
    throw err;
  }
}

// =========================================================================
// EDITORIAL MODERATION QUERIES & ATOMIC ACTIONS
// =========================================================================

export async function fetchModerationReports(
  universityId: string,
  maxItems = 80,
): Promise<ContentReport[]> {
  try {
    const q = query(
      collection(db, 'reports'),
      where('universityId', '==', universityId),
      limit(Math.min(maxItems, 100)),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => mapReport(docSnap.id, docSnap.data()))
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reports');
    return [];
  }
}

export async function fetchModerationComments(
  universityId: string,
  maxItems = 100,
): Promise<ArticleComment[]> {
  try {
    const q = query(
      collection(db, 'comments'),
      where('universityId', '==', universityId),
      limit(Math.min(maxItems, 100)),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => mapComment(docSnap.id, docSnap.data()))
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'comments');
    return [];
  }
}

export async function fetchModerationCounts(
  universityId: string,
): Promise<{ openReports: number; pendingComments: number }> {
  try {
    const [reportsSnap, commentsSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'reports'),
          where('universityId', '==', universityId),
          where('status', 'in', ['open', 'reviewing']),
          limit(100),
        ),
      ),
      getDocs(
        query(
          collection(db, 'comments'),
          where('universityId', '==', universityId),
          where('status', '==', 'pending'),
          limit(100),
        ),
      ),
    ]);
    return {
      openReports: reportsSnap.size,
      pendingComments: commentsSnap.size,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reports');
    return { openReports: 0, pendingComments: 0 };
  }
}

export async function moderateComment(params: {
  comment: ArticleComment;
  nextStatus: CommentStatus;
  actor: EditorialActor;
  reason?: string;
}): Promise<void> {
  const { comment, nextStatus, actor } = params;
  if (comment.status === nextStatus) return;

  const trimmedReason = params.reason?.trim().slice(0, COMMUNITY_LIMITS.moderationReasonMax) ?? '';
  const commentRef = doc(db, 'comments', comment.id);
  const articleRef = doc(db, 'articles', comment.articleId);
  const auditRef = doc(collection(db, 'editorialAuditLogs'));

  const wasVisible = comment.status === 'visible';
  const willBeVisible = nextStatus === 'visible';

  try {
    const batch = writeBatch(db);
    const updatePayload: Record<string, unknown> = {
      status: nextStatus,
      moderatedBy: actor.uid,
      moderatedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (trimmedReason) {
      updatePayload.moderationReason = trimmedReason;
    }
    batch.update(commentRef, updatePayload);

    if (!wasVisible && willBeVisible) {
      batch.update(articleRef, { commentCount: increment(1) });
    } else if (wasVisible && !willBeVisible) {
      batch.update(articleRef, { commentCount: increment(-1) });
    }

    batch.set(auditRef, {
      actorUid: actor.uid,
      actorRoleSnapshot: actor.roleSnapshot,
      universityId: comment.universityId,
      action: `comment_${nextStatus}`,
      targetType: 'comment',
      targetId: comment.id,
      reason: (trimmedReason || `Changed comment status from ${comment.status} to ${nextStatus}`).slice(0, 400),
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `comments/${comment.id}`);
    throw err;
  }
}

export async function updateReportStatus(params: {
  report: ContentReport;
  nextStatus: ReportStatus;
  actor: EditorialActor;
  resolutionNote?: string;
}): Promise<void> {
  const { report, nextStatus, actor } = params;
  const trimmedNote = params.resolutionNote?.trim().slice(0, COMMUNITY_LIMITS.resolutionNoteMax) ?? '';
  const reportRef = doc(db, 'reports', report.id);
  const auditRef = doc(collection(db, 'editorialAuditLogs'));

  const updatePayload: Record<string, unknown> = {
    status: nextStatus,
    updatedAt: serverTimestamp(),
  };
  if (trimmedNote) {
    updatePayload.resolutionNote = trimmedNote;
  }
  if (nextStatus === 'actioned' || nextStatus === 'dismissed') {
    updatePayload.resolvedBy = actor.uid;
    updatePayload.resolvedAt = serverTimestamp();
  }

  try {
    const batch = writeBatch(db);
    batch.update(reportRef, updatePayload);
    batch.set(auditRef, {
      actorUid: actor.uid,
      actorRoleSnapshot: actor.roleSnapshot,
      universityId: report.universityId,
      action: `report_${nextStatus}`,
      targetType: 'report',
      targetId: report.id,
      reason: (trimmedNote || `Marked report ${nextStatus}`).slice(0, 400),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `reports/${report.id}`);
    throw err;
  }
}
