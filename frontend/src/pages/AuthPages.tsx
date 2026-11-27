import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, getErrorMessage } from '../services/api';

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/account';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      showToast('Welcome back to HD Men’s Collections.');
      navigate(redirect);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="border border-neutral-200 p-8 bg-white space-y-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-neutral-500">Customer Portal</p>
          <h1 className="text-3xl font-semibold mt-1">Sign In</h1>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium uppercase tracking-wider block mb-1.5">Email</label>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.in"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium uppercase tracking-wider">Password</label>
              <Link to="/forgot-password" className="text-xs text-neutral-500 hover:text-black underline">
                Forgot password?
              </Link>
            </div>
            <Input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Signing In...' : 'Sign In'}
          </Button>
        </form>

        <div className="bg-[#FAFAFA] border border-neutral-200 p-3.5 text-xs text-neutral-600 space-y-1">
          <p className="font-semibold text-[#0A0A0A]">Sample Seeded Customer Login:</p>
          <p>Email: <code className="text-black">aarav.sharma.0001@example.in</code></p>
          <p>Password: <code className="text-black">Customer@123</code></p>
          <button
            type="button"
            onClick={() => {
              setEmail('aarav.sharma.0001@example.in');
              setPassword('Customer@123');
            }}
            className="underline text-[#0A0A0A] font-medium pt-1"
          >
            Fill Demo Customer Credentials
          </button>
        </div>

        <p className="text-xs text-center text-neutral-600">
          New to HD Men&apos;s Collections?{' '}
          <Link to="/register" className="font-semibold text-black underline">
            Create an Account
          </Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register({ fullName, email, phone, password });
      showToast('Account created successfully!');
      navigate('/account');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="border border-neutral-200 p-8 bg-white space-y-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-neutral-500">Join HD Men&apos;s</p>
          <h1 className="text-3xl font-semibold mt-1">Create Account</h1>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium uppercase tracking-wider block mb-1.5">Full Name</label>
            <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Aarav Sharma" />
          </div>
          <div>
            <label className="text-xs font-medium uppercase tracking-wider block mb-1.5">Email Address</label>
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <div>
            <label className="text-xs font-medium uppercase tracking-wider block mb-1.5">Phone Number</label>
            <Input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+919876543210" />
          </div>
          <div>
            <label className="text-xs font-medium uppercase tracking-wider block mb-1.5">Password (min 8 chars)</label>
            <Input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </div>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Creating Account...' : 'Create Account'}
          </Button>
        </form>

        <p className="text-xs text-center text-neutral-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-black underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState<{ message: string; resetToken?: string | null } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setResult(res.data.data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="border border-neutral-200 p-8 bg-white space-y-6">
        <h1 className="text-3xl font-semibold">Reset Password</h1>
        <p className="text-xs text-neutral-600">
          Enter your registered email address to generate a secure password reset token.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Generating...' : 'Send Reset Link'}
          </Button>
        </form>

        {result && (
          <div className="p-4 bg-[#FAFAFA] border border-neutral-200 text-xs space-y-2">
            <p className="text-emerald-700 font-medium">{result.message}</p>
            {result.resetToken && (
              <div className="space-y-2">
                <p className="break-all text-neutral-600">
                  Reset Token: <code className="text-black">{result.resetToken}</code>
                </p>
                <Link
                  to={`/reset-password?token=${result.resetToken}`}
                  className="inline-block underline font-semibold text-black"
                >
                  Continue to Reset Password →
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, newPassword });
      showToast('Password reset successful. Please sign in.');
      navigate('/login');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="border border-neutral-200 p-8 bg-white space-y-6">
        <h1 className="text-3xl font-semibold">Set New Password</h1>
        {error && <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input required value={token} onChange={(e) => setToken(e.target.value)} placeholder="Reset Token" />
          <Input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New Password (min 8 chars)"
          />
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Updating...' : 'Update Password'}
          </Button>
        </form>
      </div>
    </div>
  );
}
