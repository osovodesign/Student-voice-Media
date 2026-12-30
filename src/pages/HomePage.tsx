import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { BRAND, INITIAL_UNIVERSITY } from '@/src/app/config/constants';
import { useAuth } from '@/src/app/providers/AuthProvider';
import { useCampusFilter } from '@/src/app/providers/CampusFilterProvider';
import { useTaxonomy } from '@/src/app/providers/TaxonomyProvider';
import { StoryCard } from '@/src/components/stories/StoryCard';
import { Button, ButtonLink } from '@/src/components/ui/Button';
import { CampusFilter } from '@/src/components/ui/CampusFilter';
import { PaginationBar } from '@/src/components/ui/PaginationBar';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/src/components/ui/StateViews';
import { SemanticNotice } from '@/src/components/ui/StatusLabel';
import { usePageMeta } from '@/src/hooks/usePageMeta';
import { getFriendlyErrorMessage } from '@/src/services/firebase/errors';
import {
  fetchPublishedArticles,
  mapArticleToStoryCard,
} from '@/src/services/repositories/articleRepository';
import type { Article } from '@/src/types/domain';

const LATEST_PAGE_SIZE = 8;

export function HomePage() {
  const { selectedCampus, setSelectedCampus, activeCampusLabel } = useCampusFilter();
  const { campuses, categories, isSeededInFirestore } = useTaxonomy();
  const { isAdmin } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const navigate = useNavigate();

  usePageMeta({
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description:
      'Student Voice Media (SVM) is the independent digital campus media and student community platform for Southern Delta University across Ozoro and Orerokpe.',
    canonicalPath: '/',
    ogType: 'website',
  });

  const loadFeed = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const published = await fetchPublishedArticles({
        campusId: selectedCampus,
        maxItems: 60,
      });
      setArticles(published);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not load published campus stories right now.'));
    } finally {
      setLoading(false);
    }
  }, [selectedCampus]);

  useEffect(() => {
    setCurrentPage(1);
    void loadFeed();
  }, [loadFeed]);

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  const activeCampusObj = campuses.find((c) => c.id === selectedCampus);
  const activeCategories = categories.filter((c) => c.status === 'active');

  const curatedArticles = useMemo(() => {
    const pinnedOrFeatured = articles.filter((a) => a.pinned || a.featured);
    return [...pinnedOrFeatured].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      const timeA = (a.publishedAt ?? a.createdAt)?.getTime() ?? 0;
      const timeB = (b.publishedAt ?? b.createdAt)?.getTime() ?? 0;
      return timeB - timeA;
    });
  }, [articles]);

  const leadArticle = curatedArticles[0] ?? null;
  const secondaryCurated = curatedArticles.slice(1, 3);
  const curatedIds = useMemo(
    () => new Set([leadArticle?.id, ...secondaryCurated.map((item) => item.id)].filter(Boolean)),
    [leadArticle, secondaryCurated],
  );

  const latestArticles = useMemo(
    () => articles.filter((a) => !curatedIds.has(a.id)),
    [articles, curatedIds],
  );

  const totalLatestPages = Math.max(1, Math.ceil(latestArticles.length / LATEST_PAGE_SIZE));
  const safePage = Math.min(currentPage, totalLatestPages);
  const paginatedLatest = latestArticles.slice(
    (safePage - 1) * LATEST_PAGE_SIZE,
    safePage * LATEST_PAGE_SIZE,
  );

  const highlightSections = useMemo(
    () => [
      {
        categoryId: 'interviews-podcasts',
        title: 'Interviews & Podcasts',
        summary:
          'Conversations with student leaders, campus creatives, builders, and alumni shaping life at SDU.',
        to: '/category/interviews-podcasts',
        cta: 'Browse interviews',
        latestStory: articles.find((a) => a.categoryId === 'interviews-podcasts') ?? null,
      },
      {
        categoryId: 'events-publicity',
        title: 'Events & Publicity',
        summary:
          'Verified programmes, departmental activities, and student-led initiatives across Ozoro and Orerokpe.',
        to: '/category/events-publicity',
        cta: 'Explore events',
        latestStory: articles.find((a) => a.categoryId === 'events-publicity') ?? null,
      },
      {
        categoryId: 'student-businesses',
        title: 'Student Businesses',
        summary:
          'Discover student-owned products, services, and campus ventures reviewed by the editorial team.',
        to: '/category/student-businesses',
        cta: 'View directory',
        latestStory: articles.find((a) => a.categoryId === 'student-businesses') ?? null,
      },
    ],
    [articles],
  );

  return (
    <div className="editorial-container py-8 sm:py-12 space-y-14">
      {isAdmin && !isSeededInFirestore && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-[10px] border border-[#315C83]/30 bg-white p-5">
          <SemanticNotice
            tone="info"
            title="Initial SDU records are ready to seed in Firestore"
            description="Open Categories & Campuses in the Editorial Desk to write Southern Delta University, Ozoro, Orerokpe, and the 6 editorial categories into Cloud Firestore."
            className="!border-0 !bg-transparent !p-0"
          />
          <ButtonLink to="/admin/taxonomy" variant="primary" size="sm">
            Seed SDU records
          </ButtonLink>
        </div>
      )}

      {/* Masthead Editorial Introduction & Campus Filter */}
      <section className="border-b border-[#DED8CE] pb-10 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8 space-y-3">
            <p className="text-[0.8125rem] font-medium text-[#706C68]">
              {INITIAL_UNIVERSITY.name} · Ozoro &amp; Orerokpe Campuses
            </p>
            <h1 className="type-display text-[#242323] max-w-2xl">{BRAND.tagline}</h1>
            <p className="max-w-2xl text-[1.0625rem] leading-[1.65] text-[#706C68]">
              An independent digital campus publication connecting students, graduates, staff,
              and the wider community across one shared Southern Delta University edition.
            </p>
          </div>

          <div className="lg:col-span-4">
            <form onSubmit={handleSearch} role="search" className="flex items-stretch gap-2">
              <label htmlFor="home-search" className="sr-only">
                Search stories, topics and people
              </label>
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#706C68]"
                  aria-hidden="true"
                />
                <input
                  id="home-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search stories, topics and people..."
                  className="w-full min-h-[44px] rounded-[5px] border border-[#DED8CE] bg-white pl-9 pr-3 text-[0.9375rem] text-[#242323] placeholder:text-[#706C68]/75 focus:border-[#702B3A] focus:outline-none focus:ring-2 focus:ring-[#702B3A]/20"
                />
              </div>
              <Button type="submit" variant="secondary" size="md">
                Search
              </Button>
            </form>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-2">
          <CampusFilter value={selectedCampus} onChange={setSelectedCampus} campuses={campuses} />
          <p className="text-[0.875rem] text-[#706C68]">
            Viewing: <span className="font-medium text-[#242323]">{activeCampusLabel}</span>
            {activeCampusObj?.locationLabel
              ? ` · ${activeCampusObj.locationLabel}`
              : ' · Unified SDU Feed'}
          </p>
        </div>
      </section>

      {/* Featured & Pinned Editorial Region (when curated stories exist) */}
      {!loading && !error && leadArticle && (
        <section aria-labelledby="curated-heading" className="space-y-6 border-b border-[#DED8CE] pb-12">
          <div className="flex items-baseline justify-between gap-4 border-b border-[#DED8CE] pb-3">
            <h2 id="curated-heading" className="type-h3 text-[#242323]">
              Featured &amp; Pinned
            </h2>
            <span className="text-[0.8125rem] text-[#706C68]">
              Editorially selected · {activeCampusLabel}
            </span>
          </div>

          <StoryCard
            story={mapArticleToStoryCard(leadArticle, categories, campuses)}
            variant="lead"
          />

          {secondaryCurated.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-[#DED8CE] pt-6">
              {secondaryCurated.map((item) => (
                <StoryCard
                  key={item.id}
                  story={mapArticleToStoryCard(item, categories, campuses)}
                  variant="compact"
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Main Latest Stories Feed + Editorial Rail */}
      <section aria-labelledby="latest-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-baseline justify-between gap-4 border-b border-[#DED8CE] pb-3">
            <h2 id="latest-heading" className="type-h3 text-[#242323]">
              Latest Stories
            </h2>
            <span className="text-[0.8125rem] text-[#706C68] tabular-nums">
              {activeCampusLabel}
              {!loading && !error && articles.length > 0
                ? ` · ${articles.length} published`
                : ''}
            </span>
          </div>

          {loading ? (
            <LoadingSkeleton variant="feed" count={4} />
          ) : error ? (
            <ErrorState description={error} onRetry={() => void loadFeed()} />
          ) : articles.length === 0 ? (
            <EmptyState
              title={
                selectedCampus === 'all'
                  ? 'No published stories yet'
                  : `No published stories for ${activeCampusLabel} yet`
              }
              description={
                selectedCampus === 'all'
                  ? 'Published stories from Ozoro and Orerokpe will appear in this feed as soon as the editorial team publishes approved campus reporting.'
                  : `No published stories currently carry the ${activeCampusLabel} campus filter. You can switch back to All Campuses to view the full SDU edition.`
              }
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  {selectedCampus !== 'all' && (
                    <Button variant="secondary" size="sm" onClick={() => setSelectedCampus('all')}>
                      Show all campuses
                    </Button>
                  )}
                  <ButtonLink to="/account/submissions/new" variant="primary" size="sm">
                    Submit a story
                  </ButtonLink>
                </div>
              }
            />
          ) : paginatedLatest.length === 0 ? (
            <EmptyState
              title="All published stories are highlighted above"
              description="Additional latest stories will appear in this stream as new pieces are published by the editorial desk."
              action={
                <ButtonLink to="/account/submissions/new" variant="secondary" size="sm">
                  Submit a story
                </ButtonLink>
              }
            />
          ) : (
            <div className="space-y-6">
              {paginatedLatest.map((article) => (
                <StoryCard
                  key={article.id}
                  story={mapArticleToStoryCard(article, categories, campuses)}
                  variant="row"
                />
              ))}

              <PaginationBar
                currentPage={safePage}
                totalPages={totalLatestPages}
                onPageChange={(page) => {
                  setCurrentPage(page);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </div>
          )}
        </div>

        {/* Right Editorial Rail */}
        <aside className="lg:col-span-4 space-y-8">
          <div className="space-y-4">
            <div className="border-b border-[#DED8CE] pb-3">
              <h2 className="type-h4 text-[#242323]">Editorial Sections</h2>
            </div>
            <ul className="divide-y divide-[#DED8CE]">
              {activeCategories.map((category) => (
                <li key={category.id} className="py-3 first:pt-0">
                  <Link
                    to={`/category/${category.slug}`}
                    className="group flex items-start justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <p className="text-[0.9375rem] font-semibold text-[#242323] group-hover:text-[#702B3A] transition-colors">
                        {category.name}
                      </p>
                      <p className="text-[0.8125rem] text-[#706C68] leading-snug">
                        {category.description}
                      </p>
                    </div>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 mt-1 text-[#706C68] group-hover:text-[#702B3A] transition-colors"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-[10px] border border-[#DED8CE] bg-white p-6 space-y-3">
            <h2 className="type-h4 text-[#242323]">Contribute to SVM</h2>
            <p className="text-[0.875rem] text-[#706C68] leading-relaxed">
              Have a campus story, opinion, interview, or student spotlight from Ozoro or
              Orerokpe? Every submission is reviewed by our editorial desk before publication.
            </p>
            <div className="pt-1 flex flex-wrap gap-2.5">
              <ButtonLink to="/account/submissions/new" variant="primary" size="sm">
                Submit a story
              </ButtonLink>
              <ButtonLink to="/editorial-policy" variant="tertiary" size="sm">
                Editorial standards
              </ButtonLink>
            </div>
          </div>
        </aside>
      </section>

      {/* Secondary Discovery Strip */}
      <section
        aria-labelledby="community-highlights-heading"
        className="border-t border-[#DED8CE] pt-10 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
          <h2 id="community-highlights-heading" className="type-h3 text-[#242323]">
            Across the SDU Community
          </h2>
          <p className="text-[0.875rem] text-[#706C68]">
            Editorially curated highlights from both campuses
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {highlightSections.map((item) => (
            <div
              key={item.title}
              className="rounded-[10px] border border-[#DED8CE] bg-white p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-2.5">
                <h3 className="type-h4 text-[#242323]">{item.title}</h3>
                <p className="text-[0.875rem] text-[#706C68] leading-relaxed">{item.summary}</p>
                {item.latestStory && (
                  <div className="border-t border-[#DED8CE] pt-3">
                    <p className="text-[0.75rem] text-[#706C68]">Latest published</p>
                    <Link
                      to={`/stories/${item.latestStory.slug}`}
                      className="mt-1 block font-editorial text-[1.0625rem] font-medium text-[#242323] hover:text-[#702B3A] transition-colors"
                    >
                      {item.latestStory.title}
                    </Link>
                  </div>
                )}
              </div>
              <div>
                <Link
                  to={item.to}
                  className="inline-flex items-center gap-1.5 text-[0.875rem] font-semibold text-[#702B3A] hover:underline"
                >
                  <span>{item.cta}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
