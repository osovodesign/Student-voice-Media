import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  Plus,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import { INITIAL_UNIVERSITY } from '@/src/app/config/constants';
import { useAuth } from '@/src/app/providers/AuthProvider';
import { useTaxonomy } from '@/src/app/providers/TaxonomyProvider';
import { ArticleBody, SupportingMediaGallery } from '@/src/components/stories/ArticleBody';
import { Button, ButtonLink } from '@/src/components/ui/Button';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { FormField, Input, Select, Textarea } from '@/src/components/ui/FormField';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/src/components/ui/StateViews';
import { SemanticNotice, StatusLabel } from '@/src/components/ui/StatusLabel';
import { getFriendlyErrorMessage } from '@/src/services/firebase/errors';
import { calculateReadingTimeMinutes, isSafeMediaUrl } from '@/src/services/repositories/articleRepository';
import {
  SUBMISSION_LIMITS,
  createAndSubmitNewSubmission,
  createSubmissionDraft,
  fetchSubmissionById,
  formatSubmissionDate,
  submitExistingDraftForReview,
  updateSubmissionDraft,
  validateSubmissionForDraft,
  validateSubmissionForSubmit,
} from '@/src/services/repositories/submissionRepository';
import { fetchOwnCorrespondentAssignments } from '@/src/services/repositories/userRepository';
import type {
  ArticleMediaItem,
  ArticleMediaType,
  CorrespondentAssignment,
  Submission,
  SubmissionSource,
} from '@/src/types/domain';

interface EditorSnapshot {
  title: string;
  categoryId: string;
  campusId: string;
  summary: string;
  body: string;
  coverImageUrl: string;
  coverImageAlt: string;
  coverImageCaption: string;
  media: ArticleMediaItem[];
  sources: SubmissionSource[];
  editorialDeclarationAccepted: boolean;
}

function serializeSnapshot(state: EditorSnapshot): string {
  return JSON.stringify(state);
}

export function SubmissionEditorPage() {
  const { submissionId } = useParams<{ submissionId?: string }>();
  const navigate = useNavigate();
  const isEditRoute = Boolean(submissionId);

  const { publicProfile, roles, isContributor, isCorrespondent, isEditor, isAdmin } = useAuth();
  const { categories, campuses } = useTaxonomy();

  const activeCategories = useMemo(
    () => categories.filter((c) => c.status === 'active'),
    [categories],
  );
  const activeCampuses = useMemo(
    () => campuses.filter((c) => c.status === 'active'),
    [campuses],
  );

  const [loading, setLoading] = useState(isEditRoute);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [existingSubmission, setExistingSubmission] = useState<Submission | null>(null);
  const [assignments, setAssignments] = useState<CorrespondentAssignment[]>([]);

  const [activeSubmissionId, setActiveSubmissionId] = useState<string | undefined>(submissionId);
  const [currentStatus, setCurrentStatus] = useState<'draft' | 'revision_requested'>('draft');

  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState(activeCategories[0]?.id ?? 'campus-news');
  const [campusId, setCampusId] = useState('');
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [coverImageAlt, setCoverImageAlt] = useState('');
  const [coverImageCaption, setCoverImageCaption] = useState('');
  const [media, setMedia] = useState<ArticleMediaItem[]>([]);
  const [sources, setSources] = useState<SubmissionSource[]>([]);
  const [editorialDeclarationAccepted, setEditorialDeclarationAccepted] = useState(false);

  const [baselineSnapshot, setBaselineSnapshot] = useState<string>('');
  const [previewMode, setPreviewMode] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [feedbackBanner, setFeedbackBanner] = useState<{
    tone: 'success' | 'error' | 'info';
    title: string;
    description: string;
  } | null>(null);
  const [submittedConfirmation, setSubmittedConfirmation] = useState<{
    id: string;
    title: string;
    isResubmission: boolean;
  } | null>(null);
  const [coverPreviewFailed, setCoverPreviewFailed] = useState(false);

  // Sync default category when taxonomy loads for new submission
  useEffect(() => {
    if (!isEditRoute && !categoryId && activeCategories.length > 0) {
      setCategoryId(activeCategories[0].id);
    }
  }, [activeCategories, categoryId, isEditRoute]);

  // Load active correspondent assignments
  useEffect(() => {
    let active = true;
    if (!publicProfile?.uid) return;
    fetchOwnCorrespondentAssignments(publicProfile.uid)
      .then((list) => {
        if (!active) return;
        const activeOnly = list.filter((a) => a.status === 'active');
        setAssignments(activeOnly);
        if (!isEditRoute && activeOnly.length === 1 && !campusId) {
          setCampusId(activeOnly[0].campusId);
        }
      })
      .catch(() => {
        // Non-blocking assignment fetch
      });
    return () => {
      active = false;
    };
  }, [publicProfile?.uid, isEditRoute]);

  // Load existing submission in edit mode
  useEffect(() => {
    let active = true;
    if (!submissionId) {
      setLoading(false);
      const initial: EditorSnapshot = {
        title: '',
        categoryId: activeCategories[0]?.id ?? 'campus-news',
        campusId: '',
        summary: '',
        body: '',
        coverImageUrl: '',
        coverImageAlt: '',
        coverImageCaption: '',
        media: [],
        sources: [],
        editorialDeclarationAccepted: false,
      };
      setBaselineSnapshot(serializeSnapshot(initial));
      return;
    }

    setLoading(true);
    setLoadError(null);
    fetchSubmissionById(submissionId)
      .then((sub) => {
        if (!active) return;
        if (!sub) {
          setLoadError('This submission could not be found.');
          setExistingSubmission(null);
          return;
        }
        setExistingSubmission(sub);
        setActiveSubmissionId(sub.id);
        setCurrentStatus(
          sub.status === 'revision_requested' ? 'revision_requested' : 'draft',
        );
        const nextTitle = sub.title ?? '';
        const nextCategory = sub.categoryId ?? activeCategories[0]?.id ?? 'campus-news';
        const nextCampus = sub.campusId ?? '';
        const nextSummary = sub.summary ?? '';
        const nextBody = sub.body ?? '';
        const nextCoverUrl = sub.coverImageUrl ?? '';
        const nextCoverAlt = sub.coverImageAlt ?? '';
        const nextCoverCaption = sub.coverImageCaption ?? '';
        const nextMedia = sub.media ?? [];
        const nextSources = sub.sources ?? [];
        const nextDeclaration = Boolean(sub.editorialDeclarationAccepted);

        setTitle(nextTitle);
        setCategoryId(nextCategory);
        setCampusId(nextCampus);
        setSummary(nextSummary);
        setBody(nextBody);
        setCoverImageUrl(nextCoverUrl);
        setCoverImageAlt(nextCoverAlt);
        setCoverImageCaption(nextCoverCaption);
        setMedia(nextMedia);
        setSources(nextSources);
        setEditorialDeclarationAccepted(nextDeclaration);
        setBaselineSnapshot(
          serializeSnapshot({
            title: nextTitle,
            categoryId: nextCategory,
            campusId: nextCampus,
            summary: nextSummary,
            body: nextBody,
            coverImageUrl: nextCoverUrl,
            coverImageAlt: nextCoverAlt,
            coverImageCaption: nextCoverCaption,
            media: nextMedia,
            sources: nextSources,
            editorialDeclarationAccepted: nextDeclaration,
          }),
        );
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(
          getFriendlyErrorMessage(error, 'Unable to load this submission right now.'),
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [submissionId]);

  const currentSnapshot = useMemo<EditorSnapshot>(
    () => ({
      title,
      categoryId,
      campusId,
      summary,
      body,
      coverImageUrl,
      coverImageAlt,
      coverImageCaption,
      media,
      sources,
      editorialDeclarationAccepted,
    }),
    [
      title,
      categoryId,
      campusId,
      summary,
      body,
      coverImageUrl,
      coverImageAlt,
      coverImageCaption,
      media,
      sources,
      editorialDeclarationAccepted,
    ],
  );

  const isDirty = useMemo(() => {
    if (!baselineSnapshot || submittedConfirmation) return false;
    return serializeSnapshot(currentSnapshot) !== baselineSnapshot;
  }, [baselineSnapshot, currentSnapshot, submittedConfirmation]);

  // Warn before closing tab/reloading with unsaved changes
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    setCoverPreviewFailed(false);
  }, [coverImageUrl]);

  const buildInput = useCallback(
    () => ({
      universityId: INITIAL_UNIVERSITY.id,
      campusId,
      categoryId,
      title,
      summary,
      body,
      coverImageUrl,
      coverImageAlt,
      coverImageCaption,
      media,
      sources,
      editorialDeclarationAccepted,
    }),
    [
      campusId,
      categoryId,
      title,
      summary,
      body,
      coverImageUrl,
      coverImageAlt,
      coverImageCaption,
      media,
      sources,
      editorialDeclarationAccepted,
    ],
  );

  const authorContext = useMemo(() => {
    if (!publicProfile?.uid || !publicProfile.username) return null;
    const roleSnapshot = isAdmin
      ? 'admin'
      : isEditor
      ? 'editor'
      : isCorrespondent
      ? 'correspondent'
      : roles[0] ?? 'contributor';
    return {
      uid: publicProfile.uid,
      username: publicProfile.username,
      roleSnapshot,
    };
  }, [publicProfile, isAdmin, isEditor, isCorrespondent, roles]);

  const handleBackNavigation = () => {
    if (isDirty) {
      setConfirmLeaveOpen(true);
    } else {
      navigate(activeSubmissionId ? `/account/submissions/${activeSubmissionId}` : '/account/submissions');
    }
  };

  const handleAddMediaItem = () => {
    if (media.length >= SUBMISSION_LIMITS.maxMediaItems) return;
    setMedia((prev) => [...prev, { type: 'image', url: '', caption: '', altText: '' }]);
  };

  const handleUpdateMediaItem = (
    index: number,
    patch: Partial<ArticleMediaItem>,
  ) => {
    setMedia((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
    );
  };

  const handleRemoveMediaItem = (index: number) => {
    setMedia((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleAddSourceItem = () => {
    if (sources.length >= SUBMISSION_LIMITS.maxSources) return;
    setSources((prev) => [...prev, { label: '', url: '', note: '' }]);
  };

  const handleUpdateSourceItem = (
    index: number,
    patch: Partial<SubmissionSource>,
  ) => {
    setSources((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
    );
  };

  const handleRemoveSourceItem = (index: number) => {
    setSources((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSaveDraft = async () => {
    if (!authorContext) return;
    const input = buildInput();
    const validationErrors = validateSubmissionForDraft(input);
    setErrors(validationErrors);
    setFeedbackBanner(null);

    if (Object.keys(validationErrors).length > 0) {
      setFeedbackBanner({
        tone: 'error',
        title: 'Check required draft fields',
        description: 'Please fix the highlighted fields before saving your draft.',
      });
      return;
    }

    setSavingDraft(true);
    try {
      let savedId = activeSubmissionId;
      if (savedId) {
        await updateSubmissionDraft(savedId, authorContext, input);
      } else {
        savedId = await createSubmissionDraft(authorContext, input);
        setActiveSubmissionId(savedId);
        navigate(`/account/submissions/${savedId}/edit`, { replace: true });
      }
      setBaselineSnapshot(serializeSnapshot(currentSnapshot));
      setFeedbackBanner({
        tone: 'success',
        title: currentStatus === 'revision_requested' ? 'Revision draft saved' : 'Draft saved privately',
        description: 'Your latest changes are saved. This story is visible only to you until submitted.',
      });
    } catch (error) {
      setFeedbackBanner({
        tone: 'error',
        title: 'Could not save draft',
        description: getFriendlyErrorMessage(
          error,
          'Something went wrong while saving your draft. Your changes remain in the editor—please try again.',
        ),
      });
    } finally {
      setSavingDraft(false);
    }
  };

  const handleSubmitAttempt = (event: FormEvent) => {
    event.preventDefault();
    const input = buildInput();
    const validationErrors = validateSubmissionForSubmit(input);
    setErrors(validationErrors);
    setFeedbackBanner(null);

    if (Object.keys(validationErrors).length > 0) {
      setFeedbackBanner({
        tone: 'error',
        title: 'Almost ready to submit',
        description: 'Complete the highlighted fields and confirm the editorial declaration to submit.',
      });
      return;
    }

    setConfirmSubmitOpen(true);
  };

  const handleConfirmSubmit = async () => {
    if (!authorContext) return;
    setSubmitting(true);
    setFeedbackBanner(null);
    const input = buildInput();

    try {
      const isResubmission = currentStatus === 'revision_requested';
      let targetId = activeSubmissionId;
      if (targetId) {
        await submitExistingDraftForReview(targetId, currentStatus, authorContext, input);
      } else {
        targetId = await createAndSubmitNewSubmission(authorContext, input);
      }
      setConfirmSubmitOpen(false);
      setBaselineSnapshot(serializeSnapshot(currentSnapshot));
      setSubmittedConfirmation({
        id: targetId,
        title: input.title.trim(),
        isResubmission,
      });
    } catch (error) {
      setConfirmSubmitOpen(false);
      setFeedbackBanner({
        tone: 'error',
        title: 'Submission failed',
        description: getFriendlyErrorMessage(
          error,
          'Your story could not be submitted. Your text has been preserved in the editor—please try again.',
        ),
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Permission / onboarding checks
  if (!isContributor) {
    return (
      <div className="space-y-6">
        <div className="border-b border-[#DED8CE] pb-5 space-y-1">
          <h1 className="type-h2 text-[#242323]">Submit a story</h1>
          <p className="text-[0.9375rem] text-[#706C68]">
            Contributor permission is required to draft and submit stories for editorial review.
          </p>
        </div>

        <EmptyState
          title="Contributor access is not yet enabled on your account"
          description="You are signed in as a Registered Member. Ask an SVM administrator to grant Student Contributor or Campus Correspondent permission to your account before drafting stories."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <ButtonLink to="/account" variant="secondary" size="sm">
                Back to dashboard
              </ButtonLink>
              <ButtonLink to="/contact" variant="primary" size="sm">
                Contact editorial desk
              </ButtonLink>
            </div>
          }
        />
      </div>
    );
  }

  if (!publicProfile?.username) {
    return (
      <div className="space-y-6">
        <EmptyState
          title="Complete your public profile first"
          description="Set up your public username so submitted stories can carry your byline accurately."
          action={
            <ButtonLink to="/onboarding" variant="primary" size="sm">
              Complete onboarding
            </ButtonLink>
          }
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="rounded-[10px] border border-[#DED8CE] bg-white p-6 sm:p-8">
          <LoadingSkeleton variant="table" count={6} />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="space-y-6">
        <ErrorState
          title="Unable to open submission"
          description={loadError}
          onRetry={() => navigate('/account/submissions')}
          retryLabel="Back to My Submissions"
        />
      </div>
    );
  }

  // Block editing submissions not in draft / revision_requested or not owned by current author
  if (
    existingSubmission &&
    (existingSubmission.authorUid !== publicProfile.uid ||
      !['draft', 'revision_requested'].includes(existingSubmission.status))
  ) {
    const isOwner = existingSubmission.authorUid === publicProfile.uid;
    return (
      <div className="space-y-6">
        <div className="border-b border-[#DED8CE] pb-5 space-y-2">
          <StatusLabel status={existingSubmission.status} />
          <h1 className="type-h2 text-[#242323]">{existingSubmission.title}</h1>
        </div>
        <SemanticNotice
          tone="info"
          title={isOwner ? 'Editing is locked while under editorial workflow' : 'View restricted'}
          description={
            isOwner
              ? 'This story has already been submitted and can only be edited if an editor requests revisions.'
              : 'You can only edit your own drafts or revision-requested submissions.'
          }
        />
        <div className="flex flex-wrap gap-3">
          {isOwner && (
            <ButtonLink to={`/account/submissions/${existingSubmission.id}`} variant="primary" size="sm">
              View submission &amp; history
            </ButtonLink>
          )}
          <ButtonLink to="/account/submissions" variant="secondary" size="sm">
            Back to My Submissions
          </ButtonLink>
        </div>
      </div>
    );
  }

  // Post-submission confirmation screen
  if (submittedConfirmation) {
    return (
      <div className="mx-auto max-w-2xl rounded-[10px] border border-[#DED8CE] bg-white p-8 sm:p-10 space-y-6 text-center">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#28734D]/12 text-[#28734D]">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <div className="flex justify-center">
            <StatusLabel status="submitted" />
          </div>
          <h1 className="type-h2 text-[#242323]">
            {submittedConfirmation.isResubmission
              ? 'Revision submitted for review'
              : 'Story submitted for editorial review'}
          </h1>
          <p className="text-[0.9375rem] text-[#706C68] leading-relaxed">
            <strong className="text-[#242323]">{submittedConfirmation.title}</strong> has been sent
            to the Student Voice Media editorial desk. It is <strong className="text-[#242323]">not published publicly yet</strong>{' '}
            and will remain private until an authorised editor reviews, approves, and publishes it.
          </p>
        </div>

        <div className="rounded-[8px] border border-[#DED8CE] bg-[#F7F4ED] p-4 text-left text-[0.875rem] text-[#706C68] space-y-1">
          <p className="font-semibold text-[#242323]">What happens next?</p>
          <p>
            You can track every status update and read contributor-visible feedback inside{' '}
            <strong className="text-[#242323]">My Submissions</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <ButtonLink to={`/account/submissions/${submittedConfirmation.id}`} variant="primary">
            View submission status
          </ButtonLink>
          <ButtonLink to="/account/submissions" variant="secondary">
            Go to My Submissions
          </ButtonLink>
        </div>
      </div>
    );
  }

  const selectedCategory = activeCategories.find((c) => c.id === categoryId);
  const selectedCampus = activeCampuses.find((c) => c.id === campusId);
  const wordCount = body.trim() ? body.trim().split(/\s+/).length : 0;
  const readingTime = body.trim() ? calculateReadingTimeMinutes(body) : 1;
  const assignedCampusNames = assignments
    .map((a) => campuses.find((c) => c.id === a.campusId)?.name ?? a.campusId)
    .filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-[#DED8CE] pb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBackNavigation}
            className="inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-[#706C68] hover:text-[#702B3A] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to submissions</span>
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <StatusLabel status={currentStatus} />
            {isDirty && (
              <span className="text-[0.8125rem] font-medium text-[#8C5B0E]">
                Unsaved changes
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="type-h2 text-[#242323]">
              {activeSubmissionId
                ? currentStatus === 'revision_requested'
                  ? 'Revise submission'
                  : 'Edit draft'
                : 'Submit a story'}
            </h1>
            <p className="text-[0.9375rem] text-[#706C68]">
              Drafts remain private. Submitted stories enter editorial review and are never
              published automatically.
            </p>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setPreviewMode((prev) => !prev)}
          >
            <span className="inline-flex items-center gap-1.5">
              <Eye className="h-4 w-4" aria-hidden="true" />
              {previewMode ? 'Return to editor' : 'Preview story'}
            </span>
          </Button>
        </div>
      </div>

      {/* Show editor feedback when revising */}
      {existingSubmission?.status === 'revision_requested' && existingSubmission.editorFeedback && (
        <SemanticNotice
          tone="warning"
          title="Revision feedback from the editorial desk"
          description={existingSubmission.editorFeedback}
        />
      )}

      {assignedCampusNames.length > 0 && (
        <div className="rounded-[8px] border border-[#DED8CE] bg-white px-4 py-3 text-[0.875rem] text-[#706C68]">
          <strong className="text-[#242323]">Correspondent assignment:</strong>{' '}
          {assignedCampusNames.join(', ')} Campus
          {!isEditor && !isAdmin && !roles.includes('contributor') && (
            <span> — select your assigned campus when filing campus-specific reports.</span>
          )}
        </div>
      )}

      {feedbackBanner && (
        <SemanticNotice
          tone={feedbackBanner.tone}
          title={feedbackBanner.title}
          description={feedbackBanner.description}
        />
      )}

      {previewMode ? (
        <div className="rounded-[10px] border border-[#DED8CE] bg-white p-6 sm:p-10 space-y-8">
          <SemanticNotice
            tone="warning"
            title="Unpublished Preview"
            description="This preview renders your draft in the Editorial Journal reading layout. Previewing does not submit or publish this story."
          />

          <article className="reading-column mx-auto space-y-6">
            <div className="flex flex-wrap items-center gap-2 text-[0.8125rem] text-[#706C68]">
              <span className="font-semibold text-[#702B3A]">
                {selectedCategory?.name ?? 'Category'}
              </span>
              {selectedCampus && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{selectedCampus.name}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{readingTime} min read</span>
              <span aria-hidden="true">·</span>
              <span>Unpublished preview</span>
            </div>

            <h2 className="type-h1 text-[#242323]">
              {title.trim() || 'Untitled story headline'}
            </h2>

            {summary.trim() && (
              <p className="text-[1.125rem] leading-[1.6] text-[#706C68]">{summary}</p>
            )}

            <div className="border-t border-[#DED8CE] pt-4 text-[0.875rem] text-[#706C68]">
              By <span className="font-semibold text-[#242323]">@{publicProfile.username}</span>
              {existingSubmission?.updatedAt && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>Last saved {formatSubmissionDate(existingSubmission.updatedAt)}</span>
                </>
              )}
            </div>

            {coverImageUrl.trim() && isSafeMediaUrl(coverImageUrl.trim()) && (
              <figure className="space-y-2">
                {coverPreviewFailed ? (
                  <div className="rounded-[8px] border border-[#DED8CE] bg-[#E8E1D6]/50 p-6 text-center text-[0.875rem] text-[#706C68]">
                    Cover image could not be loaded from this URL.
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-[8px] border border-[#DED8CE] bg-[#E8E1D6]">
                    <img
                      src={coverImageUrl.trim()}
                      alt={coverImageAlt.trim() || title.trim() || 'Cover image preview'}
                      referrerPolicy="no-referrer"
                      onError={() => setCoverPreviewFailed(true)}
                      className="w-full h-auto object-cover"
                    />
                  </div>
                )}
                {coverImageCaption.trim() && (
                  <figcaption className="text-[0.875rem] font-editorial italic text-[#706C68]">
                    {coverImageCaption.trim()}
                  </figcaption>
                )}
              </figure>
            )}

            <div className="border-t border-[#DED8CE] pt-6">
              <ArticleBody
                body={
                  body.trim() ||
                  'Begin writing your story in the editor to preview headings, quotes, lists, and body paragraphs.'
                }
              />
            </div>

            <SupportingMediaGallery
              media={media.filter((item) => item.url.trim() && isSafeMediaUrl(item.url.trim()))}
            />

            {sources.some((s) => s.label.trim()) && (
              <section className="border-t border-[#DED8CE] pt-6 space-y-3">
                <h3 className="type-h4 text-[#242323]">Sources &amp; References (Editorial verification)</h3>
                <ul className="space-y-2 text-[0.875rem] text-[#706C68]">
                  {sources
                    .filter((s) => s.label.trim())
                    .map((source, idx) => (
                      <li key={idx}>
                        <span className="font-medium text-[#242323]">{source.label}</span>
                        {source.url?.trim() && isSafeMediaUrl(source.url.trim()) && (
                          <>
                            {' — '}
                            <a
                              href={source.url.trim()}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#702B3A] hover:underline break-all"
                            >
                              {source.url.trim()}
                            </a>
                          </>
                        )}
                        {source.note?.trim() && (
                          <p className="mt-0.5 text-[0.8125rem]">{source.note}</p>
                        )}
                      </li>
                    ))}
                </ul>
              </section>
            )}
          </article>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DED8CE] pt-5">
            <Button type="button" variant="secondary" onClick={() => setPreviewMode(false)}>
              Back to editing
            </Button>
            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                variant="secondary"
                loading={savingDraft}
                onClick={() => void handleSaveDraft()}
              >
                Save draft
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={(e) => handleSubmitAttempt(e as unknown as FormEvent)}
              >
                {currentStatus === 'revision_requested'
                  ? 'Resubmit for review'
                  : 'Submit for review'}
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmitAttempt}
          noValidate
          className="rounded-[10px] border border-[#DED8CE] bg-white p-6 sm:p-8 space-y-6"
        >
          {/* Headline */}
          <FormField
            id="story-headline"
            label="Headline"
            required
            helperText={`${title.trim().length}/${SUBMISSION_LIMITS.titleMax} characters. Write a clear, accurate headline.`}
            error={errors.title}
          >
            <Input
              id="story-headline"
              maxLength={SUBMISSION_LIMITS.titleMax}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              hasError={Boolean(errors.title)}
              placeholder="e.g., Students organise weekend library clean-up across Ozoro campus"
            />
          </FormField>

          {/* Taxonomy */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              id="story-category"
              label="Category"
              required
              error={errors.categoryId}
            >
              <Select
                id="story-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                hasError={Boolean(errors.categoryId)}
              >
                {activeCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              id="story-campus"
              label="Campus"
              optional
              helperText="Leave blank if the story covers both Ozoro and Orerokpe or general SDU news."
            >
              <Select
                id="story-campus"
                value={campusId}
                onChange={(e) => setCampusId(e.target.value)}
              >
                <option value="">All SDU / Not campus-specific</option>
                {activeCampuses.map((campus) => (
                  <option key={campus.id} value={campus.id}>
                    {campus.name}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          {/* Summary */}
          <FormField
            id="story-summary"
            label="Summary"
            required
            helperText={`${summary.trim().length}/${SUBMISSION_LIMITS.summaryMax} characters. One or two sentences introducing the story.`}
            error={errors.summary}
          >
            <Textarea
              id="story-summary"
              rows={3}
              maxLength={SUBMISSION_LIMITS.summaryMax}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              hasError={Boolean(errors.summary)}
              placeholder="Summarise what happened, who it affects, and why it matters to readers."
            />
          </FormField>

          {/* Body */}
          <FormField
            id="story-body"
            label="Story content"
            required
            helperText={`Separate paragraphs with a blank line. Supports ## subheadings, > quotes, - bullet lists, and *italic* / **bold**. (${wordCount} words · ~${readingTime} min read)`}
            error={errors.body}
          >
            <Textarea
              id="story-body"
              rows={12}
              maxLength={SUBMISSION_LIMITS.bodyMax}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              hasError={Boolean(errors.body)}
              placeholder="Write your full story here..."
            />
          </FormField>

          {/* Cover Image */}
          <fieldset className="border-t border-[#DED8CE] pt-6 space-y-4">
            <legend className="text-[0.9375rem] font-semibold text-[#242323]">
              Cover image <span className="font-normal text-[#706C68]">(optional)</span>
            </legend>
            <p className="text-[0.8125rem] text-[#706C68]">
              Provide a direct <code>https://</code> image link (direct file uploads require
              Firebase Storage configuration). Include alt text for accessibility.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                id="story-cover-url"
                label="Cover image URL"
                optional
                error={errors.coverImageUrl}
              >
                <Input
                  id="story-cover-url"
                  type="url"
                  value={coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  hasError={Boolean(errors.coverImageUrl)}
                  placeholder="https://example.org/photo.jpg"
                />
              </FormField>

              <FormField id="story-cover-alt" label="Alt text" optional>
                <Input
                  id="story-cover-alt"
                  maxLength={SUBMISSION_LIMITS.coverImageAltMax}
                  value={coverImageAlt}
                  onChange={(e) => setCoverImageAlt(e.target.value)}
                  placeholder="Describe what appears in the image"
                />
              </FormField>
            </div>
            <FormField id="story-cover-caption" label="Caption / photo credit" optional>
              <Input
                id="story-cover-caption"
                maxLength={SUBMISSION_LIMITS.coverImageCaptionMax}
                value={coverImageCaption}
                onChange={(e) => setCoverImageCaption(e.target.value)}
                placeholder="Photo by..."
              />
            </FormField>
          </fieldset>

          {/* Supporting Media */}
          <fieldset className="border-t border-[#DED8CE] pt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <legend className="text-[0.9375rem] font-semibold text-[#242323]">
                Supporting media{' '}
                <span className="font-normal text-[#706C68]">
                  ({media.length}/{SUBMISSION_LIMITS.maxMediaItems})
                </span>
              </legend>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={media.length >= SUBMISSION_LIMITS.maxMediaItems}
                onClick={handleAddMediaItem}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add media link
                </span>
              </Button>
            </div>
            {errors.media && (
              <p role="alert" className="text-[0.8125rem] text-[#B33A3A]">
                {errors.media}
              </p>
            )}

            {media.length === 0 ? (
              <p className="text-[0.8125rem] text-[#706C68]">
                No supporting photos, audio, video, or reference documents attached.
              </p>
            ) : (
              <div className="space-y-4">
                {media.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-[8px] border border-[#DED8CE] bg-[#F7F4ED]/60 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[0.8125rem] font-semibold text-[#242323]">
                        Attachment {idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveMediaItem(idx)}
                        className="inline-flex items-center gap-1 text-[0.8125rem] text-[#B33A3A] hover:underline cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <FormField id={`media-type-${idx}`} label="Type">
                        <Select
                          id={`media-type-${idx}`}
                          value={item.type}
                          onChange={(e) =>
                            handleUpdateMediaItem(idx, {
                              type: e.target.value as ArticleMediaType,
                            })
                          }
                        >
                          <option value="image">Image</option>
                          <option value="audio">Audio</option>
                          <option value="video">Video</option>
                          <option value="document">Document</option>
                        </Select>
                      </FormField>
                      <div className="sm:col-span-2">
                        <FormField id={`media-url-${idx}`} label="URL (https:// or /assets/)">
                          <Input
                            id={`media-url-${idx}`}
                            type="url"
                            value={item.url}
                            onChange={(e) =>
                              handleUpdateMediaItem(idx, { url: e.target.value })
                            }
                            placeholder="https://..."
                          />
                        </FormField>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <FormField id={`media-caption-${idx}`} label="Caption" optional>
                        <Input
                          id={`media-caption-${idx}`}
                          value={item.caption ?? ''}
                          onChange={(e) =>
                            handleUpdateMediaItem(idx, { caption: e.target.value })
                          }
                          placeholder="Short description or credit"
                        />
                      </FormField>
                      <FormField id={`media-alt-${idx}`} label="Alt text / label" optional>
                        <Input
                          id={`media-alt-${idx}`}
                          value={item.altText ?? ''}
                          onChange={(e) =>
                            handleUpdateMediaItem(idx, { altText: e.target.value })
                          }
                          placeholder="Accessibility description"
                        />
                      </FormField>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </fieldset>

          {/* Sources / References */}
          <fieldset className="border-t border-[#DED8CE] pt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <legend className="text-[0.9375rem] font-semibold text-[#242323]">
                Sources &amp; references{' '}
                <span className="font-normal text-[#706C68]">
                  ({sources.length}/{SUBMISSION_LIMITS.maxSources})
                </span>
              </legend>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={sources.length >= SUBMISSION_LIMITS.maxSources}
                onClick={handleAddSourceItem}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add source
                </span>
              </Button>
            </div>
            <p className="text-[0.8125rem] text-[#706C68]">
              Share interviewee names, official memos, or reference URLs to help editors verify
              factual claims.
            </p>
            {errors.sources && (
              <p role="alert" className="text-[0.8125rem] text-[#B33A3A]">
                {errors.sources}
              </p>
            )}

            {sources.length > 0 && (
              <div className="space-y-4">
                {sources.map((source, idx) => (
                  <div
                    key={idx}
                    className="rounded-[8px] border border-[#DED8CE] bg-[#F7F4ED]/60 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[0.8125rem] font-semibold text-[#242323]">
                        Source {idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSourceItem(idx)}
                        className="inline-flex items-center gap-1 text-[0.8125rem] text-[#B33A3A] hover:underline cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <FormField id={`source-label-${idx}`} label="Source name / title">
                        <Input
                          id={`source-label-${idx}`}
                          maxLength={SUBMISSION_LIMITS.sourceLabelMax}
                          value={source.label}
                          onChange={(e) =>
                            handleUpdateSourceItem(idx, { label: e.target.value })
                          }
                          placeholder="e.g., Faculty Dean memo, 14 Oct"
                        />
                      </FormField>
                      <FormField id={`source-url-${idx}`} label="Reference link" optional>
                        <Input
                          id={`source-url-${idx}`}
                          type="url"
                          value={source.url ?? ''}
                          onChange={(e) =>
                            handleUpdateSourceItem(idx, { url: e.target.value })
                          }
                          placeholder="https://..."
                        />
                      </FormField>
                    </div>
                    <FormField id={`source-note-${idx}`} label="Verification note" optional>
                      <Input
                        id={`source-note-${idx}`}
                        maxLength={SUBMISSION_LIMITS.sourceNoteMax}
                        value={source.note ?? ''}
                        onChange={(e) =>
                          handleUpdateSourceItem(idx, { note: e.target.value })
                        }
                        placeholder="Optional context for the editor"
                      />
                    </FormField>
                  </div>
                ))}
              </div>
            )}
          </fieldset>

          {/* Editorial Declaration */}
          <div className="border-t border-[#DED8CE] pt-5 space-y-2">
            <label className="flex items-start gap-2.5 text-[0.875rem] text-[#242323] cursor-pointer">
              <input
                type="checkbox"
                checked={editorialDeclarationAccepted}
                onChange={(e) => setEditorialDeclarationAccepted(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-[#DED8CE] accent-[#702B3A]"
              />
              <span>
                I confirm that this submission is accurate to the best of my knowledge, is my own
                work or properly attributed, avoids defamation and hate speech, and is ready for
                editorial review.
              </span>
            </label>
            {errors.editorialDeclarationAccepted && (
              <p role="alert" className="text-[0.8125rem] text-[#B33A3A]">
                {errors.editorialDeclarationAccepted}
              </p>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DED8CE] pt-5">
            <Button
              type="button"
              variant="secondary"
              loading={savingDraft}
              onClick={() => void handleSaveDraft()}
            >
              <span className="inline-flex items-center gap-1.5">
                <Save className="h-4 w-4" aria-hidden="true" />
                Save draft
              </span>
            </Button>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="tertiary"
                onClick={() => setPreviewMode(true)}
              >
                Preview
              </Button>
              <Button type="submit" variant="primary" loading={submitting}>
                <span className="inline-flex items-center gap-1.5">
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {currentStatus === 'revision_requested'
                    ? 'Resubmit for review'
                    : 'Submit for review'}
                </span>
              </Button>
            </div>
          </div>
        </form>
      )}

      <ConfirmDialog
        open={confirmSubmitOpen}
        title={
          currentStatus === 'revision_requested'
            ? 'Resubmit revised story for review?'
            : 'Submit story for editorial review?'
        }
        description="Your story will enter the editorial queue and remain private until an authorised editor reviews, approves, and publishes it. You will not be able to edit it unless an editor requests revisions."
        confirmLabel={
          currentStatus === 'revision_requested' ? 'Resubmit now' : 'Submit for review'
        }
        loading={submitting}
        onConfirm={() => void handleConfirmSubmit()}
        onCancel={() => setConfirmSubmitOpen(false)}
      />

      <ConfirmDialog
        open={confirmLeaveOpen}
        title="Leave without saving?"
        description="You have unsaved changes in this draft. Leaving now will discard changes made since your last save."
        confirmLabel="Discard unsaved changes"
        cancelLabel="Stay in editor"
        destructive
        onConfirm={() => {
          setConfirmLeaveOpen(false);
          navigate(
            activeSubmissionId
              ? `/account/submissions/${activeSubmissionId}`
              : '/account/submissions',
          );
        }}
        onCancel={() => setConfirmLeaveOpen(false)}
      />
    </div>
  );
}
