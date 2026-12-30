import { useEffect, useState } from 'react';
import { Briefcase, CalendarDays, ExternalLink, MapPin } from 'lucide-react';
import { isSafeMediaUrl } from '@/src/services/repositories/articleRepository';
import {
  fetchPublishedBusinesses,
  fetchPublishedEvents,
} from '@/src/services/repositories/listingsRepository';
import type { Campus, CampusEvent, CampusFilterValue, StudentBusiness } from '@/src/types/domain';

interface CategoryDirectorySectionProps {
  categorySlug: string;
  selectedCampus: CampusFilterValue;
  campuses: Campus[];
}

const EVENT_DATE_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function CategoryDirectorySection({
  categorySlug,
  selectedCampus,
  campuses,
}: CategoryDirectorySectionProps) {
  const isEvents = categorySlug === 'events-publicity';
  const isBusinesses = categorySlug === 'student-businesses';

  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [businesses, setBusinesses] = useState<StudentBusiness[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isEvents && !isBusinesses) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        if (isEvents) {
          const list = await fetchPublishedEvents(selectedCampus, 24);
          if (active) setEvents(list);
        } else {
          const list = await fetchPublishedBusinesses(selectedCampus, 24);
          if (active) setBusinesses(list);
        }
      } catch {
        if (active) {
          setEvents([]);
          setBusinesses([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [isEvents, isBusinesses, selectedCampus]);

  if (!isEvents && !isBusinesses) return null;
  if (loading) return null;
  if (isEvents && events.length === 0) return null;
  if (isBusinesses && businesses.length === 0) return null;

  return (
    <section
      aria-labelledby="directory-section-heading"
      className="border-b border-[#DED8CE] pb-10 space-y-5"
    >
      <div className="flex items-center gap-2">
        {isEvents ? (
          <CalendarDays className="h-4 w-4 text-[#702B3A]" aria-hidden="true" />
        ) : (
          <Briefcase className="h-4 w-4 text-[#702B3A]" aria-hidden="true" />
        )}
        <h2 id="directory-section-heading" className="type-h3 text-[#242323]">
          {isEvents ? 'Campus Events Calendar' : 'Approved Student Businesses'}
        </h2>
      </div>

      {isEvents ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {events.map((ev) => {
            const camp = campuses.find((c) => c.id === ev.campusId);
            return (
              <article
                key={ev.id}
                className="rounded-[10px] border border-[#DED8CE] bg-white p-5 space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-[0.75rem] text-[#706C68]">
                    <span className="font-semibold text-[#702B3A]">
                      {ev.startAt ? EVENT_DATE_FORMATTER.format(ev.startAt) : 'Upcoming'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{camp?.name ?? 'All SDU'}</span>
                  </div>
                  <h3 className="font-editorial text-[1.25rem] leading-snug text-[#242323]">
                    {ev.title}
                  </h3>
                  <p className="text-[0.875rem] text-[#706C68] leading-relaxed">{ev.summary}</p>
                </div>

                <div className="pt-3 border-t border-[#DED8CE] flex flex-wrap items-center justify-between gap-2 text-[0.8125rem] text-[#706C68]">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {ev.venue} · {ev.organizer}
                    </span>
                  </span>
                  {ev.registrationUrl && isSafeMediaUrl(ev.registrationUrl) && (
                    <a
                      href={ev.registrationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#702B3A] hover:underline"
                    >
                      Details
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {businesses.map((biz) => {
            const camp = campuses.find((c) => c.id === biz.campusId);
            return (
              <article
                key={biz.id}
                className="rounded-[10px] border border-[#DED8CE] bg-white p-5 space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-[0.75rem] text-[#706C68]">
                    <span className="font-semibold text-[#702B3A]">{biz.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{camp?.name ?? 'All SDU'}</span>
                  </div>
                  <h3 className="font-editorial text-[1.25rem] leading-snug text-[#242323]">
                    {biz.name}
                  </h3>
                  <p className="text-[0.875rem] text-[#706C68] leading-relaxed">{biz.summary}</p>
                </div>

                <div className="pt-3 border-t border-[#DED8CE] flex flex-wrap items-center justify-between gap-2 text-[0.8125rem] text-[#706C68]">
                  <span>{biz.publicContact || biz.locationLabel || 'Editor-approved listing'}</span>
                  {biz.websiteUrl && isSafeMediaUrl(biz.websiteUrl) && (
                    <a
                      href={biz.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#702B3A] hover:underline"
                    >
                      Visit
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
