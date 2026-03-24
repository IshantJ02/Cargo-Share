'use client';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import DashboardLayout from '@/components/DashboardLayout';
import { getContainer, createBooking, createPaymentOrder } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import toast from 'react-hot-toast';

const TRANSPORT_ICONS: Record<string, string> = { ship: '🚢', air: '✈️', road: '🚛', rail: '🚂' };

export default function ContainerDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [container, setContainer] = useState<any>(null);
  const [selectedCells, setSelectedCells] = useState<{ row: number; col: number }[]>([]);
  const [step, setStep] = useState(1); // 1: view/select, 2: shipment details, 3: payment
  const [shipmentDetails, setShipmentDetails] = useState({
    description: '', weight: '', hsCode: '', pickupAddress: '', deliveryAddress: '', specialInstructions: ''
  });
  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (id) loadContainer();
  }, [id]);

  const loadContainer = async () => {
    try {
      const res = await getContainer(id as string);
      setContainer(res.data.data.container);
    } catch (err) { toast.error('Container not found'); }
  };

  const toggleCell = (row: number, col: number) => {
    if (!container) return;
    const status = container.grid.cells[row][col];
    if (status !== 'available') return;

    setSelectedCells(prev => {
      const exists = prev.find(c => c.row === row && c.col === col);
      if (exists) return prev.filter(c => !(c.row === row && c.col === col));
      return [...prev, { row, col }];
    });
  };

  const handleBook = async () => {
    if (selectedCells.length === 0) { toast.error('Select at least 1 space unit'); return; }
    setLoading(true);
    try {
      const res = await createBooking({
        containerId: id,
        bookedSpace: selectedCells.length,
        gridCells: selectedCells,
        shipmentDetails: {
          ...shipmentDetails,
          weight: Number(shipmentDetails.weight) || undefined
        }
      });
      setBooking(res.data.data.booking);
      toast.success('Space locked for 5 minutes! Complete payment.');
      setStep(3);
    } catch (err: any) {
      toast.error(err.response?.data?.error?.message || 'Booking failed');
    }
    setLoading(false);
  };

  const handlePayment = async () => {
    if (!booking) return;
    setLoading(true);
    try {
      const orderRes = await createPaymentOrder(booking._id);
      const { order, razorpayKeyId } = orderRes.data.data;

      // Mock payment (since Razorpay requires actual keys)
      toast.success(`Payment of ₹${booking.amount?.toLocaleString()} processed!`);
      toast.success('Booking confirmed! 🎉');
      router.push('/dashboard/trader');
    } catch (err: any) {
      toast.error(err.response?.data?.error?.message || 'Payment failed');
    }
    setLoading(false);
  };

  if (!container) {
    return <DashboardLayout><div className="p-8"><div className="shimmer h-96" /></div></DashboardLayout>;
  }

  const pricePerUnit = container.pricePerUnit;
  const totalCost = selectedCells.length * pricePerUnit;

  return (
    <DashboardLayout>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        {/* Header */}
        <div className="mb-6">
          <button onClick={() => router.back()} className="text-sm mb-3 hover:underline" style={{ color: 'var(--orange)' }}>← Back to Marketplace</button>
          <div className="flex items-center gap-3">
            <span className="text-2xl">{TRANSPORT_ICONS[container.transportMode]}</span>
            <div>
              <h1 className="text-2xl font-black">{container.route?.source?.name} → {container.route?.destination?.name}</h1>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                {container.containerType} • {container.transportMode} • departs {new Date(container.departureTime).toDateString()}
                {container.provider?.verified && <span className="ml-2 badge badge-success text-xs">✓ VERIFIED</span>}
              </p>
            </div>
          </div>
        </div>

        {/* Step Progress */}
        {user?.role === 'trader' && (
          <div className="flex gap-1 mb-6">
            {['Select Space', 'Shipment Details', 'Payment'].map((s, i) => (
              <div key={s} className="flex-1">
                <div className="h-1 mb-1" style={{ background: i + 1 <= step ? 'var(--orange)' : 'var(--border)' }} />
                <span className="text-xs" style={{ color: i + 1 <= step ? 'var(--orange)' : 'var(--text-muted)' }}>{s}</span>
              </div>
            ))}
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Grid Visualization */}
          <div className="lg:col-span-2">
            <div className="p-5" style={{ background: 'var(--navy-light)', border: '1px solid var(--border)' }}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold">CONTAINER SPACE GRID</h2>
                <span className="mono text-sm" style={{ color: 'var(--text-muted)' }}>
                  {container.availableSpace}/{container.totalCapacity} available
                </span>
              </div>
              <div className="accent-line mb-4" />

              <div className="grid grid-cols-10 gap-[3px] mb-4">
                {container.grid.cells.map((row: string[], r: number) =>
                  row.map((cell: string, c: number) => {
                    const isSelected = selectedCells.some(s => s.row === r && s.col === c);
                    return (
                      <motion.div
                        key={`${r}-${c}`}
                        className={`grid-cell ${isSelected ? 'selected' : cell}`}
                        onClick={() => step === 1 && toggleCell(r, c)}
                        whileHover={cell === 'available' && step === 1 ? { scale: 1.1 } : {}}
                        whileTap={cell === 'available' && step === 1 ? { scale: 0.95 } : {}}
                        title={`Row ${r + 1}, Col ${c + 1} — ${isSelected ? 'selected' : cell}`}
                      />
                    );
                  })
                )}
              </div>

              <div className="flex gap-6 text-xs" style={{ color: 'var(--text-muted)' }}>
                <span className="flex items-center gap-2"><span className="w-3 h-3 inline-block" style={{ background: 'rgba(16,185,129,0.3)' }} /> Available</span>
                <span className="flex items-center gap-2"><span className="w-3 h-3 inline-block" style={{ background: 'rgba(59,130,246,0.4)' }} /> Selected</span>
                <span className="flex items-center gap-2"><span className="w-3 h-3 inline-block" style={{ background: 'rgba(255,107,0,0.4)' }} /> Locked</span>
                <span className="flex items-center gap-2"><span className="w-3 h-3 inline-block" style={{ background: 'rgba(239,68,68,0.4)' }} /> Booked</span>
              </div>
            </div>

            {/* Description */}
            {container.description && (
              <div className="mt-4 p-4" style={{ background: 'var(--navy-light)', border: '1px solid var(--border)' }}>
                <h3 className="font-bold text-sm mb-2">DETAILS</h3>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{container.description}</p>
              </div>
            )}
          </div>

          {/* Booking Panel */}
          <div>
            {/* Provider Info */}
            <div className="p-4 mb-4" style={{ background: 'var(--navy-light)', border: '1px solid var(--border)' }}>
              <h3 className="font-bold text-sm mb-2">PROVIDER</h3>
              <p className="font-medium">{container.provider?.companyDetails?.companyName || container.provider?.name}</p>
              {container.provider?.rating > 0 && (
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>⭐ {container.provider?.rating} ({container.provider?.totalRatings} reviews)</p>
              )}
              {container.provider?.verificationBadge && container.provider?.verificationBadge !== 'none' && (
                <span className="badge badge-success mt-2">{container.provider?.verificationBadge?.toUpperCase()} BADGE</span>
              )}
            </div>

            {/* Price & Selection */}
            <div className="p-4 mb-4" style={{ background: 'var(--navy-light)', border: '1px solid var(--border)' }}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm" style={{ color: 'var(--text-muted)' }}>Price per unit</span>
                <span className="mono text-xl font-bold" style={{ color: 'var(--orange)' }}>₹{pricePerUnit?.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between mb-3 pb-3" style={{ borderBottom: '1px solid var(--border)' }}>
                <span className="text-sm" style={{ color: 'var(--text-muted)' }}>Units selected</span>
                <span className="mono font-bold text-lg">{selectedCells.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold">Total</span>
                <span className="mono text-2xl font-bold" style={{ color: 'var(--orange)' }}>₹{totalCost.toLocaleString()}</span>
              </div>
            </div>

            {/* Step-specific content */}
            {user?.role === 'trader' && (
              <>
                {step === 1 && (
                  <button onClick={() => { if (selectedCells.length > 0) setStep(2); else toast.error('Select space first'); }}
                    className="btn-primary w-full py-3" disabled={selectedCells.length === 0}>
                    CONTINUE ({selectedCells.length} units) →
                  </button>
                )}

                {step === 2 && (
                  <div className="p-4" style={{ background: 'var(--navy-light)', border: '1px solid var(--border)' }}>
                    <h3 className="font-bold text-sm mb-3">SHIPMENT DETAILS</h3>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Description</label>
                        <input className="input-field" value={shipmentDetails.description} onChange={e => setShipmentDetails({ ...shipmentDetails, description: e.target.value })} placeholder="What are you shipping?" />
                      </div>
                      <div>
                        <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Weight (kg)</label>
                        <input type="number" className="input-field" value={shipmentDetails.weight} onChange={e => setShipmentDetails({ ...shipmentDetails, weight: e.target.value })} />
                      </div>
                      <div>
                        <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>HS Code</label>
                        <input className="input-field" value={shipmentDetails.hsCode} onChange={e => setShipmentDetails({ ...shipmentDetails, hsCode: e.target.value })} />
                      </div>
                      <div>
                        <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Pickup Address</label>
                        <input className="input-field" value={shipmentDetails.pickupAddress} onChange={e => setShipmentDetails({ ...shipmentDetails, pickupAddress: e.target.value })} />
                      </div>
                      <div>
                        <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Delivery Address</label>
                        <input className="input-field" value={shipmentDetails.deliveryAddress} onChange={e => setShipmentDetails({ ...shipmentDetails, deliveryAddress: e.target.value })} />
                      </div>
                    </div>
                    <div className="flex gap-2 mt-4">
                      <button onClick={() => setStep(1)} className="btn-secondary flex-1 py-2">BACK</button>
                      <button onClick={handleBook} className="btn-primary flex-1 py-2" disabled={loading}>
                        {loading ? 'BOOKING...' : 'LOCK SPACE →'}
                      </button>
                    </div>
                  </div>
                )}

                {step === 3 && booking && (
                  <div className="p-4" style={{ background: 'var(--navy-light)', border: '1px solid var(--border)' }}>
                    <h3 className="font-bold text-sm mb-3">PAYMENT</h3>
                    <div className="p-3 mb-4" style={{ background: 'rgba(255,107,0,0.1)', border: '1px solid rgba(255,107,0,0.3)' }}>
                      <p className="text-xs font-medium" style={{ color: 'var(--orange)' }}>⏳ Space locked for 5 minutes</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Complete payment to confirm your booking</p>
                    </div>
                    <div className="space-y-2 mb-4 text-sm">
                      <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Units</span><span className="mono">{booking.bookedSpace}</span></div>
                      <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Price/unit</span><span className="mono">₹{booking.pricePerUnit?.toLocaleString()}</span></div>
                      <div className="flex justify-between font-bold pt-2" style={{ borderTop: '1px solid var(--border)' }}>
                        <span>Total</span><span className="mono" style={{ color: 'var(--orange)' }}>₹{booking.amount?.toLocaleString()}</span>
                      </div>
                    </div>
                    <button onClick={handlePayment} className="btn-primary w-full py-3" disabled={loading}>
                      {loading ? 'PROCESSING...' : `PAY ₹${booking.amount?.toLocaleString()}`}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
