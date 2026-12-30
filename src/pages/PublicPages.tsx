import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Search, User } from 'lucide-react';
import {
  ACCOUNT_TYPE_OPTIONS,
  BRAND,
  INITIAL_CAMPUSES,
  INITIAL_UNIVERSITY,
} from '@/src/app/config/constants';
import { useCampusFilter } from '@/src/app/providers/CampusFilterProvider';
import { useTaxonomy } from '@/src/app/providers/TaxonomyProvider';
import { CategoryDirectorySection } from '@/src/components/stories/CategoryDirectorySection';
import { StoryCard } from '@/src/components/stories/StoryCard';
import { Button, ButtonLink } from '@/src/components/ui/Button';
import { CampusFilter } from '@/src/components/ui/CampusFilter';
import { FormField, Input, Select } from '@/src/components/ui/FormField';
import { PaginationBar } from '@/src/components/ui/PaginationBar';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/src/components/ui/StateViews';
import { SemanticNotice } from '@/src/components/ui/StatusLabel';
import { usePageMeta } from '@/src/hooks/usePageMeta';
import { getFriendlyErrorMessage } from '@/src/services/firebase/errors';
import {
  fetchPublishedArticles,
  fetchPublishedArticlesByAuthorUid,
  mapArticleToStoryCard,
  searchPublishedArticles,
} from '@/src/services/repositories/articleRepository';
import { fetchPublicProfileByUsername } from '@/src/services/repositories/userRepository';
import type { Article, PublicProfile } from '@/src/types/domain';

const CATEGORY_PAGE_SIZE = 8;
const SEARCH_PAGE_SIZE = 10;

export function CategoryPage() {
  const { slug } = useParams();
  const { categories, campuses } = useTaxonomy();
  const category = categories.find((c) => c.slug === slug || c.id === slug);
  const { selectedCampus, setSelectedCampus, activeCampusLabel } = useCampusFilter();

  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  usePageMeta({
    title: category ? category.name : 'Editorial Section',
    description: category
      ? `${category.description} Explore published stories from ${INITIAL_UNIVERSITY.name} across Ozoro and Orerokpe.`
      : 'Browse published campus stories by editorial section.',
    canonicalPath: category ? `/category/${category.slug}` : `/category/${slug ?? ''}`,
    ogType: 'website',
  });

  const loadCategoryFeed = useCallback(async () => {
    if (!category) {
      setArticles([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const results = await fetchPublishedArticles({
        categoryId: category.id,
        campusId: selectedCampus,
        maxItems: 60,
      });
      setArticles(results);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, `Could not load ${category.name} stories right now.`));
    } finally {
      setLoading(false);
    }
  }, [category, selectedCampus]);

  useEffect(() => {
    setCurrentPage(1);
    void loadCategoryFeed();
  }, [loadCategoryFeed]);

  const featuredArticle = useMemo(() => {
    const pinnedOrFeatured = articles.filter((item) => item.pinned || item.featured);
    if (pinnedOrFeatured.length === 0) return null;
    return pinnedOrFeatured.sort((a, b) => Number(b.pinned) - Number(a.pinned))[0];
  }, [articles]);

  const remainingArticles = useMemo(
    () => (featuredArticle ? articles.filter((item) => item.id !== featuredArticle.id) : articles),
    [articles, featuredArticle],
  );

  const totalPages = Math.max(1, Math.ceil(remainingArticles.length / CATEGORY_PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedArticles = remainingArticles.slice(
    (safePage - 1) * CATEGORY_PAGE_SIZE,
    safePage * CATEGORY_PAGE_SIZE,
  );

  if (!category) {
    return (
      <div className="editorial-container py-14">
        <EmptyState
          title="Category not found"
          description="The editorial section you requested does not exist or is no longer active."
          action={
            <ButtonLink to="/" variant="primary" size="sm">
              Return to homepage
            </ButtonLink>
          }
        />
      </div>
    );
  }

  return (
    <div className="editorial-container py-8 sm:py-12 space-y-10">
      <div className="border-b border-[#DED8CE] pb-8 space-y-5">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-[#706C68] hover:text-[#702B3A]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to homepage
        </Link>

        <div className="space-y-3 max-w-2xl">
          <p className="text-[0.8125rem] font-medium text-[#702B3A]">
            Editorial Section · {INITIAL_UNIVERSITY.shortName}
          </p>
          <h1 className="type-h1 text-[#242323]">{category.name}</h1>
          <p className="text-[1rem] text-[#706C68] leading-relaxed">{category.description}</p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-2">
          <CampusFilter value={selectedCampus} onChange={setSelectedCampus} campuses={campuses} />
          <span className="text-[0.875rem] text-[#706C68] tabular-nums">
            Filter: {activeCampusLabel}
            {!loading && !error && articles.length > 0 ? ` · ${articles.length} stories` : ''}
          </span>
        </div>
      </div>

      <CategoryDirectorySection
        categorySlug={category.slug}
        selectedCampus={selectedCampus}
        campuses={campuses}
      />

      {loading ? (
        <LoadingSkeleton variant="feed" count={4} />
      ) : error ? (
        <ErrorState description={error} onRetry={() => void loadCategoryFeed()} />
      ) : articles.length === 0 ? (
        <EmptyState
          title={`No stories in ${category.name} yet`}
          description={
            selectedCampus === 'all'
              ? `Published ${category.name.toLowerCase()} articles across Ozoro and Orerokpe will appear here once approved and published by the editorial team.`
              : `No published ${category.name.toLowerCase()} stories match ${activeCampusLabel} yet.`
          }
          action={
            <div className="flex flex-wrap justify-center gap-3">
              {selectedCampus !== 'all' && (
                <Button variant="secondary" size="sm" onClick={() => setSelectedCampus('all')}>
                  Clear campus filter
                </Button>
              )}
              <ButtonLink to="/account/submissions/new" variant="primary" size="sm">
                Submit a story
              </ButtonLink>
            </div>
          }
        />
      ) : (
        <div className="space-y-10">
          {featuredArticle && (
            <section aria-labelledby="category-featured-heading" className="border-b border-[#DED8CE] pb-10 space-y-5">
              <h2 id="category-featured-heading" className="type-h4 text-[#702B3A]">
                Featured in {category.name}
              </h2>
              <StoryCard
                story={mapArticleToStoryCard(featuredArticle, categories, campuses)}
                variant="lead"
              />
            </section>
          )}

          {paginatedArticles.length > 0 && (
            <section aria-labelledby="category-latest-heading" className="space-y-6">
              <h2 id="category-latest-heading" className="type-h3 text-[#242323]">
                Latest in {category.name}
              </h2>
              <div className="space-y-6">
                {paginatedArticles.map((article) => (
                  <StoryCard
                    key={article.id}
                    story={mapArticleToStoryCard(article, categories, campuses)}
                    variant="row"
                  />
                ))}
              </div>
              <PaginationBar
                currentPage={safePage}
                totalPages={totalPages}
                onPageChange={(page) => {
                  setCurrentPage(page);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </section>
          )}
        </div>
      )}
    </div>
  );
}

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeQuery = searchParams.get('q')?.trim() ?? '';
  const activeCategorySlug = searchParams.get('category') ?? 'all';

  const [queryInput, setQueryInput] = useState(activeQuery);
  const [categoryFilter, setCategoryFilter] = useState(activeCategorySlug);
  const { selectedCampus, setSelectedCampus, activeCampusLabel } = useCampusFilter();
  const { categories, campuses } = useTaxonomy();

  const [results, setResults] = useState<Article[]>([]);
  const [matchedProfile, setMatchedProfile] = useState<PublicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  usePageMeta({
    title: activeQuery ? `Search: ${activeQuery}` : 'Search Stories',
    description:
      'Search published Student Voice Media articles across Southern Delta University by keyword, editorial section, campus, or contributor username.',
    canonicalPath: '/search',
    ogType: 'website',
  });

  useEffect(() => {
    setQueryInput(activeQuery);
    setCategoryFilter(activeCategorySlug);
  }, [activeQuery, activeCategorySlug]);

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.slug === activeCategorySlug || c.id === activeCategorySlug),
    [categories, activeCategorySlug],
  );

  const runSearch = useCallback(async () => {
    setLoading(true);
    setError('');
    setCurrentPage(1);

    try {
      const [articleMatches, profileMatch] = await Promise.all([
        searchPublishedArticles({
          queryText: activeQuery,
          categoryId: activeCategoryObj?.id ?? 'all',
          campusId: selectedCampus,
          categories,
          campuses,
        }),
        activeQuery && /^@?[a-zA-Z0-9_]{3,24}$/.test(activeQuery)
          ? fetchPublicProfileByUsername(activeQuery.replace(/^@/, ''))
          : Promise.resolve(null),
      ]);

      setResults(articleMatches);
      setMatchedProfile(profileMatch);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not complete your search right now.'));
    } finally {
      setLoading(false);
    }
  }, [activeQuery, activeCategoryObj, selectedCampus, categories, campuses]);

  useEffect(() => {
    void runSearch();
  }, [runSearch]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (queryInput.trim()) params.set('q', queryInput.trim());
    if (categoryFilter !== 'all') params.set('category', categoryFilter);
    setSearchParams(params);
  };

  const handleClear = () => {
    setQueryInput('');
    setCategoryFilter('all');
    setSelectedCampus('all');
    setSearchParams(new URLSearchParams());
  };

  const activeCategoryName =
    activeCategorySlug === 'all' ? 'all categories' : activeCategoryObj?.name ?? activeCategorySlug;

  const totalPages = Math.max(1, Math.ceil(results.length / SEARCH_PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedResults = results.slice(
    (safePage - 1) * SEARCH_PAGE_SIZE,
    safePage * SEARCH_PAGE_SIZE,
  );

  const hasFilters = Boolean(activeQuery || activeCategorySlug !== 'all' || selectedCampus !== 'all');

  return (
    <div className="editorial-container py-8 sm:py-12 space-y-8">
      <div className="max-w-3xl space-y-3">
        <h1 className="type-h1 text-[#242323]">Search Stories</h1>
        <p className="text-[0.9375rem] text-[#706C68] leading-relaxed">
          Find published articles by headline, summary, category, campus, or contributor username.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        role="search"
        className="rounded-[10px] border border-[#DED8CE] bg-white p-5 sm:p-6 space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-7">
            <FormField id="search-query" label="Search stories, topics and people">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#706C68]"
                  aria-hidden="true"
                />
                <Input
                  id="search-query"
                  type="search"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder="Search headlines, topics, or @username..."
                  className="pl-9"
                />
              </div>
            </FormField>
          </div>

          <div className="md:col-span-3">
            <FormField id="search-category" label="Category">
              <Select
                id="search-category"
                value={categoryFilter}
                onChange={(e) => {
                  const next = e.target.value;
                  setCategoryFilter(next);
                  const params = new URLSearchParams();
                  if (queryInput.trim()) params.set('q', queryInput.trim());
                  if (next !== 'all') params.set('category', next);
                  setSearchParams(params);
                }}
              >
                <option value="all">All categories</option>
                {categories
                  .filter((c) => c.status === 'active')
                  .map((category) => (
                    <option key={category.id} value={category.slug}>
                      {category.name}
                    </option>
                  ))}
              </Select>
            </FormField>
          </div>

          <div className="md:col-span-2">
            <Button type="submit" variant="primary" fullWidth>
              Search
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#DED8CE] pt-4">
          <CampusFilter value={selectedCampus} onChange={setSelectedCampus} campuses={campuses} />
          {hasFilters && (
            <Button variant="tertiary" size="sm" onClick={handleClear}>
              Clear filters
            </Button>
          )}
        </div>
      </form>

      <SemanticNotice
        tone="neutral"
        title="Current search scope"
        description="Basic keyword search across recent published articles (headlines, summaries, body text, categories, campuses, and contributor usernames) plus exact @username profile lookup. Full-text relevance ranking and typo tolerance are planned for a future search upgrade."
      />

      {loading ? (
        <LoadingSkeleton variant="feed" count={3} />
      ) : error ? (
        <ErrorState description={error} onRetry={() => void runSearch()} />
      ) : (
        <div className="space-y-8">
          {matchedProfile && (
            <section aria-labelledby="matched-profile-heading" className="space-y-3">
              <h2 id="matched-profile-heading" className="type-h4 text-[#242323]">
                Matching Public Profile
              </h2>
              <Link
                to={`/people/${matchedProfile.username}`}
                className="flex items-center justify-between gap-4 rounded-[10px] border border-[#DED8CE] bg-white p-5 hover:border-[#702B3A]/50 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#E8E1D6] text-[#242323] shrink-0">
                    <User className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-[#242323] truncate">
                      {matchedProfile.displayName || `@${matchedProfile.username}`}
                    </p>
                    <p className="text-[0.875rem] text-[#702B3A]">@{matchedProfile.username}</p>
                    {matchedProfile.bio && (
                      <p className="mt-1 text-[0.8125rem] text-[#706C68] line-clamp-1">
                        {matchedProfile.bio}
                      </p>
                    )}
                  </div>
                </div>
                <span className="text-[0.875rem] font-medium text-[#702B3A] whitespace-nowrap shrink-0">
                  View profile
                </span>
              </Link>
            </section>
          )}

          {results.length === 0 ? (
            <EmptyState
              title={
                activeQuery
                  ? `No published results for "${activeQuery}"`
                  : 'No published stories match these filters yet'
              }
              description={
                activeQuery
                  ? `Searched ${activeCampusLabel} across ${activeCategoryName}. Try a shorter keyword, clear a filter, or browse the editorial sections.`
                  : 'Published stories from Ozoro and Orerokpe will appear here as soon as approved campus articles are published.'
              }
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  {hasFilters && (
                    <Button variant="secondary" size="sm" onClick={handleClear}>
                      Clear filters
                    </Button>
                  )}
                  <ButtonLink to="/" variant="primary" size="sm">
                    Return to homepage
                  </ButtonLink>
                </div>
              }
            />
          ) : (
            <section aria-labelledby="search-results-heading" className="space-y-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#DED8CE] pb-3">
                <h2 id="search-results-heading" className="type-h3 text-[#242323]">
                  {activeQuery ? `Results for "${activeQuery}"` : 'Published Stories'}
                </h2>
                <span className="text-[0.8125rem] text-[#706C68] tabular-nums">
                  {results.length} {results.length === 1 ? 'story' : 'stories'} · {activeCampusLabel}{' '}
                  · {activeCategoryName}
                </span>
              </div>

              <div className="space-y-6">
                {paginatedResults.map((article) => (
                  <StoryCard
                    key={article.id}
                    story={mapArticleToStoryCard(article, categories, campuses)}
                    variant="row"
                  />
                ))}
              </div>

              <PaginationBar
                currentPage={safePage}
                totalPages={totalPages}
                onPageChange={(page) => {
                  setCurrentPage(page);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </section>
          )}
        </div>
      )}
    </div>
  );
}

export function PublicProfilePage() {
  const { username } = useParams();
  const { campuses, categories } = useTaxonomy();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [publishedStories, setPublishedStories] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  usePageMeta({
    title: profile ? `@${profile.username}` : `Public Profile`,
    description: profile?.bio
      ? profile.bio
      : `View public contributions from @${username ?? 'member'} on ${BRAND.name}.`,
    canonicalPath: `/people/${username ?? ''}`,
    ogType: 'profile',
  });

  useEffect(() => {
    let active = true;
    async function load() {
      if (!username) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError('');
      try {
        const result = await fetchPublicProfileByUsername(username);
        if (!active) return;
        setProfile(result);
        if (result) {
          const stories = await fetchPublishedArticlesByAuthorUid(result.uid, 30);
          if (active) setPublishedStories(stories);
        } else {
          setPublishedStories([]);
        }
      } catch (err) {
        if (active) {
          setError(getFriendlyErrorMessage(err, 'Could not load this public profile.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [username]);

  const accountTypeLabel =
    ACCOUNT_TYPE_OPTIONS.find((opt) => opt.value === profile?.accountType)?.label ??
    'Community Member';
  const campusName = campuses.find((c) => c.id === profile?.campusId)?.name;

  return (
    <div className="editorial-container py-10 sm:py-14">
      <div className="reading-column mx-auto space-y-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-[#706C68] hover:text-[#702B3A]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to homepage
        </Link>

        {loading ? (
          <LoadingSkeleton variant="table" count={2} />
        ) : error ? (
          <ErrorState description={error} />
        ) : !profile ? (
          <EmptyState
            title="Profile not found"
            description={`No public profile is available for @${username ?? ''}.`}
            action={
              <ButtonLink to="/" variant="secondary" size="sm">
                Return to homepage
              </ButtonLink>
            }
          />
        ) : (
          <div className="space-y-8">
            <header className="rounded-[10px] border border-[#DED8CE] bg-white p-6 sm:p-8 space-y-4">
              <div className="space-y-1">
                <p className="text-[0.8125rem] font-medium text-[#706C68]">
                  {accountTypeLabel}
                  {campusName ? ` · ${campusName} Campus (Self-declared)` : ''}
                </p>
                <h1 className="type-h2 text-[#242323]">
                  {profile.displayName || `@${profile.username}`}
                </h1>
                <p className="text-[0.9375rem] font-medium text-[#702B3A]">@{profile.username}</p>
              </div>

              {profile.bio && (
                <p className="text-[0.9375rem] leading-relaxed text-[#242323]/90">{profile.bio}</p>
              )}
            </header>

            <section className="space-y-5">
              <div className="flex items-baseline justify-between gap-2 border-b border-[#DED8CE] pb-2">
                <h2 className="type-h3 text-[#242323]">Published Stories</h2>
                {publishedStories.length > 0 && (
                  <span className="text-[0.8125rem] text-[#706C68] tabular-nums">
                    {publishedStories.length}{' '}
                    {publishedStories.length === 1 ? 'story' : 'stories'}
                  </span>
                )}
              </div>

              {publishedStories.length === 0 ? (
                <EmptyState
                  title={`No published stories by @${profile.username} yet`}
                  description="Editor-approved stories authored by this member will appear in this archive once published."
                />
              ) : (
                <div className="space-y-6">
                  {publishedStories.map((article) => (
                    <StoryCard
                      key={article.id}
                      story={mapArticleToStoryCard(article, categories, campuses)}
                      variant="row"
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

interface InstitutionalContent {
  eyebrow: string;
  title: string;
  lead: string;
  sections: { heading: string; body: string }[];
}

const INSTITUTIONAL_PAGES: Record<string, InstitutionalContent> = {
  about: {
    eyebrow: 'About the Publication',
    title: 'About Student Voice Media',
    lead: `${BRAND.tagline} Student Voice Media (SVM) is an independent digital campus media and student community platform launching at ${INITIAL_UNIVERSITY.name} across Ozoro and Orerokpe.`,
    sections: [
      {
        heading: 'One Connected University Community',
        body: 'Both Ozoro and Orerokpe campuses share one unified edition. Readers can filter stories by campus while participating in discussions across the wider university community.',
      },
      {
        heading: 'Editorial Independence & Student Voices',
        body: 'SVM combines an editorially reviewed publishing process with open student participation—covering campus news, student opinions, interviews, lifestyle, events, and student-owned businesses.',
      },
    ],
  },
  contact: {
    eyebrow: 'Get in Touch',
    title: 'Contact the Editorial Desk',
    lead: 'Reach out regarding story tips, correction requests, campus coverage, or partnership enquiries across Ozoro and Orerokpe.',
    sections: [
      {
        heading: 'Editorial & Corrections',
        body: 'All correction requests and story enquiries are reviewed by the central Student Voice Media editorial desk. Direct contact channels will be confirmed prior to public launch.',
      },
      {
        heading: 'Campus Coverage',
        body: `Launch coverage spans ${INITIAL_CAMPUSES.map((c) => c.name).join(' and ')} campuses under ${INITIAL_UNIVERSITY.name}.`,
      },
    ],
  },
  'editorial-policy': {
    eyebrow: 'Standards & Governance',
    title: 'Editorial Policy',
    lead: 'Student Voice Media is committed to fair, accurate, and responsible campus journalism.',
    sections: [
      {
        heading: 'Mandatory Human Editorial Review',
        body: 'Every submitted story passes through our editorial review workflow before publication. Submissions are evaluated for accuracy, source credibility, originality, clarity, privacy, and potential harm.',
      },
      {
        heading: 'Corrections & Accountability',
        body: 'When a verified error occurs, the editorial team updates or archives the record transparently and preserves editorial history.',
      },
    ],
  },
  'community-guidelines': {
    eyebrow: 'Community Standards',
    title: 'Community Guidelines',
    lead: 'Meaningful campus conversation depends on respect, honesty, and shared responsibility.',
    sections: [
      {
        heading: 'Respectful Discussion',
        body: 'Engage with ideas rather than attacking individuals. Harassment, hate speech, defamation, impersonation, and spam are not permitted.',
      },
      {
        heading: 'Reporting & Moderation',
        body: 'Readers may report inappropriate comments or content for review by authorised moderators. Every moderation action is logged for accountability.',
      },
    ],
  },
  privacy: {
    eyebrow: 'Privacy & Trust',
    title: 'Privacy Policy',
    lead: 'Student Voice Media collects only the information needed to operate accounts, publishing workflows, and community safety.',
    sections: [
      {
        heading: 'Public vs. Private Information',
        body: 'Public profiles use unique usernames rather than legal names. Account email addresses and guest-comment emails are stored privately and are never displayed publicly.',
      },
      {
        heading: 'Self-Declared Campus Status',
        body: 'At launch, account type and campus selection are self-declared. Email verification confirms account security only and does not constitute student verification.',
      },
    ],
  },
  terms: {
    eyebrow: 'Legal Notice',
    title: 'Terms of Use',
    lead: 'By accessing or contributing to Student Voice Media, you agree to participate responsibly and respect intellectual property and campus community standards.',
    sections: [
      {
        heading: 'Contributor Submissions',
        body: 'Submitting a story grants the SVM editorial team permission to review, edit for clarity or style, request revisions, approve, or decline publication.',
      },
      {
        heading: 'Account Responsibility',
        body: 'Members are responsible for activity under their accounts and must not attempt to bypass access controls or impersonate campus officials or other students.',
      },
    ],
  },
};

export function InstitutionalPage({ pageKey }: { pageKey: keyof typeof INSTITUTIONAL_PAGES }) {
  const content = INSTITUTIONAL_PAGES[pageKey];

  usePageMeta({
    title: content.title,
    description: content.lead,
    canonicalPath: `/${pageKey}`,
    ogType: 'website',
  });

  return (
    <div className="editorial-container py-10 sm:py-14">
      <article className="reading-column mx-auto space-y-8">
        <header className="space-y-3 border-b border-[#DED8CE] pb-7">
          <p className="text-[0.8125rem] font-semibold text-[#702B3A]">{content.eyebrow}</p>
          <h1 className="type-h1 text-[#242323]">{content.title}</h1>
          <p className="text-[1.0625rem] leading-[1.65] text-[#706C68]">{content.lead}</p>
        </header>

        <div className="space-y-7">
          {content.sections.map((section) => (
            <section key={section.heading} className="space-y-2">
              <h2 className="type-h3 text-[#242323]">{section.heading}</h2>
              <p className="text-[1rem] leading-[1.7] text-[#242323]/90">{section.body}</p>
            </section>
          ))}
        </div>
      </article>
    </div>
  );
}

export function NotFoundPage() {
  usePageMeta({
    title: 'Page Not Found',
    description: 'The requested page could not be found on Student Voice Media.',
    ogType: 'website',
  });

  return (
    <div className="editorial-container py-16">
      <div className="mx-auto max-w-lg">
        <EmptyState
          title="Page not found"
          description="The page you are looking for may have moved or does not exist."
          action={
            <ButtonLink to="/" variant="primary" size="sm">
              Return to homepage
            </ButtonLink>
          }
        />
      </div>
    </div>
  );
}
