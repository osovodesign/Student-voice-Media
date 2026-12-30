import type { ReactNode } from 'react';
import { AlertCircle, Lock, RefreshCw } from 'lucide-react';
import { Button, ButtonLink } from './Button';

export function LoadingSkeleton({
  variant = 'feed',
  count = 3,
}: {
  variant?: 'feed' | 'article' | 'table';
  count?: number;
}) {
  if (variant === 'article') {
    return (
      <div className="reading-column mx-auto py-8 space-y-6 animate-pulse" aria-busy="true" aria-label="Loading article">
        <div className="h-3.5 w-40 rounded bg-[#E8E1D6]" />
        <div className="space-y-3">
          <div className="h-10 w-full rounded bg-[#E8E1D6]" />
          <div className="h-10 w-4/5 rounded bg-[#E8E1D6]" />
        </div>
        <div className="h-5 w-3/4 rounded bg-[#E8E1D6]" />
        <div className="aspect-[16/9] w-full rounded-[8px] bg-[#E8E1D6]" />
        <div className="space-y-3 pt-2">
          <div className="h-4 w-full rounded bg-[#E8E1D6]" />
          <div className="h-4 w-full rounded bg-[#E8E1D6]" />
          <div className="h-4 w-5/6 rounded bg-[#E8E1D6]" />
        </div>
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div className="space-y-3 animate-pulse" aria-busy="true" aria-label="Loading records">
        {Array.from({ length: count }).map((_, index) => (
          <div
            key={index}
            className="flex items-center justify-between gap-4 border-b border-[#DED8CE] py-4"
          >
            <div className="space-y-2 flex-1">
              <div className="h-4 w-2/3 rounded bg-[#E8E1D6]" />
              <div className="h-3 w-1/3 rounded bg-[#E8E1D6]" />
            </div>
            <div className="h-7 w-24 rounded-[5px] bg-[#E8E1D6]" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading stories">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="grid grid-cols-1 sm:grid-cols-12 gap-5 border-b border-[#DED8CE] pb-6"
        >
          <div className="sm:col-span-4 aspect-[4/3] rounded-[8px] bg-[#E8E1D6]" />
          <div className="sm:col-span-8 space-y-3">
            <div className="h-3.5 w-36 rounded bg-[#E8E1D6]" />
            <div className="h-6 w-5/6 rounded bg-[#E8E1D6]" />
            <div className="h-4 w-full rounded bg-[#E8E1D6]" />
            <div className="h-3.5 w-44 rounded bg-[#E8E1D6]" />
          </div>
        </div>
      ))}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, action, className = '' }: EmptyStateProps) {
  return (
    <div
      className={`rounded-[10px] border border-[#DED8CE] bg-white px-6 py-10 text-center ${className}`}
    >
      <h3 className="type-h4 text-[#242323]">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-[0.9375rem] text-[#706C68] leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  description: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorState({
  title = 'We could not load this section',
  description,
  onRetry,
  retryLabel = 'Try again',
  className = '',
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={`rounded-[10px] border border-[#B33A3A]/30 bg-white px-6 py-8 ${className}`}
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-[#B33A3A] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-2">
          <h3 className="type-h4 text-[#242323]">{title}</h3>
          <p className="text-[0.9375rem] text-[#706C68] leading-relaxed">{description}</p>
          {onRetry && (
            <div className="pt-2">
              <Button variant="secondary" size="sm" onClick={onRetry}>
                <span className="inline-flex items-center gap-1.5">
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  {retryLabel}
                </span>
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface PermissionDeniedProps {
  title?: string;
  description?: string;
  backTo?: string;
  backLabel?: string;
}

export function PermissionDenied({
  title = 'You do not have access to this page',
  description = 'This area is restricted to authorised roles. Sign in with an authorised account or return to the public edition.',
  backTo = '/',
  backLabel = 'Return to homepage',
}: PermissionDeniedProps) {
  return (
    <div className="editorial-container py-16">
      <div className="mx-auto max-w-lg rounded-[10px] border border-[#DED8CE] bg-white p-8 text-center">
        <div className="mx-auto mb-4 inline-flex h-11 w-11 items-center justify-center rounded-[8px] bg-[#E8E1D6] text-[#242323]">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="type-h3 text-[#242323]">{title}</h1>
        <p className="mt-3 text-[0.9375rem] text-[#706C68] leading-relaxed">{description}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <ButtonLink to={backTo} variant="primary">
            {backLabel}
          </ButtonLink>
          <ButtonLink to="/login" variant="secondary">
            Sign in
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
