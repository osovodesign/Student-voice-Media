import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { PenSquare, Plus } from 'lucide-react';
import { INITIAL_UNIVERSITY } from '@/src/app/config/constants';
import { useAuth } from '@/src/app/providers/AuthProvider';
import { useTaxonomy } from '@/src/app/providers/TaxonomyProvider';
import { Button } from '@/src/components/ui/Button';
import { FormField, Input, Select, Textarea } from '@/src/components/ui/FormField';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/src/components/ui/StateViews';
import { SemanticNotice } from '@/src/components/ui/StatusLabel';
import { getFriendlyErrorMessage } from '@/src/services/firebase/errors';
import {
  fetchEditorialBusinesses,
  fetchEditorialEvents,
  saveCampusEvent,
  saveStudentBusiness,
} from '@/src/services/repositories/listingsRepository';
import type { CampusEvent, ListingStatus, StudentBusiness } from '@/src/types/domain';

function toLocalDateTimeInput(date?: Date | null): string {
  if (!date) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function ListingsManagementPage({ kind }: { kind: 'events' | 'businesses' }) {
  const isEvents = kind === 'events';
  const { publicProfile, isAdmin } = useAuth();
  const { campuses } = useTaxonomy();

  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [businesses, setBusinesses] = useState<StudentBusiness[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{
    tone: 'success' | 'error';
    title: string;
    message: string;
  } | null>(null);

  // Shared & Events fields
  const [titleOrName, setTitleOrName] = useState('');
  const [campusId, setCampusId] = useState('');
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [publicContact, setPublicContact] = useState('');
  const [imageOrLogoUrl, setImageOrLogoUrl] = useState('');
  const [status, setStatus] = useState<ListingStatus>('draft');

  // Event-specific
  const [organizer, setOrganizer] = useState('');
  const [venue, setVenue] = useState('');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [registrationUrl, setRegistrationUrl] = useState('');

  // Business-specific
  const [categoryLabel, setCategoryLabel] = useState('');
  const [locationLabel, setLocationLabel] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');

  const actor = useMemo(() => {
    if (!publicProfile?.uid || !publicProfile.username) return null;
    return {
      uid: publicProfile.uid,
      username: publicProfile.username,
      roleSnapshot: isAdmin ? 'admin' : 'editor',
    };
  }, [publicProfile, isAdmin]);

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (isEvents) {
        const list = await fetchEditorialEvents(INITIAL_UNIVERSITY.id, 60);
        setEvents(list);
      } else {
        const list = await fetchEditorialBusinesses(INITIAL_UNIVERSITY.id, 60);
        setBusinesses(list);
      }
    } catch (err) {
      setError(getFriendlyErrorMessage(err, `Could not load ${isEvents ? 'events' : 'businesses'}.`));
    } finally {
      setLoading(false);
    }
  }, [isEvents]);

  useEffect(() => {
    setEditorOpen(false);
    setEditingId(undefined);
    setNotice(null);
    void loadListings();
  }, [loadListings]);

  const resetForm = () => {
    setEditingId(undefined);
    setTitleOrName('');
    setCampusId('');
    setSummary('');
    setDescription('');
    setPublicContact('');
    setImageOrLogoUrl('');
    setStatus('draft');
    setOrganizer('');
    setVenue('');
    setStartAt('');
    setEndAt('');
    setRegistrationUrl('');
    setCategoryLabel('');
    setLocationLabel('');
    setWebsiteUrl('');
  };

  const openCreate = () => {
    resetForm();
    setEditorOpen(true);
    setNotice(null);
  };

  const openEditEvent = (ev: CampusEvent) => {
    setEditingId(ev.id);
    setTitleOrName(ev.title);
    setCampusId(ev.campusId ?? '');
    setSummary(ev.summary);
    setDescription(ev.description ?? '');
    setOrganizer(ev.organizer);
    setVenue(ev.venue);
    setStartAt(toLocalDateTimeInput(ev.startAt));
    setEndAt(toLocalDateTimeInput(ev.endAt));
    setImageOrLogoUrl(ev.imageUrl ?? '');
    setPublicContact(ev.publicContact ?? '');
    setRegistrationUrl(ev.registrationUrl ?? '');
    setStatus(ev.status);
    setEditorOpen(true);
    setNotice(null);
  };

  const openEditBusiness = (biz: StudentBusiness) => {
    setEditingId(biz.id);
    setTitleOrName(biz.name);
    setCampusId(biz.campusId ?? '');
    setCategoryLabel(biz.categoryLabel);
    setSummary(biz.summary);
    setDescription(biz.description ?? '');
    setLocationLabel(biz.locationLabel ?? '');
    setImageOrLogoUrl(biz.logoUrl ?? '');
    setPublicContact(biz.publicContact ?? '');
    setWebsiteUrl(biz.websiteUrl ?? '');
    setStatus(biz.status);
    setEditorOpen(true);
    setNotice(null);
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (!actor) return;
    setSaving(true);
    setNotice(null);

    try {
      if (isEvents) {
        if (!startAt) throw new Error('Select a start date and time.');
        const startDate = new Date(startAt);
        const endDate = endAt ? new Date(endAt) : null;
        if (Number.isNaN(startDate.getTime())) throw new Error('Invalid start date.');
        await saveCampusEvent({
          existingId: editingId,
          actor,
          input: {
            universityId: INITIAL_UNIVERSITY.id,
            campusId,
            title: titleOrName,
            summary,
            description,
            organizer,
            venue,
            startAt: startDate,
            endAt: endDate,
            imageUrl: imageOrLogoUrl,
            publicContact,
            registrationUrl,
            status,
          },
        });
      } else {
        await saveStudentBusiness({
          existingId: editingId,
          actor,
          input: {
            universityId: INITIAL_UNIVERSITY.id,
            campusId,
            name: titleOrName,
            categoryLabel,
            summary,
            description,
            locationLabel,
            logoUrl: imageOrLogoUrl,
            publicContact,
            websiteUrl,
            status,
          },
        });
      }

      setEditorOpen(false);
      resetForm();
      setNotice({
        tone: 'success',
        title: 'Listing saved and audited',
        message: `${isEvents ? 'Event' : 'Student business'} listing updated successfully.`,
      });
      await loadListings();
    } catch (err) {
      setNotice({
        tone: 'error',
        title: 'Could not save listing',
        message: getFriendlyErrorMessage(err, 'Please verify the fields and try again.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const itemsCount = isEvents ? events.length : businesses.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DED8CE] pb-5">
        <div className="space-y-1">
          <h1 className="type-h2 text-[#242323]">
            {isEvents ? 'Events & Publicity' : 'Student Businesses'}
          </h1>
          <p className="text-[0.9375rem] text-[#706C68]">
            {isEvents
              ? 'Editor-managed event listings displayed publicly on the Events & Publicity section.'
              : 'Editor-approved student business spotlights displayed publicly on the Student Businesses section.'}
          </p>
        </div>

        <Button variant="primary" size="sm" onClick={openCreate}>
          <span className="inline-flex items-center gap-1.5">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {isEvents ? 'New event' : 'New business'}
          </span>
        </Button>
      </div>

      {notice && (
        <SemanticNotice tone={notice.tone} title={notice.title} description={notice.message} />
      )}

      {editorOpen && (
        <form
          onSubmit={(e) => void handleSave(e)}
          className="rounded-[10px] border border-[#702B3A]/40 bg-white p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#DED8CE] pb-3">
            <h2 className="type-h4 text-[#242323]">
              {editingId ? 'Edit' : 'Create'} {isEvents ? 'event listing' : 'student business'}
            </h2>
            <Button variant="tertiary" size="sm" type="button" onClick={() => setEditorOpen(false)}>
              Cancel
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              label={isEvents ? 'Event title' : 'Business name'}
              id="listing-title"
              required
            >
              <Input
                id="listing-title"
                required
                value={titleOrName}
                onChange={(e) => setTitleOrName(e.target.value)}
                placeholder={isEvents ? 'e.g. SDU Tech & Media Summit' : 'e.g. Delta Stitch Atelier'}
              />
            </FormField>

            <FormField label="Campus" id="listing-campus">
              <Select id="listing-campus" value={campusId} onChange={(e) => setCampusId(e.target.value)}>
                <option value="">All SDU campuses</option>
                {campuses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          {isEvents ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Organiser" id="event-organizer" required>
                <Input
                  id="event-organizer"
                  required
                  value={organizer}
                  onChange={(e) => setOrganizer(e.target.value)}
                  placeholder="Association or host group"
                />
              </FormField>
              <FormField label="Venue" id="event-venue" required>
                <Input
                  id="event-venue"
                  required
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="Auditorium or hall"
                />
              </FormField>
              <FormField label="Start date & time" id="event-start" required>
                <Input
                  id="event-start"
                  type="datetime-local"
                  required
                  value={startAt}
                  onChange={(e) => setStartAt(e.target.value)}
                />
              </FormField>
              <FormField label="End date & time (optional)" id="event-end">
                <Input
                  id="event-end"
                  type="datetime-local"
                  value={endAt}
                  onChange={(e) => setEndAt(e.target.value)}
                />
              </FormField>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Business category" id="biz-category" required>
                <Input
                  id="biz-category"
                  required
                  value={categoryLabel}
                  onChange={(e) => setCategoryLabel(e.target.value)}
                  placeholder="e.g. Fashion, Food, Graphics"
                />
              </FormField>
              <FormField label="Location (optional)" id="biz-location">
                <Input
                  id="biz-location"
                  value={locationLabel}
                  onChange={(e) => setLocationLabel(e.target.value)}
                  placeholder="e.g. Near Ozoro main gate"
                />
              </FormField>
            </div>
          )}

          <FormField label="Summary" id="listing-summary" required helperText="Short 1–2 sentence overview (max 320 chars).">
            <Textarea
              id="listing-summary"
              rows={2}
              required
              maxLength={320}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </FormField>

          <FormField label="Full details (optional)" id="listing-description">
            <Textarea
              id="listing-description"
              rows={3}
              maxLength={4000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Approved public contact (optional)" id="listing-contact">
              <Input
                id="listing-contact"
                maxLength={200}
                value={publicContact}
                onChange={(e) => setPublicContact(e.target.value)}
                placeholder="Explicitly approved handle or phone"
              />
            </FormField>
            <FormField
              label={isEvents ? 'Registration link (https://)' : 'Website or social link (https://)'}
              id="listing-url"
            >
              <Input
                id="listing-url"
                value={isEvents ? registrationUrl : websiteUrl}
                onChange={(e) =>
                  isEvents ? setRegistrationUrl(e.target.value) : setWebsiteUrl(e.target.value)
                }
                placeholder="https://..."
              />
            </FormField>
            <FormField label={isEvents ? 'Image URL (https:// or /assets/)' : 'Logo URL (https:// or /assets/)'} id="listing-image">
              <Input
                id="listing-image"
                value={imageOrLogoUrl}
                onChange={(e) => setImageOrLogoUrl(e.target.value)}
                placeholder="https://..."
              />
            </FormField>
            <FormField label="Publication status" id="listing-status">
              <Select
                id="listing-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ListingStatus)}
              >
                <option value="draft">Draft (private)</option>
                <option value="published">Published (public)</option>
                <option value="archived">Archived (locked for non-admins)</option>
              </Select>
            </FormField>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" size="sm" type="button" onClick={() => setEditorOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" loading={saving}>
              Save listing
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <LoadingSkeleton variant="table" count={4} />
      ) : error ? (
        <ErrorState description={error} onRetry={() => void loadListings()} />
      ) : itemsCount === 0 ? (
        <EmptyState
          title={isEvents ? 'No event listings yet' : 'No student business listings yet'}
          description={`Use the button above to create the first editor-approved ${isEvents ? 'campus event' : 'student business spotlight'}.`}
          action={
            <Button variant="primary" size="sm" onClick={openCreate}>
              {isEvents ? 'Create event' : 'Create business'}
            </Button>
          }
        />
      ) : (
        <section className="rounded-[10px] border border-[#DED8CE] bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[0.875rem]">
              <thead className="bg-[#F7F4ED] text-[#706C68] border-b border-[#DED8CE]">
                <tr>
                  <th className="px-5 py-3 font-semibold">{isEvents ? 'Event' : 'Business'}</th>
                  <th className="px-4 py-3 font-semibold">Campus</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DED8CE]">
                {isEvents
                  ? events.map((ev) => {
                      const camp = campuses.find((c) => c.id === ev.campusId);
                      return (
                        <tr key={ev.id}>
                          <td className="px-5 py-3.5 max-w-md">
                            <p className="font-semibold text-[#242323] truncate">{ev.title}</p>
                            <p className="text-[0.75rem] text-[#706C68]">
                              {ev.organizer} · {ev.venue} ·{' '}
                              {ev.startAt ? ev.startAt.toLocaleDateString() : '—'}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-[#706C68] whitespace-nowrap">
                            {camp?.name ?? 'All SDU'}
                          </td>
                          <td className="px-4 py-3.5 capitalize text-[#242323] whitespace-nowrap">
                            {ev.status}
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={ev.status === 'archived' && !isAdmin}
                              onClick={() => openEditEvent(ev)}
                            >
                              <span className="inline-flex items-center gap-1">
                                <PenSquare className="h-3.5 w-3.5" aria-hidden="true" />
                                Edit
                              </span>
                            </Button>
                          </td>
                        </tr>
                      );
                    })
                  : businesses.map((biz) => {
                      const camp = campuses.find((c) => c.id === biz.campusId);
                      return (
                        <tr key={biz.id}>
                          <td className="px-5 py-3.5 max-w-md">
                            <p className="font-semibold text-[#242323] truncate">{biz.name}</p>
                            <p className="text-[0.75rem] text-[#706C68]">
                              {biz.categoryLabel}
                              {biz.locationLabel ? ` · ${biz.locationLabel}` : ''}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-[#706C68] whitespace-nowrap">
                            {camp?.name ?? 'All SDU'}
                          </td>
                          <td className="px-4 py-3.5 capitalize text-[#242323] whitespace-nowrap">
                            {biz.status}
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={biz.status === 'archived' && !isAdmin}
                              onClick={() => openEditBusiness(biz)}
                            >
                              <span className="inline-flex items-center gap-1">
                                <PenSquare className="h-3.5 w-3.5" aria-hidden="true" />
                                Edit
                              </span>
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
