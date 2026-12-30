import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  ACCOUNT_TYPE_OPTIONS,
  INITIAL_UNIVERSITY,
} from '@/src/app/config/constants';
import { useAuth } from '@/src/app/providers/AuthProvider';
import { useTaxonomy } from '@/src/app/providers/TaxonomyProvider';
import { Button } from '@/src/components/ui/Button';
import { FormField, Input, Select } from '@/src/components/ui/FormField';
import { SemanticNotice } from '@/src/components/ui/StatusLabel';
import { getFriendlyErrorMessage } from '@/src/services/firebase/errors';
import { validateUsernameFormat } from '@/src/services/repositories/userRepository';

function GoogleButton({
  label,
  loading,
  onClick,
}: {
  label: string;
  loading: boolean;
  onClick: () => void;
}) {
  return (
    <Button variant="secondary" fullWidth loading={loading} onClick={onClick}>
      {label}
    </Button>
  );
}

export function LoginPage() {
  const { isSignedIn, needsOnboarding, signInWithGoogle, signInWithEmail } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/account';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [authError, setAuthError] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);

  if (isSignedIn) {
    return <Navigate to={needsOnboarding ? '/onboarding' : fromPath} replace />;
  }

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
      navigate(fromPath, { replace: true });
    } catch (error) {
      setAuthError(getFriendlyErrorMessage(error, 'Could not complete Google sign-in.'));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleEmailSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setAuthError('');
    const nextErrors: { email?: string; password?: string } = {};
    if (!email.trim() || !email.includes('@')) {
      nextErrors.email = 'Enter a valid account email address.';
    }
    if (!password) {
      nextErrors.password = 'Enter your password.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setEmailLoading(true);
    try {
      await signInWithEmail(email, password);
      navigate(fromPath, { replace: true });
    } catch (error) {
      setAuthError(
        getFriendlyErrorMessage(
          error,
          'Invalid email or password. Please check your credentials and try again.',
        ),
      );
    } finally {
      setEmailLoading(false);
    }
  };

  return (
    <div className="editorial-container py-10 sm:py-16">
      <div className="mx-auto max-w-md rounded-[10px] border border-[#DED8CE] bg-white p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <h1 className="type-h2 text-[#242323]">Sign in</h1>
          <p className="text-[0.9375rem] text-[#706C68]">
            Sign in to manage your profile, save stories, and participate in campus publishing.
          </p>
        </div>

        {authError && (
          <SemanticNotice tone="error" title="Sign-in unsuccessful" description={authError} />
        )}

        <div className="space-y-3">
          <GoogleButton
            label="Continue with Google"
            loading={googleLoading}
            onClick={() => void handleGoogleSignIn()}
          />
        </div>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[#DED8CE]" />
          <span className="mx-3 shrink text-[0.75rem] text-[#706C68]">or sign in with email</span>
          <div className="flex-grow border-t border-[#DED8CE]" />
        </div>

        <form onSubmit={handleEmailSubmit} noValidate className="space-y-4">
          <FormField id="login-email" label="Email address" required error={errors.email}>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              hasError={Boolean(errors.email)}
              placeholder="name@example.com"
            />
          </FormField>

          <FormField id="login-password" label="Password" required error={errors.password}>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              hasError={Boolean(errors.password)}
            />
          </FormField>

          <div className="flex justify-end">
            <Link
              to="/forgot-password"
              className="text-[0.875rem] font-medium text-[#702B3A] hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <Button type="submit" variant="primary" fullWidth loading={emailLoading}>
            Sign in with email
          </Button>
        </form>

        <p className="border-t border-[#DED8CE] pt-5 text-center text-[0.875rem] text-[#706C68]">
          New to Student Voice Media?{' '}
          <Link to="/register" className="font-semibold text-[#702B3A] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { isSignedIn, needsOnboarding, signInWithGoogle, registerWithEmail } = useAuth();
  const { campuses } = useTaxonomy();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accountType, setAccountType] = useState('sdu_student');
  const [campusId, setCampusId] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [authError, setAuthError] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (isSignedIn) {
    return <Navigate to={needsOnboarding ? '/onboarding' : '/account'} replace />;
  }

  const handleGoogleRegister = async () => {
    setAuthError('');
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
      navigate('/onboarding', { replace: true });
    } catch (error) {
      setAuthError(getFriendlyErrorMessage(error, 'Could not continue with Google.'));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setAuthError('');
    const nextErrors: Record<string, string> = {};

    const usernameError = validateUsernameFormat(username);
    if (usernameError) nextErrors.username = usernameError;
    if (!email.trim() || !email.includes('@')) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters long.';
    }
    if (!acceptedTerms) {
      nextErrors.terms = 'You must accept the Terms of Use and Privacy Policy to continue.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await registerWithEmail(email, password);
      navigate('/onboarding', { replace: true });
    } catch (error) {
      setAuthError(
        getFriendlyErrorMessage(error, 'Could not create your account. Your inputs were preserved.'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="editorial-container py-10 sm:py-16">
      <div className="mx-auto max-w-lg rounded-[10px] border border-[#DED8CE] bg-white p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <h1 className="type-h2 text-[#242323]">Create an account</h1>
          <p className="text-[0.9375rem] text-[#706C68]">
            Registration is open to everyone. After authenticating, you will reserve your unique
            public username and optional campus affiliation.
          </p>
        </div>

        {authError && (
          <SemanticNotice tone="error" title="Registration could not complete" description={authError} />
        )}

        <div className="space-y-2">
          <GoogleButton
            label="Continue with Google (recommended)"
            loading={googleLoading}
            onClick={() => void handleGoogleRegister()}
          />
          <p className="text-[0.8125rem] text-[#706C68] text-center">
            Verified instantly — you will pick your unique SVM username on the next step.
          </p>
        </div>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[#DED8CE]" />
          <span className="mx-3 shrink text-[0.75rem] text-[#706C68]">or register with email</span>
          <div className="flex-grow border-t border-[#DED8CE]" />
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <FormField
            id="reg-username"
            label="Preferred public username"
            required
            helperText="Displayed on your public profile. Legal names are not required."
            error={errors.username}
          >
            <Input
              id="reg-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              hasError={Boolean(errors.username)}
              placeholder="e.g. ozorowriter"
            />
          </FormField>

          <FormField
            id="reg-email"
            label="Email address"
            required
            helperText="Kept strictly private for account security and email verification."
            error={errors.email}
          >
            <Input
              id="reg-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              hasError={Boolean(errors.email)}
              placeholder="name@example.com"
            />
          </FormField>

          <FormField
            id="reg-password"
            label="Password"
            required
            helperText="At least 8 characters."
            error={errors.password}
          >
            <Input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              hasError={Boolean(errors.password)}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField id="reg-account-type" label="Account type" required>
              <Select
                id="reg-account-type"
                value={accountType}
                onChange={(e) => setAccountType(e.target.value)}
              >
                {ACCOUNT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              id="reg-campus"
              label={`${INITIAL_UNIVERSITY.shortName} campus`}
              optional
              helperText="Self-declared; you may skip this."
            >
              <Select
                id="reg-campus"
                value={campusId}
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

          <Button type="submit" variant="primary" fullWidth loading={submitting}>
            Create account with email
          </Button>
        </form>

        <p className="border-t border-[#DED8CE] pt-5 text-center text-[0.875rem] text-[#706C68]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#702B3A] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await sendPasswordReset(email);
    } catch {
      // Intentionally swallow user-not-found to avoid revealing account existence
    } finally {
      setLoading(false);
      setSubmitted(true);
    }
  };

  return (
    <div className="editorial-container py-10 sm:py-16">
      <div className="mx-auto max-w-md rounded-[10px] border border-[#DED8CE] bg-white p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <h1 className="type-h2 text-[#242323]">Reset your password</h1>
          <p className="text-[0.9375rem] text-[#706C68]">
            Enter your account email address to request a password reset link.
          </p>
        </div>

        {submitted ? (
          <SemanticNotice
            tone="info"
            title="Check your inbox"
            description="If an account using email/password authentication exists for that address, a recovery link has been sent."
          />
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <FormField id="reset-email" label="Email address" required error={error}>
              <Input
                id="reset-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                hasError={Boolean(error)}
                placeholder="name@example.com"
              />
            </FormField>
            <Button type="submit" variant="primary" fullWidth loading={loading}>
              Send recovery link
            </Button>
          </form>
        )}

        <p className="border-t border-[#DED8CE] pt-5 text-center text-[0.875rem] text-[#706C68]">
          <Link to="/login" className="font-semibold text-[#702B3A] hover:underline">
            Return to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
