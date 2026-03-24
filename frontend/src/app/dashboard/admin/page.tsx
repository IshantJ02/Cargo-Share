'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import DashboardLayout from '@/components/DashboardLayout';
import { getAnalytics, getLSPApplications, approveLSP, rejectLSP } from '@/lib/api';
import toast from 'react-hot-toast';

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState<any>(null);
  const [applications, setApplications] = useState<any[]>([]);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [aRes, lRes] = await Promise.all([getAnalytics(), getLSPApplications()]);
      setAnalytics(aRes.data.data);
      setApplications(lRes.data.data.applications);
    } catch (err) {}
  };

  const handleApprove = async (id: string) => {
    try {
      await approveLSP(id);
      toast.success('LSP approved');
      loadData();
    } catch (err) { toast.error('Failed to approve'); }
  };

  const handleReject = async (id: string) => {
    try {
      await rejectLSP(id);
      toast.success('LSP rejected');
      loadData();
    } catch (err) { toast.error('Failed to reject'); }
  };

  return (
    <DashboardLayout>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <h1 className="text-2xl font-black mb-1">ADMIN <span style={{ color: 'var(--orange)' }}>PANEL</span></h1>
        <p className="text-sm mb-8" style={{ color: 'var(--text-secondary)' }}>Platform overview and management</p>

        {analytics && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              {[
                { label: 'Total Users', val: analytics.users?.total || 0, icon: '👥' },
                { label: 'Active Containers', val: analytics.containers?.active || 0, icon: '🏗️' },
                { label: 'Confirmed Bookings', val: analytics.bookings?.confirmed || 0, icon: '✅' },
                { label: 'Revenue', val: `₹${(analytics.revenue?.total || 0).toLocaleString()}`, icon: '💰' },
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

            {/* User breakdown */}
            <div className="grid md:grid-cols-3 gap-4 mb-8">
              <div className="card-industrial p-4">
                <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Traders</p>
                <p className="text-xl font-bold mono">{analytics.users?.traders || 0}</p>
              </div>
              <div className="card-industrial p-4">
                <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>LSPs</p>
                <p className="text-xl font-bold mono">{analytics.users?.lsps || 0}</p>
              </div>
              <div className="card-industrial p-4">
                <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Pending LSPs</p>
                <p className="text-xl font-bold mono" style={{ color: 'var(--warning)' }}>{analytics.users?.pendingLSPs || 0}</p>
              </div>
            </div>

            {/* Top Routes */}
            {analytics.topRoutes?.length > 0 && (
              <div className="mb-8" style={{ background: 'var(--navy-light)', border: '1px solid var(--border)' }}>
                <div className="p-4" style={{ borderBottom: '1px solid var(--border)' }}>
                  <h2 className="font-bold">Top Routes</h2>
                </div>
                {analytics.topRoutes.map((r: any, i: number) => (
                  <div key={i} className="p-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border)' }}>
                    <span className="font-medium">{r._id.source} → {r._id.destination}</span>
                    <div className="flex gap-6">
                      <span className="text-sm mono">{r.bookings} bookings</span>
                      <span className="text-sm mono" style={{ color: 'var(--orange)' }}>₹{r.revenue?.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* LSP Applications */}
        <div style={{ background: 'var(--navy-light)', border: '1px solid var(--border)' }}>
          <div className="p-4" style={{ borderBottom: '1px solid var(--border)' }}>
            <h2 className="font-bold">LSP Applications</h2>
          </div>
          {applications.length === 0 ? (
            <div className="p-8 text-center" style={{ color: 'var(--text-muted)' }}>No pending applications.</div>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {applications.map((app: any) => (
                <div key={app._id} className="p-4" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium">{app.companyDetails?.companyName || app.name}</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{app.email} • {app.phone}</p>
                      <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                        {app.transportModes?.join(', ')} • {app.fleetDetails?.totalContainers || 0} containers
                      </p>
                      {app.companyDetails?.description && (
                        <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{app.companyDetails.description}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {app.status === 'pending' ? (
                        <>
                          <button onClick={() => handleApprove(app._id)} className="btn-primary py-1 px-4 text-xs">APPROVE</button>
                          <button onClick={() => handleReject(app._id)} className="btn-secondary py-1 px-4 text-xs" style={{ borderColor: 'var(--danger)', color: 'var(--danger)' }}>REJECT</button>
                        </>
                      ) : (
                        <span className={`badge ${app.status === 'active' ? 'badge-success' : 'badge-danger'}`}>{app.status}</span>
                      )}
                    </div>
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
