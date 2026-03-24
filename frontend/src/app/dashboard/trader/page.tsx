'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import DashboardLayout from '@/components/DashboardLayout';
import { useAuth } from '@/lib/auth';
import { getBookings } from '@/lib/api';
import Link from 'next/link';

export default function TraderDashboard() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<any[]>([]);
  const [stats, setStats] = useState({ active: 0, completed: 0, totalSpent: 0 });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const res = await getBookings();
      const all = res.data.data.bookings;
      setBookings(all);
      setStats({
        active: all.filter((b: any) => ['locked', 'confirmed'].includes(b.status)).length,
        completed: all.filter((b: any) => b.status === 'completed').length,
        totalSpent: all.filter((b: any) => b.paymentStatus === 'completed').reduce((s: number, b: any) => s + (b.amount || 0), 0)
      });
    } catch (err) {}
  };

  const statusColor = (s: string) => {
    if (s === 'confirmed') return 'badge-success';
    if (s === 'locked') return 'badge-warning';
    if (s === 'cancelled' || s === 'expired') return 'badge-danger';
    return 'badge-info';
  };

  return (
    <DashboardLayout>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-black">WELCOME, <span style={{ color: 'var(--orange)' }}>{user?.name?.toUpperCase()}</span></h1>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Your trading dashboard</p>
          </div>
          <Link href="/marketplace" className="btn-primary py-2 px-6">FIND CONTAINERS</Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Active Shipments', val: stats.active, icon: '📦' },
            { label: 'Completed', val: stats.completed, icon: '✅' },
            { label: 'Total Spent', val: `₹${stats.totalSpent.toLocaleString()}`, icon: '💰' },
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

        {/* Recent Bookings */}
        <div style={{ background: 'var(--navy-light)', border: '1px solid var(--border)' }}>
          <div className="p-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border)' }}>
            <h2 className="font-bold">Recent Bookings</h2>
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {bookings.length === 0 ? (
              <div className="p-8 text-center" style={{ color: 'var(--text-muted)' }}>
                <p>No bookings yet.</p>
                <Link href="/marketplace" style={{ color: 'var(--orange)' }}>Browse containers →</Link>
              </div>
            ) : (
              bookings.slice(0, 5).map((b: any) => (
                <div key={b._id} className="p-4 flex items-center justify-between hover:bg-white/[0.02] transition" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-medium text-sm">
                        {b.container?.route?.source?.name} → {b.container?.route?.destination?.name}
                      </span>
                      <span className={`badge ${statusColor(b.status)}`}>{b.status}</span>
                    </div>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {b.bookedSpace} units • {b.container?.containerType} • {b.container?.transportMode}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold mono" style={{ color: 'var(--orange)' }}>₹{b.amount?.toLocaleString()}</p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{new Date(b.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
