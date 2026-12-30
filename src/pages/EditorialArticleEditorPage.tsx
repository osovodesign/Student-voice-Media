import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Archive, ArrowLeft, ExternalLink, Eye, EyeOff, Save, Send } from 'lucide-react';
import { INITIAL_UNIVERSITY } from '@/src/app/config/constants';
import { useAuth } from '@/src/app/providers/AuthProvider';
import { useTaxonomy } from '@/src/app/providers/TaxonomyProvider';
import { ArticleBody } from '@/src/components/stories/ArticleBody';
import { Button, ButtonLink } from '@/src/components/ui/Button';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { FormField, Input, Select, Textarea } from '@/src/components/ui/FormField';
import { ErrorState, LoadingSkeleton } from '@/src/components/ui/StateViews';
import { SemanticNotice } from '@/src/components/ui/StatusLabel';
import { getFriendlyErrorMessage } from '@/src/services/firebase/errors';
import { calculateReadingTimeMinutes } from '@/src/services/repositories/articleRepository';
import {
  createEditorialArticle,
  fetchArticleForEditor,
  slugifyHeadline,
  updateEditorialArticle,
  validateArticleInput,
} from '@/src/services/repositories/editorialRepository';
import type { Article, ArticleStatus } from '@/src/types/domain';

export function EditorialArticleEditorPage() {
  const { articleId } = useParams<{ articleId?: string }>();
  const navigate = useNavigate();
  const isEditMode = Boolean(articleId);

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

  const [loading, setLoading] = useState(isEditMode);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [article, setArticle] = useState<Article | null>(null);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState(activeCategories[0]?.id ?? 'campus-news');
  const [campusId, setCampusId] = useState('');
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [coverImageAlt, setCoverImageAlt] = useState('');
  const [coverImageCaption, setCoverImageCaption] = useState('');
  const [featured, setFeatured] = useState(false);
  const [pinned, setPinned] = useState(false);

  const [previewMode, setPreviewMode] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{
    tone: 'success' | 'error' | 'info';
    title: string;
    description: string;
  } | null>(null);
  const [pendingStatusAction, setPendingStatusAction] = useState<ArticleStatus | null>(null);

  const actor = useMemo(() => {
    if (!publicProfile?.uid || !publicProfile.username) return null;
    return {
      uid: publicProfile.uid,
      username: publicProfile.username,
      roleSnapshot: isAdmin ? 'admin' : 'editor',
    };
  }, [publicProfile, isAdmin]);

  useEffect(() => {
    let active = true;
    if (!articleId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    fetchArticleForEditor(articleId)
      .then((found) => {
        if (!active) return;
        if (!found) {
          setLoadError('Article could not be found.');
          return;
        }
        setArticle(found);
        setTitle(found.title);
        setSlug(found.slug);
        setCategoryId(found.categoryId);
        setCampusId(found.campusId ?? '');
        setSummary(found.summary);
        setBody(found.body);
        setCoverImageUrl(found.coverImageUrl ?? '');
        setCoverImageAlt(found.coverImageAlt ?? '');
        setCoverImageCaption(found.coverImageCaption ?? '');
        setFeatured(found.featured);
        setPinned(found.pinned);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(getFriendlyErrorMessage(err, 'Unable to load article.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [articleId]);

  const handleSave = async (targetStatus?: 'draft' | 'published') => {
    if (!actor) return;
    const normalizedSlug = slugifyHeadline(slug || title);
    const input = {
      universityId: article?.universityId ?? INITIAL_UNIVERSITY.id,
      campusId,
      categoryId,
      title,
      slug: normalizedSlug,
      summary,
      body,
      coverImageUrl,
      coverImageAlt,
      coverImageCaption,
      media: article?.media,
      featured,
      pinned,
    };
    const nextErrors = validateArticleInput(input);
    setErrors(nextErrors);
    setNotice(null);

    if (Object.keys(nextErrors).length > 0) {
      setNotice({
        tone: 'error',
        title: 'Check required fields',
        description: 'Fix the highlighted fields before saving.',
      });
      return;
    }

    setSaving(true);
    try {
      if (article) {
        await updateEditorialArticle({
          articleId: article.id,
          currentArticle: article,
          actor,
          patch: {
            campusId,
            categoryId,
            title,
            slug: article.slug,
            summary,
            body,
            coverImageUrl,
            coverImageAlt,
            coverImageCaption,
            featured,
            pinned,
            status: targetStatus ?? article.status,
          },
          auditAction:
            targetStatus === 'published' && article.status !== 'published'
              ? 'article_published'
              : 'article_updated',
          reason: `Editor saved updates to ${article.id}`,
        });
        const refreshed = await fetchArticleForEditor(article.id);
        if (refreshed) setArticle(refreshed);
        setNotice({
          tone: 'success',
          title: 'Article updated',
          description: 'Changes were saved and recorded in editorial audit history.',
        });
      } else {
        const finalStatus = targetStatus ?? 'draft';
        const createdSlug = await createEditorialArticle(actor, input, finalStatus);
        navigate(`/editor/articles/${createdSlug}/edit`, { replace: true });
      }
    } catch (err) {
      setNotice({
        tone: 'error',
        title: 'Save failed',
        description: getFriendlyErrorMessage(err, 'Could not save article changes.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmStatusChange = async () => {
    if (!article || !actor || !pendingStatusAction) return;
    setSaving(true);
    setNotice(null);
    try {
      await updateEditorialArticle({
        articleId: article.id,
        currentArticle: article,
        actor,
        patch: { status: pendingStatusAction },
        auditAction: `article_status_${pendingStatusAction}`,
        reason: `Status changed from ${article.status} to ${pendingStatusAction}`,
      });
      const refreshed = await fetchArticleForEditor(article.id);
      if (refreshed) setArticle(refreshed);
      setPendingStatusAction(null);
      setNotice({
        tone: 'success',
        title: 'Visibility updated',
        description: `Article status is now ${pendingStatusAction}.`,
      });
    } catch (err) {
      setPendingStatusAction(null);
      setNotice({
        tone: 'error',
        title: 'Status change failed',
        description: getFriendlyErrorMessage(err, 'Could not update article status.'),
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSkeleton variant="article" />;
  if (loadError) {
    return (
      <ErrorState
        title="Article unavailable"
        description={loadError}
        onRetry={() => navigate('/editor/articles')}
        retryLabel="Back to Articles"
      />
    );
  }

  const archivedLocked = article?.status === 'archived' && !isAdmin;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-[#DED8CE] pb-5">
        <Link
          to="/editor/articles"
          className="inline-flex w-fit items-center gap-1.5 text-[0.875rem] font-medium text-[#706C68] hover:text-[#702B3A]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Article Management</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="type-h2 text-[#242323]">
              {isEditMode ? 'Edit Article' : 'Create Editorial Article'}
            </h1>
            <p className="text-[0.875rem] text-[#706C68]">
              {article
                ? `Status: ${article.status} · By @${article.authorUsernameSnapshot}`
                : 'Author an official Student Voice Media draft or publish directly.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {article?.status === 'published' && (
              <ButtonLink to={`/stories/${article.slug}`} variant="secondary" size="sm">
                <span className="inline-flex items-center gap-1.5">
                  View live
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </ButtonLink>
            )}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setPreviewMode((p) => !p)}
            >
              <span className="inline-flex items-center gap-1.5">
                <Eye className="h-4 w-4" aria-hidden="true" />
                {previewMode ? 'Return to editor' : 'Preview'}
              </span>
            </Button>
          </div>
        </div>
      </div>

      {notice && (
        <SemanticNotice tone={notice.tone} title={notice.title} description={notice.description} />
      )}

      {archivedLocked && (
        <SemanticNotice
          tone="warning"
          title="Archived article locked"
          description="Only a global administrator can edit or restore archived articles."
        />
      )}

      {previewMode ? (
        <div className="rounded-[10px] border border-[#DED8CE] bg-white p-6 sm:p-10">
          <article className="reading-column mx-auto space-y-5">
            <p className="text-[0.8125rem] font-semibold text-[#702B3A]">
              Preview · ~{calculateReadingTimeMinutes(body)} min read
            </p>
            <h2 className="type-h1 text-[#242323]">{title || 'Untitled article'}</h2>
            {summary && <p className="text-[1.125rem] text-[#706C68]">{summary}</p>}
            <div className="border-t border-[#DED8CE] pt-6">
              <ArticleBody body={body || 'Start writing to preview.'} />
            </div>
          </article>
        </div>
      ) : (
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            void handleSave();
          }}
          noValidate
          className="rounded-[10px] border border-[#DED8CE] bg-white p-6 sm:p-8 space-y-5"
        >
          <FormField id="art-title" label="Headline" required error={errors.title}>
            <Input
              id="art-title"
              value={title}
              disabled={archivedLocked}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!isEditMode) setSlug(slugifyHeadline(e.target.value));
              }}
              hasError={Boolean(errors.title)}
            />
          </FormField>

          <FormField
            id="art-slug"
            label="URL slug"
            required
            helperText={isEditMode ? 'Document ID slug stays stable to preserve shared URLs.' : `/stories/${slug || 'your-slug'}`}
            error={errors.slug}
          >
            <Input
              id="art-slug"
              value={slug}
              disabled={isEditMode || archivedLocked}
              onChange={(e) => setSlug(slugifyHeadline(e.target.value))}
              hasError={Boolean(errors.slug)}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField id="art-category" label="Category" required error={errors.categoryId}>
              <Select
                id="art-category"
                value={categoryId}
                disabled={archivedLocked}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                {activeCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField id="art-campus" label="Campus" optional>
              <Select
                id="art-campus"
                value={campusId}
                disabled={archivedLocked}
                onChange={(e) => setCampusId(e.target.value)}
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

          <FormField id="art-summary" label="Summary" required error={errors.summary}>
            <Textarea
              id="art-summary"
              rows={3}
              value={summary}
              disabled={archivedLocked}
              onChange={(e) => setSummary(e.target.value)}
              hasError={Boolean(errors.summary)}
            />
          </FormField>

          <FormField id="art-body" label="Article body" required error={errors.body}>
            <Textarea
              id="art-body"
              rows={12}
              value={body}
              disabled={archivedLocked}
              onChange={(e) => setBody(e.target.value)}
              hasError={Boolean(errors.body)}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField id="art-cover" label="Cover image URL" optional error={errors.coverImageUrl}>
              <Input
                id="art-cover"
                type="url"
                value={coverImageUrl}
                disabled={archivedLocked}
                onChange={(e) => setCoverImageUrl(e.target.value)}
                placeholder="https://..."
              />
            </FormField>
            <FormField id="art-cover-alt" label="Cover image alt text" optional>
              <Input
                id="art-cover-alt"
                value={coverImageAlt}
                disabled={archivedLocked}
                onChange={(e) => setCoverImageAlt(e.target.value)}
              />
            </FormField>
          </div>

          <FormField id="art-cover-caption" label="Cover image caption" optional>
            <Input
              id="art-cover-caption"
              value={coverImageCaption}
              disabled={archivedLocked}
              onChange={(e) => setCoverImageCaption(e.target.value)}
            />
          </FormField>

          <div className="flex flex-wrap gap-6 pt-1 text-[0.875rem]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                disabled={archivedLocked}
                onChange={(e) => setFeatured(e.target.checked)}
                className="h-4 w-4 accent-[#702B3A]"
              />
              <span>Featured on homepage</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={pinned}
                disabled={archivedLocked}
                onChange={(e) => setPinned(e.target.checked)}
                className="h-4 w-4 accent-[#702B3A]"
              />
              <span>Pinned story</span>
            </label>
          </div>

          {!archivedLocked && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DED8CE] pt-5">
              <div className="flex flex-wrap gap-2.5">
                {article?.status === 'published' && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setPendingStatusAction('unpublished')}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                      Unpublish
                    </span>
                  </Button>
                )}
                {article && article.status !== 'archived' && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setPendingStatusAction('archived')}
                  >
                    <span className="inline-flex items-center gap-1.5 text-[#B33A3A]">
                      <Archive className="h-4 w-4" aria-hidden="true" />
                      Archive
                    </span>
                  </Button>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5">
                <Button type="submit" variant="secondary" loading={saving}>
                  <span className="inline-flex items-center gap-1.5">
                    <Save className="h-4 w-4" aria-hidden="true" />
                    {isEditMode ? 'Save changes' : 'Save draft'}
                  </span>
                </Button>
                {(!article || article.status !== 'published') && (
                  <Button
                    type="button"
                    variant="primary"
                    loading={saving}
                    onClick={() => void handleSave('published')}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Send className="h-4 w-4" aria-hidden="true" />
                      Publish now
                    </span>
                  </Button>
                )}
              </div>
            </div>
          )}
        </form>
      )}

      <ConfirmDialog
        open={Boolean(pendingStatusAction)}
        title={
          pendingStatusAction === 'archived'
            ? 'Archive this article?'
            : 'Unpublish this article?'
        }
        description={
          pendingStatusAction === 'archived'
            ? 'Archiving removes this article from public feeds and locks routine editing. Only a global administrator can restore it.'
            : 'Unpublishing hides this article from public feeds and direct URLs while preserving it for editorial review.'
        }
        confirmLabel={pendingStatusAction === 'archived' ? 'Archive article' : 'Unpublish article'}
        destructive={pendingStatusAction === 'archived'}
        loading={saving}
        onConfirm={() => void handleConfirmStatusChange()}
        onCancel={() => setPendingStatusAction(null)}
      />
    </div>
  );
}
