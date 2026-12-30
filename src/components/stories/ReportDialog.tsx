import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Flag, X } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { FormField, Select, Textarea } from '@/src/components/ui/FormField';
import { SemanticNotice } from '@/src/components/ui/StatusLabel';
import { getFriendlyErrorMessage } from '@/src/services/firebase/errors';
import {
  COMMUNITY_LIMITS,
  REPORT_REASON_OPTIONS,
  submitContentReport,
} from '@/src/services/repositories/communityRepository';
import type { ReportReason, ReportTargetType } from '@/src/types/domain';

interface ReportDialogProps {
  open: boolean;
  universityId: string;
  articleId: string;
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string;
  reporterUid?: string;
  onClose: () => void;
}

export function ReportDialog({
  open,
  universityId,
  articleId,
  targetType,
  targetId,
  targetLabel,
  reporterUid,
  onClose,
}: ReportDialogProps) {
  const [reason, setReason] = useState<ReportReason>('misinformation');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    setReason(targetType === 'comment' ? 'harassment' : 'misinformation');
    setDetails('');
    setError('');
    setSubmitted(false);
  }, [open, targetType, targetId]);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, submitting, onClose]);

  if (!open) return null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await submitContentReport({
        universityId,
        targetType,
        targetId,
        articleId,
        reason,
        details,
        reporterUid,
      });
      setSubmitted(true);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not submit your report. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#242323]/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-dialog-title"
      aria-describedby="report-dialog-description"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-[10px] bg-white border border-[#DED8CE] p-6 shadow-lg space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 id="report-dialog-title" className="type-h4 text-[#242323] flex items-center gap-2">
              <Flag className="h-4 w-4 text-[#702B3A]" aria-hidden="true" />
              <span>Report {targetType === 'comment' ? 'comment' : 'article'}</span>
            </h2>
            <p
              id="report-dialog-description"
              className="text-[0.8125rem] text-[#706C68] line-clamp-2"
            >
              {targetLabel}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close report dialog"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-[5px] text-[#706C68] hover:text-[#242323] hover:bg-[#E8E1D6]/60 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {submitted ? (
          <div className="space-y-4">
            <SemanticNotice
              tone="success"
              title="Report received"
              description="Thank you for helping keep the campus community safe. Authorised editors review reports carefully; submitting a report does not automatically remove content."
            />
            <div className="flex justify-end">
              <Button variant="primary" size="sm" onClick={onClose}>
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {error && <SemanticNotice tone="error" title="Could not send report" description={error} />}

            <FormField label="Reason" id="report-reason" required>
              <Select
                id="report-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value as ReportReason)}
              >
                {REPORT_REASON_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              label="Additional details (optional)"
              id="report-details"
              helperText={`${details.length}/${COMMUNITY_LIMITS.reportDetailsMax} characters. Do not include private personal details.`}
            >
              <Textarea
                id="report-details"
                rows={3}
                maxLength={COMMUNITY_LIMITS.reportDetailsMax}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Share brief context to assist editorial review."
              />
            </FormField>

            <p className="text-[0.75rem] text-[#706C68] leading-relaxed">
              Reports enter a restricted moderation queue visible only to authorised editors and
              administrators.
            </p>

            <div className="flex items-center justify-end gap-3 pt-1">
              <Button variant="secondary" size="sm" type="button" onClick={onClose} disabled={submitting}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" type="submit" loading={submitting}>
                Submit report
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
