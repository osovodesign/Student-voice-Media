import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import { ACCOUNT_TYPE_OPTIONS, INITIAL_UNIVERSITY } from '@/src/app/config/constants';
import { useAuth } from '@/src/app/providers/AuthProvider';
import { useTaxonomy } from '@/src/app/providers/TaxonomyProvider';
import { Button } from '@/src/components/ui/Button';
import { FormField, Input, Select, Textarea } from '@/src/components/ui/FormField';
import { SemanticNotice } from '@/src/components/ui/StatusLabel';
import { getFriendlyErrorMessage } from '@/src/services/firebase/errors';
import {
  completeUserOnboarding,
  isUsernameAvailable,
  validateUsernameFormat,
} from '@/src/services/repositories/userRepository';
import type { AccountType } from '@/src/types/domain';

export function OnboardingPage() {
  const {
    authReady,
    profileLoading,
    firebaseUser,
    publicProfile,
    isEmailVerified,
    resendVerificationEmail,
    refreshUserRecords,
    signOutUser,
  } = useAuth();
  const { campuses, isSeededInFirestore } = useTaxonomy();
  const navigate = useNavigate();
  const location = useLocation();

  const fromPath =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/account';

  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState(firebaseUser?.displayName ?? '');
  const [accountType, setAccountType] = useState<AccountType>('sdu_student');
  const [campusId, setCampusId] = useState('');
  const [bio, setBio] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [checkingUsername, setCheckingUsername] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'available' | 'taken'>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');

  if (!authReady || profileLoading) {
    return null;
  }

  if (!firebaseUser) {
    return <Navigate to="/login" replace />;
  }

  if (publicProfile) {
    return <Navigate to={fromPath} replace />;
  }

  const handleCheckUsername = async () => {
    const formatError = validateUsernameFormat(username);
    if (formatError) {
      setErrors((prev) => ({ ...prev, username: formatError }));
      setUsernameStatus('idle');
      return;
    }

    setErrors((prev) => ({ ...prev, username: '' }));
    setCheckingUsername(true);
    try {
      const available = await isUsernameAvailable(username);
      setUsernameStatus(available ? 'available' : 'taken');
      if (!available) {
        setErrors((prev) => ({
          ...prev,
          username: 'That username is already taken. Choose another.',
        }));
      }
    } catch (error) {
      setServerError(getFriendlyErrorMessage(error, 'Could not check username availability.'));
    } finally {
      setCheckingUsername(false);
    }
  };

  const handleResendVerification = async () => {
    setResending(true);
    setResendMessage('');
    try {
      await resendVerificationEmail();
      setResendMessage(
        'Verification email sent. Open the link in your inbox, then select "I have verified my email".',
      );
    } catch (error) {
      setServerError(getFriendlyErrorMessage(error, 'Could not send verification email.'));
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setServerError('');

    const nextErrors: Record<string, string> = {};
    const formatError = validateUsernameFormat(username);
    if (formatError) nextErrors.username = formatError;
    if (!acceptedTerms) {
      nextErrors.terms = 'Accept the Terms of Use and Privacy Policy to complete registration.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    if (!isEmailVerified) {
      setServerError(
        'Verify your email address first so your account can be secured before saving your profile.',
      );
      return;
    }

    setSubmitting(true);
    try {
      await completeUserOnboarding({
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        emailVerified: firebaseUser.emailVerified,
        username,
        displayName,
        bio,
        accountType,
        universityId: isSeededInFirestore && campusId ? INITIAL_UNIVERSITY.id : undefined,
        campusId: isSeededInFirestore && campusId ? campusId : undefined,
      });

      await refreshUserRecords();
      navigate(fromPath, { replace: true });
    } catch (error) {
      setServerError(
        getFriendlyErrorMessage(
          error,
          'Could not finish setting up your profile. Your inputs were preserved—please retry.',
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="editorial-container py-10 sm:py-14">
      <div className="mx-auto max-w-lg rounded-[10px] border border-[#DED8CE] bg-white p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <p className="text-[0.8125rem] font-semibold text-[#702B3A]">Complete Your SVM Account</p>
          <h1 className="type-h2 text-[#242323]">Choose your public username</h1>
          <p className="text-[0.9375rem] text-[#706C68] leading-relaxed">
            Your public identity on Student Voice Media uses a unique username. Your email address
            remains strictly private.
          </p>
        </div>

        {!isEmailVerified && (
          <div className="space-y-3">
            <SemanticNotice
              tone="warning"
              title="Email verification required for account security"
              description={`Check ${firebaseUser.email} and confirm your email address. Email verification secures your account and is separate from student verification.`}
            />
            {resendMessage && (
              <SemanticNotice tone="info" title="Verification email sent" description={resendMessage} />
            )}
            <div className="flex flex-wrap gap-2.5">
              <Button variant="primary" size="sm" onClick={() => void refreshUserRecords()}>
                <span className="inline-flex items-center gap-1.5">
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  I have verified my email
                </span>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                loading={resending}
                onClick={() => void handleResendVerification()}
              >
                Resend email
              </Button>
            </div>
          </div>
        )}

        {serverError && (
          <SemanticNotice tone="error" title="Could not complete profile" description={serverError} />
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <FormField
            id="onboard-username"
            label="Public username"
            required
            helperText="3–24 letters, numbers, or underscores. Claimed transactionally."
            error={errors.username}
          >
            <div className="flex items-stretch gap-2">
              <Input
                id="onboard-username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setUsernameStatus('idle');
                }}
                hasError={Boolean(errors.username)}
                placeholder="e.g. ozorowriter"
              />
              <Button
                variant="secondary"
                size="sm"
                loading={checkingUsername}
                onClick={() => void handleCheckUsername()}
              >
                Check
              </Button>
            </div>
            {usernameStatus === 'available' && !errors.username && (
              <p className="mt-1.5 flex items-center gap-1.5 text-[0.8125rem] text-[#28734D]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>@{username.trim()} is available</span>
              </p>
            )}
          </FormField>

          <FormField
            id="onboard-display-name"
            label="Public display name"
            optional
            helperText="Legal names are not required."
          >
            <Input
              id="onboard-display-name"
              value={displayName}
              maxLength={60}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Optional display name"
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField id="onboard-account-type" label="Account type" required>
              <Select
                id="onboard-account-type"
                value={accountType}
                onChange={(e) => setAccountType(e.target.value as AccountType)}
              >
                {ACCOUNT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              id="onboard-campus"
              label={`${INITIAL_UNIVERSITY.shortName} campus`}
              optional
              helperText={
                isSeededInFirestore
                  ? 'Self-declared; you may skip this.'
                  : 'You can select a campus in Profile once SDU records are seeded.'
              }
            >
              <Select
                id="onboard-campus"
                value={campusId}
                disabled={!isSeededInFirestore}
                onChange={(e) => setCampusId(e.target.value)}
              >
                <option value="">Prefer not to select</option>
                {campuses.map((campus) => (
                  <option key={campus.id} value={campus.id}>
                    {campus.name}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <FormField id="onboard-bio" label="Short bio" optional helperText="Up to 300 characters.">
            <Textarea
              id="onboard-bio"
              rows={3}
              maxLength={300}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Share a brief note about your interests or campus life"
            />
          </FormField>

          <div className="space-y-1.5 pt-1">
            <label className="flex items-start gap-2.5 text-[0.875rem] text-[#242323] cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-[#DED8CE] accent-[#702B3A]"
              />
              <span>
                I accept the{' '}
                <Link to="/terms" className="font-medium text-[#702B3A] hover:underline">
                  Terms of Use
                </Link>{' '}
                and{' '}
                <Link to="/privacy" className="font-medium text-[#702B3A] hover:underline">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
            {errors.terms && (
              <p role="alert" className="text-[0.8125rem] text-[#B33A3A]">
                {errors.terms}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Button variant="tertiary" size="sm" onClick={() => void signOutUser()}>
              Sign out
            </Button>
            <Button type="submit" variant="primary" loading={submitting} disabled={!isEmailVerified}>
              Save profile &amp; continue
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
