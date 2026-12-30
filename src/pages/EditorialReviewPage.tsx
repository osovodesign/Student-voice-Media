import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Eye,
  Lock,
  Play,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/src/app/providers/AuthProvider';
import { useTaxonomy } from '@/src/app/providers/TaxonomyProvider';
import { ArticleBody, SupportingMediaGallery } from '@/src/components/stories/ArticleBody';
import { Button, ButtonLink } from '@/src/components/ui/Button';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { FormField, Input, Select, Textarea } from '@/src/components/ui/FormField';
import { ErrorState, LoadingSkeleton } from '@/src/components/ui/StateViews';
import { SemanticNotice, StatusLabel } from '@/src/components/ui/StatusLabel';
import { getFriendlyErrorMessage } from '@/src/services/firebase/errors';
import {
  calculateReadingTimeMinutes,
  isSafeMediaUrl,
} from '@/src/services/repositories/articleRepository';
import {
  ARTICLE_LIMITS,
  addSubmissionInternalNote,
  fetchSubmissionHistoryForEditor,
  fetchSubmissionInternalNotes,
  performEditorialReviewAction,
  publishSubmissionAsArticle,
  slugifyHeadline,
  validateArticleInput,
  type ReviewActionKind,
} from '@/src/services/repositories/editorialRepository';
import {
  fetchSubmissionById,
  formatSubmissionDate,
} from '@/src/services/repositories/submissionRepository';
import type {
  Submission,
  SubmissionHistoryAction,
  SubmissionHistoryEvent,
  SubmissionInternalNote,
} from '@/src/types/domain';

const HISTORY_LABELS: Record<SubmissionHistoryAction, string> = {
  created_draft: 'Draft created',
  submitted: 'Submitted for review',
  resubmitted: 'Revised & resubmitted',
  review_started: 'Review started',
  revision_requested: 'Revision requested',
  approved: 'Approved',
  rejected: 'Rejected',
  published: 'Published',
  note: 'Editorial update',
};

export function EditorialReviewPage() {
  const { submissionId } = useParams<{ submissionId: string }>();
  const navigate = useNavigate();
  const { publicProfile, isAdmin } = useAuth();
  const { categories, campuses } = useTaxonomy();

  const activeCategories = useMemo(
    () => categories.filter((c) => c.status === 'active'),
    [categories],
  );
  const activeCampuses = useMemo(
    () => campuses.filter((c) => c.status === 'active'),
    [campuses],
  );

  const [submission, setSubmission] = useState<Submission | null>(null);
  const [history, setHistory] = useState<SubmissionHistoryEvent[]>([]);
  const [internalNotes, setInternalNotes] = useState<SubmissionInternalNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'review' | 'publish' | 'notes' | 'history'>('review');
  const [banner, setBanner] = useState<{
    tone: 'success' | 'error' | 'info';
    title: string;
    description: string;
  } | null>(null);

  // Review action inputs
  const [feedbackInput, setFeedbackInput] = useState('');
  const [rejectionInput, setRejectionInput] = useState('');
  const [pendingAction, setPendingAction] = useState<ReviewActionKind | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Internal note input
  const [noteBody, setNoteBody] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  // Publish editor fields
  const [pubTitle, setPubTitle] = useState('');
  const [pubSlug, setPubSlug] = useState('');
  const [pubCategoryId, setPubCategoryId] = useState('');
  const [pubCampusId, setPubCampusId] = useState('');
  const [pubSummary, setPubSummary] = useState('');
  const [pubBody, setPubBody] = useState('');
  const [pubCoverUrl, setPubCoverUrl] = useState('');
  const [pubCoverAlt, setPubCoverAlt] = useState('');
  const [pubCoverCaption, setPubCoverCaption] = useState('');
  const [pubFeatured, setPubFeatured] = useState(false);
  const [pubPinned, setPubPinned] = useState(false);
  const [pubPreviewOpen, setPubPreviewOpen] = useState(false);
  const [pubErrors, setPubErrors] = useState<Record<string, string>>({});
  const [confirmPublishOpen, setConfirmPublishOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);

  const actor = useMemo(() => {
    if (!publicProfile?.uid || !publicProfile.username) return null;
    return {
      uid: publicProfile.uid,
      username: publicProfile.username,
      roleSnapshot: isAdmin ? 'admin' : 'editor',
    };
  }, [publicProfile, isAdmin]);

  const hydratePublishForm = useCallback((sub: Submission) => {
    setPubTitle(sub.title);
    setPubSlug(slugifyHeadline(sub.title));
    setPubCategoryId(sub.categoryId);
    setPubCampusId(sub.campusId ?? '');
    setPubSummary(sub.summary ?? '');
    setPubBody(sub.body ?? '');
    setPubCoverUrl(sub.coverImageUrl ?? '');
    setPubCoverAlt(sub.coverImageAlt ?? '');
    setPubCoverCaption(sub.coverImageCaption ?? '');
    setPubFeatured(false);
    setPubPinned(false);
  }, []);

  const loadData = useCallback(async () => {
    if (!submissionId) return;
    setLoading(true);
    setError(null);
    try {
      const sub = await fetchSubmissionById(submissionId);
      if (!sub) {
        setSubmission(null);
        setError('This submission could not be found.');
        return;
      }
      setSubmission(sub);
      hydratePublishForm(sub);
      if (sub.status === 'approved') {
        setActiveTab('publish');
      }
      const [hist, notes] = await Promise.all([
        fetchSubmissionHistoryForEditor(sub.id, sub.universityId),
        fetchSubmissionInternalNotes(sub.id, sub.universityId),
      ]);
      setHistory(hist);
      setInternalNotes(notes);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Unable to load submission for review.'));
    } finally {
      setLoading(false);
    }
  }, [submissionId, hydratePublishForm]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleConfirmReviewAction = async () => {
    if (!submission || !actor || !pendingAction) return;
    setActionLoading(true);
    setBanner(null);
    try {
      await performEditorialReviewAction({
        submission,
        actor,
        action: pendingAction,
        feedback: feedbackInput,
        rejectionReason: rejectionInput,
      });
      setPendingAction(null);
      setFeedbackInput('');
      setRejectionInput('');
      await loadData();
      setBanner({
        tone: 'success',
        title: 'Review action recorded',
        description:
          pendingAction === 'approve'
            ? 'Submission approved and ready to publish under the Publish tab.'
            : pendingAction === 'request_revision'
            ? 'Revision feedback sent to the contributor and logged in audit history.'
            : pendingAction === 'reject'
            ? 'Rejection decision recorded and contributor notified.'
            : 'Submission marked Under Review.',
      });
      if (pendingAction === 'approve') {
        setActiveTab('publish');
      }
    } catch (err) {
      setPendingAction(null);
      setBanner({
        tone: 'error',
        title: 'Review action failed',
        description: getFriendlyErrorMessage(err, 'Could not complete this review action.'),
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddInternalNote = async (event: FormEvent) => {
    event.preventDefault();
    if (!submission || !actor) return;
    const trimmed = noteBody.trim();
    if (trimmed.length < ARTICLE_LIMITS.internalNoteMin) {
      setBanner({
        tone: 'error',
        title: 'Note too short',
        description: 'Enter at least 2 characters for an internal editorial note.',
      });
      return;
    }
    setSavingNote(true);
    setBanner(null);
    try {
      await addSubmissionInternalNote(submission.id, submission.universityId, actor, trimmed);
      setNoteBody('');
      const updatedNotes = await fetchSubmissionInternalNotes(submission.id, submission.universityId);
      setInternalNotes(updatedNotes);
      setBanner({
        tone: 'success',
        title: 'Internal note saved',
        description: 'This note is visible strictly to editors and admins.',
      });
    } catch (err) {
      setBanner({
        tone: 'error',
        title: 'Could not save note',
        description: getFriendlyErrorMessage(err, 'Failed to save internal editorial note.'),
      });
    } finally {
      setSavingNote(false);
    }
  };

  const handleRequestPublish = (event: FormEvent) => {
    event.preventDefault();
    if (!submission) return;
    const errors = validateArticleInput({
      universityId: submission.universityId,
      campusId: pubCampusId,
      categoryId: pubCategoryId,
      title: pubTitle,
      slug: pubSlug,
      summary: pubSummary,
      body: pubBody,
      coverImageUrl: pubCoverUrl,
      coverImageAlt: pubCoverAlt,
      coverImageCaption: pubCoverCaption,
      media: submission.media,
      featured: pubFeatured,
      pinned: pubPinned,
    });
    setPubErrors(errors);
    if (Object.keys(errors).length > 0) {
      setBanner({
        tone: 'error',
        title: 'Check article details',
        description: 'Fix the highlighted publishing fields before publishing.',
      });
      return;
    }
    setConfirmPublishOpen(true);
  };

  const handleConfirmPublish = async () => {
    if (!submission || !actor) return;
    setPublishing(true);
    setBanner(null);
    try {
      const slug = await publishSubmissionAsArticle({
        submission,
        actor,
        article: {
          universityId: submission.universityId,
          campusId: pubCampusId,
          categoryId: pubCategoryId,
          title: pubTitle,
          slug: pubSlug,
          summary: pubSummary,
          body: pubBody,
          coverImageUrl: pubCoverUrl,
          coverImageAlt: pubCoverAlt,
          coverImageCaption: pubCoverCaption,
          media: submission.media,
          featured: pubFeatured,
          pinned: pubPinned,
        },
      });
      setConfirmPublishOpen(false);
      await loadData();
      setBanner({
        tone: 'success',
        title: 'Story published live',
        description: `Published at /stories/${slug}. Audit record and contributor notification have been created.`,
      });
    } catch (err) {
      setConfirmPublishOpen(false);
      setBanner({
        tone: 'error',
        title: 'Publishing failed',
        description: getFriendlyErrorMessage(err, 'Could not publish this article.'),
      });
    } finally {
      setPublishing(false);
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
        onRetry={() => navigate('/editor/submissions')}
        retryLabel="Back to queue"
      />
    );
  }

  const category = categories.find((c) => c.id === submission.categoryId);
  const campus = campuses.find((c) => c.id === submission.campusId);
  const isOwnNonAdmin = !isAdmin && submission.authorUid === publicProfile?.uid;
  const canStartReview = !isOwnNonAdmin && (submission.status === 'submitted' || submission.status === 'revision_requested');
  const canRequestRevision =
    !isOwnNonAdmin && ['submitted', 'under_review', 'approved'].includes(submission.status);
  const canReject =
    !isOwnNonAdmin && ['submitted', 'under_review', 'revision_requested', 'approved'].includes(submission.status);
  const canApprove = !isOwnNonAdmin && ['submitted', 'under_review'].includes(submission.status);
  const canPublish = !isOwnNonAdmin && submission.status === 'approved';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-[#DED8CE] pb-5">
        <Link
          to="/editor/submissions"
          className="inline-flex w-fit items-center gap-1.5 text-[0.875rem] font-medium text-[#706C68] hover:text-[#702B3A]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Submission Queue</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5 text-[0.8125rem] text-[#706C68]">
              <StatusLabel status={submission.status} />
              <span className="font-medium text-[#702B3A]">
                {category?.name ?? submission.categoryId}
              </span>
              <span aria-hidden="true">·</span>
              <span>{campus ? campus.name : 'All SDU'}</span>
              <span aria-hidden="true">·</span>
              <span>By @{submission.authorUsernameSnapshot}</span>
            </div>
            <h1 className="type-h1 text-[#242323]">{submission.title}</h1>
            <p className="text-[0.8125rem] text-[#706C68] tabular-nums">
              Submitted {formatSubmissionDate(submission.submittedAt, true)} · Updated{' '}
              {formatSubmissionDate(submission.updatedAt, true)}
            </p>
          </div>

          {submission.status === 'published' && submission.linkedArticleId && (
            <ButtonLink
              to={`/stories/${submission.linkedArticleId}`}
              variant="secondary"
              size="sm"
            >
              <span className="inline-flex items-center gap-1.5">
                View published story
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </ButtonLink>
          )}
        </div>
      </div>

      {banner && (
        <SemanticNotice tone={banner.tone} title={banner.title} description={banner.description} />
      )}

      {isOwnNonAdmin && (
        <SemanticNotice
          tone="warning"
          title="Self-review restricted"
          description="You cannot approve or publish your own submission. Another authorised editor or global administrator must review it."
        />
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Full Submission Reading View */}
        <article className="xl:col-span-7 rounded-[10px] border border-[#DED8CE] bg-white p-6 sm:p-8 space-y-6">
          {submission.summary && (
            <p className="text-[1.0625rem] leading-[1.6] text-[#706C68]">{submission.summary}</p>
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
            <ArticleBody body={submission.body || 'No body content provided.'} />
          </div>

          <SupportingMediaGallery
            media={submission.media?.filter((m) => m.url && isSafeMediaUrl(m.url))}
          />

          <section className="border-t border-[#DED8CE] pt-5 space-y-3">
            <h2 className="type-h4 text-[#242323]">Sources &amp; References</h2>
            {submission.sources && submission.sources.length > 0 ? (
              <ul className="space-y-2 text-[0.875rem] text-[#706C68]">
                {submission.sources.map((src, idx) => (
                  <li key={idx}>
                    <span className="font-medium text-[#242323]">{src.label}</span>
                    {src.url && isSafeMediaUrl(src.url) && (
                      <>
                        {' — '}
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#702B3A] hover:underline break-all"
                        >
                          {src.url}
                        </a>
                      </>
                    )}
                    {src.note && <p className="mt-0.5 text-[0.8125rem]">{src.note}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[0.875rem] text-[#706C68]">
                No sources or references were listed by the contributor.
              </p>
            )}
          </section>

          <div className="border-t border-[#DED8CE] pt-4 text-[0.8125rem] text-[#706C68]">
            Editorial declaration:{' '}
            <strong className="text-[#242323]">
              {submission.editorialDeclarationAccepted ? 'Accepted by contributor' : 'Not accepted'}
            </strong>
          </div>
        </article>

        {/* Right: Editorial Control Desk */}
        <aside className="xl:col-span-5 space-y-4">
          {/* Tabs */}
          <div className="flex flex-wrap gap-1.5 rounded-[8px] border border-[#DED8CE] bg-white p-1.5">
            {(
              [
                { id: 'review', label: 'Review' },
                { id: 'publish', label: 'Publish' },
                { id: 'notes', label: `Notes (${internalNotes.length})` },
                { id: 'history', label: `History (${history.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 min-h-[36px] px-3 rounded-[5px] text-[0.8125rem] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-[#702B3A] text-white'
                    : 'text-[#242323] hover:bg-[#E8E1D6]/70'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'review' && (
            <div className="rounded-[10px] border border-[#DED8CE] bg-white p-5 space-y-5">
              <div className="space-y-1">
                <h2 className="type-h4 text-[#242323]">Editorial Decision</h2>
                <p className="text-[0.8125rem] text-[#706C68]">
                  Every action is logged in append-only audit history and notifies the contributor.
                </p>
              </div>

              {canStartReview && (
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={() => setPendingAction('begin_review')}
                >
                  <span className="inline-flex items-center gap-2">
                    <Play className="h-4 w-4" aria-hidden="true" />
                    Begin review
                  </span>
                </Button>
              )}

              {(canRequestRevision || canApprove) && (
                <FormField
                  id="editor-feedback"
                  label="Contributor-visible feedback"
                  helperText="Required when requesting revision (min. 10 characters). Optional on approve."
                >
                  <Textarea
                    id="editor-feedback"
                    rows={4}
                    maxLength={ARTICLE_LIMITS.feedbackMax}
                    value={feedbackInput}
                    onChange={(e) => setFeedbackInput(e.target.value)}
                    placeholder="Share specific edits, fact-checking questions, or approval notes..."
                  />
                </FormField>
              )}

              <div className="flex flex-wrap gap-2.5">
                {canApprove && (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => setPendingAction('approve')}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Approve
                    </span>
                  </Button>
                )}

                {canRequestRevision && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      if (feedbackInput.trim().length < ARTICLE_LIMITS.feedbackMin) {
                        setBanner({
                          tone: 'error',
                          title: 'Feedback required',
                          description:
                            'Write at least 10 characters explaining what revisions are needed.',
                        });
                        return;
                      }
                      setPendingAction('request_revision');
                    }}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      Request revision
                    </span>
                  </Button>
                )}
              </div>

              {canReject && (
                <div className="border-t border-[#DED8CE] pt-4 space-y-3">
                  <FormField
                    id="rejection-reason"
                    label="Rejection reason"
                    helperText="Required by policy when rejecting a submission (min. 10 characters)."
                  >
                    <Textarea
                      id="rejection-reason"
                      rows={3}
                      maxLength={ARTICLE_LIMITS.rejectionReasonMax}
                      value={rejectionInput}
                      onChange={(e) => setRejectionInput(e.target.value)}
                      placeholder="Explain clearly why this submission is not selected..."
                    />
                  </FormField>

                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      if (rejectionInput.trim().length < ARTICLE_LIMITS.rejectionReasonMin) {
                        setBanner({
                          tone: 'error',
                          title: 'Rejection reason required',
                          description: 'Provide at least 10 characters before rejecting.',
                        });
                        return;
                      }
                      setPendingAction('reject');
                    }}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      Reject submission
                    </span>
                  </Button>
                </div>
              )}

              {submission.status === 'published' && (
                <p className="text-[0.875rem] text-[#28734D] font-medium">
                  This submission has already been published. Manage it under Articles.
                </p>
              )}
              {submission.status === 'rejected' && (
                <div className="rounded-[8px] border border-[#DED8CE] bg-[#F7F4ED] p-3.5 text-[0.875rem] text-[#242323]">
                  <p className="font-semibold text-[#B33A3A]">Recorded rejection reason</p>
                  <p className="mt-1">{submission.rejectionReason}</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'publish' && (
            <div className="rounded-[10px] border border-[#DED8CE] bg-white p-5 space-y-5">
              {submission.status === 'published' && submission.linkedArticleId ? (
                <div className="space-y-3">
                  <h2 className="type-h4 text-[#242323]">Already published</h2>
                  <p className="text-[0.875rem] text-[#706C68]">
                    This submission is live as <code>/stories/{submission.linkedArticleId}</code>.
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    <ButtonLink
                      to={`/stories/${submission.linkedArticleId}`}
                      variant="primary"
                      size="sm"
                    >
                      Open public article
                    </ButtonLink>
                    <ButtonLink
                      to={`/editor/articles/${submission.linkedArticleId}/edit`}
                      variant="secondary"
                      size="sm"
                    >
                      Edit article
                    </ButtonLink>
                  </div>
                </div>
              ) : !canPublish ? (
                <SemanticNotice
                  tone="info"
                  title="Approval required before publishing"
                  description="Approve this submission in the Review tab first. Only approved stories can be published to the public edition."
                />
              ) : (
                <form onSubmit={handleRequestPublish} noValidate className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="type-h4 text-[#242323]">Publish Article</h2>
                    <Button
                      type="button"
                      variant="tertiary"
                      size="sm"
                      onClick={() => setPubPreviewOpen((p) => !p)}
                    >
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        {pubPreviewOpen ? 'Edit' : 'Preview'}
                      </span>
                    </Button>
                  </div>

                  {pubPreviewOpen ? (
                    <div className="rounded-[8px] border border-[#DED8CE] bg-[#F7F4ED] p-4 space-y-3">
                      <p className="text-[0.75rem] font-semibold text-[#702B3A]">
                        Public article preview · ~{calculateReadingTimeMinutes(pubBody)} min read
                      </p>
                      <h3 className="type-h3 text-[#242323]">{pubTitle}</h3>
                      <p className="text-[0.9375rem] text-[#706C68]">{pubSummary}</p>
                      <div className="border-t border-[#DED8CE] pt-3">
                        <ArticleBody body={pubBody} />
                      </div>
                    </div>
                  ) : (
                    <>
                      <FormField id="pub-title" label="Final headline" required error={pubErrors.title}>
                        <Input
                          id="pub-title"
                          value={pubTitle}
                          onChange={(e) => setPubTitle(e.target.value)}
                          hasError={Boolean(pubErrors.title)}
                        />
                      </FormField>

                      <FormField
                        id="pub-slug"
                        label="URL slug"
                        required
                        helperText={`Will publish at /stories/${pubSlug || 'your-slug'}`}
                        error={pubErrors.slug}
                      >
                        <Input
                          id="pub-slug"
                          value={pubSlug}
                          onChange={(e) => setPubSlug(slugifyHeadline(e.target.value))}
                          hasError={Boolean(pubErrors.slug)}
                        />
                      </FormField>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <FormField id="pub-cat" label="Category" required error={pubErrors.categoryId}>
                          <Select
                            id="pub-cat"
                            value={pubCategoryId}
                            onChange={(e) => setPubCategoryId(e.target.value)}
                          >
                            {activeCategories.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </Select>
                        </FormField>
                        <FormField id="pub-campus" label="Campus" optional>
                          <Select
                            id="pub-campus"
                            value={pubCampusId}
                            onChange={(e) => setPubCampusId(e.target.value)}
                          >
                            <option value="">All SDU</option>
                            {activeCampuses.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </Select>
                        </FormField>
                      </div>

                      <FormField id="pub-summary" label="Summary" required error={pubErrors.summary}>
                        <Textarea
                          id="pub-summary"
                          rows={3}
                          value={pubSummary}
                          onChange={(e) => setPubSummary(e.target.value)}
                          hasError={Boolean(pubErrors.summary)}
                        />
                      </FormField>

                      <FormField id="pub-body" label="Article body" required error={pubErrors.body}>
                        <Textarea
                          id="pub-body"
                          rows={7}
                          value={pubBody}
                          onChange={(e) => setPubBody(e.target.value)}
                          hasError={Boolean(pubErrors.body)}
                        />
                      </FormField>

                      <FormField
                        id="pub-cover"
                        label="Cover image URL"
                        optional
                        error={pubErrors.coverImageUrl}
                      >
                        <Input
                          id="pub-cover"
                          type="url"
                          value={pubCoverUrl}
                          onChange={(e) => setPubCoverUrl(e.target.value)}
                          placeholder="https://..."
                        />
                      </FormField>

                      <div className="flex flex-wrap gap-5 pt-1 text-[0.875rem] text-[#242323]">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={pubFeatured}
                            onChange={(e) => setPubFeatured(e.target.checked)}
                            className="h-4 w-4 accent-[#702B3A]"
                          />
                          <span>Feature on homepage</span>
                        </label>
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={pubPinned}
                            onChange={(e) => setPubPinned(e.target.checked)}
                            className="h-4 w-4 accent-[#702B3A]"
                          />
                          <span>Pin story</span>
                        </label>
                      </div>
                    </>
                  )}

                  <Button type="submit" variant="primary" className="w-full" loading={publishing}>
                    <span className="inline-flex items-center gap-2">
                      <Send className="h-4 w-4" aria-hidden="true" />
                      Publish to Public Edition
                    </span>
                  </Button>
                </form>
              )}
            </div>
          )}

          {activeTab === 'notes' && (
            <div className="rounded-[10px] border border-[#DED8CE] bg-white p-5 space-y-4">
              <div className="space-y-1">
                <h2 className="type-h4 text-[#242323] inline-flex items-center gap-1.5">
                  <Lock className="h-4 w-4 text-[#702B3A]" aria-hidden="true" />
                  <span>Internal Editorial Notes</span>
                </h2>
                <p className="text-[0.8125rem] text-[#706C68]">
                  Stored in an isolated editor-only collection. Never shown to contributors or the
                  public.
                </p>
              </div>

              {internalNotes.length === 0 ? (
                <p className="text-[0.875rem] text-[#706C68]">No internal notes yet.</p>
              ) : (
                <ul className="space-y-3 border-t border-[#DED8CE] pt-3">
                  {internalNotes.map((note) => (
                    <li
                      key={note.id}
                      className="rounded-[8px] border border-[#DED8CE] bg-[#F7F4ED] p-3.5 space-y-1"
                    >
                      <div className="flex items-center justify-between text-[0.75rem] text-[#706C68]">
                        <span className="font-semibold text-[#242323]">
                          @{note.authorUsernameSnapshot}
                        </span>
                        <span className="tabular-nums">
                          {formatSubmissionDate(note.createdAt, true)}
                        </span>
                      </div>
                      <p className="text-[0.875rem] text-[#242323] whitespace-pre-line">{note.body}</p>
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={(e) => void handleAddInternalNote(e)} className="space-y-3 pt-2 border-t border-[#DED8CE]">
                <FormField id="internal-note-body" label="Add private note">
                  <Textarea
                    id="internal-note-body"
                    rows={3}
                    maxLength={ARTICLE_LIMITS.internalNoteMax}
                    value={noteBody}
                    onChange={(e) => setNoteBody(e.target.value)}
                    placeholder="Record verification checks or notes for fellow editors..."
                  />
                </FormField>
                <Button type="submit" variant="secondary" size="sm" loading={savingNote}>
                  Save internal note
                </Button>
              </form>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="rounded-[10px] border border-[#DED8CE] bg-white p-5 space-y-4">
              <h2 className="type-h4 text-[#242323]">Contributor-Visible History</h2>
              {history.length === 0 ? (
                <p className="text-[0.875rem] text-[#706C68]">No history entries recorded.</p>
              ) : (
                <ol className="space-y-4 border-l border-[#DED8CE] pl-4">
                  {history.map((event) => (
                    <li key={event.id} className="relative space-y-1">
                      <span
                        aria-hidden="true"
                        className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#702B3A] border-2 border-white"
                      />
                      <p className="text-[0.875rem] font-semibold text-[#242323]">
                        {HISTORY_LABELS[event.action] ?? event.action}
                      </p>
                      <p className="text-[0.75rem] text-[#706C68] tabular-nums">
                        {formatSubmissionDate(event.createdAt, true)} · {event.actorRoleSnapshot}
                      </p>
                      <StatusLabel status={event.toStatus} />
                      {event.feedback && (
                        <p className="pt-1 text-[0.8125rem] text-[#242323]/85">{event.feedback}</p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={
          pendingAction === 'approve'
            ? 'Approve this submission?'
            : pendingAction === 'request_revision'
            ? 'Request revisions from contributor?'
            : pendingAction === 'reject'
            ? 'Reject this submission?'
            : 'Begin editorial review?'
        }
        description={
          pendingAction === 'approve'
            ? 'This marks the story as Approved and unlocks publishing in the Publish tab. An audit record and contributor notification will be created.'
            : pendingAction === 'request_revision'
            ? 'Your feedback will be shared with the contributor so they can revise and resubmit.'
            : pendingAction === 'reject'
            ? 'The contributor will see the rejection reason and this submission will leave the active queue.'
            : 'This marks the submission Under Review and assigns it to you.'
        }
        confirmLabel={
          pendingAction === 'approve'
            ? 'Approve'
            : pendingAction === 'request_revision'
            ? 'Send revision request'
            : pendingAction === 'reject'
            ? 'Reject submission'
            : 'Begin review'
        }
        destructive={pendingAction === 'reject'}
        loading={actionLoading}
        onConfirm={() => void handleConfirmReviewAction()}
        onCancel={() => setPendingAction(null)}
      />

      <ConfirmDialog
        open={confirmPublishOpen}
        title="Publish story publicly?"
        description={`This will immediately publish "${pubTitle}" at /stories/${pubSlug}, link it to this submission, log an audit entry, and notify @${submission.authorUsernameSnapshot}.`}
        confirmLabel="Publish now"
        loading={publishing}
        onConfirm={() => void handleConfirmPublish()}
        onCancel={() => setConfirmPublishOpen(false)}
      />
    </div>
  );
}
