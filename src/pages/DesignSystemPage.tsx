import { useState } from 'react';
import { Button } from '@/src/components/ui/Button';
import { CampusFilter } from '@/src/components/ui/CampusFilter';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { FormField, Input, Select, Textarea } from '@/src/components/ui/FormField';
import { PaginationBar } from '@/src/components/ui/PaginationBar';
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  PermissionDenied,
} from '@/src/components/ui/StateViews';
import { SemanticNotice, StatusLabel } from '@/src/components/ui/StatusLabel';
import { Wordmark } from '@/src/components/ui/Wordmark';
import { StoryCard } from '@/src/components/stories/StoryCard';
import type { CampusFilterValue, StoryCardItem } from '@/src/types/domain';

const SPECIMEN_STORY: StoryCardItem = {
  id: 'specimen-1',
  slug: 'layout-specimen',
  title: 'Layout Specimen: Editorial Typography & Metadata Hierarchy',
  summary:
    'This clearly labelled visual specimen verifies line length, serif headline contrast, and unboxed metadata rhythm. It is not a published campus report.',
  categoryName: 'Campus News',
  categorySlug: 'campus-news',
  campusName: 'Ozoro',
  campusId: 'ozoro',
  authorUsername: 'editorial_specimen',
  publishedDateLabel: 'Layout specimen',
  readingTimeMinutes: 3,
};

export function DesignSystemPage() {
  const [campus, setCampus] = useState<CampusFilterValue>('all');
  const [page, setPage] = useState(1);
  const [loadingBtn, setLoadingBtn] = useState(false);
  const [editorialDialogOpen, setEditorialDialogOpen] = useState(false);
  const [destructiveDialogOpen, setDestructiveDialogOpen] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [sampleInput, setSampleInput] = useState('');
  const [showInputError, setShowInputError] = useState(false);

  const handleLoadingTest = () => {
    setLoadingBtn(true);
    window.setTimeout(() => setLoadingBtn(false), 900);
  };

  return (
    <div className="editorial-container py-10 sm:py-14 space-y-14">
      <header className="border-b border-[#DED8CE] pb-8 space-y-3 max-w-3xl">
        <p className="text-[0.8125rem] font-semibold text-[#702B3A]">
          Phase 1 Verification · Design System v1.0
        </p>
        <h1 className="type-h1 text-[#242323]">The Editorial Journal Foundation</h1>
        <p className="text-[1rem] text-[#706C68] leading-relaxed">
          Interactive reference for Student Voice Media&apos;s tokens, typography, wordmark
          variants, shared components, and standard UI states.
        </p>
      </header>

      {/* Palette & Wordmark */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="type-h3 text-[#242323]">Brand &amp; Semantic Palette</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { name: 'Warm Ivory', hex: '#F7F4ED', bg: 'bg-[#F7F4ED]' },
              { name: 'Charcoal', hex: '#242323', bg: 'bg-[#242323]' },
              { name: 'Editorial Burgundy', hex: '#702B3A', bg: 'bg-[#702B3A]' },
              { name: 'Stone', hex: '#E8E1D6', bg: 'bg-[#E8E1D6]' },
              { name: 'White', hex: '#FFFFFF', bg: 'bg-white' },
              { name: 'Secondary Text', hex: '#706C68', bg: 'bg-[#706C68]' },
              { name: 'Success', hex: '#28734D', bg: 'bg-[#28734D]' },
              { name: 'Warning', hex: '#B7791F', bg: 'bg-[#B7791F]' },
              { name: 'Error', hex: '#B33A3A', bg: 'bg-[#B33A3A]' },
            ].map((swatch) => (
              <div
                key={swatch.name}
                className="rounded-[8px] border border-[#DED8CE] bg-white p-3 space-y-2"
              >
                <div className={`h-11 w-full rounded-[5px] border border-[#DED8CE]/70 ${swatch.bg}`} />
                <div>
                  <p className="text-[0.8125rem] font-semibold text-[#242323]">{swatch.name}</p>
                  <p className="text-[0.75rem] text-[#706C68] tabular-nums">{swatch.hex}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <h2 className="type-h3 text-[#242323]">Typography Wordmark Variants</h2>
          <div className="space-y-3">
            <div className="rounded-[8px] border border-[#DED8CE] bg-[#F7F4ED] p-5 space-y-1">
              <p className="text-[0.75rem] text-[#706C68]">Primary horizontal</p>
              <Wordmark variant="primary" />
            </div>
            <div className="rounded-[8px] border border-[#DED8CE] bg-white p-5 space-y-1">
              <p className="text-[0.75rem] text-[#706C68]">Compact mobile</p>
              <Wordmark variant="compact" />
            </div>
            <div className="rounded-[8px] bg-[#242323] p-5 space-y-1">
              <p className="text-[0.75rem] text-[#C8C2B8]">Reversed on dark surface</p>
              <Wordmark variant="reversed" />
            </div>
          </div>
        </div>
      </section>

      {/* Buttons, Campus Filter & Workflow Statuses */}
      <section className="space-y-6 border-t border-[#DED8CE] pt-10">
        <h2 className="type-h3 text-[#242323]">Interactive Controls &amp; Status Labels</h2>

        <div className="rounded-[10px] border border-[#DED8CE] bg-white p-6 space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" onClick={() => setEditorialDialogOpen(true)}>
              Primary action
            </Button>
            <Button variant="secondary" onClick={handleLoadingTest} loading={loadingBtn}>
              {loadingBtn ? 'Saving...' : 'Test loading state'}
            </Button>
            <Button variant="tertiary" onClick={() => setShowInputError((prev) => !prev)}>
              Toggle form error
            </Button>
            <Button variant="destructive" onClick={() => setDestructiveDialogOpen(true)}>
              Destructive action
            </Button>
            <Button variant="primary" disabled>
              Disabled
            </Button>
          </div>

          <div className="border-t border-[#DED8CE] pt-5 flex flex-wrap items-center justify-between gap-4">
            <CampusFilter value={campus} onChange={setCampus} />
            <span className="text-[0.875rem] text-[#706C68]">Selected value: {campus}</span>
          </div>

          <div className="border-t border-[#DED8CE] pt-5 space-y-3">
            <p className="text-[0.8125rem] font-medium text-[#706C68]">
              Editorial Submission Statuses (text + icon + semantic colour)
            </p>
            <div className="flex flex-wrap gap-2">
              <StatusLabel status="draft" />
              <StatusLabel status="submitted" />
              <StatusLabel status="under_review" />
              <StatusLabel status="revision_requested" />
              <StatusLabel status="approved" />
              <StatusLabel status="rejected" />
              <StatusLabel status="published" />
            </div>
          </div>
        </div>
      </section>

      {/* Form Controls */}
      <section className="space-y-4 border-t border-[#DED8CE] pt-10">
        <h2 className="type-h3 text-[#242323]">Accessible Form Fields</h2>
        <div className="rounded-[10px] border border-[#DED8CE] bg-white p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormField
            id="ds-headline"
            label="Story headline"
            required
            helperText="Persistent labels are required on every form control."
            error={showInputError ? 'Enter a clear headline before submitting.' : undefined}
          >
            <Input
              id="ds-headline"
              value={sampleInput}
              onChange={(e) => setSampleInput(e.target.value)}
              hasError={showInputError}
              placeholder="Write a concise headline"
            />
          </FormField>

          <FormField id="ds-campus" label="Campus selection" optional>
            <Select id="ds-campus" defaultValue="">
              <option value="">All SDU / Not campus-specific</option>
              <option value="ozoro">Ozoro</option>
              <option value="orerokpe">Orerokpe</option>
            </Select>
          </FormField>

          <div className="md:col-span-2">
            <FormField id="ds-summary" label="Editorial summary" required>
              <Textarea id="ds-summary" rows={3} placeholder="Summarise the story clearly..." />
            </FormField>
          </div>
        </div>
      </section>

      {/* Story Card Layout Specimen */}
      <section className="space-y-5 border-t border-[#DED8CE] pt-10">
        <div className="space-y-1">
          <h2 className="type-h3 text-[#242323]">Story Presentation Variants (Layout Specimen)</h2>
          <p className="text-[0.875rem] text-[#706C68]">
            Demonstrates lead, horizontal row, and compact archive story treatments using unboxed
            metadata separators.
          </p>
        </div>

        <div className="rounded-[10px] border border-[#DED8CE] bg-white p-6 sm:p-8 space-y-10">
          <StoryCard story={SPECIMEN_STORY} variant="lead" />
          <div className="border-t border-[#DED8CE] pt-8">
            <StoryCard story={SPECIMEN_STORY} variant="row" />
          </div>
          <div className="border-t border-[#DED8CE] pt-6 max-w-xl">
            <StoryCard story={SPECIMEN_STORY} variant="compact" />
          </div>
          <PaginationBar currentPage={page} totalPages={4} onPageChange={setPage} />
        </div>
      </section>

      {/* Standard System States */}
      <section className="space-y-6 border-t border-[#DED8CE] pt-10">
        <h2 className="type-h3 text-[#242323]">Loading, Empty, Error &amp; Permission States</h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-[10px] border border-[#DED8CE] bg-white p-6">
            <p className="mb-4 text-[0.8125rem] font-semibold text-[#706C68]">
              Feed Loading Skeleton
            </p>
            <LoadingSkeleton variant="feed" count={2} />
          </div>

          <div className="space-y-6">
            <EmptyState
              title="No comments have been posted"
              description="Join the conversation by sharing a thoughtful perspective."
            />
            <ErrorState
              description={
                retryCount > 0
                  ? `Retry handler invoked (${retryCount}). Plain-language error messaging never exposes raw stack traces.`
                  : 'We could not load this feed right now. Check your connection and try again.'
              }
              onRetry={() => setRetryCount((c) => c + 1)}
            />
            <SemanticNotice
              tone="success"
              title="Your story has been submitted for editorial review."
              description="Track status updates and editorial feedback in My Submissions."
            />
          </div>
        </div>

        <div className="rounded-[10px] border border-[#DED8CE] bg-[#F7F4ED] overflow-hidden">
          <PermissionDenied />
        </div>
      </section>

      <ConfirmDialog
        open={editorialDialogOpen}
        title="Confirm editorial action"
        description="Important editorial transitions require explicit confirmation and are recorded in the audit log."
        confirmLabel="Confirm action"
        onConfirm={() => setEditorialDialogOpen(false)}
        onCancel={() => setEditorialDialogOpen(false)}
      />

      <ConfirmDialog
        open={destructiveDialogOpen}
        title="Confirm destructive action"
        description="Destructive actions use the Error colour and always require explicit confirmation before proceeding."
        confirmLabel="Remove item"
        destructive
        onConfirm={() => setDestructiveDialogOpen(false)}
        onCancel={() => setDestructiveDialogOpen(false)}
      />
    </div>
  );
}
