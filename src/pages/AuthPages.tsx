import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, User, AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { platformService, isUsingLiveFirebase } from '@/services/platformService';
import { authLoginSchema, authSignUpSchema } from '@/schemas/validation';
import { useAuth } from '@/context/AuthContext';
import { SUPPORTED_LANGUAGES, type SupportedLanguageCode } from '@/config/i18n';

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/dashboard';
  const { refreshUser } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const check = authLoginSchema.safeParse({ email, password });
    if (!check.success) {
      setError(check.error.issues[0]?.message || 'Check your credentials.');
      return;
    }
    setLoading(true);
    try {
      await platformService.signIn(email, password);
      await refreshUser();
      navigate(redirect);
    } catch (err: any) {
      setError(err?.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    try {
      await platformService.signInWithGoogle();
      await refreshUser();
      navigate(redirect);
    } catch (err: any) {
      setError(err?.message || 'Google sign-in unavailable.');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs space-y-6">
        <div className="text-center space-y-1">
          <h1 className="font-display text-3xl font-bold text-stone-900">Welcome Back</h1>
          <p className="text-xs text-stone-500">Sign in to manage and publish your invitations</p>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="space-y-1">
            <label className="font-semibold text-stone-700">Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between">
              <label className="font-semibold text-stone-700">Password</label>
              <Link to="/forgot-password" className="text-rose-900 hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-rose-900 hover:bg-rose-800 text-white font-semibold text-sm cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {isUsingLiveFirebase() && (
          <button
            type="button"
            onClick={handleGoogle}
            className="w-full py-2.5 rounded-xl border border-stone-300 hover:bg-stone-50 text-xs font-semibold cursor-pointer"
          >
            Continue with Google
          </button>
        )}

        <p className="text-center text-xs text-stone-500">
          New to InviteStudio?{' '}
          <Link to="/signup" className="font-semibold text-rose-900 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export function SignUpPage() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = authSignUpSchema.safeParse({
      fullName,
      email,
      password,
      confirmPassword,
      acceptedPrivacy,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Invalid registration fields.');
      return;
    }

    setLoading(true);
    try {
      await platformService.signUp(fullName, email, password);
      await refreshUser();
      navigate('/verify-email');
    } catch (err: any) {
      setError(err?.message || 'Could not register account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs space-y-6">
        <div className="text-center space-y-1">
          <h1 className="font-display text-3xl font-bold text-stone-900">Create Your Account</h1>
          <p className="text-xs text-stone-500">Start creating digital invitations in minutes</p>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="space-y-1">
            <label className="font-semibold text-stone-700">Full Name</label>
            <div className="relative">
              <User className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-stone-700">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-stone-700">Password (min 8 chars, 1 uppercase, 1 number)</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-stone-700">Confirm Password</label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
            />
          </div>

          <label className="flex items-start gap-2 cursor-pointer text-stone-600">
            <input
              type="checkbox"
              checked={acceptedPrivacy}
              onChange={(e) => setAcceptedPrivacy(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              I agree to the{' '}
              <Link to="/terms" className="underline text-stone-900">Terms</Link>,{' '}
              <Link to="/privacy-policy" className="underline text-stone-900">Privacy Policy</Link>, and automatic event photo expiration policy.
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-rose-900 hover:bg-rose-800 text-white font-semibold text-sm cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-xs text-stone-500">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-rose-900 hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await platformService.sendPasswordReset(email);
    setSent(true);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs space-y-5">
        <h1 className="font-display text-3xl font-bold text-stone-900">Reset Password</h1>
        {sent ? (
          <div className="space-y-3 text-xs text-stone-600">
            <CheckCircle2 className="w-8 h-8 text-emerald-700" />
            <p>
              If an account exists for <strong>{email}</strong>, password reset instructions have been issued.
            </p>
            <Link to="/login" className="inline-block font-semibold text-rose-900 underline">
              Return to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <p className="text-stone-600">Enter your account email to receive a password reset link.</p>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
            />
            <button type="submit" className="w-full py-3 rounded-xl bg-rose-900 text-white font-semibold text-sm cursor-pointer">
              Send Reset Instructions
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function VerifyEmailPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const handleVerify = async () => {
    if (!user) return;
    await platformService.verifyLocalEmail(user.uid);
    await refreshUser();
    navigate('/dashboard');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center space-y-4">
        <ShieldCheck className="w-10 h-10 text-rose-900 mx-auto" />
        <h1 className="font-display text-3xl font-bold text-stone-900">Email Verification</h1>
        <p className="text-xs text-stone-600 leading-relaxed">
          {user?.emailVerified
            ? `Your email (${user.email}) is verified.`
            : isUsingLiveFirebase()
            ? `A verification link has been sent to ${user?.email || 'your email'}. Please confirm it before continuing.`
            : `Local Sandbox verification ready for ${user?.email || 'your account'}. Click below to confirm ownership.`}
        </p>
        {user && !user.emailVerified && (
          <button
            type="button"
            onClick={handleVerify}
            className="w-full py-3 rounded-xl bg-rose-900 text-white text-xs font-semibold cursor-pointer"
          >
            {isUsingLiveFirebase() ? 'Resend Verification Email' : 'Verify Email Now (Sandbox)'}
          </button>
        )}
        <Link to="/dashboard" className="block text-xs font-semibold text-stone-700 underline pt-2">
          Continue to Dashboard
        </Link>
      </div>
    </div>
  );
}

export function AccountManagementPage() {
  const { user, refreshUser } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [preferredLanguage, setPreferredLanguage] = useState<SupportedLanguageCode>(
    user?.preferredLanguage || 'en'
  );
  const [country, setCountry] = useState(user?.country || 'India');
  const [savedMsg, setSavedMsg] = useState('');

  if (!user) {
    return (
      <div className="max-w-md mx-auto p-12 text-center space-y-3">
        <p className="text-sm text-stone-600">Sign in to manage your account.</p>
        <Link to="/login" className="inline-block px-5 py-2.5 rounded-full bg-rose-900 text-white text-xs font-semibold">
          Sign In
        </Link>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await platformService.updateProfile(user.uid, { fullName, preferredLanguage, country });
    await refreshUser();
    setSavedMsg('Profile preferences updated.');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-6">
      <h1 className="font-display text-3xl font-bold text-stone-900">Account Management</h1>
      <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4 text-xs">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <div>
            <p className="font-bold text-sm text-stone-900">{user.email}</p>
            <p className="text-stone-500">
              Role: <strong className="uppercase">{user.role}</strong> • Verified: {user.emailVerified ? 'Yes' : 'Pending'}
            </p>
          </div>
          {!user.emailVerified && (
            <Link to="/verify-email" className="text-rose-900 font-semibold underline">
              Verify Email
            </Link>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1">
            <label className="font-semibold text-stone-700">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-stone-700">Preferred Language</label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as SupportedLanguageCode)}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-white text-sm"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.nativeLabel} ({l.label})</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-stone-700">Country</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>
          {savedMsg && <p className="text-emerald-700 font-semibold">{savedMsg}</p>}
          <button type="submit" className="px-6 py-2.5 rounded-full bg-rose-900 text-white font-semibold cursor-pointer">
            Save Changes
          </button>
        </form>

        <div className="pt-4 border-t border-stone-100 flex items-center justify-between">
          <Link to="/dashboard/payments" className="font-semibold text-stone-700 hover:underline">
            View Payment History →
          </Link>
          <Link to="/dashboard/delete-account" className="font-semibold text-rose-700 hover:underline">
            Delete Account & All Photos
          </Link>
        </div>
      </div>
    </div>
  );
}
