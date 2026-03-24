'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import DashboardLayout from '@/components/DashboardLayout';
import { getContainers, getRecommended } from '@/lib/api';

const TRANSPORT_ICONS: Record<string, string> = { ship: '🚢', air: '✈️', road: '🚛', rail: '🚂' };

export default function MarketplacePage() {
  const [containers, setContainers] = useState<any[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [filters, setFilters] = useState({ source: '', destination: '', transportMode: '', minPrice: '', maxPrice: '', sortBy: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v; });
      const [cRes, rRes] = await Promise.all([
        getContainers(params),
        getRecommended(19.076, 72.8777) // Default: Mumbai coords
      ]);
      setContainers(cRes.data.data.containers);
      setRecommendations(rRes.data.data.recommendations?.slice(0, 3) || []);
    } catch (err) {}
    setLoading(false);
  };

  const applyFilters = () => loadData();

  return (
    <DashboardLayout>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-black">CONTAINER <span style={{ color: 'var(--orange)' }}>MARKETPLACE</span></h1>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Find and book available cargo space</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="pulse-live w-2 h-2 rounded-full inline-block" style={{ background: 'var(--success)' }} />
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>LIVE</span>
          </div>
        </div>

        {/* Filters */}
        <div className="p-4 mb-6 flex flex-wrap gap-3 items-end" style={{ background: 'var(--navy-light)', border: '1px solid var(--border)' }}>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Source</label>
            <input className="input-field w-36" placeholder="City" value={filters.source} onChange={e => setFilters({ ...filters, source: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Destination</label>
            <input className="input-field w-36" placeholder="City" value={filters.destination} onChange={e => setFilters({ ...filters, destination: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Transport</label>
            <select className="input-field w-28" value={filters.transportMode} onChange={e => setFilters({ ...filters, transportMode: e.target.value })}>
              <option value="">All</option>
              <option value="ship">Ship</option>
              <option value="air">Air</option>
              <option value="road">Road</option>
              <option value="rail">Rail</option>
            </select>
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Min ₹</label>
            <input type="number" className="input-field w-24" value={filters.minPrice} onChange={e => setFilters({ ...filters, minPrice: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Max ₹</label>
            <input type="number" className="input-field w-24" value={filters.maxPrice} onChange={e => setFilters({ ...filters, maxPrice: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Sort</label>
            <select className="input-field w-28" value={filters.sortBy} onChange={e => setFilters({ ...filters, sortBy: e.target.value })}>
              <option value="">Departure</option>
              <option value="price">Price ↑</option>
              <option value="space">Space ↓</option>
              <option value="newest">Newest</option>
            </select>
          </div>
          <button onClick={applyFilters} className="btn-primary py-2 px-6">SEARCH</button>
        </div>

        {/* AI Recommendations */}
        {recommendations.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg">🤖</span>
              <h2 className="font-bold text-sm">AI RECOMMENDED FOR YOU</h2>
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              {recommendations.map((c: any, i: number) => (
                <motion.div key={c._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                  <Link href={`/containers/${c._id}`} className="block card-industrial p-4 hover:border-l-[4px] transition-all" style={{ borderLeftColor: 'var(--orange)' }}>
                    <div className="flex items-center gap-2 mb-2">
                      {c.scoring?.tags?.map((t: string) => (
                        <span key={t} className="badge badge-orange text-[10px]">{t}</span>
                      ))}
                    </div>
                    <p className="font-medium text-sm mb-1">{c.route?.source?.name} → {c.route?.destination?.name}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{TRANSPORT_ICONS[c.transportMode]} {c.containerType}</span>
                      <span className="mono font-bold" style={{ color: 'var(--orange)' }}>₹{c.pricePerUnit?.toLocaleString()}<span className="text-xs font-normal">/unit</span></span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
                      <span>{c.availableSpace}/{c.totalCapacity} units</span>
                      <span>Score: {(c.scoring?.score * 100)?.toFixed(0)}%</span>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Container List */}
        <div style={{ background: 'var(--navy-light)', border: '1px solid var(--border)' }}>
          <div className="p-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border)' }}>
            <h2 className="font-bold">All Containers</h2>
            <span className="text-sm" style={{ color: 'var(--text-muted)' }}>{containers.length} results</span>
          </div>
          {loading ? (
            <div className="p-8 space-y-4">
              {[1, 2, 3].map(i => <div key={i} className="shimmer h-20 rounded-none" />)}
            </div>
          ) : containers.length === 0 ? (
            <div className="p-8 text-center" style={{ color: 'var(--text-muted)' }}>No containers found. Try adjusting your filters.</div>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {containers.map((c: any, i: number) => (
                <motion.div key={c._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }}>
                  <Link href={`/containers/${c._id}`} className="block p-4 hover:bg-white/[0.02] transition" style={{ borderColor: 'var(--border)' }}>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1">
                          <span className="text-lg">{TRANSPORT_ICONS[c.transportMode]}</span>
                          <span className="font-medium">{c.route?.source?.name} → {c.route?.destination?.name}</span>
                          <span className="badge badge-info text-xs">{c.containerType}</span>
                          {c.provider?.verified && <span className="badge badge-success text-xs">✓ VERIFIED</span>}
                        </div>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          by {c.provider?.companyDetails?.companyName || c.provider?.name} • departs {new Date(c.departureTime).toLocaleDateString()}
                          {c.provider?.rating > 0 && ` • ⭐ ${c.provider?.rating}`}
                        </p>
                      </div>
                      <div className="text-right flex flex-col items-end">
                        <span className="mono text-lg font-bold" style={{ color: 'var(--orange)' }}>₹{c.pricePerUnit?.toLocaleString()}</span>
                        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>per unit</span>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs mono">{c.availableSpace}/{c.totalCapacity}</span>
                          <div className="w-16 h-1.5" style={{ background: 'var(--border)' }}>
                            <div className="h-full" style={{ width: `${c.occupancyRate}%`, background: Number(c.occupancyRate) > 70 ? 'var(--danger)' : 'var(--success)' }} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
