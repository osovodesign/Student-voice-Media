import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, Check, Flag, Heart, Link2, Share2 } from 'lucide-react';
import { BRAND, INITIAL_UNIVERSITY } from '@/src/app/config/constants';
import { useAuth } from '@/src/app/providers/AuthProvider';
import { useTaxonomy } from '@/src/app/providers/TaxonomyProvider';
import { ArticleBody, SupportingMediaGallery } from '@/src/components/stories/ArticleBody';
import { ArticleCommentsSection } from '@/src/components/stories/ArticleCommentsSection';
import { ReportDialog } from '@/src/components/stories/ReportDialog';
import { StoryCard } from '@/src/components/stories/StoryCard';
import { Button, ButtonLink } from '@/src/components/ui/Button';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/src/components/ui/StateViews';
import { SemanticNotice } from '@/src/components/ui/StatusLabel';
import { usePageMeta } from '@/src/hooks/usePageMeta';
import { getFriendlyErrorMessage } from '@/src/services/firebase/errors';
import {
  fetchPublishedArticleBySlug,
  fetchRelatedPublishedArticles,
  formatPublishedDate,
  isSafeMediaUrl,
  mapArticleToStoryCard,
} from '@/src/services/repositories/articleRepository';
import {
  fetchMemberEngagementState,
  toggleArticleBookmark,
  toggleArticleLike,
} from '@/src/services/repositories/communityRepository';
import type { Article } from '@/src/types/domain';

export function ArticleDetailPage() {
  const { slug } = useParams();
  const location = useLocation();
  const { isSignedIn, firebaseUser, publicProfile } = useAuth();
  const { categories, campuses } = useTaxonomy();

  const [article, setArticle] = useState<Article | null>(null);
  const [related, setRelated] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [coverFailed, setCoverFailed] = useState(false);

  const [shareFeedback, setShareFeedback] = useState('');
  const [liked, setLiked] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [togglingLike, setTogglingLike] = useState(false);
  const [togglingBookmark, setTogglingBookmark] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [engagementFeedback, setEngagementFeedback] = useState<{
    tone: 'info' | 'success' | 'error';
    title: string;
    message: string;
    showSignIn?: boolean;
  } | null>(null);

  const loadArticle = useCallback(async () => {
    if (!slug) {
      setArticle(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    setCoverFailed(false);
    setEngagementFeedback(null);

    try {
      const found = await fetchPublishedArticleBySlug(slug);
      setArticle(found);
      setLikeCount(found?.likeCount ?? 0);
      if (found) {
        const relatedItems = await fetchRelatedPublishedArticles(found, 3);
        setRelated(relatedItems);
      } else {
        setRelated([]);
      }
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not load this article right now.'));
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadArticle();
  }, [loadArticle]);

  useEffect(() => {
    let active = true;
    const loadEngagement = async () => {
      if (!article || !isSignedIn || !publicProfile?.uid || !firebaseUser?.emailVerified) {
        setLiked(false);
        setBookmarked(false);
        return;
      }
      try {
        const state = await fetchMemberEngagementState(article.id, publicProfile.uid);
        if (active) {
          setLiked(state.liked);
          setBookmarked(state.bookmarked);
        }
      } catch {
        // Non-blocking
      }
    };
    void loadEngagement();
    return () => {
      active = false;
    };
  }, [article, isSignedIn, publicProfile?.uid, firebaseUser?.emailVerified]);

  const category = useMemo(
    () =>
      article
        ? categories.find((c) => c.id === article.categoryId || c.slug === article.categoryId)
        : undefined,
    [article, categories],
  );

  const campus = useMemo(
    () =>
      article?.campusId
        ? campuses.find((c) => c.id === article.campusId || c.slug === article.campusId)
        : undefined,
    [article, campuses],
  );

  const canonicalPath = article ? `/stories/${article.slug}` : `/stories/${slug ?? ''}`;

  const jsonLd = useMemo(() => {
    if (!article) return null;
    const publishedIso = (article.publishedAt ?? article.createdAt)?.toISOString();
    const modifiedIso = (article.updatedAt ?? article.publishedAt ?? article.createdAt)?.toISOString();

    return {
      '@context': 'https://schema.org',
      '@type': 'NewsArticle',
      headline: article.title,
      description: article.summary,
      datePublished: publishedIso,
      dateModified: modifiedIso,
      author: {
        '@type': 'Person',
        name: `@${article.authorUsernameSnapshot}`,
      },
      publisher: {
        '@type': 'Organization',
        name: BRAND.name,
      },
      articleSection: category?.name ?? 'Campus News',
      ...(article.coverImageUrl ? { image: [article.coverImageUrl] } : {}),
    };
  }, [article, category]);

  usePageMeta({
    title: article ? article.title : 'Article',
    description: article
      ? article.summary
      : `Read published campus journalism from ${INITIAL_UNIVERSITY.name} on ${BRAND.name}.`,
    canonicalPath,
    ogType: article ? 'article' : 'website',
    ogImage: article?.coverImageUrl,
    jsonLd,
  });

  const getCanonicalUrl = () => `${window.location.origin}${canonicalPath}`;

  const handleCopyLink = async () => {
    const url = getCanonicalUrl();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const tempInput = document.createElement('input');
        tempInput.value = url;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        tempInput.remove();
      }
      setShareFeedback('Link copied');
      window.setTimeout(() => setShareFeedback(''), 3000);
    } catch {
      setShareFeedback('Copy link from your browser address bar');
      window.setTimeout(() => setShareFeedback(''), 4000);
    }
  };

  const handleNativeShare = async () => {
    if (!article) return;
    const url = getCanonicalUrl();
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: article.title,
          text: article.summary,
          url,
        });
        return;
      } catch {
        // User cancelled share sheet; do not show an error
        return;
      }
    }
    await handleCopyLink();
  };

  const handleToggleLike = async () => {
    if (!article) return;
    if (!isSignedIn || !publicProfile?.uid) {
      setEngagementFeedback({
        tone: 'info',
        title: 'Sign in to like this story',
        message:
          'Visitors can read and share published stories freely. Sign in to record your like.',
        showSignIn: true,
      });
      return;
    }
    if (!firebaseUser?.emailVerified) {
      setEngagementFeedback({
        tone: 'info',
        title: 'Verify your email first',
        message: 'Verify your email address before liking stories.',
      });
      return;
    }

    setTogglingLike(true);
    setEngagementFeedback(null);
    try {
      const nextLiked = await toggleArticleLike({
        article,
        uid: publicProfile.uid,
        currentlyLiked: liked,
      });
      setLiked(nextLiked);
      setLikeCount((prev) => Math.max(0, prev + (nextLiked ? 1 : -1)));
    } catch (err) {
      setEngagementFeedback({
        tone: 'error',
        title: 'Could not update like',
        message: getFriendlyErrorMessage(err, 'Please try again in a moment.'),
      });
    } finally {
      setTogglingLike(false);
    }
  };

  const handleToggleBookmark = async () => {
    if (!article) return;
    if (!isSignedIn || !publicProfile?.uid) {
      setEngagementFeedback({
        tone: 'info',
        title: 'Sign in to save this story',
        message:
          'Create an account or sign in to keep a private Saved Stories reading list across Ozoro and Orerokpe.',
        showSignIn: true,
      });
      return;
    }
    if (!firebaseUser?.emailVerified) {
      setEngagementFeedback({
        tone: 'info',
        title: 'Verify your email first',
        message: 'Verify your email address before bookmarking stories.',
      });
      return;
    }

    setTogglingBookmark(true);
    setEngagementFeedback(null);
    try {
      const nextBookmarked = await toggleArticleBookmark({
        article,
        uid: publicProfile.uid,
        currentlyBookmarked: bookmarked,
      });
      setBookmarked(nextBookmarked);
      setEngagementFeedback({
        tone: 'success',
        title: nextBookmarked ? 'Saved to your reading list' : 'Removed from Saved Stories',
        message: nextBookmarked
          ? 'Find this story anytime under Saved Stories in your member area.'
          : 'This story is no longer in your private reading list.',
      });
    } catch (err) {
      setEngagementFeedback({
        tone: 'error',
        title: 'Could not update bookmark',
        message: getFriendlyErrorMessage(err, 'Please try again in a moment.'),
      });
    } finally {
      setTogglingBookmark(false);
    }
  };

  if (loading) {
    return (
      <div className="editorial-container py-10 sm:py-14">
        <LoadingSkeleton variant="article" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="editorial-container py-10 sm:py-14">
        <div className="reading-column mx-auto space-y-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-[#706C68] hover:text-[#702B3A]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to stories
          </Link>
          <ErrorState description={error} onRetry={() => void loadArticle()} />
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="editorial-container py-10 sm:py-14">
        <div className="reading-column mx-auto space-y-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-[#706C68] hover:text-[#702B3A]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to stories
          </Link>

          <EmptyState
            title="Article not found"
            description={`No published article matches "${slug ?? ''}". Only editor-approved, published articles are accessible through public article URLs.`}
            action={
              <ButtonLink to="/" variant="primary" size="sm">
                Browse latest stories
              </ButtonLink>
            }
          />
        </div>
      </div>
    );
  }

  const publishedDateLabel = formatPublishedDate(article.publishedAt ?? article.createdAt);

  return (
    <div className="editorial-container py-8 sm:py-12">
      <article className="reading-column mx-auto space-y-8">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-[0.875rem] text-[#706C68]">
          <Link to="/" className="hover:text-[#702B3A] transition-colors">
            Home
          </Link>
          {category && (
            <>
              <span aria-hidden="true">/</span>
              <Link
                to={`/category/${category.slug}`}
                className="font-medium text-[#702B3A] hover:underline"
              >
                {category.name}
              </Link>
            </>
          )}
        </nav>

        {/* Editorial Header */}
        <header className="space-y-4 border-b border-[#DED8CE] pb-7">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem] text-[#706C68]">
            {category && (
              <Link
                to={`/category/${category.slug}`}
                className="font-semibold text-[#702B3A] hover:underline"
              >
                {category.name}
              </Link>
            )}
            {campus && (
              <>
                <span aria-hidden="true">·</span>
                <span>{campus.name} Campus</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <time dateTime={(article.publishedAt ?? article.createdAt)?.toISOString()}>
              {publishedDateLabel}
            </time>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{article.readingTimeMinutes} min read</span>
          </div>

          <h1 className="type-h1 text-[#242323]">{article.title}</h1>

          <p className="text-[1.125rem] leading-[1.6] text-[#706C68]">{article.summary}</p>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <p className="text-[0.9375rem] text-[#706C68]">
              By{' '}
              <Link
                to={`/people/${article.authorUsernameSnapshot}`}
                className="font-semibold text-[#242323] hover:text-[#702B3A] hover:underline"
              >
                @{article.authorUsernameSnapshot}
              </Link>
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => void handleNativeShare()}>
                <span className="inline-flex items-center gap-1.5">
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  Share
                </span>
              </Button>
              <Button variant="tertiary" size="sm" onClick={() => void handleCopyLink()}>
                <span className="inline-flex items-center gap-1.5">
                  {shareFeedback ? (
                    <Check className="h-4 w-4 text-[#28734D]" aria-hidden="true" />
                  ) : (
                    <Link2 className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{shareFeedback || 'Copy link'}</span>
                </span>
              </Button>
            </div>
          </div>
          <span className="sr-only" aria-live="polite">
            {shareFeedback}
          </span>
        </header>

        {/* Cover Image */}
        {article.coverImageUrl && isSafeMediaUrl(article.coverImageUrl) && !coverFailed && (
          <figure className="space-y-2.5">
            <div className="overflow-hidden rounded-[8px] border border-[#DED8CE] bg-[#E8E1D6]">
              <img
                src={article.coverImageUrl}
                alt={article.coverImageAlt || article.title}
                referrerPolicy="no-referrer"
                onError={() => setCoverFailed(true)}
                className="w-full h-auto max-h-[520px] object-cover"
              />
            </div>
            {article.coverImageCaption && (
              <figcaption className="text-[0.875rem] font-editorial italic text-[#706C68]">
                {article.coverImageCaption}
              </figcaption>
            )}
          </figure>
        )}

        {/* Structured Article Body */}
        <ArticleBody body={article.body} />

        {/* Supporting Media */}
        <SupportingMediaGallery media={article.media} />

        {/* Reader Engagement & Sharing Bar */}
        <section
          aria-label="Reader actions"
          className="border-t border-b border-[#DED8CE] py-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant={liked ? 'primary' : 'secondary'}
                size="sm"
                loading={togglingLike}
                onClick={() => void handleToggleLike()}
                aria-pressed={liked}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Heart
                    className={`h-4 w-4 ${liked ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{liked ? 'Liked' : 'Like story'}</span>
                  {likeCount > 0 && <span className="tabular-nums opacity-90">({likeCount})</span>}
                </span>
              </Button>
              <Button
                variant={bookmarked ? 'primary' : 'secondary'}
                size="sm"
                loading={togglingBookmark}
                onClick={() => void handleToggleBookmark()}
                aria-pressed={bookmarked}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Bookmark
                    className={`h-4 w-4 ${bookmarked ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{bookmarked ? 'Saved' : 'Save story'}</span>
                </span>
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="tertiary" size="sm" onClick={() => void handleCopyLink()}>
                <span className="inline-flex items-center gap-1.5">
                  <Link2 className="h-4 w-4" aria-hidden="true" />
                  Copy link
                </span>
              </Button>
              <Button variant="tertiary" size="sm" onClick={() => setReportOpen(true)}>
                <span className="inline-flex items-center gap-1.5 text-[#706C68]">
                  <Flag className="h-4 w-4" aria-hidden="true" />
                  Report
                </span>
              </Button>
            </div>
          </div>

          {engagementFeedback && (
            <div className="rounded-[8px] border border-[#DED8CE] bg-white p-4 space-y-3">
              <SemanticNotice
                tone={engagementFeedback.tone}
                title={engagementFeedback.title}
                description={engagementFeedback.message}
                className="!border-0 !bg-transparent !p-0"
              />
              {engagementFeedback.showSignIn && (
                <div className="flex flex-wrap gap-2.5">
                  <Link
                    to="/login"
                    state={{ from: location }}
                    className="inline-flex items-center justify-center rounded-[6px] bg-[#702B3A] px-4 py-2 text-[0.875rem] font-medium text-white hover:bg-[#5E2330] transition-colors whitespace-nowrap"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    state={{ from: location }}
                    className="inline-flex items-center justify-center rounded-[6px] border border-[#DED8CE] bg-white px-4 py-2 text-[0.875rem] font-medium text-[#242323] hover:bg-[#E8E1D6]/40 transition-colors whitespace-nowrap"
                  >
                    Create account
                  </Link>
                </div>
              )}
              {bookmarked && engagementFeedback.tone === 'success' && (
                <Link
                  to="/account/saved"
                  className="inline-block text-[0.8125rem] font-semibold text-[#702B3A] hover:underline"
                >
                  View Saved Stories →
                </Link>
              )}
            </div>
          )}
        </section>

        {/* Reader Discussion */}
        <ArticleCommentsSection article={article} />

        <ReportDialog
          open={reportOpen}
          universityId={article.universityId}
          articleId={article.id}
          targetType="article"
          targetId={article.id}
          targetLabel={article.title}
          reporterUid={isSignedIn ? firebaseUser?.uid : undefined}
          onClose={() => setReportOpen(false)}
        />

        {/* Related Stories */}
        {related.length > 0 && (
          <section aria-labelledby="related-heading" className="border-t border-[#DED8CE] pt-8 space-y-4">
            <h2 id="related-heading" className="type-h3 text-[#242323]">
              Related Stories
            </h2>
            <div className="divide-y divide-[#DED8CE]">
              {related.map((item) => (
                <StoryCard
                  key={item.id}
                  story={mapArticleToStoryCard(item, categories, campuses)}
                  variant="compact"
                />
              ))}
            </div>
          </section>
        )}
      </article>
    </div>
  );
}
