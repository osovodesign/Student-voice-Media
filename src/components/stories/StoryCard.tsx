import { useState } from 'react';
import { Link } from 'react-router-dom';
import { isSafeMediaUrl } from '@/src/services/repositories/articleRepository';
import type { StoryCardItem } from '@/src/types/domain';

export type StoryCardVariant = 'lead' | 'row' | 'compact';

interface StoryCardProps {
  story: StoryCardItem;
  variant?: StoryCardVariant;
}

function EditorialMediaFrame({
  imageUrl,
  imageAlt,
  categoryName,
  campusName,
  aspectClass,
}: {
  imageUrl?: string;
  imageAlt?: string;
  categoryName: string;
  campusName?: string;
  aspectClass: string;
}) {
  const [failed, setFailed] = useState(false);

  if (imageUrl && isSafeMediaUrl(imageUrl) && !failed) {
    return (
      <div className={`overflow-hidden rounded-[8px] bg-[#E8E1D6] ${aspectClass}`}>
        <img
          src={imageUrl}
          alt={imageAlt || categoryName}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.015]"
        />
      </div>
    );
  }

  return (
    <div
      className={`rounded-[8px] border border-[#DED8CE] bg-[#E8E1D6]/70 flex flex-col justify-between p-5 ${aspectClass}`}
      aria-hidden="true"
    >
      <span className="text-[0.75rem] font-medium tracking-[0.04em] text-[#706C68]">
        {categoryName}
        {campusName ? ` · ${campusName}` : ''}
      </span>
      <span className="font-editorial text-[1.125rem] text-[#242323]/75">
        Student Voice Media
      </span>
    </div>
  );
}

function StoryMetadataLine({ story }: { story: StoryCardItem }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem] text-[#706C68]">
      {story.pinned ? (
        <>
          <span className="font-semibold text-[#242323]">Pinned</span>
          <span aria-hidden="true">·</span>
        </>
      ) : story.featured ? (
        <>
          <span className="font-semibold text-[#242323]">Featured</span>
          <span aria-hidden="true">·</span>
        </>
      ) : null}
      <Link
        to={`/category/${story.categorySlug}`}
        className="font-semibold text-[#702B3A] hover:underline"
      >
        {story.categoryName}
      </Link>
      {story.campusName && (
        <>
          <span aria-hidden="true">·</span>
          <span>{story.campusName}</span>
        </>
      )}
      <span aria-hidden="true">·</span>
      <span>{story.publishedDateLabel}</span>
      {story.readingTimeMinutes ? (
        <>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{story.readingTimeMinutes} min read</span>
        </>
      ) : null}
    </div>
  );
}

export function StoryCard({ story, variant = 'row' }: StoryCardProps) {
  if (variant === 'compact') {
    return (
      <article className="group border-b border-[#DED8CE] py-4 first:pt-0 last:border-b-0">
        <StoryMetadataLine story={story} />
        <h3 className="mt-1.5 font-editorial text-[1.25rem] leading-[1.28] font-medium text-[#242323] group-hover:text-[#702B3A] transition-colors">
          <Link to={`/stories/${story.slug}`} className="focus-visible:underline">
            {story.title}
          </Link>
        </h3>
        <p className="mt-1.5 text-[0.8125rem] text-[#706C68]">
          By{' '}
          <Link
            to={`/people/${story.authorUsername}`}
            className="text-[#242323] hover:text-[#702B3A] hover:underline"
          >
            @{story.authorUsername}
          </Link>
        </p>
      </article>
    );
  }

  if (variant === 'lead') {
    return (
      <article className="group grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        <Link
          to={`/stories/${story.slug}`}
          className="lg:col-span-7 block"
          aria-label={`Read ${story.title}`}
        >
          <EditorialMediaFrame
            imageUrl={story.coverImageUrl}
            imageAlt={story.coverImageAlt}
            categoryName={story.categoryName}
            campusName={story.campusName}
            aspectClass="aspect-[16/10] lg:h-full"
          />
        </Link>
        <div className="lg:col-span-5 flex flex-col justify-center space-y-4">
          <StoryMetadataLine story={story} />
          <h2 className="type-h2 text-[#242323] group-hover:text-[#702B3A] transition-colors">
            <Link to={`/stories/${story.slug}`}>{story.title}</Link>
          </h2>
          <p className="text-[1.0625rem] leading-[1.65] text-[#242323]/85">
            {story.summary}
          </p>
          <p className="text-[0.875rem] text-[#706C68]">
            By{' '}
            <Link
              to={`/people/${story.authorUsername}`}
              className="font-medium text-[#242323] hover:text-[#702B3A] hover:underline"
            >
              @{story.authorUsername}
            </Link>
          </p>
        </div>
      </article>
    );
  }

  return (
    <article className="group grid grid-cols-1 sm:grid-cols-12 gap-5 border-b border-[#DED8CE] pb-6 last:border-b-0">
      <Link
        to={`/stories/${story.slug}`}
        className="sm:col-span-4 block"
        aria-label={`Read ${story.title}`}
      >
        <EditorialMediaFrame
          imageUrl={story.coverImageUrl}
          imageAlt={story.coverImageAlt}
          categoryName={story.categoryName}
          campusName={story.campusName}
          aspectClass="aspect-[4/3]"
        />
      </Link>
      <div className="sm:col-span-8 flex flex-col justify-center space-y-2.5">
        <StoryMetadataLine story={story} />
        <h3 className="type-h3 text-[#242323] group-hover:text-[#702B3A] transition-colors">
          <Link to={`/stories/${story.slug}`}>{story.title}</Link>
        </h3>
        <p className="text-[0.9375rem] leading-[1.6] text-[#706C68] line-clamp-2">
          {story.summary}
        </p>
        <p className="text-[0.8125rem] text-[#706C68]">
          By{' '}
          <Link
            to={`/people/${story.authorUsername}`}
            className="font-medium text-[#242323] hover:text-[#702B3A] hover:underline"
          >
            @{story.authorUsername}
          </Link>
        </p>
      </div>
    </article>
  );
}
