import { ArrowLeft, CheckCircle2, KeyRound, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ChangePasswordPage() {
  const { user, changeAccountPassword } = useAuth();

  const providerIds = new Set(
    (user?.providerData || []).map((p) => p?.providerId).filter(Boolean)
  );
  const hasPasswordProvider = Boolean(user && providerIds.has('password'));

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (!currentPassword) {
      setPasswordError('Please enter your current password.');
      return;
    }
    if (!newPassword) {
      setPasswordError('Please enter a new password.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordError('New password must be different from your current password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setUpdatingPassword(true);
    try {
      await changeAccountPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSuccess('Your password has been updated.');
    } catch (err) {
      setPasswordError(err?.message || 'Unable to update your password.');
    } finally {
      setUpdatingPassword(false);
    }
  };

  return (
    <div className="space-y-6 max-w-xl">
      <header className="space-y-3 border-b border-border pb-5">
        <Link
          to="/app/profile"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Profile</span>
        </Link>

        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Change Password
          </h1>
          <p className="text-sm text-ink-muted">
            Verify your current password to set a new password for your email sign-in.
          </p>
        </div>
      </header>

      {!hasPasswordProvider ? (
        <section className="bg-surface border border-border rounded-[12px] p-6 space-y-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-ink-muted shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-ink">
                Password management unavailable
              </h2>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                Changing passwords is only available for accounts signed in with an email and password provider.
              </p>
            </div>
          </div>
          <Link
            to="/app/profile"
            className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-forest hover:bg-forest-hover text-on-forest text-xs font-semibold transition-colors"
          >
            <span>Return to Profile</span>
          </Link>
        </section>
      ) : (
        <section className="bg-surface border border-border rounded-[12px] p-5 sm:p-6 space-y-5">
          <div className="flex items-start gap-3">
            <KeyRound className="w-4 h-4 text-forest-ink shrink-0 mt-1" aria-hidden="true" />
            <div className="space-y-0.5 min-w-0">
              <p className="text-sm font-semibold text-ink break-words">
                {user.email}
              </p>
              <p className="text-xs text-ink-muted">
                Choose a strong password of at least 6 characters.
              </p>
            </div>
          </div>

          <form onSubmit={handleChangePassword} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="current-password"
                className="block text-sm font-medium text-ink"
              >
                Current password
              </label>
              <input
                id="current-password"
                type="password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  if (passwordError) setPasswordError('');
                  if (passwordSuccess) setPasswordSuccess('');
                }}
                placeholder="Enter current password"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="new-password"
                className="block text-sm font-medium text-ink"
              >
                New password
              </label>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (passwordError) setPasswordError('');
                  if (passwordSuccess) setPasswordSuccess('');
                }}
                placeholder="Minimum 6 characters"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="confirm-password"
                className="block text-sm font-medium text-ink"
              >
                Confirm new password
              </label>
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (passwordError) setPasswordError('');
                  if (passwordSuccess) setPasswordSuccess('');
                }}
                placeholder="Re-enter new password"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
              />
            </div>

            {passwordError && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-coral-soft border border-coral/30 text-xs text-coral font-medium flex items-start gap-2"
              >
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{passwordError}</span>
              </div>
            )}

            {passwordSuccess && (
              <div
                role="status"
                className="p-3.5 rounded-lg bg-sage border border-border-sage text-xs text-ink font-medium flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-forest-ink shrink-0" aria-hidden="true" />
                <span>{passwordSuccess}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
              <Link
                to="/app/profile"
                className="inline-flex items-center justify-center min-h-[42px] px-4 py-2 rounded-lg border border-border bg-surface hover:bg-surface-subtle text-sm font-semibold text-ink transition-colors"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={updatingPassword}
                className="min-h-[42px] px-5 py-2 rounded-lg bg-forest hover:bg-forest-hover text-on-forest text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                {updatingPassword ? 'Updating Password...' : 'Update Password'}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
