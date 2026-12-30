import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, PenSquare, Trash2 } from 'lucide-react';
import { useAuth } from '@/src/app/providers/AuthProvider';
import { useTaxonomy } from '@/src/app/providers/TaxonomyProvider';
import { ArticleBody, SupportingMediaGallery } from '@/src/components/stories/ArticleBody';
import { Button, ButtonLink } from '@/src/components/ui/Button';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { ErrorState, LoadingSkeleton } from '@/src/components/ui/StateViews';
import { SemanticNotice, StatusLabel } from '@/src/components/ui/StatusLabel';
import { getFriendlyErrorMessage } from '@/src/services/firebase/errors';
import { isSafeMediaUrl } from '@/src/services/repositories/articleRepository';
import {
  deleteOwnDraft,
  fetchSubmissionById,
  fetchSubmissionHistory,
  formatSubmissionDate,
} from '@/src/services/repositories/submissionRepository';
import type {
  Submission,
  SubmissionHistoryAction,
  SubmissionHistoryEvent,
} from '@/src/types/domain';

const HISTORY_ACTION_LABELS: Record<SubmissionHistoryAction, string> = {
  created_draft: 'Draft created',
  submitted: 'Submitted for editorial review',
  resubmitted: 'Revised story resubmitted',
  review_started: 'Editorial review started',
  revision_requested: 'Revision requested',
  approved: 'Approved by editor',
  rejected: 'Not selected for publication',
  published: 'Published',
  note: 'Editorial update',
};

export function SubmissionDetailPage() {
  const { submissionId } = useParams<{ submissionId: string }>();
  const navigate = useNavigate();
  const { publicProfile } = useAuth();
  const { categories, campuses } = useTaxonomy();

  const [submission, setSubmission] = useState<Submission | null>(null);
  const [history, setHistory] = useState<SubmissionHistoryEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [coverFailed, setCoverFailed] = useState(false);

  const loadData = async () => {
    if (!submissionId || !publicProfile?.uid) return;
    setLoading(true);
    setError(null);
    try {
      const sub = await fetchSubmissionById(submissionId);
      if (!sub) {
        setSubmission(null);
        setHistory([]);
        setError('This submission could not be found.');
        return;
      }
      setSubmission(sub);
      const events = await fetchSubmissionHistory(submissionId, sub.authorUid);
      setHistory(events);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Unable to load submission details.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [submissionId, publicProfile?.uid]);

  const handleConfirmDelete = async () => {
    if (!submission) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteOwnDraft(submission.id);
      setDeleteConfirmOpen(false);
      navigate('/account/submissions', { replace: true });
    } catch (err) {
      setDeleteConfirmOpen(false);
      setDeleteError(
        getFriendlyErrorMessage(err, 'Could not delete this draft. Please try again.'),
      );
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <LoadingSkeleton variant="article" />
      </div>
    );
  }

  if (error || !submission) {
    return (
      <ErrorState
        title="Submission unavailable"
        description={error ?? 'This submission could not be found.'}
        onRetry={() => navigate('/account/submissions')}
        retryLabel="Back to My Submissions"
      />
    );
  }

  const category = categories.find((c) => c.id === submission.categoryId);
  const campus = campuses.find((c) => c.id === submission.campusId);
  const canEdit =
    submission.authorUid === publicProfile?.uid &&
    ['draft', 'revision_requested'].includes(submission.status);
  const canDelete =
    submission.authorUid === publicProfile?.uid && submission.status === 'draft';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-[#DED8CE] pb-5">
        <Link
          to="/account/submissions"
          className="inline-flex w-fit items-center gap-1.5 text-[0.875rem] font-medium text-[#706C68] hover:text-[#702B3A] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to My Submissions</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <StatusLabel status={submission.status} />
              <span className="text-[0.8125rem] text-[#706C68]">
                {category?.name ?? submission.categoryId}
                {campus ? ` · ${campus.name}` : ' · All SDU'}
              </span>
            </div>
            <h1 className="type-h1 text-[#242323]">{submission.title}</h1>
            <p className="text-[0.875rem] text-[#706C68] tabular-nums">
              Last updated {formatSubmissionDate(submission.updatedAt, true)}
              {submission.submittedAt &&
                ` · Submitted ${formatSubmissionDate(submission.submittedAt)}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {canEdit && (
              <ButtonLink
                to={`/account/submissions/${submission.id}/edit`}
                variant="primary"
                size="sm"
              >
                <span className="inline-flex items-center gap-1.5">
                  <PenSquare className="h-4 w-4" aria-hidden="true" />
                  {submission.status === 'revision_requested'
                    ? 'Revise & resubmit'
                    : 'Edit draft'}
                </span>
              </ButtonLink>
            )}
            {canDelete && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setDeleteConfirmOpen(true)}
              >
                <span className="inline-flex items-center gap-1.5 text-[#B33A3A]">
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete draft
                </span>
              </Button>
            )}
          </div>
        </div>
      </div>

      {deleteError && (
        <SemanticNotice tone="error" title="Could not delete draft" description={deleteError} />
      )}

      {/* Status-specific contributor guidance */}
      {submission.status === 'draft' && (
        <SemanticNotice
          tone="info"
          title="Private draft"
          description="Only you can see this draft. Submit it when you are ready for editorial review."
        />
      )}

      {submission.status === 'submitted' && (
        <SemanticNotice
          tone="info"
          title="Awaiting editorial review"
          description="Your submission is in the editorial queue and is not public yet. You will see updates here as soon as an editor begins review."
        />
      )}

      {submission.status === 'revision_requested' && (
        <SemanticNotice
          tone="warning"
          title="Revision requested"
          description={
            submission.editorFeedback ||
            'An editor has requested revisions before publication. Update your story and resubmit for review.'
          }
        />
      )}

      {submission.status === 'rejected' && (
        <SemanticNotice
          tone="error"
          title="Not selected for publication"
          description={
            submission.rejectionReason ||
            submission.editorFeedback ||
            'This submission was not selected for publication.'
          }
        />
      )}

      {submission.status === 'approved' && (
        <SemanticNotice
          tone="success"
          title="Approved for publication"
          description="An editor has approved your submission. It will appear publicly once scheduled and published."
        />
      )}

      {submission.status === 'published' && (
        <SemanticNotice
          tone="success"
          title="Published on Student Voice Media"
          description={
            submission.linkedArticleId
              ? 'Your story has been reviewed and published in the public edition.'
              : 'Your submission is marked as published.'
          }
        />
      )}

      {submission.status === 'published' && submission.linkedArticleId && (
        <div>
          <ButtonLink to={`/stories/${submission.linkedArticleId}`} variant="secondary" size="sm">
            <span className="inline-flex items-center gap-1.5">
              <span>View published story</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </ButtonLink>
        </div>
      )}

      {/* Contributor-visible editor feedback */}
      {submission.editorFeedback && submission.status !== 'revision_requested' && (
        <section className="rounded-[10px] border border-[#DED8CE] bg-white p-6 space-y-2">
          <h2 className="type-h4 text-[#242323]">Editorial feedback</h2>
          <p className="text-[0.9375rem] leading-relaxed text-[#242323]/90 whitespace-pre-line">
            {submission.editorFeedback}
          </p>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Story Snapshot */}
        <article className="lg:col-span-2 rounded-[10px] border border-[#DED8CE] bg-white p-6 sm:p-8 space-y-6">
          {submission.summary && (
            <p className="text-[1.0625rem] leading-[1.6] text-[#706C68]">
              {submission.summary}
            </p>
          )}

          {submission.coverImageUrl && isSafeMediaUrl(submission.coverImageUrl) && (
            <figure className="space-y-2">
              {coverFailed ? (
                <div className="rounded-[8px] border border-[#DED8CE] bg-[#E8E1D6]/50 p-5 text-[0.875rem] text-[#706C68]">
                  Cover image unavailable from external URL.
                </div>
              ) : (
                <div className="overflow-hidden rounded-[8px] border border-[#DED8CE] bg-[#E8E1D6]">
                  <img
                    src={submission.coverImageUrl}
                    alt={submission.coverImageAlt || submission.title}
                    referrerPolicy="no-referrer"
                    onError={() => setCoverFailed(true)}
                    className="w-full h-auto object-cover"
                  />
                </div>
              )}
              {submission.coverImageCaption && (
                <figcaption className="text-[0.8125rem] font-editorial italic text-[#706C68]">
                  {submission.coverImageCaption}
                </figcaption>
              )}
            </figure>
          )}

          <div className="border-t border-[#DED8CE] pt-6">
            {submission.body?.trim() ? (
              <ArticleBody body={submission.body} />
            ) : (
              <p className="text-[0.9375rem] text-[#706C68] italic">
                No story body written yet.
              </p>
            )}
          </div>

          <SupportingMediaGallery
            media={submission.media?.filter((m) => m.url && isSafeMediaUrl(m.url))}
          />

          {submission.sources && submission.sources.length > 0 && (
            <section className="border-t border-[#DED8CE] pt-6 space-y-3">
              <h2 className="type-h4 text-[#242323]">Sources &amp; References</h2>
              <ul className="space-y-2.5 text-[0.875rem]">
                {submission.sources.map((source, idx) => (
                  <li key={idx} className="text-[#706C68]">
                    <span className="font-medium text-[#242323]">{source.label}</span>
                    {source.url && isSafeMediaUrl(source.url) && (
                      <>
                        {' — '}
                        <a
                          href={source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#702B3A] hover:underline break-all"
                        >
                          {source.url}
                        </a>
                      </>
                    )}
                    {source.note && <p className="mt-0.5 text-[0.8125rem]">{source.note}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>

        {/* Chronological History Timeline */}
        <aside className="space-y-4">
          <div className="rounded-[10px] border border-[#DED8CE] bg-white p-6 space-y-4">
            <h2 className="type-h4 text-[#242323]">Submission history</h2>
            {history.length === 0 ? (
              <p className="text-[0.875rem] text-[#706C68]">
                No history events recorded yet.
              </p>
            ) : (
              <ol className="space-y-4 border-l border-[#DED8CE] pl-4">
                {history.map((event) => (
                  <li key={event.id} className="relative space-y-1">
                    <span
                      aria-hidden="true"
                      className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#702B3A] border-2 border-white"
                    />
                    <p className="text-[0.875rem] font-semibold text-[#242323]">
                      {HISTORY_ACTION_LABELS[event.action] ?? 'Status update'}
                    </p>
                    <p className="text-[0.75rem] text-[#706C68] tabular-nums">
                      {formatSubmissionDate(event.createdAt, true)}
                    </p>
                    <div className="pt-0.5">
                      <StatusLabel status={event.toStatus} />
                    </div>
                    {event.feedback && (
                      <p className="pt-1 text-[0.8125rem] text-[#242323]/85 leading-relaxed">
                        {event.feedback}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="rounded-[10px] border border-[#DED8CE] bg-white p-5 space-y-2 text-[0.8125rem] text-[#706C68]">
            <p className="font-semibold text-[#242323]">Editorial declaration</p>
            <p>
              {submission.editorialDeclarationAccepted
                ? 'Confirmed accuracy and attribution.'
                : 'Not yet confirmed (required before submission).'}
            </p>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={deleteConfirmOpen}
        title="Delete this draft?"
        description={`"${submission.title}" will be permanently removed from your drafts. Submitted stories cannot be deleted.`}
        confirmLabel="Delete draft"
        destructive
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteConfirmOpen(false)}
      />
    </div>
  );
}
