import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from '../../components/Logo';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../services/api';

export function AdminLoginPage() {
  const { loginAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await loginAdmin(email, password);
      showToast('Signed in to HD Admin Console.');
      navigate('/admin');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center px-4">
      <div className="mb-8">
        <Logo inverted />
      </div>
      <div className="w-full max-w-md bg-white p-8 space-y-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-neutral-500">
            Secure Operations Portal
          </p>
          <h1 className="text-3xl font-semibold mt-1">Admin Sign In</h1>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs uppercase tracking-wider font-medium block mb-1.5">
              Admin Email
            </label>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@hdmenscollections.com"
            />
          </div>
          <div>
            <label className="text-xs uppercase tracking-wider font-medium block mb-1.5">
              Password
            </label>
            <Input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Authenticating...' : 'Enter Admin Console'}
          </Button>
        </form>

        <div className="bg-[#FAFAFA] border border-neutral-200 p-3.5 text-xs text-neutral-600 space-y-1">
          <p className="font-semibold text-[#0A0A0A]">Default Seeded Admin:</p>
          <p>Email: <code className="text-black">admin@hdmenscollections.com</code></p>
          <p>Password: <code className="text-black">Admin@HD2026!</code></p>
          <button
            type="button"
            onClick={() => {
              setEmail('admin@hdmenscollections.com');
              setPassword('Admin@HD2026!');
            }}
            className="underline font-medium text-black pt-1"
          >
            Fill Admin Credentials
          </button>
        </div>

        <div className="text-center">
          <Link to="/" className="text-xs text-neutral-500 hover:text-black underline">
            ← Return to Customer Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
