import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, Flag, MessageSquareWarning, Trash2 } from 'lucide-react';
import { INITIAL_UNIVERSITY } from '@/src/app/config/constants';
import { useAuth } from '@/src/app/providers/AuthProvider';
import { Button } from '@/src/components/ui/Button';
import { FormField, Input, Select } from '@/src/components/ui/FormField';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/src/components/ui/StateViews';
import { SemanticNotice } from '@/src/components/ui/StatusLabel';
import { getFriendlyErrorMessage } from '@/src/services/firebase/errors';
import {
  REPORT_REASON_OPTIONS,
  fetchModerationComments,
  fetchModerationReports,
  moderateComment,
  updateReportStatus,
} from '@/src/services/repositories/communityRepository';
import { fetchAllArticlesForEditorial } from '@/src/services/repositories/editorialRepository';
import type { Article, ArticleComment, CommentStatus, ContentReport, ReportStatus } from '@/src/types/domain';

const MOD_DATE_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const COMMENT_STATUS_STYLES: Record<CommentStatus, string> = {
  pending: 'text-[#8C5B12] bg-[#B7791F]/12 border-[#B7791F]/30',
  visible: 'text-[#28734D] bg-[#28734D]/10 border-[#28734D]/25',
  hidden: 'text-[#315C83] bg-[#315C83]/10 border-[#315C83]/25',
  removed: 'text-[#B33A3A] bg-[#B33A3A]/10 border-[#B33A3A]/25',
};

const REPORT_STATUS_STYLES: Record<ReportStatus, string> = {
  open: 'text-[#B33A3A] bg-[#B33A3A]/10 border-[#B33A3A]/25',
  reviewing: 'text-[#8C5B12] bg-[#B7791F]/12 border-[#B7791F]/30',
  actioned: 'text-[#28734D] bg-[#28734D]/10 border-[#28734D]/25',
  dismissed: 'text-[#706C68] bg-[#E8E1D6]/70 border-[#DED8CE]',
};

export function CommentModerationPage() {
  const { publicProfile, isAdmin } = useAuth();

  const [activeTab, setActiveTab] = useState<'reports' | 'comments'>('reports');
  const [reports, setReports] = useState<ContentReport[]>([]);
  const [comments, setComments] = useState<ArticleComment[]>([]);
  const [articlesById, setArticlesById] = useState<Record<string, Article>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [reportFilter, setReportFilter] = useState<'active' | 'all' | ReportStatus>('active');
  const [commentFilter, setCommentFilter] = useState<'all' | CommentStatus>('pending');
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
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
      const [repList, comList, artList] = await Promise.all([
        fetchModerationReports(INITIAL_UNIVERSITY.id, 100),
        fetchModerationComments(INITIAL_UNIVERSITY.id, 100),
        fetchAllArticlesForEditorial(INITIAL_UNIVERSITY.id, 100),
      ]);
      const artMap: Record<string, Article> = {};
      for (const a of artList) {
        artMap[a.id] = a;
      }
      setReports(repList);
      setComments(comList);
      setArticlesById(artMap);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not load moderation queue.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const commentsById = useMemo(() => {
    const map: Record<string, ArticleComment> = {};
    for (const c of comments) map[c.id] = c;
    return map;
  }, [comments]);

  const openReportCount = reports.filter((r) => r.status === 'open' || r.status === 'reviewing').length;
  const pendingCommentCount = comments.filter((c) => c.status === 'pending').length;

  const filteredReports = useMemo(() => {
    if (reportFilter === 'all') return reports;
    if (reportFilter === 'active') return reports.filter((r) => r.status === 'open' || r.status === 'reviewing');
    return reports.filter((r) => r.status === reportFilter);
  }, [reports, reportFilter]);

  const filteredComments = useMemo(() => {
    if (commentFilter === 'all') return comments;
    return comments.filter((c) => c.status === commentFilter);
  }, [comments, commentFilter]);

  const handleModerateComment = async (comment: ArticleComment, nextStatus: CommentStatus) => {
    if (!actor) return;
    setBusyId(comment.id);
    setNotice(null);
    try {
      await moderateComment({
        comment,
        nextStatus,
        actor,
        reason: noteById[comment.id] ?? '',
      });
      setNotice({
        tone: 'success',
        title: 'Comment updated and audited',
        message: `Comment marked as ${nextStatus}.`,
      });
      await loadData();
    } catch (err) {
      setNotice({
        tone: 'error',
        title: 'Moderation update failed',
        message: getFriendlyErrorMessage(err, 'Could not update comment status.'),
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateReport = async (report: ContentReport, nextStatus: ReportStatus) => {
    if (!actor) return;
    setBusyId(report.id);
    setNotice(null);
    try {
      await updateReportStatus({
        report,
        nextStatus,
        actor,
        resolutionNote: noteById[report.id] ?? '',
      });
      setNotice({
        tone: 'success',
        title: 'Report updated and audited',
        message: `Report marked as ${nextStatus}.`,
      });
      await loadData();
    } catch (err) {
      setNotice({
        tone: 'error',
        title: 'Report update failed',
        message: getFriendlyErrorMessage(err, 'Could not update report status.'),
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#DED8CE] pb-5 space-y-1.5">
        <h1 className="type-h2 text-[#242323]">Comment Moderation</h1>
        <p className="text-[0.9375rem] text-[#706C68]">
          Review open reports, approve pending guest comments, and apply audited visibility
          decisions. Guest email addresses remain strictly isolated from this workspace.
        </p>
      </div>

      {notice && (
        <SemanticNotice tone={notice.tone} title={notice.title} description={notice.message} />
      )}

      {/* Tabs & Summary */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div role="tablist" aria-label="Moderation views" className="inline-flex rounded-[6px] border border-[#DED8CE] bg-white p-1 gap-1">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'reports'}
            onClick={() => setActiveTab('reports')}
            className={`inline-flex items-center gap-2 rounded-[5px] px-4 py-2 text-[0.875rem] font-medium cursor-pointer transition-colors ${
              activeTab === 'reports'
                ? 'bg-[#702B3A] text-white'
                : 'text-[#242323] hover:bg-[#E8E1D6]/60'
            }`}
          >
            <Flag className="h-4 w-4" aria-hidden="true" />
            <span>Reports</span>
            <span className="tabular-nums opacity-90">({openReportCount})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'comments'}
            onClick={() => setActiveTab('comments')}
            className={`inline-flex items-center gap-2 rounded-[5px] px-4 py-2 text-[0.875rem] font-medium cursor-pointer transition-colors ${
              activeTab === 'comments'
                ? 'bg-[#702B3A] text-white'
                : 'text-[#242323] hover:bg-[#E8E1D6]/60'
            }`}
          >
            <MessageSquareWarning className="h-4 w-4" aria-hidden="true" />
            <span>Comments</span>
            <span className="tabular-nums opacity-90">({pendingCommentCount} pending)</span>
          </button>
        </div>

        {activeTab === 'reports' ? (
          <Select
            id="report-status-filter"
            value={reportFilter}
            onChange={(e) => setReportFilter(e.target.value as 'active' | 'all' | ReportStatus)}
            className="!w-auto min-w-[170px]"
          >
            <option value="active">Open &amp; reviewing</option>
            <option value="open">Open only</option>
            <option value="reviewing">Reviewing</option>
            <option value="actioned">Actioned</option>
            <option value="dismissed">Dismissed</option>
            <option value="all">All reports</option>
          </Select>
        ) : (
          <Select
            id="comment-status-filter"
            value={commentFilter}
            onChange={(e) => setCommentFilter(e.target.value as 'all' | CommentStatus)}
            className="!w-auto min-w-[170px]"
          >
            <option value="pending">Pending review</option>
            <option value="visible">Visible</option>
            <option value="hidden">Hidden</option>
            <option value="removed">Removed</option>
            <option value="all">All comments</option>
          </Select>
        )}
      </div>

      {loading ? (
        <LoadingSkeleton variant="table" count={4} />
      ) : error ? (
        <ErrorState description={error} onRetry={() => void loadData()} />
      ) : activeTab === 'reports' ? (
        filteredReports.length === 0 ? (
          <EmptyState
            title="No reports matching this filter"
            description="Visitor and member reports against published articles or visible comments appear here for editorial review."
          />
        ) : (
          <div className="space-y-4">
            {filteredReports.map((report) => {
              const article = articlesById[report.articleId];
              const targetComment = report.targetType === 'comment' ? commentsById[report.targetId] : undefined;
              const reasonLabel =
                REPORT_REASON_OPTIONS.find((opt) => opt.value === report.reason)?.label ?? report.reason;
              const isBusy = busyId === report.id;

              return (
                <article
                  key={report.id}
                  className="rounded-[10px] border border-[#DED8CE] bg-white p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[0.8125rem]">
                        <span
                          className={`inline-flex items-center rounded-[5px] border px-2 py-0.5 text-[0.75rem] font-semibold capitalize ${REPORT_STATUS_STYLES[report.status]}`}
                        >
                          {report.status}
                        </span>
                        <span className="font-semibold text-[#702B3A]">{reasonLabel}</span>
                        <span aria-hidden="true" className="text-[#706C68]">·</span>
                        <span className="text-[#706C68] capitalize">{report.targetType}</span>
                        <span aria-hidden="true" className="text-[#706C68]">·</span>
                        <span className="text-[#706C68] tabular-nums">
                          {report.createdAt ? MOD_DATE_FORMATTER.format(report.createdAt) : '—'}
                        </span>
                      </div>
                      {article && (
                        <p className="text-[0.875rem] text-[#706C68]">
                          Story:{' '}
                          <Link
                            to={`/stories/${article.slug}`}
                            className="font-medium text-[#242323] hover:text-[#702B3A] hover:underline"
                          >
                            {article.title}
                          </Link>
                        </p>
                      )}
                    </div>
                  </div>

                  {targetComment && (
                    <blockquote className="rounded-[6px] border border-[#DED8CE] bg-[#F7F4ED] p-3.5 space-y-1">
                      <p className="text-[0.75rem] font-semibold text-[#706C68]">
                        Reported comment by {targetComment.authorType === 'member' ? '@' : ''}
                        {targetComment.authorUsernameSnapshot}{' '}
                        {targetComment.authorType === 'guest' ? '(Guest)' : ''} · Status: {targetComment.status}
                      </p>
                      <p className="text-[0.875rem] text-[#242323] whitespace-pre-wrap">
                        {targetComment.body}
                      </p>
                    </blockquote>
                  )}

                  {report.details && (
                    <p className="text-[0.875rem] text-[#242323]">
                      <span className="font-semibold">Reporter note:</span> {report.details}
                    </p>
                  )}

                  {report.resolutionNote && (
                    <p className="text-[0.8125rem] text-[#706C68]">
                      <span className="font-semibold text-[#242323]">Resolution note:</span>{' '}
                      {report.resolutionNote}
                    </p>
                  )}

                  <div className="pt-2 border-t border-[#DED8CE] space-y-3">
                    <FormField label="Resolution / moderation note (optional)" id={`note-${report.id}`}>
                      <Input
                        id={`note-${report.id}`}
                        maxLength={500}
                        value={noteById[report.id] ?? ''}
                        onChange={(e) => setNoteById((prev) => ({ ...prev, [report.id]: e.target.value }))}
                        placeholder="Add brief context for the audit log..."
                      />
                    </FormField>

                    <div className="flex flex-wrap items-center gap-2">
                      {report.status === 'open' && (
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={isBusy}
                          onClick={() => void handleUpdateReport(report, 'reviewing')}
                        >
                          Mark reviewing
                        </Button>
                      )}
                      {targetComment && targetComment.status === 'visible' && (
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={busyId === targetComment.id}
                          onClick={() => void handleModerateComment(targetComment, 'hidden')}
                        >
                          Hide comment
                        </Button>
                      )}
                      {report.status !== 'actioned' && (
                        <Button
                          variant="primary"
                          size="sm"
                          loading={isBusy}
                          onClick={() => void handleUpdateReport(report, 'actioned')}
                        >
                          Mark actioned
                        </Button>
                      )}
                      {report.status !== 'dismissed' && (
                        <Button
                          variant="tertiary"
                          size="sm"
                          loading={isBusy}
                          onClick={() => void handleUpdateReport(report, 'dismissed')}
                        >
                          Dismiss report
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : filteredComments.length === 0 ? (
        <EmptyState
          title="No comments matching this filter"
          description="Pending guest comments and moderated comment records will appear here."
        />
      ) : (
        <div className="space-y-4">
          {filteredComments.map((comment) => {
            const article = articlesById[comment.articleId];
            const isBusy = busyId === comment.id;

            return (
              <article
                key={comment.id}
                className="rounded-[10px] border border-[#DED8CE] bg-white p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[0.8125rem]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-[5px] border px-2 py-0.5 text-[0.75rem] font-semibold capitalize ${COMMENT_STATUS_STYLES[comment.status]}`}
                    >
                      {comment.status}
                    </span>
                    <span className="font-semibold text-[#242323]">
                      {comment.authorType === 'member' ? '@' : ''}
                      {comment.authorUsernameSnapshot}
                    </span>
                    {comment.authorType === 'guest' && (
                      <span className="text-[0.75rem] text-[#706C68] border border-[#DED8CE] bg-[#F7F4ED] rounded-[4px] px-1.5 py-0.5">
                        Guest (email isolated)
                      </span>
                    )}
                    <span aria-hidden="true" className="text-[#706C68]">·</span>
                    <span className="text-[#706C68] tabular-nums">
                      {comment.createdAt ? MOD_DATE_FORMATTER.format(comment.createdAt) : '—'}
                    </span>
                  </div>
                  {article && (
                    <Link
                      to={`/stories/${article.slug}`}
                      className="text-[#702B3A] font-medium hover:underline"
                    >
                      {article.title}
                    </Link>
                  )}
                </div>

                <p className="text-[0.9375rem] text-[#242323] leading-relaxed whitespace-pre-wrap break-words">
                  {comment.body}
                </p>

                {comment.moderationReason && (
                  <p className="text-[0.8125rem] text-[#706C68]">
                    <span className="font-semibold text-[#242323]">Last moderation note:</span>{' '}
                    {comment.moderationReason}
                  </p>
                )}

                <div className="pt-2 border-t border-[#DED8CE] space-y-3">
                  <FormField label="Moderation note (optional)" id={`com-note-${comment.id}`}>
                    <Input
                      id={`com-note-${comment.id}`}
                      maxLength={400}
                      value={noteById[comment.id] ?? ''}
                      onChange={(e) => setNoteById((prev) => ({ ...prev, [comment.id]: e.target.value }))}
                      placeholder="Brief reason recorded in the audit log..."
                    />
                  </FormField>

                  <div className="flex flex-wrap items-center gap-2">
                    {comment.status !== 'visible' && (
                      <Button
                        variant="primary"
                        size="sm"
                        loading={isBusy}
                        onClick={() => void handleModerateComment(comment, 'visible')}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          {comment.status === 'pending' ? (
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{comment.status === 'pending' ? 'Approve & show' : 'Restore visible'}</span>
                        </span>
                      </Button>
                    )}
                    {comment.status !== 'hidden' && (
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={isBusy}
                        onClick={() => void handleModerateComment(comment, 'hidden')}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Hide</span>
                        </span>
                      </Button>
                    )}
                    {comment.status !== 'removed' && (
                      <Button
                        variant="destructive"
                        size="sm"
                        loading={isBusy}
                        onClick={() => void handleModerateComment(comment, 'removed')}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Remove</span>
                        </span>
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
