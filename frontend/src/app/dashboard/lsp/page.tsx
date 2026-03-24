'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import DashboardLayout from '@/components/DashboardLayout';
import { useAuth } from '@/lib/auth';
import { getBookings, getContainers, createContainer } from '@/lib/api';
import toast from 'react-hot-toast';

export default function LSPDashboard() {
  const { user } = useAuth();
  const [containers, setContainers] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [stats, setStats] = useState({ totalContainers: 0, totalBookings: 0, earnings: 0, avgOccupancy: 0 });
  const [form, setForm] = useState({
    sourceName: '', sourceLng: '', sourceLat: '',
    destName: '', destLng: '', destLat: '',
    departureTime: '', containerType: '40ft', transportMode: 'ship',
    totalCapacity: '100', basePrice: '', description: ''
  });

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [cRes, bRes] = await Promise.all([getContainers(), getBookings()]);
      const cs = cRes.data.data.containers;
      const bs = bRes.data.data.bookings;
      setContainers(cs);
      setBookings(bs);
      const occ = cs.length ? cs.reduce((s: number, c: any) => s + ((c.totalCapacity - c.availableSpace) / c.totalCapacity * 100), 0) / cs.length : 0;
      setStats({
        totalContainers: cs.length,
        totalBookings: bs.length,
        earnings: bs.filter((b: any) => b.paymentStatus === 'completed').reduce((s: number, b: any) => s + (b.amount || 0), 0),
        avgOccupancy: Math.round(occ)
      });
    } catch (err) {}
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createContainer({
        route: {
          source: { name: form.sourceName, coordinates: { type: 'Point', coordinates: [Number(form.sourceLng), Number(form.sourceLat)] } },
          destination: { name: form.destName, coordinates: { type: 'Point', coordinates: [Number(form.destLng), Number(form.destLat)] } }
        },
        departureTime: new Date(form.departureTime).toISOString(),
        containerType: form.containerType,
        transportMode: form.transportMode,
        totalCapacity: Number(form.totalCapacity),
        basePrice: Number(form.basePrice),
        description: form.description
      });
      toast.success('Container created!');
      setShowForm(false);
      loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.error?.message || 'Failed to create container');
    }
  };

  return (
    <DashboardLayout>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-black">{user?.companyDetails?.companyName?.toUpperCase() || user?.name?.toUpperCase()}</h1>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Logistics Provider Dashboard
              {user?.verified && <span className="ml-2 badge badge-success">✓ VERIFIED</span>}
              {user?.status === 'pending' && <span className="ml-2 badge badge-warning">PENDING APPROVAL</span>}
            </p>
          </div>
          <button onClick={() => setShowForm(!showForm)} className="btn-primary py-2 px-6">
            {showForm ? 'CANCEL' : '+ NEW CONTAINER'}
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Containers', val: stats.totalContainers, icon: '🏗️' },
            { label: 'Bookings', val: stats.totalBookings, icon: '📋' },
            { label: 'Avg Occupancy', val: `${stats.avgOccupancy}%`, icon: '📊' },
            { label: 'Earnings', val: `₹${stats.earnings.toLocaleString()}`, icon: '💰' },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className="stat-card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>{s.label}</p>
                  <p className="text-2xl font-bold mono">{s.val}</p>
                </div>
                <span className="text-2xl">{s.icon}</span>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Create Container Form */}
        {showForm && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mb-8">
            <form onSubmit={handleCreate} className="p-6" style={{ background: 'var(--navy-light)', border: '1px solid var(--border)' }}>
              <h3 className="font-bold mb-4">CREATE NEW CONTAINER</h3>
              <div className="accent-line mb-4" />
              <div className="grid md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Source City</label>
                  <input className="input-field" value={form.sourceName} onChange={e => setForm({ ...form, sourceName: e.target.value })} placeholder="Mumbai, India" required />
                </div>
                <div>
                  <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Destination City</label>
                  <input className="input-field" value={form.destName} onChange={e => setForm({ ...form, destName: e.target.value })} placeholder="Dubai, UAE" required />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div><label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Source Lng</label><input type="number" step="any" className="input-field" value={form.sourceLng} onChange={e => setForm({ ...form, sourceLng: e.target.value })} required /></div>
                  <div><label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Source Lat</label><input type="number" step="any" className="input-field" value={form.sourceLat} onChange={e => setForm({ ...form, sourceLat: e.target.value })} required /></div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div><label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Dest Lng</label><input type="number" step="any" className="input-field" value={form.destLng} onChange={e => setForm({ ...form, destLng: e.target.value })} required /></div>
                  <div><label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Dest Lat</label><input type="number" step="any" className="input-field" value={form.destLat} onChange={e => setForm({ ...form, destLat: e.target.value })} required /></div>
                </div>
                <div><label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Departure Time</label><input type="datetime-local" className="input-field" value={form.departureTime} onChange={e => setForm({ ...form, departureTime: e.target.value })} required /></div>
                <div><label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Base Price (₹/unit)</label><input type="number" className="input-field" value={form.basePrice} onChange={e => setForm({ ...form, basePrice: e.target.value })} required /></div>
                <div>
                  <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Container Type</label>
                  <select className="input-field" value={form.containerType} onChange={e => setForm({ ...form, containerType: e.target.value })}>
                    {['20ft', '40ft', '40ft-hc', 'reefer', 'open-top', 'flat-rack'].map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Transport Mode</label>
                  <select className="input-field" value={form.transportMode} onChange={e => setForm({ ...form, transportMode: e.target.value })}>
                    {['ship', 'air', 'road', 'rail'].map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div><label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Total Capacity (units)</label><input type="number" min="1" max="100" className="input-field" value={form.totalCapacity} onChange={e => setForm({ ...form, totalCapacity: e.target.value })} /></div>
              </div>
              <div className="mb-4">
                <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Description</label>
                <textarea className="input-field" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <button type="submit" className="btn-primary py-2 px-8">CREATE CONTAINER</button>
            </form>
          </motion.div>
        )}

        {/* Container list */}
        <div style={{ background: 'var(--navy-light)', border: '1px solid var(--border)' }}>
          <div className="p-4" style={{ borderBottom: '1px solid var(--border)' }}>
            <h2 className="font-bold">My Containers</h2>
          </div>
          {containers.length === 0 ? (
            <div className="p-8 text-center" style={{ color: 'var(--text-muted)' }}>No containers yet. Create your first one above.</div>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {containers.map((c: any) => (
                <div key={c._id} className="p-4 flex items-center justify-between hover:bg-white/[0.02] transition" style={{ borderColor: 'var(--border)' }}>
                  <div>
                    <p className="font-medium">{c.route?.source?.name} → {c.route?.destination?.name}</p>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                      {c.containerType} • {c.transportMode} • departs {new Date(c.departureTime).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-sm mono">{c.availableSpace}/{c.totalCapacity} <span style={{ color: 'var(--text-muted)' }}>units</span></p>
                      <div className="w-24 h-1.5 mt-1" style={{ background: 'var(--border)' }}>
                        <div className="h-full" style={{ width: `${c.occupancyRate}%`, background: 'var(--orange)' }} />
                      </div>
                    </div>
                    <span className="mono font-bold" style={{ color: 'var(--orange)' }}>₹{c.pricePerUnit}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
