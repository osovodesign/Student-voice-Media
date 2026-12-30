import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  FileEdit,
  Globe,
  XCircle,
} from 'lucide-react';
import { SUBMISSION_STATUS_META } from '@/src/app/config/constants';
import type { SemanticTone, SubmissionStatus } from '@/src/types/domain';

const TONE_CLASSES: Record<SemanticTone, string> = {
  neutral: 'text-[#242323] bg-[#E8E1D6]/70 border-[#DED8CE]',
  info: 'text-[#315C83] bg-[#315C83]/10 border-[#315C83]/25',
  warning: 'text-[#8C5B12] bg-[#B7791F]/12 border-[#B7791F]/30',
  success: 'text-[#28734D] bg-[#28734D]/10 border-[#28734D]/25',
  error: 'text-[#B33A3A] bg-[#B33A3A]/10 border-[#B33A3A]/25',
};

interface StatusLabelProps {
  status: SubmissionStatus;
  className?: string;
}

export function StatusLabel({ status, className = '' }: StatusLabelProps) {
  const meta = SUBMISSION_STATUS_META[status];

  const Icon = (() => {
    switch (status) {
      case 'draft':
        return FileEdit;
      case 'submitted':
        return Clock;
      case 'under_review':
        return Eye;
      case 'revision_requested':
        return AlertTriangle;
      case 'approved':
        return CheckCircle2;
      case 'rejected':
        return XCircle;
      case 'published':
        return Globe;
    }
  })();

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1 text-[0.75rem] font-semibold tracking-[0.01em] whitespace-nowrap shrink-0 ${TONE_CLASSES[meta.tone]} ${className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

interface SemanticNoticeProps {
  tone: SemanticTone;
  title: string;
  description?: string;
  className?: string;
}

export function SemanticNotice({
  tone,
  title,
  description,
  className = '',
}: SemanticNoticeProps) {
  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'warning'
      ? AlertTriangle
      : tone === 'error'
      ? XCircle
      : Clock;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-[8px] border p-4 flex items-start gap-3 ${TONE_CLASSES[tone]} ${className}`}
    >
      <Icon className="h-4 w-4 shrink-0 mt-1" aria-hidden="true" />
      <div className="space-y-1 text-[0.875rem]">
        <p className="font-semibold leading-snug">{title}</p>
        {description && <p className="opacity-90 leading-relaxed">{description}</p>}
      </div>
    </div>
  );
}
