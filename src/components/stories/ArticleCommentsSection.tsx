import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Flag, Lock, MessageSquare } from 'lucide-react';
import { useAuth } from '@/src/app/providers/AuthProvider';
import { ReportDialog } from '@/src/components/stories/ReportDialog';
import { Button } from '@/src/components/ui/Button';
import { FormField, Input, Textarea } from '@/src/components/ui/FormField';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/src/components/ui/StateViews';
import { SemanticNotice } from '@/src/components/ui/StatusLabel';
import { getFriendlyErrorMessage } from '@/src/services/firebase/errors';
import {
  COMMUNITY_LIMITS,
  createGuestComment,
  createMemberComment,
  fetchVisibleComments,
} from '@/src/services/repositories/communityRepository';
import type { Article, ArticleComment } from '@/src/types/domain';

interface ArticleCommentsSectionProps {
  article: Article;
}

const COMMENT_DATE_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function ArticleCommentsSection({ article }: ArticleCommentsSectionProps) {
  const location = useLocation();
  const { isSignedIn, firebaseUser, publicProfile } = useAuth();

  const [comments, setComments] = useState<ArticleComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Member comment form
  const [memberBody, setMemberBody] = useState('');
  const [submittingMember, setSubmittingMember] = useState(false);

  // Guest comment form
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestBody, setGuestBody] = useState('');
  const [submittingGuest, setSubmittingGuest] = useState(false);

  const [notice, setNotice] = useState<{
    tone: 'success' | 'error' | 'info';
    title: string;
    message: string;
  } | null>(null);

  const [reportTarget, setReportTarget] = useState<ArticleComment | null>(null);

  const loadComments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchVisibleComments(article.id, 100);
      setComments(list);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not load reader comments right now.'));
    } finally {
      setLoading(false);
    }
  }, [article.id]);

  useEffect(() => {
    void loadComments();
  }, [loadComments]);

  const handleMemberSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!publicProfile || !firebaseUser?.emailVerified) return;

    setSubmittingMember(true);
    setNotice(null);
    try {
      const created = await createMemberComment({
        article,
        authorUid: publicProfile.uid,
        authorUsername: publicProfile.username,
        body: memberBody,
      });
      setComments((prev) => [...prev, created]);
      setMemberBody('');
      setNotice({
        tone: 'success',
        title: 'Comment published',
        message: 'Your comment is now visible in the discussion below.',
      });
    } catch (err) {
      setNotice({
        tone: 'error',
        title: 'Could not post comment',
        message: getFriendlyErrorMessage(err, 'Please check your comment and try again.'),
      });
    } finally {
      setSubmittingMember(false);
    }
  };

  const handleGuestSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmittingGuest(true);
    setNotice(null);
    try {
      await createGuestComment({
        article,
        displayName: guestName,
        email: guestEmail,
        body: guestBody,
      });
      setGuestName('');
      setGuestEmail('');
      setGuestBody('');
      setNotice({
        tone: 'info',
        title: 'Comment submitted for review',
        message:
          'Guest comments enter moderation before appearing publicly. Your email address is stored privately and is never shown publicly or in routine moderation queues.',
      });
    } catch (err) {
      setNotice({
        tone: 'error',
        title: 'Could not submit guest comment',
        message: getFriendlyErrorMessage(err, 'Please check your details and try again.'),
      });
    } finally {
      setSubmittingGuest(false);
    }
  };

  return (
    <section aria-labelledby="comments-heading" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-[#702B3A]" aria-hidden="true" />
          <h2 id="comments-heading" className="type-h4 text-[#242323]">
            Reader Discussion
          </h2>
          {!loading && !error && (
            <span className="text-[0.875rem] text-[#706C68] tabular-nums">({comments.length})</span>
          )}
        </div>
        <Link
          to="/community-guidelines"
          className="text-[0.8125rem] font-medium text-[#706C68] hover:text-[#702B3A] hover:underline"
        >
          Community guidelines
        </Link>
      </div>

      {notice && (
        <SemanticNotice tone={notice.tone} title={notice.title} description={notice.message} />
      )}

      {/* Comment Composer */}
      <div className="rounded-[10px] border border-[#DED8CE] bg-white p-5 sm:p-6 space-y-4">
        {isSignedIn && publicProfile ? (
          firebaseUser?.emailVerified ? (
            <form onSubmit={(e) => void handleMemberSubmit(e)} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[0.875rem] text-[#706C68]">
                  Commenting as{' '}
                  <span className="font-semibold text-[#242323]">@{publicProfile.username}</span>
                </p>
                <span className="text-[0.75rem] text-[#706C68]">Publishes immediately</span>
              </div>

              <FormField
                label="Add a comment"
                id="member-comment-body"
                required
                helperText={`${memberBody.length}/${COMMUNITY_LIMITS.commentMax} characters. Keep discussion respectful and constructive.`}
              >
                <Textarea
                  id="member-comment-body"
                  rows={3}
                  required
                  minLength={COMMUNITY_LIMITS.commentMin}
                  maxLength={COMMUNITY_LIMITS.commentMax}
                  value={memberBody}
                  onChange={(e) => setMemberBody(e.target.value)}
                  placeholder="Share your perspective on this story..."
                />
              </FormField>

              <div className="flex justify-end">
                <Button variant="primary" size="sm" type="submit" loading={submittingMember}>
                  Post comment
                </Button>
              </div>
            </form>
          ) : (
            <SemanticNotice
              tone="warning"
              title="Verify your email to comment"
              description="Please verify your email address before posting member comments."
            />
          )
        ) : (
          <form onSubmit={(e) => void handleGuestSubmit(e)} className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DED8CE] pb-3">
              <div>
                <h3 className="text-[0.9375rem] font-semibold text-[#242323]">Join as a guest</h3>
                <p className="text-[0.8125rem] text-[#706C68]">
                  Guest comments are reviewed by editors before appearing publicly.
                </p>
              </div>
              <Link
                to="/login"
                state={{ from: location }}
                className="text-[0.8125rem] font-semibold text-[#702B3A] hover:underline whitespace-nowrap"
              >
                Sign in to publish immediately
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Display name" id="guest-comment-name" required>
                <Input
                  id="guest-comment-name"
                  required
                  minLength={COMMUNITY_LIMITS.guestNameMin}
                  maxLength={COMMUNITY_LIMITS.guestNameMax}
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Your name or handle"
                />
              </FormField>

              <FormField
                label="Email address (private)"
                id="guest-comment-email"
                required
                helperText="Stored separately and never shown publicly."
              >
                <Input
                  id="guest-comment-email"
                  type="email"
                  required
                  maxLength={COMMUNITY_LIMITS.guestEmailMax}
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </FormField>
            </div>

            <FormField
              label="Comment"
              id="guest-comment-body"
              required
              helperText={`${guestBody.length}/${COMMUNITY_LIMITS.commentMax} characters`}
            >
              <Textarea
                id="guest-comment-body"
                rows={3}
                required
                minLength={COMMUNITY_LIMITS.commentMin}
                maxLength={COMMUNITY_LIMITS.commentMax}
                value={guestBody}
                onChange={(e) => setGuestBody(e.target.value)}
                placeholder="Share your thoughts with the SDU community..."
              />
            </FormField>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-[0.75rem] text-[#706C68]">
                <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Email kept private in an isolated admin-only record
              </span>
              <Button variant="primary" size="sm" type="submit" loading={submittingGuest}>
                Submit for review
              </Button>
            </div>
          </form>
        )}
      </div>

      {/* Visible Comments List */}
      {loading ? (
        <LoadingSkeleton variant="table" count={3} />
      ) : error ? (
        <ErrorState description={error} onRetry={() => void loadComments()} />
      ) : comments.length === 0 ? (
        <EmptyState
          title="No comments yet"
          description="Be the first reader to share a thoughtful response to this story."
        />
      ) : (
        <ul className="divide-y divide-[#DED8CE] rounded-[10px] border border-[#DED8CE] bg-white overflow-hidden">
          {comments.map((comment) => (
            <li key={comment.id} className="p-5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-[0.8125rem] text-[#706C68]">
                  {comment.authorType === 'member' ? (
                    <Link
                      to={`/people/${comment.authorUsernameSnapshot}`}
                      className="font-semibold text-[#242323] hover:text-[#702B3A] hover:underline"
                    >
                      @{comment.authorUsernameSnapshot}
                    </Link>
                  ) : (
                    <>
                      <span className="font-semibold text-[#242323]">
                        {comment.authorUsernameSnapshot}
                      </span>
                      <span className="text-[0.75rem] text-[#706C68] border border-[#DED8CE] bg-[#F7F4ED] rounded-[4px] px-1.5 py-0.5">
                        Guest
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <time className="tabular-nums">
                    {comment.createdAt ? COMMENT_DATE_FORMATTER.format(comment.createdAt) : 'Just now'}
                  </time>
                </div>

                <button
                  type="button"
                  onClick={() => setReportTarget(comment)}
                  aria-label={`Report comment by ${comment.authorType === 'member' ? '@' : ''}${comment.authorUsernameSnapshot}`}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-[4px] px-2 text-[0.75rem] font-medium text-[#706C68] hover:bg-[#F7F4ED] hover:text-[#B33A3A] cursor-pointer"
                >
                  <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Report</span>
                </button>
              </div>

              <p className="text-[0.9375rem] leading-[1.6] text-[#242323] whitespace-pre-wrap break-words">
                {comment.body}
              </p>
            </li>
          ))}
        </ul>
      )}

      {reportTarget && (
        <ReportDialog
          open={Boolean(reportTarget)}
          universityId={article.universityId}
          articleId={article.id}
          targetType="comment"
          targetId={reportTarget.id}
          targetLabel={`Comment by ${reportTarget.authorType === 'member' ? '@' : ''}${reportTarget.authorUsernameSnapshot}: "${reportTarget.body.slice(0, 120)}"`}
          reporterUid={isSignedIn ? firebaseUser?.uid : undefined}
          onClose={() => setReportTarget(null)}
        />
      )}
    </section>
  );
}
