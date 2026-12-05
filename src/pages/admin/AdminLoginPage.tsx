import { useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { WEDDING_CONFIG } from '../../config/weddingConfig';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { SupabaseConfigBanner } from '../../components/admin/SupabaseConfigBanner';

export function AdminLoginPage() {
  const { isConfigured, isLoading, session, isAdmin, authError, signIn } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const redirectTarget =
    (location.state as { from?: string } | null)?.from || '/admin/dashboard';

  if (isConfigured && !isLoading && session && isAdmin) {
    return <Navigate to={redirectTarget} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage('Please enter both your admin email address and password.');
      return;
    }

    setSubmitting(true);
    const result = await signIn(trimmedEmail, password);
    setSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.error || 'Unable to sign in. Please check your credentials.');
      return;
    }

    navigate(redirectTarget, { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F9F6ED] text-[#40382F] flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <p className="font-ornament text-[11px] tracking-[0.26em] uppercase text-[#98752F]">
            Wedding Management Portal
          </p>
          <h1 className="mt-1.5 font-serif text-3xl sm:text-4xl font-semibold text-[#123D2B]">
            {WEDDING_CONFIG.coupleNames}
          </h1>
          <p className="mt-1 text-sm text-[#705C43]">
            Sign in with your authorised administrator account.
          </p>
        </div>

        {!isConfigured ? (
          <SupabaseConfigBanner />
        ) : (
          <div className="rounded-xl bg-[#FFFDF9] border border-[#C5A45D]/45 shadow-[0_14px_32px_-12px_rgba(18,61,43,0.16)] p-6 sm:p-8">
            <div className="flex items-center gap-2.5 pb-4 mb-5 border-b border-[#E8DEC7]">
              <div className="w-9 h-9 rounded-full bg-[#123D2B] text-[#E6CE8C] flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#123D2B]">Admin Sign In</h2>
                <p className="text-xs text-[#705C43]">Protected guest &amp; RSVP console</p>
              </div>
            </div>

            {(errorMessage || authError) && (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-[#B9382C]/35 bg-[#FDF3F2] px-3.5 py-2.5 text-xs sm:text-sm text-[#8B241A]"
              >
                {errorMessage || authError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#123D2B] mb-1.5"
                >
                  Admin Email
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-[#705C43] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@example.com"
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-lg border border-[#D4C5A3] bg-white text-sm text-[#2D261F] placeholder:text-[#A3937D] focus:outline-none focus:ring-2 focus:ring-[#123D2B]/30 focus:border-[#123D2B]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#123D2B] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-[#705C43] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full min-h-[44px] pl-10 pr-11 py-2 rounded-lg border border-[#D4C5A3] bg-white text-sm text-[#2D261F] placeholder:text-[#A3937D] focus:outline-none focus:ring-2 focus:ring-[#123D2B]/30 focus:border-[#123D2B]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] rounded-md text-[#705C43] hover:text-[#123D2B] flex items-center justify-center cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || isLoading}
                className="w-full min-h-[46px] mt-2 rounded-lg bg-[#123D2B] hover:bg-[#194F38] disabled:opacity-60 text-[#FFF9EF] border border-[#C5A45D]/60 text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <span>Sign In to Dashboard</span>
                )}
              </button>
            </form>
          </div>
        )}

        <div className="text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#123D2B] hover:text-[#98752F]"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Wedding Invitation</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
