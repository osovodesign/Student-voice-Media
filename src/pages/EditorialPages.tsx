import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Database, ExternalLink, PauseCircle, PenSquare, Plus, Search, ShieldCheck, Star, Pin } from 'lucide-react';
import {
  INITIAL_CATEGORIES,
  INITIAL_UNIVERSITY,
  USER_ROLE_LABELS,
} from '@/src/app/config/constants';
import { useAuth } from '@/src/app/providers/AuthProvider';
import { useTaxonomy } from '@/src/app/providers/TaxonomyProvider';
import { Button, ButtonLink } from '@/src/components/ui/Button';
import { CampusFilter } from '@/src/components/ui/CampusFilter';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { FormField, Input, Select } from '@/src/components/ui/FormField';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/src/components/ui/StateViews';
import { SemanticNotice, StatusLabel } from '@/src/components/ui/StatusLabel';
import {
  FIREBASE_PROJECT_ID,
  FIRESTORE_DATABASE_ID,
} from '@/src/services/firebase/config';
import { getFriendlyErrorMessage } from '@/src/services/firebase/errors';
import { formatPublishedDate } from '@/src/services/repositories/articleRepository';
import { fetchModerationCounts } from '@/src/services/repositories/communityRepository';
import {
  fetchAllArticlesForEditorial,
  fetchEditorialAuditLogs,
  fetchEditorialMetrics,
  fetchEditorialSubmissions,
  updateEditorialArticle,
  type EditorialMetrics,
} from '@/src/services/repositories/editorialRepository';
import { formatSubmissionDate } from '@/src/services/repositories/submissionRepository';
import {
  fetchAllTaxonomyForAdmin,
  seedInitialInstitutionData,
  toggleCampusStatus,
  toggleCategoryStatus,
  type TaxonomyBundle,
} from '@/src/services/repositories/taxonomyRepository';
import {
  adminCreateCorrespondentAssignment,
  adminEndCorrespondentAssignment,
  adminUpdateAccountStatus,
  adminUpdateUserRoles,
  fetchAdminUsersDirectory,
  type AdminUserDirectoryRow,
  type AdminUsersPayload,
} from '@/src/services/repositories/userRepository';
import type {
  Article,
  ArticleStatus,
  CampusFilterValue,
  EditorialAuditLog,
  RecordStatus,
  Submission,
  SubmissionStatus,
  UserRole,
} from '@/src/types/domain';

const ALL_ROLES: UserRole[] = ['member', 'contributor', 'correspondent', 'editor', 'admin'];

function RecordStatusChip({ status }: { status: RecordStatus }) {
  if (status === 'active') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-[5px] border border-[#28734D]/25 bg-[#28734D]/10 px-2.5 py-1 text-[0.75rem] font-semibold text-[#28734D] whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Active</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-[5px] border border-[#DED8CE] bg-[#E8E1D6]/70 px-2.5 py-1 text-[0.75rem] font-semibold text-[#706C68] whitespace-nowrap">
      <PauseCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Inactive</span>
    </span>
  );
}

export function EditorialOverviewPage() {
  const { isAdmin } = useAuth();
  const { campuses, categories, isSeededInFirestore } = useTaxonomy();

  const [metrics, setMetrics] = useState<EditorialMetrics | null>(null);
  const [moderationCounts, setModerationCounts] = useState<{
    openReports: number;
    pendingComments: number;
  }>({ openReports: 0, pendingComments: 0 });
  const [queue, setQueue] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [m, subs, mod] = await Promise.all([
        fetchEditorialMetrics(INITIAL_UNIVERSITY.id),
        fetchEditorialSubmissions(INITIAL_UNIVERSITY.id, 30),
        fetchModerationCounts(INITIAL_UNIVERSITY.id),
      ]);
      setMetrics(m);
      setModerationCounts(mod);
      setQueue(subs.filter((s) => ['submitted', 'under_review', 'approved'].includes(s.status)).slice(0, 6));
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not load editorial metrics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DED8CE] pb-5">
        <div className="space-y-1.5">
          <p className="text-[0.8125rem] font-medium text-[#706C68]">
            {INITIAL_UNIVERSITY.name} · Central Editorial Desk
          </p>
          <h1 className="type-h1 text-[#242323]">Editorial Overview</h1>
          <p className="text-[0.9375rem] text-[#706C68]">
            Live institution-scoped queues for review, approval, and publishing.
          </p>
        </div>

        <ButtonLink to="/editor/articles/new" variant="primary" size="sm">
          <span className="inline-flex items-center gap-1.5">
            <Plus className="h-4 w-4" aria-hidden="true" />
            New editorial article
          </span>
        </ButtonLink>
      </div>

      {isAdmin && !isSeededInFirestore && (
        <div className="rounded-[10px] border border-[#315C83]/30 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <SemanticNotice
            tone="info"
            title="Seed Southern Delta University records in Firestore"
            description="Write SDU, Ozoro & Orerokpe campuses, and the 6 editorial categories into Cloud Firestore."
            className="!border-0 !bg-transparent !p-0"
          />
          <ButtonLink to="/admin/taxonomy" variant="primary" size="sm">
            Open Categories &amp; Campuses
          </ButtonLink>
        </div>
      )}

      {error && (
        <ErrorState
          title="Could not load overview"
          description={error}
          onRetry={() => void loadOverview()}
        />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {[
          {
            label: 'Pending submissions',
            to: '/editor/submissions?status=submitted',
            value: metrics?.pendingSubmissions ?? 0,
          },
          {
            label: 'Under review',
            to: '/editor/submissions?status=under_review',
            value: metrics?.underReview ?? 0,
          },
          {
            label: 'Approved to publish',
            to: '/editor/submissions?status=approved',
            value: metrics?.approvedReadyToPublish ?? 0,
          },
          {
            label: 'Published articles',
            to: '/editor/articles',
            value: metrics?.publishedArticles ?? 0,
          },
          {
            label: 'Open reports',
            to: '/editor/moderation',
            value: moderationCounts.openReports,
          },
          {
            label: 'Pending guest comments',
            to: '/editor/moderation',
            value: moderationCounts.pendingComments,
          },
        ].map((metric) => (
          <ButtonLink
            key={metric.label}
            to={metric.to}
            variant="secondary"
            className="!flex !flex-col !items-start !justify-between !h-auto !p-5 !text-left !whitespace-normal"
          >
            <span className="text-[0.8125rem] font-medium text-[#706C68]">{metric.label}</span>
            <span className="mt-3 font-editorial text-[2rem] leading-none text-[#242323] tabular-nums">
              {loading ? '—' : metric.value}
            </span>
          </ButtonLink>
        ))}
      </div>

      <section className="rounded-[10px] border border-[#DED8CE] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DED8CE] pb-3">
          <h2 className="type-h4 text-[#242323]">Submissions Needing Action</h2>
          <Link
            to="/editor/submissions"
            className="text-[0.875rem] font-medium text-[#702B3A] hover:underline"
          >
            Open full queue
          </Link>
        </div>

        {loading ? (
          <LoadingSkeleton variant="table" count={4} />
        ) : queue.length === 0 ? (
          <EmptyState
            title="No submissions require review"
            description="Pending, under-review, and approved stories from Ozoro and Orerokpe will appear here."
          />
        ) : (
          <ul className="divide-y divide-[#DED8CE]">
            {queue.map((sub) => {
              const cat = categories.find((c) => c.id === sub.categoryId);
              const camp = campuses.find((c) => c.id === sub.campusId);
              return (
                <li
                  key={sub.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[0.8125rem] text-[#706C68]">
                      <StatusLabel status={sub.status} />
                      <span>{cat?.shortLabel ?? cat?.name ?? sub.categoryId}</span>
                      <span aria-hidden="true">·</span>
                      <span>{camp?.name ?? 'All SDU'}</span>
                      <span aria-hidden="true">·</span>
                      <span>@{sub.authorUsernameSnapshot}</span>
                    </div>
                    <Link
                      to={`/editor/submissions/${sub.id}`}
                      className="block font-editorial text-[1.125rem] text-[#242323] hover:text-[#702B3A] truncate"
                    >
                      {sub.title}
                    </Link>
                  </div>
                  <ButtonLink
                    to={`/editor/submissions/${sub.id}`}
                    variant={sub.status === 'approved' ? 'primary' : 'secondary'}
                    size="sm"
                  >
                    {sub.status === 'approved' ? 'Publish' : 'Review'}
                  </ButtonLink>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

export function SubmissionQueuePage() {
  const { campuses, categories } = useTaxonomy();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = (searchParams.get('status') || 'all') as 'all' | SubmissionStatus;

  const [campus, setCampus] = useState<CampusFilterValue>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | SubmissionStatus>(initialStatus);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [dateRange, setDateRange] = useState<'all' | '7d' | '30d'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchEditorialSubmissions(INITIAL_UNIVERSITY.id, 100);
      setSubmissions(list);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not load submission queue.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  useEffect(() => {
    const paramStatus = searchParams.get('status') as 'all' | SubmissionStatus | null;
    if (paramStatus && paramStatus !== statusFilter) {
      setStatusFilter(paramStatus);
    }
  }, [searchParams]);

  const handleStatusChange = (next: 'all' | SubmissionStatus) => {
    setStatusFilter(next);
    if (next === 'all') {
      searchParams.delete('status');
    } else {
      searchParams.set('status', next);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = Date.now();
    const windowMs =
      dateRange === '7d' ? 7 * 86400000 : dateRange === '30d' ? 30 * 86400000 : 0;

    return submissions.filter((sub) => {
      if (statusFilter !== 'all' && sub.status !== statusFilter) return false;
      if (campus !== 'all' && sub.campusId !== campus) return false;
      if (categoryFilter !== 'all' && sub.categoryId !== categoryFilter) return false;
      if (windowMs > 0) {
        const ts = (sub.submittedAt ?? sub.updatedAt)?.getTime() ?? 0;
        if (now - ts > windowMs) return false;
      }
      if (!q) return true;
      return (
        sub.title.toLowerCase().includes(q) ||
        (sub.summary ?? '').toLowerCase().includes(q) ||
        sub.authorUsernameSnapshot.toLowerCase().includes(q)
      );
    });
  }, [submissions, statusFilter, campus, categoryFilter, dateRange, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#DED8CE] pb-5 space-y-1">
        <h1 className="type-h2 text-[#242323]">Submission Queue</h1>
        <p className="text-[0.9375rem] text-[#706C68]">
          Review, request revisions, reject, approve, and publish contributor stories through
          audited transitions. Private contributor drafts and emails are excluded from this view.
        </p>
      </div>

      <div className="rounded-[10px] border border-[#DED8CE] bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <CampusFilter
            value={campus}
            onChange={setCampus}
            campuses={campuses}
            label="Filter queue by campus"
          />

          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-[165px]">
              <label htmlFor="queue-status" className="sr-only">
                Filter by status
              </label>
              <Select
                id="queue-status"
                value={statusFilter}
                onChange={(e) => handleStatusChange(e.target.value as 'all' | SubmissionStatus)}
              >
                <option value="all">All statuses</option>
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
                <option value="revision_requested">Revision Requested</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="published">Published</option>
              </Select>
            </div>

            <div className="min-w-[170px]">
              <label htmlFor="queue-category" className="sr-only">
                Filter by category
              </label>
              <Select
                id="queue-category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="all">All categories</option>
                {(categories.length > 0 ? categories : INITIAL_CATEGORIES).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="min-w-[140px]">
              <label htmlFor="queue-date" className="sr-only">
                Filter by date
              </label>
              <Select
                id="queue-date"
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as 'all' | '7d' | '30d')}
              >
                <option value="all">All dates</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
              </Select>
            </div>
          </div>
        </div>

        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#706C68]"
            aria-hidden="true"
          />
          <Input
            id="queue-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search headline, summary, or @username..."
            className="pl-9"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton variant="table" count={5} />
      ) : error ? (
        <ErrorState description={error} onRetry={() => void loadQueue()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No submissions match the current filters"
          description="Try clearing your search query or selecting All statuses and campuses."
          action={
            submissions.length > 0 ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setCampus('all');
                  handleStatusChange('all');
                  setCategoryFilter('all');
                  setDateRange('all');
                  setSearchQuery('');
                }}
              >
                Reset filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((sub) => {
            const cat = categories.find((c) => c.id === sub.categoryId);
            const camp = campuses.find((c) => c.id === sub.campusId);
            return (
              <article
                key={sub.id}
                className="rounded-[10px] border border-[#DED8CE] bg-white p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[0.8125rem] text-[#706C68]">
                    <StatusLabel status={sub.status} />
                    <span className="font-medium text-[#702B3A]">
                      {cat?.name ?? sub.categoryId}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{camp?.name ?? 'All SDU'}</span>
                    <span aria-hidden="true">·</span>
                    <span>@{sub.authorUsernameSnapshot}</span>
                  </div>
                  <h2 className="type-h4 text-[#242323]">
                    <Link
                      to={`/editor/submissions/${sub.id}`}
                      className="hover:text-[#702B3A]"
                    >
                      {sub.title}
                    </Link>
                  </h2>
                  {sub.summary && (
                    <p className="text-[0.875rem] text-[#706C68] line-clamp-2">{sub.summary}</p>
                  )}
                  <p className="text-[0.75rem] text-[#706C68] tabular-nums">
                    Updated {formatSubmissionDate(sub.updatedAt, true)}
                    {sub.submittedAt && ` · Submitted ${formatSubmissionDate(sub.submittedAt)}`}
                  </p>
                </div>

                <ButtonLink
                  to={`/editor/submissions/${sub.id}`}
                  variant={sub.status === 'approved' ? 'primary' : 'secondary'}
                  size="sm"
                  className="shrink-0"
                >
                  {sub.status === 'approved'
                    ? 'Open to publish'
                    : sub.status === 'published'
                    ? 'View record'
                    : 'Review submission'}
                </ButtonLink>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ArticleManagementPage() {
  const { publicProfile, isAdmin } = useAuth();
  const { campuses, categories } = useTaxonomy();

  const [articles, setArticles] = useState<Article[]>([]);
  const [auditLogs, setAuditLogs] = useState<EditorialAuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ArticleStatus>('all');
  const [campusFilter, setCampusFilter] = useState<CampusFilterValue>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [notice, setNotice] = useState<{
    tone: 'success' | 'error';
    title: string;
    message: string;
  } | null>(null);

  const actor = useMemo(() => {
    if (!publicProfile?.uid || !publicProfile.username) return null;
    return {
      uid: publicProfile.uid,
      username: publicProfile.username,
      roleSnapshot: isAdmin ? 'admin' : 'editor',
    };
  }, [publicProfile, isAdmin]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [list, logs] = await Promise.all([
        fetchAllArticlesForEditorial(INITIAL_UNIVERSITY.id, 100),
        fetchEditorialAuditLogs(INITIAL_UNIVERSITY.id, 30),
      ]);
      setArticles(list);
      setAuditLogs(logs);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not load articles from Firestore.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleToggleFlag = async (article: Article, field: 'featured' | 'pinned') => {
    if (!actor) return;
    if (article.status === 'archived' && !isAdmin) {
      setNotice({
        tone: 'error',
        title: 'Archived article locked',
        message: 'Only global administrators can modify archived articles.',
      });
      return;
    }
    const nextVal = !article[field];
    setNotice(null);
    try {
      await updateEditorialArticle({
        articleId: article.id,
        currentArticle: article,
        actor,
        patch: { [field]: nextVal },
        auditAction: `article_${field}_${nextVal ? 'enabled' : 'disabled'}`,
        reason: `${nextVal ? 'Enabled' : 'Disabled'} ${field} flag on ${article.slug}`,
      });
      setNotice({
        tone: 'success',
        title: 'Curation updated',
        message: `"${article.title}" ${field} status set to ${nextVal ? 'on' : 'off'}.`,
      });
      await loadData();
    } catch (err) {
      setNotice({
        tone: 'error',
        title: 'Update failed',
        message: getFriendlyErrorMessage(err, 'Could not update article curation flag.'),
      });
    }
  };

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (campusFilter !== 'all' && a.campusId !== campusFilter) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.slug.toLowerCase().includes(q) ||
        a.authorUsernameSnapshot.toLowerCase().includes(q)
      );
    });
  }, [articles, statusFilter, campusFilter, searchQuery]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DED8CE] pb-5">
        <div className="space-y-1">
          <h1 className="type-h2 text-[#242323]">Article Management</h1>
          <p className="text-[0.9375rem] text-[#706C68]">
            Manage published stories, featured and pinned placement, drafts, and authorised
            unpublishing or archival.
          </p>
        </div>

        <ButtonLink to="/editor/articles/new" variant="primary" size="sm">
          <span className="inline-flex items-center gap-1.5">
            <Plus className="h-4 w-4" aria-hidden="true" />
            New article
          </span>
        </ButtonLink>
      </div>

      {notice && (
        <SemanticNotice tone={notice.tone} title={notice.title} description={notice.message} />
      )}

      <div className="rounded-[10px] border border-[#DED8CE] bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <CampusFilter
            value={campusFilter}
            onChange={setCampusFilter}
            campuses={campuses}
            label="Filter articles by campus"
          />

          <Select
            id="article-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ArticleStatus)}
            className="!w-auto min-w-[165px]"
          >
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="unpublished">Unpublished</option>
            <option value="archived">Archived</option>
          </Select>
        </div>

        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#706C68]"
            aria-hidden="true"
          />
          <Input
            id="article-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search headline, slug, or @username..."
            className="pl-9"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton variant="table" count={5} />
      ) : error ? (
        <ErrorState description={error} onRetry={() => void loadData()} />
      ) : filteredArticles.length === 0 ? (
        <EmptyState
          title="No articles found"
          description="Publish approved submissions from the Submission Queue or create a new editorial article."
          action={
            <ButtonLink to="/editor/articles/new" variant="primary" size="sm">
              Create article
            </ButtonLink>
          }
        />
      ) : (
        <section className="rounded-[10px] border border-[#DED8CE] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[0.875rem]">
              <thead className="bg-[#F7F4ED] text-[#706C68] border-b border-[#DED8CE]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Article</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Curation</th>
                  <th className="px-5 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DED8CE]">
                {filteredArticles.map((art) => {
                  const cat = categories.find((c) => c.id === art.categoryId);
                  const camp = campuses.find((c) => c.id === art.campusId);
                  return (
                    <tr key={art.id}>
                      <td className="px-5 py-3.5 max-w-md">
                        <p className="font-semibold text-[#242323] truncate">{art.title}</p>
                        <p className="text-[0.75rem] text-[#706C68]">
                          {cat?.shortLabel ?? art.categoryId} · {camp?.name ?? 'All SDU'} · @
                          {art.authorUsernameSnapshot} ·{' '}
                          {formatPublishedDate(art.publishedAt ?? art.updatedAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 capitalize text-[#242323] whitespace-nowrap">
                        {art.status}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleToggleFlag(art, 'featured')}
                            className={`inline-flex items-center gap-1 rounded-[5px] border px-2.5 py-1 text-[0.75rem] font-medium cursor-pointer transition-colors ${
                              art.featured
                                ? 'border-[#702B3A]/40 bg-[#702B3A]/10 text-[#702B3A]'
                                : 'border-[#DED8CE] bg-white text-[#706C68] hover:bg-[#F7F4ED]'
                            }`}
                          >
                            <Star className="h-3 w-3" aria-hidden="true" />
                            <span>Featured</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleFlag(art, 'pinned')}
                            className={`inline-flex items-center gap-1 rounded-[5px] border px-2.5 py-1 text-[0.75rem] font-medium cursor-pointer transition-colors ${
                              art.pinned
                                ? 'border-[#702B3A]/40 bg-[#702B3A]/10 text-[#702B3A]'
                                : 'border-[#DED8CE] bg-white text-[#706C68] hover:bg-[#F7F4ED]'
                            }`}
                          >
                            <Pin className="h-3 w-3" aria-hidden="true" />
                            <span>Pinned</span>
                          </button>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <ButtonLink
                            to={`/editor/articles/${art.id}/edit`}
                            variant="secondary"
                            size="sm"
                          >
                            <span className="inline-flex items-center gap-1">
                              <PenSquare className="h-3.5 w-3.5" aria-hidden="true" />
                              Edit
                            </span>
                          </ButtonLink>
                          {art.status === 'published' && (
                            <ButtonLink to={`/stories/${art.slug}`} variant="tertiary" size="sm">
                              <span className="inline-flex items-center gap-1">
                                View
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              </span>
                            </ButtonLink>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Editorial Audit History */}
      <section className="rounded-[10px] border border-[#DED8CE] bg-white overflow-hidden">
        <div className="border-b border-[#DED8CE] px-5 py-4 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#702B3A]" aria-hidden="true" />
          <h2 className="type-h4 text-[#242323]">Editorial Audit History</h2>
        </div>
        {auditLogs.length === 0 ? (
          <div className="p-6 text-[0.875rem] text-[#706C68]">
            No editorial actions recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[0.875rem]">
              <thead className="bg-[#F7F4ED] text-[#706C68] border-b border-[#DED8CE]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Action</th>
                  <th className="px-5 py-3 font-semibold">Target</th>
                  <th className="px-5 py-3 font-semibold">Note</th>
                  <th className="px-5 py-3 font-semibold">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DED8CE]">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-5 py-3 font-medium text-[#242323]">{log.action}</td>
                    <td className="px-5 py-3 text-[#706C68]">
                      {log.targetType}: {log.targetId}
                    </td>
                    <td className="px-5 py-3 text-[#706C68]">{log.reason || '—'}</td>
                    <td className="px-5 py-3 text-[#706C68] tabular-nums whitespace-nowrap">
                      {log.createdAt ? log.createdAt.toLocaleString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export { CommentModerationPage } from '@/src/pages/CommentModerationPage';
export { ListingsManagementPage } from '@/src/pages/ListingsManagementPage';

export function UserManagementPage() {
  const { firebaseUser } = useAuth();
  const { campuses, isSeededInFirestore } = useTaxonomy();

  const [data, setData] = useState<AdminUsersPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const [editingUser, setEditingUser] = useState<AdminUserDirectoryRow | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<UserRole[]>(['member']);
  const [selectedGlobalAdmin, setSelectedGlobalAdmin] = useState(false);
  const [roleReason, setRoleReason] = useState('');
  const [confirmRoleSave, setConfirmRoleSave] = useState(false);
  const [savingRoles, setSavingRoles] = useState(false);

  const [correspondentCampus, setCorrespondentCampus] = useState('ozoro');
  const [actionNotice, setActionNotice] = useState<{
    tone: 'success' | 'error';
    title: string;
    message: string;
  } | null>(null);

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const payload = await fetchAdminUsersDirectory();
      setData(payload);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not load user directory from Firestore.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  const openRoleEditor = (row: AdminUserDirectoryRow) => {
    setEditingUser(row);
    setSelectedRoles(row.roleRecord?.roles ?? ['member']);
    setSelectedGlobalAdmin(Boolean(row.roleRecord?.globalAdmin));
    setRoleReason('');
    setActionNotice(null);
  };

  const toggleRoleCheckbox = (role: UserRole) => {
    if (role === 'member') return;
    setSelectedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
    );
  };

  const handleConfirmRoleSave = async () => {
    if (!firebaseUser || !editingUser) return;
    if (editingUser.uid === firebaseUser.uid && !selectedGlobalAdmin) {
      setConfirmRoleSave(false);
      setActionNotice({
        tone: 'error',
        title: 'Self-demotion prevented',
        message: 'You cannot remove your own global administrator permission from this screen.',
      });
      return;
    }

    setSavingRoles(true);
    try {
      await adminUpdateUserRoles(
        firebaseUser.uid,
        editingUser.uid,
        selectedRoles,
        [INITIAL_UNIVERSITY.id],
        selectedGlobalAdmin,
        roleReason,
      );
      setConfirmRoleSave(false);
      setEditingUser(null);
      setActionNotice({
        tone: 'success',
        title: 'Roles updated and audited',
        message: `Updated permissions for @${editingUser.profile.username}.`,
      });
      await loadDirectory();
    } catch (err) {
      setConfirmRoleSave(false);
      setActionNotice({
        tone: 'error',
        title: 'Role update failed',
        message: getFriendlyErrorMessage(err, 'Could not update roles.'),
      });
    } finally {
      setSavingRoles(false);
    }
  };

  const handleToggleAccountStatus = async (row: AdminUserDirectoryRow) => {
    if (!firebaseUser) return;
    if (row.uid === firebaseUser.uid) {
      setActionNotice({
        tone: 'error',
        title: 'Action not allowed',
        message: 'You cannot suspend your own administrator account.',
      });
      return;
    }
    const nextStatus = row.accountStatus === 'suspended' ? 'active' : 'suspended';
    try {
      await adminUpdateAccountStatus(
        firebaseUser.uid,
        row.uid,
        nextStatus,
        `Administrator set status to ${nextStatus}`,
      );
      setActionNotice({
        tone: 'success',
        title: nextStatus === 'suspended' ? 'Account suspended' : 'Account reactivated',
        message: `@${row.profile.username} is now ${nextStatus}.`,
      });
      await loadDirectory();
    } catch (err) {
      setActionNotice({
        tone: 'error',
        title: 'Status change failed',
        message: getFriendlyErrorMessage(err, 'Could not change account status.'),
      });
    }
  };

  const handleAssignCorrespondent = async (row: AdminUserDirectoryRow) => {
    if (!firebaseUser) return;
    if (!isSeededInFirestore) {
      setActionNotice({
        tone: 'error',
        title: 'Seed SDU campuses first',
        message: 'Seed Ozoro and Orerokpe under Categories & Campuses before assigning correspondents.',
      });
      return;
    }
    try {
      await adminCreateCorrespondentAssignment(
        firebaseUser.uid,
        row.uid,
        INITIAL_UNIVERSITY.id,
        correspondentCampus,
      );
      setActionNotice({
        tone: 'success',
        title: 'Correspondent assigned',
        message: `Assigned @${row.profile.username} to ${correspondentCampus} campus.`,
      });
      await loadDirectory();
    } catch (err) {
      setActionNotice({
        tone: 'error',
        title: 'Assignment failed',
        message: getFriendlyErrorMessage(err, 'Could not assign correspondent.'),
      });
    }
  };

  const handleEndAssignment = async (assignmentId: string) => {
    if (!firebaseUser) return;
    try {
      await adminEndCorrespondentAssignment(firebaseUser.uid, assignmentId);
      setActionNotice({
        tone: 'success',
        title: 'Assignment ended',
        message: 'Campus correspondent assignment was ended and audited.',
      });
      await loadDirectory();
    } catch (err) {
      setActionNotice({
        tone: 'error',
        title: 'Could not end assignment',
        message: getFriendlyErrorMessage(err, 'Failed ending assignment.'),
      });
    }
  };

  const filteredUsers = (data?.users ?? []).filter((row) =>
    row.profile.usernameLower.includes(searchTerm.trim().toLowerCase()),
  );

  return (
    <div className="space-y-8">
      <div className="border-b border-[#DED8CE] pb-5 space-y-1">
        <p className="text-[0.8125rem] font-semibold text-[#702B3A]">Administrator Area</p>
        <h1 className="type-h2 text-[#242323]">Users, Roles &amp; Audit History</h1>
        <p className="text-[0.9375rem] text-[#706C68]">
          Assign contributor, correspondent, editor, and administrator permissions with mandatory
          audit logging. Permissions are enforced by Firestore Security Rules.
        </p>
      </div>

      {actionNotice && (
        <SemanticNotice
          tone={actionNotice.tone}
          title={actionNotice.title}
          description={actionNotice.message}
        />
      )}

      {editingUser && (
        <div className="rounded-[10px] border border-[#702B3A]/40 bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="type-h4 text-[#242323]">
                Manage Permissions: @{editingUser.profile.username}
              </h2>
              <p className="text-[0.8125rem] text-[#706C68]">
                Institution scope: {INITIAL_UNIVERSITY.name} ({INITIAL_UNIVERSITY.id})
              </p>
            </div>
            <Button variant="tertiary" size="sm" onClick={() => setEditingUser(null)}>
              Cancel
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {ALL_ROLES.map((role) => (
              <label
                key={role}
                className="flex items-center gap-2.5 rounded-[6px] border border-[#DED8CE] bg-[#F7F4ED] px-3.5 py-2.5 text-[0.875rem] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={selectedRoles.includes(role)}
                  disabled={role === 'member'}
                  onChange={() => toggleRoleCheckbox(role)}
                  className="h-4 w-4 accent-[#702B3A]"
                />
                <span className="font-medium text-[#242323]">{USER_ROLE_LABELS[role]}</span>
              </label>
            ))}
          </div>

          <label className="flex items-center gap-2.5 text-[0.875rem] font-medium text-[#242323] cursor-pointer">
            <input
              type="checkbox"
              checked={selectedGlobalAdmin}
              onChange={(e) => setSelectedGlobalAdmin(e.target.checked)}
              className="h-4 w-4 accent-[#702B3A]"
            />
            <span>Grant platform-wide Global Administrator authority</span>
          </label>

          <FormField
            id="role-audit-reason"
            label="Audit note"
            optional
            helperText="Recorded in append-only editorialAuditLogs."
          >
            <Input
              id="role-audit-reason"
              value={roleReason}
              onChange={(e) => setRoleReason(e.target.value)}
              placeholder="e.g. Approved student contributor for Ozoro coverage"
            />
          </FormField>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#DED8CE] pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="assign-campus" className="text-[0.8125rem] font-medium text-[#706C68]">
                Assign campus correspondent:
              </label>
              <Select
                id="assign-campus"
                value={correspondentCampus}
                onChange={(e) => setCorrespondentCampus(e.target.value)}
                className="!w-auto !min-h-[38px]"
              >
                {campuses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void handleAssignCorrespondent(editingUser)}
              >
                Assign campus
              </Button>
            </div>

            <Button variant="primary" size="sm" onClick={() => setConfirmRoleSave(true)}>
              Review &amp; save roles
            </Button>
          </div>
        </div>
      )}

      {loading ? (
        <LoadingSkeleton variant="table" count={4} />
      ) : error ? (
        <ErrorState description={error} onRetry={() => void loadDirectory()} />
      ) : (
        <>
          <section className="rounded-[10px] border border-[#DED8CE] bg-white overflow-hidden">
            <div className="border-b border-[#DED8CE] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="type-h4 text-[#242323]">
                Registered Accounts ({filteredUsers.length})
              </h2>
              <div className="w-full sm:w-64">
                <label htmlFor="admin-user-search" className="sr-only">
                  Search by username
                </label>
                <Input
                  id="admin-user-search"
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Filter by username..."
                />
              </div>
            </div>

            {filteredUsers.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No matching accounts"
                  description="Registered profiles will appear here once users complete onboarding."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[0.875rem]">
                  <thead className="bg-[#F7F4ED] text-[#706C68] border-b border-[#DED8CE]">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Username</th>
                      <th className="px-5 py-3 font-semibold">Roles</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DED8CE]">
                    {filteredUsers.map((row) => (
                      <tr key={row.uid}>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-[#242323]">@{row.profile.username}</p>
                          <p className="text-[0.75rem] text-[#706C68]">
                            {row.profile.accountType.replace('_', ' ')}
                            {row.profile.campusId ? ` · ${row.profile.campusId}` : ''}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-[#242323]">
                          {(row.roleRecord?.roles ?? ['member'])
                            .map((r) => USER_ROLE_LABELS[r])
                            .join(', ')}
                          {row.roleRecord?.globalAdmin ? ' (Global Admin)' : ''}
                        </td>
                        <td className="px-5 py-3.5 capitalize text-[#706C68]">
                          {row.accountStatus}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => openRoleEditor(row)}
                            >
                              Roles
                            </Button>
                            {row.uid !== firebaseUser?.uid && (
                              <Button
                                variant="tertiary"
                                size="sm"
                                onClick={() => void handleToggleAccountStatus(row)}
                              >
                                {row.accountStatus === 'suspended' ? 'Reactivate' : 'Suspend'}
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Correspondent Assignments */}
          {(data?.assignments?.length ?? 0) > 0 && (
            <section className="rounded-[10px] border border-[#DED8CE] bg-white overflow-hidden">
              <div className="border-b border-[#DED8CE] px-5 py-4">
                <h2 className="type-h4 text-[#242323]">Campus Correspondent Assignments</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[0.875rem]">
                  <thead className="bg-[#F7F4ED] text-[#706C68] border-b border-[#DED8CE]">
                    <tr>
                      <th className="px-5 py-3 font-semibold">User</th>
                      <th className="px-5 py-3 font-semibold">Campus</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DED8CE]">
                    {data!.assignments.map((assignment) => {
                      const matchedUser = data!.users.find((u) => u.uid === assignment.uid);
                      return (
                        <tr key={assignment.id}>
                          <td className="px-5 py-3.5 font-medium text-[#242323]">
                            {matchedUser ? `@${matchedUser.profile.username}` : assignment.uid}
                          </td>
                          <td className="px-5 py-3.5 text-[#706C68] capitalize">
                            {assignment.campusId} ({assignment.universityId})
                          </td>
                          <td className="px-5 py-3.5 capitalize text-[#706C68]">
                            {assignment.status}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            {assignment.status === 'active' && (
                              <Button
                                variant="tertiary"
                                size="sm"
                                onClick={() => void handleEndAssignment(assignment.id)}
                              >
                                End assignment
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Recent Append-Only Audit Logs */}
          <section className="rounded-[10px] border border-[#DED8CE] bg-white overflow-hidden">
            <div className="border-b border-[#DED8CE] px-5 py-4 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#702B3A]" aria-hidden="true" />
              <h2 className="type-h4 text-[#242323]">Recent Audit Logs</h2>
            </div>
            {(data?.recentAuditLogs?.length ?? 0) === 0 ? (
              <div className="p-6 text-[0.875rem] text-[#706C68]">
                No administrative audit entries recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[0.875rem]">
                  <thead className="bg-[#F7F4ED] text-[#706C68] border-b border-[#DED8CE]">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Action</th>
                      <th className="px-5 py-3 font-semibold">Target</th>
                      <th className="px-5 py-3 font-semibold">Note</th>
                      <th className="px-5 py-3 font-semibold">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DED8CE]">
                    {data!.recentAuditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="px-5 py-3 font-medium text-[#242323]">{log.action}</td>
                        <td className="px-5 py-3 text-[#706C68]">
                          {log.targetType}: {log.targetId}
                        </td>
                        <td className="px-5 py-3 text-[#706C68]">{log.reason || '—'}</td>
                        <td className="px-5 py-3 text-[#706C68] tabular-nums whitespace-nowrap">
                          {log.createdAt ? log.createdAt.toLocaleString() : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      <ConfirmDialog
        open={confirmRoleSave}
        title="Confirm role permission update?"
        description={
          editingUser
            ? `Update @${editingUser.profile.username} to roles: ${selectedRoles.join(', ')}${
                selectedGlobalAdmin ? ' + Global Admin' : ''
              }. This change is logged permanently.`
            : ''
        }
        confirmLabel="Confirm & save"
        loading={savingRoles}
        onConfirm={() => void handleConfirmRoleSave()}
        onCancel={() => setConfirmRoleSave(false)}
      />
    </div>
  );
}

export function TaxonomyManagementPage() {
  const { firebaseUser } = useAuth();
  const { refreshTaxonomy } = useTaxonomy();

  const [bundle, setBundle] = useState<TaxonomyBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [seeding, setSeeding] = useState(false);
  const [notice, setNotice] = useState<{
    tone: 'success' | 'info' | 'error';
    title: string;
    message: string;
  } | null>(null);
  const [pendingToggle, setPendingToggle] = useState<{
    type: 'campus' | 'category';
    id: string;
    name: string;
    nextStatus: RecordStatus;
  } | null>(null);
  const [toggling, setToggling] = useState(false);

  const loadTaxonomy = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchAllTaxonomyForAdmin();
      setBundle(result);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not load institution records from Firestore.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTaxonomy();
  }, [loadTaxonomy]);

  const handleSeed = async () => {
    if (!firebaseUser) return;
    setSeeding(true);
    setNotice(null);
    try {
      const result = await seedInitialInstitutionData(firebaseUser.uid);
      await Promise.all([loadTaxonomy(), refreshTaxonomy()]);
      setNotice({
        tone: result.alreadySeeded ? 'info' : 'success',
        title: result.alreadySeeded ? 'Already seeded' : 'SDU records seeded to Firestore',
        message: result.alreadySeeded
          ? 'Initial Southern Delta University records are already present.'
          : 'Created Southern Delta University (sdu), Ozoro & Orerokpe campuses, 6 categories, and an audit log entry.',
      });
    } catch (err) {
      setNotice({
        tone: 'error',
        title: 'Seeding failed',
        message: getFriendlyErrorMessage(err, 'Could not seed initial SDU records.'),
      });
    } finally {
      setSeeding(false);
    }
  };

  const handleConfirmToggle = async () => {
    if (!firebaseUser || !pendingToggle) return;
    setToggling(true);
    try {
      if (pendingToggle.type === 'campus') {
        await toggleCampusStatus(firebaseUser.uid, pendingToggle.id, pendingToggle.nextStatus);
      } else {
        await toggleCategoryStatus(firebaseUser.uid, pendingToggle.id, pendingToggle.nextStatus);
      }
      setPendingToggle(null);
      await Promise.all([loadTaxonomy(), refreshTaxonomy()]);
      setNotice({
        tone: 'success',
        title: 'Status updated',
        message: `${pendingToggle.name} is now ${pendingToggle.nextStatus}.`,
      });
    } catch (err) {
      setPendingToggle(null);
      setNotice({
        tone: 'error',
        title: 'Update failed',
        message: getFriendlyErrorMessage(err, 'Could not update record status.'),
      });
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DED8CE] pb-5">
        <div className="space-y-1">
          <p className="text-[0.8125rem] font-semibold text-[#702B3A]">Administrator Area</p>
          <h1 className="type-h2 text-[#242323]">Categories &amp; Campuses</h1>
          <p className="text-[0.9375rem] text-[#706C68]">
            Manage Firestore institution, campus, and editorial category records. Referenced records
            are deactivated rather than hard-deleted.
          </p>
        </div>

        {!bundle?.isSeededInFirestore && (
          <Button variant="primary" loading={seeding} onClick={() => void handleSeed()}>
            <span className="inline-flex items-center gap-2">
              <Database className="h-4 w-4" aria-hidden="true" />
              Seed SDU, Campuses &amp; 6 Categories
            </span>
          </Button>
        )}
      </div>

      {notice && (
        <SemanticNotice tone={notice.tone} title={notice.title} description={notice.message} />
      )}

      {loading ? (
        <LoadingSkeleton variant="table" count={5} />
      ) : error ? (
        <ErrorState description={error} onRetry={() => void loadTaxonomy()} />
      ) : !bundle || (!bundle.isSeededInFirestore && bundle.universities.length === 0) ? (
        <EmptyState
          title="Firestore institution records have not been seeded yet"
          description="Click the button below to atomically create Southern Delta University (sdu), Ozoro and Orerokpe campuses, and the six launch editorial categories in Cloud Firestore."
          action={
            <Button variant="primary" loading={seeding} onClick={() => void handleSeed()}>
              Seed SDU, Ozoro, Orerokpe &amp; 6 Categories
            </Button>
          }
        />
      ) : (
        <>
          <section className="rounded-[10px] border border-[#DED8CE] bg-white overflow-hidden">
            <div className="border-b border-[#DED8CE] px-5 py-4">
              <h2 className="type-h4 text-[#242323]">
                Universities ({bundle.universities.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[0.875rem]">
                <thead className="bg-[#F7F4ED] text-[#706C68] border-b border-[#DED8CE]">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Institution</th>
                    <th className="px-5 py-3 font-semibold">Document ID</th>
                    <th className="px-5 py-3 font-semibold">Slug</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DED8CE]">
                  {bundle.universities.map((u) => (
                    <tr key={u.id}>
                      <td className="px-5 py-3.5 font-medium text-[#242323]">
                        {u.name} {u.shortName ? `(${u.shortName})` : ''}
                      </td>
                      <td className="px-5 py-3.5 text-[#706C68]">{u.id}</td>
                      <td className="px-5 py-3.5 text-[#706C68]">{u.slug}</td>
                      <td className="px-5 py-3.5">
                        <RecordStatusChip status={u.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-[10px] border border-[#DED8CE] bg-white overflow-hidden">
            <div className="border-b border-[#DED8CE] px-5 py-4">
              <h2 className="type-h4 text-[#242323]">Campuses ({bundle.campuses.length})</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[0.875rem]">
                <thead className="bg-[#F7F4ED] text-[#706C68] border-b border-[#DED8CE]">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Campus</th>
                    <th className="px-5 py-3 font-semibold">Document ID</th>
                    <th className="px-5 py-3 font-semibold">University ID</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DED8CE]">
                  {bundle.campuses.map((campus) => (
                    <tr key={campus.id}>
                      <td className="px-5 py-3.5 font-medium text-[#242323]">{campus.name}</td>
                      <td className="px-5 py-3.5 text-[#706C68]">{campus.id}</td>
                      <td className="px-5 py-3.5 text-[#706C68]">{campus.universityId}</td>
                      <td className="px-5 py-3.5">
                        <RecordStatusChip status={campus.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Button
                          variant="tertiary"
                          size="sm"
                          onClick={() =>
                            setPendingToggle({
                              type: 'campus',
                              id: campus.id,
                              name: campus.name,
                              nextStatus: campus.status === 'active' ? 'inactive' : 'active',
                            })
                          }
                        >
                          {campus.status === 'active' ? 'Deactivate' : 'Activate'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-[10px] border border-[#DED8CE] bg-white overflow-hidden">
            <div className="border-b border-[#DED8CE] px-5 py-4">
              <h2 className="type-h4 text-[#242323]">
                Editorial Categories ({bundle.categories.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[0.875rem]">
                <thead className="bg-[#F7F4ED] text-[#706C68] border-b border-[#DED8CE]">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Order</th>
                    <th className="px-5 py-3 font-semibold">Category</th>
                    <th className="px-5 py-3 font-semibold">Slug</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DED8CE]">
                  {bundle.categories.map((category) => (
                    <tr key={category.id}>
                      <td className="px-5 py-3.5 text-[#706C68] tabular-nums">
                        {category.sortOrder}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-[#242323] whitespace-nowrap">
                        {category.name}
                      </td>
                      <td className="px-5 py-3.5 text-[#706C68] whitespace-nowrap">
                        {category.slug}
                      </td>
                      <td className="px-5 py-3.5">
                        <RecordStatusChip status={category.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Button
                          variant="tertiary"
                          size="sm"
                          onClick={() =>
                            setPendingToggle({
                              type: 'category',
                              id: category.id,
                              name: category.name,
                              nextStatus: category.status === 'active' ? 'inactive' : 'active',
                            })
                          }
                        >
                          {category.status === 'active' ? 'Deactivate' : 'Activate'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <ConfirmDialog
        open={Boolean(pendingToggle)}
        title={
          pendingToggle
            ? `${pendingToggle.nextStatus === 'inactive' ? 'Deactivate' : 'Activate'} ${
                pendingToggle.name
              }?`
            : ''
        }
        description="Existing published content referencing this record remains intact. Deactivated records are hidden from new selections."
        confirmLabel={pendingToggle?.nextStatus === 'inactive' ? 'Deactivate' : 'Activate'}
        destructive={pendingToggle?.nextStatus === 'inactive'}
        loading={toggling}
        onConfirm={() => void handleConfirmToggle()}
        onCancel={() => setPendingToggle(null)}
      />
    </div>
  );
}

export function AnalyticsPage() {
  const { campuses, categories } = useTaxonomy();
  const [articles, setArticles] = useState<Article[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchAllArticlesForEditorial(INITIAL_UNIVERSITY.id, 100),
      fetchEditorialSubmissions(INITIAL_UNIVERSITY.id, 100),
    ])
      .then(([arts, subs]) => {
        if (!active) return;
        setArticles(arts);
        setSubmissions(subs);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const published = articles.filter((a) => a.status === 'published');

  return (
    <div className="space-y-6">
      <div className="border-b border-[#DED8CE] pb-5 space-y-1">
        <h1 className="type-h2 text-[#242323]">Editorial Analytics</h1>
        <p className="text-[0.9375rem] text-[#706C68]">
          Direct counts from published articles and non-draft submissions across SDU campuses.
        </p>
      </div>

      {loading ? (
        <LoadingSkeleton variant="table" count={4} />
      ) : published.length === 0 && submissions.length === 0 ? (
        <EmptyState
          title="No editorial metrics recorded yet"
          description="Counts will update automatically as stories are submitted and published."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="rounded-[10px] border border-[#DED8CE] bg-white p-6 space-y-4">
            <h2 className="type-h4 text-[#242323]">Published Stories by Campus</h2>
            <ul className="divide-y divide-[#DED8CE] text-[0.9375rem]">
              {campuses.map((c) => (
                <li key={c.id} className="py-2.5 flex items-center justify-between">
                  <span className="text-[#242323]">{c.name}</span>
                  <span className="font-semibold tabular-nums text-[#702B3A]">
                    {published.filter((a) => a.campusId === c.id).length}
                  </span>
                </li>
              ))}
              <li className="py-2.5 flex items-center justify-between">
                <span className="text-[#706C68]">All SDU / University-wide</span>
                <span className="font-semibold tabular-nums text-[#242323]">
                  {published.filter((a) => !a.campusId).length}
                </span>
              </li>
            </ul>
          </section>

          <section className="rounded-[10px] border border-[#DED8CE] bg-white p-6 space-y-4">
            <h2 className="type-h4 text-[#242323]">Published Stories by Category</h2>
            <ul className="divide-y divide-[#DED8CE] text-[0.9375rem]">
              {categories.map((cat) => (
                <li key={cat.id} className="py-2.5 flex items-center justify-between">
                  <span className="text-[#242323]">{cat.name}</span>
                  <span className="font-semibold tabular-nums text-[#702B3A]">
                    {published.filter((a) => a.categoryId === cat.id).length}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}

export function PlatformSettingsPage() {
  const { isSeededInFirestore } = useTaxonomy();
  const firestoreConsoleUrl = `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIRESTORE_DATABASE_ID}/data`;

  return (
    <div className="space-y-6">
      <div className="border-b border-[#DED8CE] pb-5 space-y-1">
        <p className="text-[0.8125rem] font-semibold text-[#702B3A]">Administrator Area</p>
        <h1 className="type-h2 text-[#242323]">Platform Settings</h1>
        <p className="text-[0.9375rem] text-[#706C68]">
          Connected Firebase configuration summary and launch administration shortcuts. Secrets are
          never stored in client-readable documents.
        </p>
      </div>

      <div className="rounded-[10px] border border-[#DED8CE] bg-white p-6 space-y-4">
        <h2 className="type-h4 text-[#242323]">Firestore &amp; Identity Configuration</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[#DED8CE] pt-4 text-[0.875rem]">
          <div>
            <dt className="text-[#706C68]">Firebase Project</dt>
            <dd className="mt-1 font-medium text-[#242323]">{FIREBASE_PROJECT_ID}</dd>
          </div>
          <div>
            <dt className="text-[#706C68]">Firestore Database ID</dt>
            <dd className="mt-1 font-medium text-[#242323] break-all">{FIRESTORE_DATABASE_ID}</dd>
          </div>
          <div>
            <dt className="text-[#706C68]">SDU Seed Status</dt>
            <dd className="mt-1 font-medium text-[#242323]">
              {isSeededInFirestore ? 'Seeded in Firestore' : 'Pending initial seed'}
            </dd>
          </div>
        </dl>

        <div className="border-t border-[#DED8CE] pt-4 flex flex-wrap gap-3">
          <a
            href={firestoreConsoleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[5px] border border-[#DED8CE] bg-white px-3.5 text-[0.875rem] font-medium text-[#242323] hover:border-[#702B3A]/50 hover:text-[#702B3A]"
          >
            <span>Open Firestore Console</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <ButtonLink to="/admin/taxonomy" variant="secondary" size="sm">
            Manage campuses &amp; categories
          </ButtonLink>
          <ButtonLink to="/admin/users" variant="secondary" size="sm">
            Manage users &amp; roles
          </ButtonLink>
        </div>
      </div>

      <div className="rounded-[10px] border border-[#DED8CE] bg-white p-6 space-y-4">
        <h2 className="type-h4 text-[#242323]">Launch &amp; Stabilisation Operations</h2>
        <p className="text-[0.875rem] text-[#706C68] leading-relaxed">
          Complete external console steps before announcing broadly to SDU Ozoro and Orerokpe:
        </p>
        <ul className="list-disc pl-5 space-y-2 text-[0.875rem] text-[#242323]">
          <li>
            Deploy the 19 composite indexes in <code className="text-[0.8125rem]">firestore.indexes.json</code>{' '}
            and verify rules with the Firebase Emulator Suite.
          </li>
          <li>
            Confirm authorized domains, Google Sign-In, and Email/Password settings under Firebase
            Authentication.
          </li>
          <li>
            Configure scheduled Firestore backups, quota alerts, and App Check protection for guest
            comments and reports.
          </li>
          <li>
            Update <code className="text-[0.8125rem]">public/sitemap.xml</code> and{' '}
            <code className="text-[0.8125rem]">public/robots.txt</code> when attaching a custom
            canonical domain, and publish approved launch stories in{' '}
            <Link to="/editor/articles" className="font-medium text-[#702B3A] hover:underline">
              Article Management
            </Link>
            .
          </li>
        </ul>
      </div>
    </div>
  );
}
