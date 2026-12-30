import {
  collection,
  getDocs,
  limit,
  query,
  Timestamp,
  where,
  type QueryConstraint,
} from 'firebase/firestore';
import { db } from '@/src/services/firebase/config';
import { handleFirestoreError, OperationType } from '@/src/services/firebase/errors';
import type {
  Article,
  ArticleMediaItem,
  ArticleMediaType,
  ArticleStatus,
  Campus,
  Category,
  StoryCardItem,
} from '@/src/types/domain';

const PUBLISHED_DATE_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

export function isSafeMediaUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return trimmed.startsWith('https://') || trimmed.startsWith('/assets/');
}

export function calculateReadingTimeMinutes(body: string): number {
  const words = body
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.min(60, Math.ceil(words / 200)));
}

export function formatPublishedDate(date: Date | null | undefined): string {
  if (!date) return 'Recently published';
  return PUBLISHED_DATE_FORMATTER.format(date);
}

function mapMediaItems(raw: unknown): ArticleMediaItem[] {
  if (!Array.isArray(raw)) return [];
  const validTypes = new Set<ArticleMediaType>(['image', 'video', 'audio', 'document']);

  return raw
    .slice(0, 6)
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item, index) => {
      const rawType = String(item.type ?? 'image') as ArticleMediaType;
      const type: ArticleMediaType = validTypes.has(rawType) ? rawType : 'image';
      const url = String(item.url ?? item.storagePath ?? '').trim();
      return {
        type,
        url,
        caption: item.caption ? String(item.caption).slice(0, 240) : undefined,
        altText: item.altText ? String(item.altText).slice(0, 200) : undefined,
        sortOrder: typeof item.sortOrder === 'number' ? item.sortOrder : index,
        mimeType: item.mimeType ? String(item.mimeType).slice(0, 80) : undefined,
      };
    })
    .filter((item) => isSafeMediaUrl(item.url))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

function mapArticleDoc(id: string, data: Record<string, unknown>): Article {
  const body = String(data.body ?? '');
  const coverImageUrlRaw = data.coverImageUrl ? String(data.coverImageUrl).trim() : undefined;

  return {
    id,
    universityId: String(data.universityId ?? ''),
    campusId: data.campusId ? String(data.campusId) : undefined,
    title: String(data.title ?? ''),
    slug: String(data.slug ?? id),
    summary: String(data.summary ?? ''),
    body,
    categoryId: String(data.categoryId ?? ''),
    authorUid: String(data.authorUid ?? ''),
    authorUsernameSnapshot: String(data.authorUsernameSnapshot ?? 'contributor'),
    editorUid: data.editorUid ? String(data.editorUid) : undefined,
    coverImageUrl: isSafeMediaUrl(coverImageUrlRaw) ? coverImageUrlRaw : undefined,
    coverImageCaption: data.coverImageCaption ? String(data.coverImageCaption) : undefined,
    coverImageAlt: data.coverImageAlt ? String(data.coverImageAlt) : undefined,
    media: mapMediaItems(data.media),
    status: (data.status as ArticleStatus) ?? 'published',
    featured: Boolean(data.featured),
    pinned: Boolean(data.pinned),
    readingTimeMinutes:
      typeof data.readingTimeMinutes === 'number' && data.readingTimeMinutes >= 1
        ? Math.min(60, Math.round(data.readingTimeMinutes))
        : calculateReadingTimeMinutes(body),
    linkedSubmissionId: data.linkedSubmissionId ? String(data.linkedSubmissionId) : undefined,
    publishedAt: toDate(data.publishedAt),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
    viewCount: typeof data.viewCount === 'number' ? data.viewCount : undefined,
    likeCount: typeof data.likeCount === 'number' ? data.likeCount : undefined,
    commentCount: typeof data.commentCount === 'number' ? data.commentCount : undefined,
  };
}

function sortByNewestPublished(articles: Article[]): Article[] {
  return [...articles].sort((a, b) => {
    const timeA = (a.publishedAt ?? a.createdAt)?.getTime() ?? 0;
    const timeB = (b.publishedAt ?? b.createdAt)?.getTime() ?? 0;
    if (timeB !== timeA) return timeB - timeA;
    return a.id.localeCompare(b.id);
  });
}

export function mapArticleToStoryCard(
  article: Article,
  categories: Category[],
  campuses: Campus[],
): StoryCardItem {
  const category = categories.find((c) => c.id === article.categoryId || c.slug === article.categoryId);
  const campus = article.campusId
    ? campuses.find((c) => c.id === article.campusId || c.slug === article.campusId)
    : undefined;

  return {
    id: article.id,
    slug: article.slug,
    title: article.title,
    summary: article.summary,
    categoryName: category?.name ?? 'Campus Story',
    categorySlug: category?.slug ?? 'campus-news',
    campusName: campus?.name,
    campusId: campus?.id ?? article.campusId,
    authorUsername: article.authorUsernameSnapshot,
    publishedDateLabel: formatPublishedDate(article.publishedAt ?? article.createdAt),
    readingTimeMinutes: article.readingTimeMinutes,
    coverImageUrl: article.coverImageUrl,
    coverImageAlt: article.coverImageAlt || article.title,
    featured: article.featured,
    pinned: article.pinned,
  };
}

export interface FetchPublishedArticlesOptions {
  categoryId?: string;
  campusId?: string;
  maxItems?: number;
}

export async function fetchPublishedArticles(
  options: FetchPublishedArticlesOptions = {},
): Promise<Article[]> {
  const { categoryId, campusId, maxItems = 60 } = options;

  try {
    const constraints: QueryConstraint[] = [where('status', '==', 'published')];
    if (categoryId && categoryId !== 'all') {
      constraints.push(where('categoryId', '==', categoryId));
    }
    constraints.push(limit(Math.min(Math.max(maxItems, 1), 100)));

    const snap = await getDocs(query(collection(db, 'articles'), ...constraints));
    let articles = snap.docs.map((docSnap) => mapArticleDoc(docSnap.id, docSnap.data()));

    if (campusId && campusId !== 'all') {
      articles = articles.filter((article) => article.campusId === campusId);
    }

    return sortByNewestPublished(articles);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'articles');
  }
}

export async function fetchPublishedArticleBySlug(slug: string): Promise<Article | null> {
  const normalizedSlug = slug.trim().toLowerCase();
  if (!/^[a-z0-9-]{3,120}$/.test(normalizedSlug)) {
    return null;
  }

  try {
    const snap = await getDocs(
      query(
        collection(db, 'articles'),
        where('status', '==', 'published'),
        where('slug', '==', normalizedSlug),
        limit(1),
      ),
    );

    if (snap.empty) return null;
    const docSnap = snap.docs[0];
    return mapArticleDoc(docSnap.id, docSnap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `articles/${normalizedSlug}`);
  }
}

export async function fetchRelatedPublishedArticles(
  currentArticle: Article,
  maxCount = 3,
): Promise<Article[]> {
  try {
    const candidates = await fetchPublishedArticles({ maxItems: 30 });
    return candidates
      .filter((item) => item.id !== currentArticle.id)
      .map((item) => {
        let relevanceScore = 0;
        if (item.categoryId === currentArticle.categoryId) relevanceScore += 2;
        if (currentArticle.campusId && item.campusId === currentArticle.campusId) {
          relevanceScore += 1;
        }
        return { item, relevanceScore };
      })
      .sort((a, b) => {
        if (b.relevanceScore !== a.relevanceScore) return b.relevanceScore - a.relevanceScore;
        const timeA = (a.item.publishedAt ?? a.item.createdAt)?.getTime() ?? 0;
        const timeB = (b.item.publishedAt ?? b.item.createdAt)?.getTime() ?? 0;
        return timeB - timeA;
      })
      .slice(0, maxCount)
      .map((entry) => entry.item);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'articles/related');
  }
}

export async function fetchPublishedArticlesByAuthorUid(
  authorUid: string,
  maxItems = 30,
): Promise<Article[]> {
  if (!authorUid.trim()) return [];
  try {
    const snap = await getDocs(
      query(
        collection(db, 'articles'),
        where('status', '==', 'published'),
        where('authorUid', '==', authorUid),
        limit(Math.min(maxItems, 50)),
      ),
    );
    return sortByNewestPublished(snap.docs.map((docSnap) => mapArticleDoc(docSnap.id, docSnap.data())));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `articles?authorUid=${authorUid}`);
  }
}

export interface SearchPublishedArticlesInput {
  queryText?: string;
  categoryId?: string;
  campusId?: string;
  categories: Category[];
  campuses: Campus[];
}

export async function searchPublishedArticles(
  input: SearchPublishedArticlesInput,
): Promise<Article[]> {
  const articles = await fetchPublishedArticles({
    categoryId: input.categoryId && input.categoryId !== 'all' ? input.categoryId : undefined,
    campusId: input.campusId && input.campusId !== 'all' ? input.campusId : undefined,
    maxItems: 80,
  });

  const normalizedQuery = (input.queryText ?? '').trim().toLowerCase();
  if (!normalizedQuery) {
    return articles;
  }

  const tokens = normalizedQuery
    .replace(/^@/, '')
    .split(/\s+/)
    .filter((token) => token.length > 0);

  if (tokens.length === 0) return articles;

  const categoryNameById = new Map(input.categories.map((c) => [c.id, c.name.toLowerCase()]));
  const campusNameById = new Map(input.campuses.map((c) => [c.id, c.name.toLowerCase()]));

  return articles
    .map((article) => {
      const titleLower = article.title.toLowerCase();
      const summaryLower = article.summary.toLowerCase();
      const bodyLower = article.body.toLowerCase();
      const authorLower = article.authorUsernameSnapshot.toLowerCase();
      const categoryLower = categoryNameById.get(article.categoryId) ?? '';
      const campusLower = article.campusId ? campusNameById.get(article.campusId) ?? '' : '';
      const combined = `${titleLower} ${summaryLower} ${bodyLower} ${authorLower} ${categoryLower} ${campusLower}`;

      const allMatch = tokens.every((token) => combined.includes(token));
      if (!allMatch) return null;

      let score = 0;
      for (const token of tokens) {
        if (titleLower.includes(token)) score += 6;
        if (authorLower.includes(token)) score += 5;
        if (categoryLower.includes(token) || campusLower.includes(token)) score += 3;
        if (summaryLower.includes(token)) score += 3;
        if (bodyLower.includes(token)) score += 1;
      }
      if (article.pinned) score += 1;
      return { article, score };
    })
    .filter((entry): entry is { article: Article; score: number } => entry !== null)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const timeA = (a.article.publishedAt ?? a.article.createdAt)?.getTime() ?? 0;
      const timeB = (b.article.publishedAt ?? b.article.createdAt)?.getTime() ?? 0;
      return timeB - timeA;
    })
    .map((entry) => entry.article);
}
