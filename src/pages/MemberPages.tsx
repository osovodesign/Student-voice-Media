import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ExternalLink, PenSquare, Search } from 'lucide-react';
import {
  ACCOUNT_TYPE_OPTIONS,
  INITIAL_UNIVERSITY,
  USER_ROLE_LABELS,
} from '@/src/app/config/constants';
import { useAuth } from '@/src/app/providers/AuthProvider';
import { useTaxonomy } from '@/src/app/providers/TaxonomyProvider';
import { Button, ButtonLink } from '@/src/components/ui/Button';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { FormField, Input, Select, Textarea } from '@/src/components/ui/FormField';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/src/components/ui/StateViews';
import { SemanticNotice, StatusLabel } from '@/src/components/ui/StatusLabel';
import { getFriendlyErrorMessage } from '@/src/services/firebase/errors';
import {
  fetchOwnSubmissions,
  formatSubmissionDate,
} from '@/src/services/repositories/submissionRepository';
import {
  fetchOwnNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/src/services/repositories/notificationRepository';
import {
  changeOwnUsername,
  fetchOwnCorrespondentAssignments,
  isUsernameAvailable,
  updateOwnPublicProfile,
  validateUsernameFormat,
} from '@/src/services/repositories/userRepository';
import {
  fetchPublishedArticleBySlug,
  formatPublishedDate,
} from '@/src/services/repositories/articleRepository';
import {
  fetchOwnBookmarks,
  removeBookmarkById,
} from '@/src/services/repositories/communityRepository';
import type {
  AccountType,
  AppNotification,
  Article,
  ArticleBookmark,
  CorrespondentAssignment,
  ProfileVisibility,
  Submission,
  SubmissionStatus,
} from '@/src/types/domain';

export { SubmissionEditorPage as NewSubmissionPage } from '@/src/pages/SubmissionEditorPage';

const STATUS_FILTER_OPTIONS: { value: 'all' | SubmissionStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'draft', label: 'Draft' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'revision_requested', label: 'Revision Requested' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'published', label: 'Published' },
];

export function MemberDashboardPage() {
  const { publicProfile, roles, isContributor, isAdmin } = useAuth();
  const { categories, campuses, isSeededInFirestore } = useTaxonomy();
  const [assignments, setAssignments] = useState<CorrespondentAssignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loadingSubs, setLoadingSubs] = useState(false);

  useEffect(() => {
    let active = true;
    if (!publicProfile?.uid) return;
    fetchOwnCorrespondentAssignments(publicProfile.uid)
      .then((list) => {
        if (active) setAssignments(list.filter((a) => a.status === 'active'));
      })
      .catch(() => {
        // Non-blocking
      });
    return () => {
      active = false;
    };
  }, [publicProfile?.uid]);

  useEffect(() => {
    let active = true;
    if (!publicProfile?.uid || !isContributor) {
      setSubmissions([]);
      setLoadingSubs(false);
      return;
    }
    setLoadingSubs(true);
    fetchOwnSubmissions(publicProfile.uid)
      .then((list) => {
        if (active) setSubmissions(list);
      })
      .catch(() => {
        if (active) setSubmissions([]);
      })
      .finally(() => {
        if (active) setLoadingSubs(false);
      });
    return () => {
      active = false;
    };
  }, [publicProfile?.uid, isContributor]);

  const campusName = campuses.find((c) => c.id === publicProfile?.campusId)?.name;

  const stats = useMemo(() => {
    return {
      drafts: submissions.filter((s) => s.status === 'draft').length,
      inReview: submissions.filter(
        (s) => s.status === 'submitted' || s.status === 'under_review',
      ).length,
      needsRevision: submissions.filter((s) => s.status === 'revision_requested').length,
      published: submissions.filter((s) => s.status === 'published').length,
    };
  }, [submissions]);

  const recentSubmissions = submissions.slice(0, 4);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[#DED8CE] pb-6">
        <div className="space-y-1.5">
          <p className="text-[0.8125rem] font-medium text-[#706C68]">
            {roles.map((r) => USER_ROLE_LABELS[r]).join(' · ')}
            {campusName ? ` · ${campusName} Campus (Self-declared)` : ''}
          </p>
          <h1 className="type-h1 text-[#242323]">
            Welcome, {publicProfile ? `@${publicProfile.username}` : 'member'}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-[0.875rem] text-[#706C68]">
            {publicProfile && (
              <Link
                to={`/people/${publicProfile.username}`}
                className="inline-flex items-center gap-1 font-medium text-[#702B3A] hover:underline"
              >
                <span>View public profile</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
            <Link to="/account/profile" className="hover:text-[#702B3A] hover:underline">
              Edit profile &amp; username
            </Link>
          </div>
        </div>

        <ButtonLink to="/account/submissions/new" variant="primary">
          <span className="inline-flex items-center gap-2">
            <PenSquare className="h-4 w-4" aria-hidden="true" />
            Submit a story
          </span>
        </ButtonLink>
      </div>

      {isAdmin && !isSeededInFirestore && (
        <SemanticNotice
          tone="info"
          title="Administrator setup step available"
          description="Seed Southern Delta University, Ozoro, Orerokpe, and the 6 initial editorial categories in the Editorial Desk → Categories & Campuses."
        />
      )}

      {!isContributor && (
        <SemanticNotice
          tone="info"
          title="Member account active"
          description="Your account currently has Registered Member permissions. Contributor permission is assigned by an administrator before stories can be submitted for editorial review."
        />
      )}

      {assignments.length > 0 && (
        <div className="rounded-[10px] border border-[#DED8CE] bg-white p-5 space-y-2">
          <h2 className="type-h4 text-[#242323]">Active Campus Correspondent Assignments</h2>
          <p className="text-[0.875rem] text-[#706C68]">
            Assigned coverage:{' '}
            {assignments
              .map((a) => campuses.find((c) => c.id === a.campusId)?.name ?? a.campusId)
              .join(', ')}
          </p>
        </div>
      )}

      {isContributor && (
        <section className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-[10px] border border-[#DED8CE] bg-white p-4">
              <p className="text-[0.8125rem] text-[#706C68]">Drafts</p>
              <p className="mt-1 font-editorial text-[1.75rem] leading-none text-[#242323] tabular-nums">
                {stats.drafts}
              </p>
            </div>
            <div className="rounded-[10px] border border-[#DED8CE] bg-white p-4">
              <p className="text-[0.8125rem] text-[#706C68]">In review</p>
              <p className="mt-1 font-editorial text-[1.75rem] leading-none text-[#242323] tabular-nums">
                {stats.inReview}
              </p>
            </div>
            <div className="rounded-[10px] border border-[#DED8CE] bg-white p-4">
              <p className="text-[0.8125rem] text-[#706C68]">Needs revision</p>
              <p className="mt-1 font-editorial text-[1.75rem] leading-none text-[#8C5B0E] tabular-nums">
                {stats.needsRevision}
              </p>
            </div>
            <div className="rounded-[10px] border border-[#DED8CE] bg-white p-4">
              <p className="text-[0.8125rem] text-[#706C68]">Published</p>
              <p className="mt-1 font-editorial text-[1.75rem] leading-none text-[#28734D] tabular-nums">
                {stats.published}
              </p>
            </div>
          </div>

          <div className="rounded-[10px] border border-[#DED8CE] bg-white p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED8CE] pb-3">
              <h2 className="type-h4 text-[#242323]">Recent Submissions</h2>
              <Link
                to="/account/submissions"
                className="text-[0.875rem] font-medium text-[#702B3A] hover:underline"
              >
                View all submissions
              </Link>
            </div>

            {loadingSubs ? (
              <LoadingSkeleton variant="table" count={3} />
            ) : recentSubmissions.length === 0 ? (
              <EmptyState
                title="You haven't submitted a story yet."
                description="Start a private draft and submit it when ready for editorial review."
                action={
                  <ButtonLink to="/account/submissions/new" variant="primary" size="sm">
                    Start a draft
                  </ButtonLink>
                }
              />
            ) : (
              <ul className="divide-y divide-[#DED8CE]">
                {recentSubmissions.map((sub) => {
                  const category = categories.find((c) => c.id === sub.categoryId);
                  const canEdit = sub.status === 'draft' || sub.status === 'revision_requested';
                  return (
                    <li
                      key={sub.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <StatusLabel status={sub.status} />
                          <span className="text-[0.8125rem] text-[#706C68]">
                            {category?.shortLabel ?? category?.name ?? sub.categoryId}
                          </span>
                        </div>
                        <Link
                          to={`/account/submissions/${sub.id}`}
                          className="block font-editorial text-[1.125rem] leading-snug text-[#242323] hover:text-[#702B3A] truncate"
                        >
                          {sub.title}
                        </Link>
                        <p className="text-[0.8125rem] text-[#706C68] tabular-nums">
                          Updated {formatSubmissionDate(sub.updatedAt)}
                        </p>
                      </div>

                      <div className="shrink-0">
                        <ButtonLink
                          to={
                            canEdit
                              ? `/account/submissions/${sub.id}/edit`
                              : `/account/submissions/${sub.id}`
                          }
                          variant={sub.status === 'revision_requested' ? 'primary' : 'secondary'}
                          size="sm"
                        >
                          {sub.status === 'revision_requested'
                            ? 'Revise'
                            : sub.status === 'draft'
                            ? 'Edit draft'
                            : 'View status'}
                        </ButtonLink>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {!isContributor && (
          <EmptyState
            title="Contributor stories"
            description="Once an administrator enables Contributor access, your private drafts and submitted stories will appear here."
            action={
              <ButtonLink to="/contact" variant="secondary" size="sm">
                Contact editorial desk
              </ButtonLink>
            }
          />
        )}

        <EmptyState
          title="No saved stories yet"
          description="Bookmark published articles from Ozoro or Orerokpe to keep a private reading list here."
          action={
            <ButtonLink to="/" variant="secondary" size="sm">
              Browse stories
            </ButtonLink>
          }
        />
      </div>
    </div>
  );
}

export function MySubmissionsPage() {
  const { publicProfile, isContributor } = useAuth();
  const { categories, campuses } = useTaxonomy();

  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | SubmissionStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadSubmissions = async () => {
    if (!publicProfile?.uid || !isContributor) {
      setSubmissions([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await fetchOwnSubmissions(publicProfile.uid);
      setSubmissions(list);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Unable to load your submissions right now.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSubmissions();
  }, [publicProfile?.uid, isContributor]);

  const countsByStatus = useMemo(() => {
    const map: Record<string, number> = { all: submissions.length };
    for (const sub of submissions) {
      map[sub.status] = (map[sub.status] ?? 0) + 1;
    }
    return map;
  }, [submissions]);

  const filteredSubmissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return submissions.filter((sub) => {
      if (statusFilter !== 'all' && sub.status !== statusFilter) return false;
      if (!q) return true;
      return (
        sub.title.toLowerCase().includes(q) ||
        (sub.summary ?? '').toLowerCase().includes(q)
      );
    });
  }, [submissions, statusFilter, searchQuery]);

  if (!isContributor) {
    return (
      <div className="space-y-6">
        <div className="border-b border-[#DED8CE] pb-5 space-y-1">
          <h1 className="type-h2 text-[#242323]">My Submissions</h1>
          <p className="text-[0.9375rem] text-[#706C68]">
            Track every stage of your drafts and submitted stories from review to publication.
          </p>
        </div>

        <EmptyState
          title="Contributor access is required to submit stories"
          description="You are signed in as a Registered Member. Ask an SVM administrator to enable Contributor or Campus Correspondent permission on your account."
          action={
            <ButtonLink to="/contact" variant="primary" size="sm">
              Contact editorial desk
            </ButtonLink>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[#DED8CE] pb-5">
        <div className="space-y-1">
          <h1 className="type-h2 text-[#242323]">My Submissions</h1>
          <p className="text-[0.9375rem] text-[#706C68]">
            Track every stage of your drafts and submitted stories from review to publication.
          </p>
        </div>
        <ButtonLink to="/account/submissions/new" variant="primary" size="sm">
          <span className="inline-flex items-center gap-1.5">
            <PenSquare className="h-4 w-4" aria-hidden="true" />
            Submit a story
          </span>
        </ButtonLink>
      </div>

      {/* Filters */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 border-b border-[#DED8CE] pb-3">
          {STATUS_FILTER_OPTIONS.map((opt) => {
            const active = statusFilter === opt.value;
            const count = countsByStatus[opt.value] ?? 0;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`min-h-[36px] px-3 py-1.5 rounded-[5px] text-[0.8125rem] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#702B3A] text-white'
                    : 'bg-white border border-[#DED8CE] text-[#242323] hover:bg-[#E8E1D6]/60'
                }`}
              >
                {opt.label}{' '}
                <span className={`tabular-nums ${active ? 'text-white/80' : 'text-[#706C68]'}`}>
                  ({count})
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#706C68]"
            aria-hidden="true"
          />
          <Input
            id="submissions-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search your headlines or summaries..."
            className="pl-9"
          />
        </div>
      </div>

      {loading ? (
        <div className="rounded-[10px] border border-[#DED8CE] bg-white p-6 space-y-4">
          <LoadingSkeleton variant="table" count={5} />
        </div>
      ) : error ? (
        <ErrorState
          title="Could not load submissions"
          description={error}
          onRetry={() => void loadSubmissions()}
        />
      ) : filteredSubmissions.length === 0 ? (
        submissions.length === 0 ? (
          <EmptyState
            title="You haven't submitted a story yet."
            description="Drafts and submitted stories will appear here with contributor-visible editorial feedback and full status history."
            action={
              <ButtonLink to="/account/submissions/new" variant="primary" size="sm">
                Create your first draft
              </ButtonLink>
            }
          />
        ) : (
          <EmptyState
            title="No submissions match these filters"
            description="Try selecting All statuses or clearing your search query."
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setStatusFilter('all');
                  setSearchQuery('');
                }}
              >
                Reset filters
              </Button>
            }
          />
        )
      ) : (
        <div className="space-y-4">
          {filteredSubmissions.map((sub) => {
            const category = categories.find((c) => c.id === sub.categoryId);
            const campus = campuses.find((c) => c.id === sub.campusId);
            const feedbackText =
              sub.status === 'rejected'
                ? sub.rejectionReason || sub.editorFeedback
                : sub.editorFeedback;

            const actionLabel =
              sub.status === 'draft'
                ? 'Continue editing'
                : sub.status === 'revision_requested'
                ? 'Revise & resubmit'
                : sub.status === 'published' && sub.linkedArticleId
                ? 'View published story'
                : 'View details';

            const actionHref =
              sub.status === 'draft' || sub.status === 'revision_requested'
                ? `/account/submissions/${sub.id}/edit`
                : sub.status === 'published' && sub.linkedArticleId
                ? `/stories/${sub.linkedArticleId}`
                : `/account/submissions/${sub.id}`;

            return (
              <article
                key={sub.id}
                className="rounded-[10px] border border-[#DED8CE] bg-white p-5 sm:p-6 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5 text-[0.8125rem] text-[#706C68]">
                      <StatusLabel status={sub.status} />
                      <span className="font-medium text-[#702B3A]">
                        {category?.name ?? sub.categoryId}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{campus ? campus.name : 'All SDU'}</span>
                    </div>

                    <h2 className="type-h4 text-[#242323]">
                      <Link
                        to={`/account/submissions/${sub.id}`}
                        className="hover:text-[#702B3A] transition-colors"
                      >
                        {sub.title}
                      </Link>
                    </h2>

                    {sub.summary && (
                      <p className="text-[0.875rem] text-[#706C68] line-clamp-2">
                        {sub.summary}
                      </p>
                    )}

                    <p className="text-[0.8125rem] text-[#706C68] tabular-nums">
                      Updated {formatSubmissionDate(sub.updatedAt, true)}
                      {sub.submittedAt && ` · Submitted ${formatSubmissionDate(sub.submittedAt)}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <ButtonLink
                      to={actionHref}
                      variant={
                        sub.status === 'revision_requested' || sub.status === 'draft'
                          ? 'primary'
                          : 'secondary'
                      }
                      size="sm"
                    >
                      {actionLabel}
                    </ButtonLink>
                    {(sub.status === 'draft' ||
                      sub.status === 'revision_requested' ||
                      (sub.status === 'published' && sub.linkedArticleId)) && (
                      <ButtonLink
                        to={`/account/submissions/${sub.id}`}
                        variant="tertiary"
                        size="sm"
                      >
                        History
                      </ButtonLink>
                    )}
                  </div>
                </div>

                {feedbackText && (
                  <div className="rounded-[8px] border border-[#DED8CE] bg-[#F7F4ED] px-4 py-3 text-[0.875rem] text-[#242323]">
                    <span className="font-semibold text-[#702B3A]">Editorial feedback: </span>
                    <span className="line-clamp-2">{feedbackText}</span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function SavedStoriesPage() {
  const { publicProfile } = useAuth();
  const { categories, campuses } = useTaxonomy();

  const [entries, setEntries] = useState<Array<{ bookmark: ArticleBookmark; article: Article | null }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [removingId, setRemovingId] = useState<string | null>(null);

  const loadSaved = async () => {
    if (!publicProfile?.uid) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const bookmarks = await fetchOwnBookmarks(publicProfile.uid, 50);
      const resolved = await Promise.all(
        bookmarks.map(async (bookmark) => {
          try {
            const article = await fetchPublishedArticleBySlug(bookmark.articleSlug);
            return { bookmark, article };
          } catch {
            return { bookmark, article: null };
          }
        }),
      );
      setEntries(resolved);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not load your saved stories.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSaved();
  }, [publicProfile?.uid]);

  const handleRemove = async (bookmarkId: string) => {
    setRemovingId(bookmarkId);
    try {
      await removeBookmarkById(bookmarkId);
      setEntries((prev) => prev.filter((item) => item.bookmark.id !== bookmarkId));
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not remove bookmark.'));
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#DED8CE] pb-5 space-y-1">
        <h1 className="type-h2 text-[#242323]">Saved Stories</h1>
        <p className="text-[0.9375rem] text-[#706C68]">
          Your private reading list across Ozoro and Orerokpe stories. Only you can view or manage
          these bookmarks.
        </p>
      </div>

      {loading ? (
        <LoadingSkeleton variant="table" count={4} />
      ) : error ? (
        <ErrorState description={error} onRetry={() => void loadSaved()} />
      ) : entries.length === 0 ? (
        <EmptyState
          title="No saved articles yet"
          description="Articles you bookmark while signed in will appear privately here."
          action={
            <ButtonLink to="/" variant="secondary" size="sm">
              Explore latest stories
            </ButtonLink>
          }
        />
      ) : (
        <ul className="divide-y divide-[#DED8CE] rounded-[10px] border border-[#DED8CE] bg-white overflow-hidden">
          {entries.map(({ bookmark, article }) => {
            const cat = article
              ? categories.find((c) => c.id === article.categoryId || c.slug === article.categoryId)
              : undefined;
            const camp = article?.campusId
              ? campuses.find((c) => c.id === article.campusId || c.slug === article.campusId)
              : undefined;

            return (
              <li
                key={bookmark.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  {article ? (
                    <>
                      <div className="flex flex-wrap items-center gap-2 text-[0.75rem] text-[#706C68]">
                        <span className="font-semibold text-[#702B3A]">
                          {cat?.shortLabel ?? cat?.name ?? article.categoryId}
                        </span>
                        {camp && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{camp.name}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{formatPublishedDate(article.publishedAt ?? article.createdAt)}</span>
                      </div>
                      <Link
                        to={`/stories/${article.slug}`}
                        className="block font-editorial text-[1.1875rem] text-[#242323] hover:text-[#702B3A]"
                      >
                        {article.title}
                      </Link>
                      <p className="text-[0.875rem] text-[#706C68] line-clamp-2">
                        {article.summary}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-[0.9375rem] font-medium text-[#242323]">
                        Article no longer available
                      </p>
                      <p className="text-[0.8125rem] text-[#706C68]">
                        Saved reference: {bookmark.articleSlug} (may have been unpublished or archived).
                      </p>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {article && (
                    <ButtonLink to={`/stories/${article.slug}`} variant="secondary" size="sm">
                      Read story
                    </ButtonLink>
                  )}
                  <Button
                    variant="tertiary"
                    size="sm"
                    loading={removingId === bookmark.id}
                    onClick={() => void handleRemove(bookmark.id)}
                  >
                    Remove
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function NotificationsPage() {
  const { publicProfile } = useAuth();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = async () => {
    if (!publicProfile?.uid) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await fetchOwnNotifications(publicProfile.uid);
      setItems(list);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Unable to load notifications.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadNotifications();
  }, [publicProfile?.uid]);

  const handleMarkRead = async (id: string) => {
    try {
      await markNotificationRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    } catch {
      // Non-blocking
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead(items);
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // Non-blocking
    }
  };

  const unreadCount = items.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DED8CE] pb-5">
        <div className="space-y-1">
          <h1 className="type-h2 text-[#242323]">Notifications</h1>
          <p className="text-[0.9375rem] text-[#706C68]">
            Submission updates, revision requests, and publication notices appear here.
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="secondary" size="sm" onClick={() => void handleMarkAllRead()}>
            Mark all as read ({unreadCount})
          </Button>
        )}
      </div>

      {loading ? (
        <LoadingSkeleton variant="table" count={4} />
      ) : error ? (
        <ErrorState description={error} onRetry={() => void loadNotifications()} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No notifications yet"
          description="When you submit a story or receive editorial feedback, status updates will be listed here newest first."
        />
      ) : (
        <ul className="divide-y divide-[#DED8CE] rounded-[10px] border border-[#DED8CE] bg-white overflow-hidden">
          {items.map((item) => (
            <li
              key={item.id}
              className={`p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                item.isRead ? 'bg-white' : 'bg-[#F7F4ED]'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  {!item.isRead && (
                    <span
                      aria-label="Unread"
                      className="h-2 w-2 rounded-full bg-[#702B3A] shrink-0"
                    />
                  )}
                  <p className="text-[0.9375rem] font-semibold text-[#242323]">{item.title}</p>
                </div>
                <p className="text-[0.875rem] text-[#706C68]">{item.message}</p>
                <p className="text-[0.75rem] text-[#706C68] tabular-nums">
                  {formatSubmissionDate(item.createdAt, true)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {item.targetPath && (
                  <ButtonLink
                    to={item.targetPath}
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      if (!item.isRead) void handleMarkRead(item.id);
                    }}
                  >
                    Open
                  </ButtonLink>
                )}
                {!item.isRead && (
                  <Button
                    variant="tertiary"
                    size="sm"
                    onClick={() => void handleMarkRead(item.id)}
                  >
                    Mark read
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ProfileSettingsPage() {
  const { publicProfile, privateUser, firebaseUser, refreshUserRecords } = useAuth();
  const { campuses, isSeededInFirestore } = useTaxonomy();

  const [displayName, setDisplayName] = useState(publicProfile?.displayName ?? '');
  const [bio, setBio] = useState(publicProfile?.bio ?? '');
  const [accountType, setAccountType] = useState<AccountType>(
    publicProfile?.accountType ?? 'sdu_student',
  );
  const [campusId, setCampusId] = useState(publicProfile?.campusId ?? '');
  const [profileVisibility, setProfileVisibility] = useState<ProfileVisibility>(
    publicProfile?.profileVisibility ?? 'public',
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileStatus, setProfileStatus] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  const [nextUsername, setNextUsername] = useState(publicProfile?.username ?? '');
  const [usernameConfirmOpen, setUsernameConfirmOpen] = useState(false);
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [savingUsername, setSavingUsername] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<{
    tone: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!publicProfile) return;
    setDisplayName(publicProfile.displayName ?? '');
    setBio(publicProfile.bio ?? '');
    setAccountType(publicProfile.accountType);
    setCampusId(publicProfile.campusId ?? '');
    setProfileVisibility(publicProfile.profileVisibility);
    setNextUsername(publicProfile.username);
  }, [publicProfile]);

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault();
    if (!publicProfile) return;
    setSavingProfile(true);
    setProfileStatus(null);
    try {
      await updateOwnPublicProfile(publicProfile.uid, {
        displayName,
        bio,
        accountType,
        universityId: isSeededInFirestore && campusId ? INITIAL_UNIVERSITY.id : '',
        campusId: isSeededInFirestore ? campusId : '',
        profileVisibility,
      });
      await refreshUserRecords();
      setProfileStatus({
        tone: 'success',
        message: 'Public profile updated.',
      });
    } catch (error) {
      setProfileStatus({
        tone: 'error',
        message: getFriendlyErrorMessage(error, 'Could not save your public profile.'),
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRequestUsernameChange = async () => {
    if (!publicProfile) return;
    setUsernameStatus(null);
    const err = validateUsernameFormat(nextUsername);
    if (err) {
      setUsernameStatus({ tone: 'error', message: err });
      return;
    }
    if (nextUsername.trim().toLowerCase() === publicProfile.usernameLower) {
      setUsernameStatus({ tone: 'info', message: 'Enter a different username to update it.' });
      return;
    }
    setCheckingUsername(true);
    try {
      const available = await isUsernameAvailable(nextUsername);
      if (!available) {
        setUsernameStatus({ tone: 'error', message: 'That username is already taken.' });
      } else {
        setUsernameConfirmOpen(true);
      }
    } catch (error) {
      setUsernameStatus({
        tone: 'error',
        message: getFriendlyErrorMessage(error, 'Could not verify username availability.'),
      });
    } finally {
      setCheckingUsername(false);
    }
  };

  const handleConfirmUsernameChange = async () => {
    if (!publicProfile) return;
    setSavingUsername(true);
    setUsernameStatus(null);
    try {
      await changeOwnUsername(publicProfile.uid, publicProfile.usernameLower, nextUsername);
      await refreshUserRecords();
      setUsernameConfirmOpen(false);
      setUsernameStatus({
        tone: 'success',
        message: `Your username is now @${nextUsername.trim()}.`,
      });
    } catch (error) {
      setUsernameConfirmOpen(false);
      setUsernameStatus({
        tone: 'error',
        message: getFriendlyErrorMessage(error, 'Could not transfer username claim.'),
      });
    } finally {
      setSavingUsername(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#DED8CE] pb-5 space-y-1">
        <h1 className="type-h2 text-[#242323]">Profile &amp; Settings</h1>
        <p className="text-[0.9375rem] text-[#706C68]">
          Public profile details live in <code>publicProfiles</code>, strictly separated from your
          private account email in <code>privateUsers</code>.
        </p>
      </div>

      {/* Public Profile Form */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-[10px] border border-[#DED8CE] bg-white p-6 sm:p-8 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="type-h4 text-[#242323]">Public Profile Details</h2>
          {publicProfile && (
            <Link
              to={`/people/${publicProfile.username}`}
              className="text-[0.875rem] font-medium text-[#702B3A] hover:underline"
            >
              View /people/{publicProfile.username}
            </Link>
          )}
        </div>

        {profileStatus && (
          <SemanticNotice
            tone={profileStatus.tone}
            title={profileStatus.tone === 'success' ? 'Changes saved' : 'Update failed'}
            description={profileStatus.message}
          />
        )}

        <FormField id="profile-display-name" label="Display name" optional>
          <Input
            id="profile-display-name"
            maxLength={60}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Optional public display name"
          />
        </FormField>

        <FormField id="profile-bio" label="Bio" optional helperText="Up to 300 characters.">
          <Textarea
            id="profile-bio"
            rows={3}
            maxLength={300}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share a brief note for readers"
          />
        </FormField>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FormField id="profile-type" label="Account type">
            <Select
              id="profile-type"
              value={accountType}
              onChange={(e) => setAccountType(e.target.value as AccountType)}
            >
              {ACCOUNT_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField
            id="profile-campus"
            label="Self-declared campus"
            optional
            helperText={isSeededInFirestore ? undefined : 'Available after SDU seed.'}
          >
            <Select
              id="profile-campus"
              value={campusId}
              disabled={!isSeededInFirestore}
              onChange={(e) => setCampusId(e.target.value)}
            >
              <option value="">None selected</option>
              {campuses.map((campus) => (
                <option key={campus.id} value={campus.id}>
                  {campus.name}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField id="profile-visibility" label="Profile visibility">
            <Select
              id="profile-visibility"
              value={profileVisibility}
              onChange={(e) => setProfileVisibility(e.target.value as ProfileVisibility)}
            >
              <option value="public">Public</option>
              <option value="limited">Limited (owner &amp; admins only)</option>
            </Select>
          </FormField>
        </div>

        <div className="pt-2">
          <Button type="submit" variant="primary" loading={savingProfile}>
            Save public profile
          </Button>
        </div>
      </form>

      {/* Atomic Username Transfer */}
      <div className="rounded-[10px] border border-[#DED8CE] bg-white p-6 sm:p-8 space-y-4">
        <div className="space-y-1">
          <h2 className="type-h4 text-[#242323]">Public Username</h2>
          <p className="text-[0.875rem] text-[#706C68]">
            Changing your username atomically reserves the new name and releases your previous
            claim.
          </p>
        </div>

        {usernameStatus && (
          <SemanticNotice
            tone={usernameStatus.tone}
            title={
              usernameStatus.tone === 'success'
                ? 'Username updated'
                : usernameStatus.tone === 'info'
                ? 'No change needed'
                : 'Username unavailable'
            }
            description={usernameStatus.message}
          />
        )}

        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="flex-1">
            <FormField
              id="profile-username"
              label="Username"
              helperText="3–24 letters, numbers, or underscores."
            >
              <Input
                id="profile-username"
                value={nextUsername}
                onChange={(e) => setNextUsername(e.target.value)}
              />
            </FormField>
          </div>
          <Button
            variant="secondary"
            loading={checkingUsername}
            onClick={() => void handleRequestUsernameChange()}
          >
            Change username
          </Button>
        </div>
      </div>

      {/* Private Account Information (Owner Only) */}
      <div className="rounded-[10px] border border-[#DED8CE] bg-white p-6 sm:p-8 space-y-4">
        <div className="space-y-1">
          <h2 className="type-h4 text-[#242323]">Private Account Information</h2>
          <p className="text-[0.875rem] text-[#706C68]">
            Visible only to you and authorised system operations. Never displayed on public
            profiles or articles.
          </p>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[#DED8CE] pt-4 text-[0.875rem]">
          <div>
            <dt className="text-[#706C68]">Private email</dt>
            <dd className="mt-1 font-medium text-[#242323] break-all">
              {privateUser?.email ?? firebaseUser?.email ?? '—'}
            </dd>
          </div>
          <div>
            <dt className="text-[#706C68]">Email verification</dt>
            <dd className="mt-1 inline-flex items-center gap-1.5 font-medium text-[#28734D]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{firebaseUser?.emailVerified ? 'Verified' : 'Pending verification'}</span>
            </dd>
          </div>
          <div>
            <dt className="text-[#706C68]">Account status</dt>
            <dd className="mt-1 font-medium text-[#242323] capitalize">
              {privateUser?.accountStatus ?? 'active'}
            </dd>
          </div>
        </dl>
      </div>

      <ConfirmDialog
        open={usernameConfirmOpen}
        title="Confirm username change?"
        description={`Your public profile URL will move to /people/${nextUsername.trim()} and your previous username will be released.`}
        confirmLabel="Confirm change"
        loading={savingUsername}
        onConfirm={() => void handleConfirmUsernameChange()}
        onCancel={() => setUsernameConfirmOpen(false)}
      />
    </div>
  );
}
