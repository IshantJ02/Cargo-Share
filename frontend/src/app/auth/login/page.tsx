'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
      const user = JSON.parse(localStorage.getItem('cargoshare_user') || '{}');
      if (user.role === 'admin') router.push('/dashboard/admin');
      else if (user.role === 'lsp') router.push('/dashboard/lsp');
      else router.push('/dashboard/trader');
    } catch (err: any) {
      toast.error(err.response?.data?.error?.message || 'Login failed');
    }
    setLoading(false);
  };

  const quickLogin = (email: string, pass: string) => {
    setEmail(email);
    setPassword(pass);
  };

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--navy-dark)' }}>
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-center p-16 relative" style={{ background: 'var(--navy)' }}>
        <div className="absolute inset-0 opacity-5" style={{
          backgroundImage: 'linear-gradient(rgba(255,107,0,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,107,0,0.5) 1px, transparent 1px)',
          backgroundSize: '40px 40px'
        }} />
        <div className="relative z-10">
          <Link href="/" className="flex items-center gap-3 mb-12">
            <div className="w-8 h-8 flex items-center justify-center" style={{ background: 'var(--orange)' }}>📦</div>
            <span className="text-xl font-bold">CARGO<span style={{ color: 'var(--orange)' }}>SHARE</span></span>
          </Link>
          <h2 className="text-4xl font-black mb-4">MOVE CARGO<br /><span style={{ color: 'var(--orange)' }}>NOT EMPTY SPACE</span></h2>
          <p style={{ color: 'var(--text-secondary)' }}>Join the marketplace that connects exporters with available container space.</p>
        </div>
      </div>

      {/* Right panel - login form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <h1 className="text-3xl font-black mb-2">LOG IN</h1>
          <p className="mb-8" style={{ color: 'var(--text-secondary)' }}>Enter your credentials to continue</p>

          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Email</label>
              <input type="email" className="input-field" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" required />
            </div>
            <div className="mb-6">
              <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Password</label>
              <input type="password" className="input-field" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
            </div>
            <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
              {loading ? 'SIGNING IN...' : 'SIGN IN'}
            </button>
          </form>

          <p className="text-center mt-6 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Don&apos;t have an account?{' '}
            <Link href="/auth/register" style={{ color: 'var(--orange)' }} className="font-medium">Register</Link>
          </p>

          {/* Quick login buttons for demo */}
          <div className="mt-8 p-4" style={{ background: 'var(--navy-light)', border: '1px solid var(--border)' }}>
            <p className="text-xs mono mb-3" style={{ color: 'var(--text-muted)' }}>DEMO ACCOUNTS</p>
            <div className="grid grid-cols-3 gap-2">
              <button onClick={() => quickLogin('trader1@cargoshare.com', 'trader123')} className="btn-secondary text-xs py-2">Trader</button>
              <button onClick={() => quickLogin('lsp1@cargoshare.com', 'lsp123')} className="btn-secondary text-xs py-2">LSP</button>
              <button onClick={() => quickLogin('admin@cargoshare.com', 'admin123')} className="btn-secondary text-xs py-2">Admin</button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
