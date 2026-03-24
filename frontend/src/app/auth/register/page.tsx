'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import toast from 'react-hot-toast';
import { Suspense } from 'react';

function RegisterForm() {
  const searchParams = useSearchParams();
  const defaultRole = searchParams.get('role') === 'lsp' ? 'lsp' : 'trader';
  
  const [step, setStep] = useState(1);
  const [role, setRole] = useState<'trader' | 'lsp'>(defaultRole as 'trader' | 'lsp');
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', phone: '',
    companyName: '', registrationNumber: '', address: '', website: '', description: '',
    transportModes: [] as string[],
    totalVehicles: '', totalContainers: '', operatingRegions: ''
  });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const router = useRouter();

  const update = (key: string, val: string) => setFormData(prev => ({ ...prev, [key]: val }));

  const toggleTransport = (mode: string) => {
    setFormData(prev => ({
      ...prev,
      transportModes: prev.transportModes.includes(mode)
        ? prev.transportModes.filter(m => m !== mode)
        : [...prev.transportModes, mode]
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload: any = {
        name: formData.name, email: formData.email, password: formData.password, role, phone: formData.phone
      };
      if (role === 'lsp') {
        payload.companyDetails = {
          companyName: formData.companyName, registrationNumber: formData.registrationNumber,
          address: formData.address, website: formData.website, description: formData.description
        };
        payload.transportModes = formData.transportModes;
        payload.fleetDetails = {
          totalVehicles: Number(formData.totalVehicles) || 0,
          totalContainers: Number(formData.totalContainers) || 0,
          operatingRegions: formData.operatingRegions.split(',').map(s => s.trim()).filter(Boolean)
        };
      }
      const result = await register(payload);
      toast.success(result.message || 'Registration successful!');
      if (role === 'lsp') {
        toast('Your LSP application is pending admin approval.', { icon: '⏳' });
        router.push('/dashboard/lsp');
      } else {
        router.push('/dashboard/trader');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error?.message || 'Registration failed');
    }
    setLoading(false);
  };

  const totalSteps = role === 'lsp' ? 3 : 1;

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--navy-dark)' }}>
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
          <h2 className="text-4xl font-black mb-4">JOIN THE<br /><span style={{ color: 'var(--orange)' }}>CARGO REVOLUTION</span></h2>
          <p style={{ color: 'var(--text-secondary)' }}>Create your account and start shipping smarter today.</p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <h1 className="text-3xl font-black mb-2">REGISTER</h1>
          
          {/* Role Selector */}
          <div className="flex gap-2 mb-6">
            {(['trader', 'lsp'] as const).map(r => (
              <button key={r} onClick={() => { setRole(r); setStep(1); }}
                className="flex-1 py-2 px-4 text-sm font-semibold transition-all"
                style={{
                  background: role === r ? 'var(--orange)' : 'transparent',
                  color: role === r ? 'white' : 'var(--text-secondary)',
                  border: `1px solid ${role === r ? 'var(--orange)' : 'var(--border)'}`
                }}>
                {r === 'trader' ? '🏢 TRADER' : '🚛 LOGISTICS PROVIDER'}
              </button>
            ))}
          </div>

          {/* Progress bar for LSP */}
          {role === 'lsp' && (
            <div className="flex gap-1 mb-6">
              {[1, 2, 3].map(s => (
                <div key={s} className="flex-1 h-1" style={{ background: s <= step ? 'var(--orange)' : 'var(--border)' }} />
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Step 1: Basic Info */}
            {step === 1 && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Full Name</label>
                  <input className="input-field" value={formData.name} onChange={e => update('name', e.target.value)} placeholder={role === 'lsp' ? 'Company Contact Name' : 'Your Name'} required />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Email</label>
                  <input type="email" className="input-field" value={formData.email} onChange={e => update('email', e.target.value)} placeholder="you@company.com" required />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Password</label>
                  <input type="password" className="input-field" value={formData.password} onChange={e => update('password', e.target.value)} placeholder="Min 6 characters" required minLength={6} />
                </div>
                <div className="mb-6">
                  <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Phone</label>
                  <input className="input-field" value={formData.phone} onChange={e => update('phone', e.target.value)} placeholder="+91 98765 43210" />
                </div>
              </motion.div>
            )}

            {/* Step 2: Company Details (LSP only) */}
            {step === 2 && role === 'lsp' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Company Name</label>
                  <input className="input-field" value={formData.companyName} onChange={e => update('companyName', e.target.value)} required />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Registration Number</label>
                  <input className="input-field" value={formData.registrationNumber} onChange={e => update('registrationNumber', e.target.value)} />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Address</label>
                  <textarea className="input-field" rows={2} value={formData.address} onChange={e => update('address', e.target.value)} />
                </div>
                <div className="mb-6">
                  <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Description</label>
                  <textarea className="input-field" rows={3} value={formData.description} onChange={e => update('description', e.target.value)} placeholder="Tell us about your logistics services" />
                </div>
              </motion.div>
            )}

            {/* Step 3: Fleet Details (LSP only) */}
            {step === 3 && role === 'lsp' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Transport Modes</label>
                  <div className="flex flex-wrap gap-2">
                    {['road', 'rail', 'air', 'ship'].map(mode => (
                      <button key={mode} type="button" onClick={() => toggleTransport(mode)}
                        className="py-1 px-3 text-sm font-medium transition-all"
                        style={{
                          background: formData.transportModes.includes(mode) ? 'var(--orange)' : 'transparent',
                          color: formData.transportModes.includes(mode) ? 'white' : 'var(--text-secondary)',
                          border: `1px solid ${formData.transportModes.includes(mode) ? 'var(--orange)' : 'var(--border)'}`
                        }}>
                        {mode === 'road' ? '🚛' : mode === 'rail' ? '🚂' : mode === 'air' ? '✈️' : '🚢'} {mode.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Total Vehicles</label>
                    <input type="number" className="input-field" value={formData.totalVehicles} onChange={e => update('totalVehicles', e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Total Containers</label>
                    <input type="number" className="input-field" value={formData.totalContainers} onChange={e => update('totalContainers', e.target.value)} />
                  </div>
                </div>
                <div className="mb-6">
                  <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Operating Regions (comma separated)</label>
                  <input className="input-field" value={formData.operatingRegions} onChange={e => update('operatingRegions', e.target.value)} placeholder="South Asia, Middle East, Europe" />
                </div>
              </motion.div>
            )}

            <div className="flex gap-3">
              {step > 1 && (
                <button type="button" onClick={() => setStep(s => s - 1)} className="btn-secondary flex-1 py-3">BACK</button>
              )}
              {step < totalSteps ? (
                <button type="button" onClick={() => setStep(s => s + 1)} className="btn-primary flex-1 py-3">NEXT →</button>
              ) : (
                <button type="submit" className="btn-primary flex-1 py-3" disabled={loading}>
                  {loading ? 'CREATING...' : role === 'lsp' ? 'SUBMIT APPLICATION' : 'CREATE ACCOUNT'}
                </button>
              )}
            </div>
          </form>

          <p className="text-center mt-6 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Already have an account? <Link href="/auth/login" style={{ color: 'var(--orange)' }} className="font-medium">Log In</Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--navy-dark)' }}><div className="text-lg">Loading...</div></div>}>
      <RegisterForm />
    </Suspense>
  );
}
