'use client';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useState, useEffect } from 'react';

const STATS = [
  { label: 'Containers Listed', value: '2,400+' },
  { label: 'Active Traders', value: '8,500+' },
  { label: 'Routes Covered', value: '150+' },
  { label: 'Cost Savings', value: 'Up to 60%' },
];

const STEPS = [
  { num: '01', title: 'Search Routes', desc: 'Find containers heading to your destination with real-time availability.' },
  { num: '02', title: 'Select Space', desc: 'Choose exactly the space you need using our interactive container grid.' },
  { num: '03', title: 'Book & Pay', desc: 'Secure your space with instant booking and integrated payments.' },
  { num: '04', title: 'Ship & Track', desc: 'Coordinate with the logistics provider and track your shipment.' },
];

const FEATURES = [
  { icon: '📦', title: 'Space Visualization', desc: 'Interactive 10×10 grid showing real-time container occupancy. Select exact blocks.' },
  { icon: '🤖', title: 'AI Recommendations', desc: 'Smart matching based on route proximity, price, and timing using Haversine scoring.' },
  { icon: '💰', title: 'Dynamic Pricing', desc: 'Pay less when containers are empty. Prices adjust based on fill rate.' },
  { icon: '🔒', title: 'Secure Booking', desc: '5-min lock system prevents double-booking. Atomic space reservation.' },
  { icon: '💬', title: 'Real-Time Chat', desc: 'Coordinate directly with logistics providers via booking-linked messaging.' },
  { icon: '✅', title: 'Verified Providers', desc: 'LSPs go through admin approval. Ratings and verification badges.' },
];

export default function LandingPage() {
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen" style={{ background: 'var(--navy-dark)' }}>
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 transition-all duration-300" style={{
        background: scrollY > 50 ? 'rgba(7,21,32,0.95)' : 'transparent',
        borderBottom: scrollY > 50 ? '1px solid var(--border)' : 'none',
        backdropFilter: scrollY > 50 ? 'blur(8px)' : 'none'
      }}>
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-8 h-8 flex items-center justify-center" style={{ background: 'var(--orange)', fontSize: '18px' }}>📦</div>
            <span className="text-xl font-bold tracking-tight">CARGO<span style={{ color: 'var(--orange)' }}>SHARE</span></span>
          </Link>
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm text-gray-400 hover:text-white transition">Features</a>
            <a href="#how-it-works" className="text-sm text-gray-400 hover:text-white transition">How It Works</a>
            <Link href="/auth/login" className="btn-secondary text-sm py-2 px-5">Log In</Link>
            <Link href="/auth/register" className="btn-primary text-sm py-2 px-5">Get Started</Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center pt-20 overflow-hidden">
        {/* Grid background */}
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: 'linear-gradient(rgba(255,107,0,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(255,107,0,0.3) 1px, transparent 1px)',
          backgroundSize: '60px 60px'
        }} />
        
        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center relative z-10">
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="flex items-center gap-2 mb-6">
              <div className="accent-line w-12" />
              <span className="mono text-xs tracking-widest" style={{ color: 'var(--orange)' }}>LOGISTICS MARKETPLACE</span>
            </div>
            
            <h1 className="text-5xl lg:text-7xl font-black leading-[0.95] mb-6">
              SHIP <span style={{ color: 'var(--orange)' }}>SMARTER</span><br />
              SHARE <span style={{ color: 'var(--orange)' }}>SPACE</span>
            </h1>
            
            <p className="text-lg mb-8 max-w-lg" style={{ color: 'var(--text-secondary)' }}>
              Can't afford a full container? Book just the space you need. Real-time availability, 
              AI-powered matching, and secure payments.
            </p>

            <div className="flex flex-wrap gap-4 mb-12">
              <Link href="/auth/register" className="btn-primary py-3 px-8 text-base inline-block">
                START SHIPPING →
              </Link>
              <Link href="/auth/register?role=lsp" className="btn-secondary py-3 px-8 text-base inline-block">
                LIST YOUR SPACE
              </Link>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {STATS.map((s, i) => (
                <motion.div
                  key={s.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + i * 0.1 }}
                  className="stat-card p-3"
                >
                  <div className="text-xl font-bold mono" style={{ color: 'var(--orange)' }}>{s.value}</div>
                  <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{s.label}</div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Hero visualization — Container Grid Demo */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="hidden lg:block"
          >
            <div className="p-6 relative" style={{ background: 'var(--navy-light)', border: '1px solid var(--border)' }}>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <span className="mono text-xs" style={{ color: 'var(--text-muted)' }}>CONTAINER</span>
                  <h3 className="font-bold">CSHU-4820171 <span className="text-sm font-normal" style={{ color: 'var(--text-secondary)' }}>40ft</span></h3>
                </div>
                <span className="badge badge-success">75 units available</span>
              </div>
              <div className="accent-line mb-4" />
              <div className="grid grid-cols-10 gap-[2px] mb-4">
                {Array(100).fill(null).map((_, i) => {
                  let status = 'available';
                  if (i < 15) status = 'booked';
                  else if (i >= 15 && i < 25) status = 'locked';
                  return (
                    <motion.div
                      key={i}
                      className={`grid-cell ${status}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.5 + i * 0.008 }}
                    />
                  );
                })}
              </div>
              <div className="flex gap-6 text-xs" style={{ color: 'var(--text-muted)' }}>
                <span className="flex items-center gap-2"><span className="w-3 h-3 inline-block" style={{ background: 'rgba(16,185,129,0.3)' }} /> Available</span>
                <span className="flex items-center gap-2"><span className="w-3 h-3 inline-block" style={{ background: 'rgba(255,107,0,0.4)' }} /> Locked</span>
                <span className="flex items-center gap-2"><span className="w-3 h-3 inline-block" style={{ background: 'rgba(239,68,68,0.4)' }} /> Booked</span>
              </div>
              <div className="mt-4 flex items-center justify-between text-sm">
                <span style={{ color: 'var(--text-secondary)' }}>Mumbai → Dubai</span>
                <span className="mono font-bold" style={{ color: 'var(--orange)' }}>₹2,500<span className="font-normal text-xs">/unit</span></span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <div className="flex items-center justify-center gap-2 mb-4">
              <div className="accent-line w-12" />
              <span className="mono text-xs tracking-widest" style={{ color: 'var(--orange)' }}>PLATFORM FEATURES</span>
              <div className="accent-line w-12" style={{ transform: 'rotate(180deg)' }} />
            </div>
            <h2 className="text-4xl font-black">BUILT FOR THE <span style={{ color: 'var(--orange)' }}>CARGO INDUSTRY</span></h2>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="card-industrial p-6 hover:border-l-[3px]"
                style={{ borderLeftColor: 'var(--orange)' }}
              >
                <div className="text-3xl mb-4">{f.icon}</div>
                <h3 className="font-bold text-lg mb-2">{f.title}</h3>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-24" style={{ background: 'var(--navy)' }}>
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <span className="mono text-xs tracking-widest" style={{ color: 'var(--orange)' }}>WORKFLOW</span>
            <h2 className="text-4xl font-black mt-2">HOW IT <span style={{ color: 'var(--orange)' }}>WORKS</span></h2>
          </motion.div>

          <div className="grid md:grid-cols-4 gap-8">
            {STEPS.map((s, i) => (
              <motion.div
                key={s.num}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="relative"
              >
                <div className="mono text-5xl font-black mb-4" style={{ color: 'var(--orange)', opacity: 0.3 }}>{s.num}</div>
                <h3 className="font-bold text-lg mb-2">{s.title}</h3>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{s.desc}</p>
                {i < 3 && <div className="hidden md:block absolute top-8 right-0 w-8 h-[2px]" style={{ background: 'var(--orange)', opacity: 0.3 }} />}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 text-center">
        <div className="max-w-3xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl font-black mb-4">READY TO <span style={{ color: 'var(--orange)' }}>SHIP?</span></h2>
            <p className="text-lg mb-8" style={{ color: 'var(--text-secondary)' }}>
              Join thousands of exporters saving up to 60% on shipping costs.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/auth/register" className="btn-primary py-3 px-10 text-base inline-block">CREATE FREE ACCOUNT</Link>
              <Link href="/marketplace" className="btn-secondary py-3 px-10 text-base inline-block">BROWSE CONTAINERS</Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t" style={{ borderColor: 'var(--border)' }}>
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 flex items-center justify-center" style={{ background: 'var(--orange)', fontSize: '12px' }}>📦</div>
            <span className="font-bold">CARGO<span style={{ color: 'var(--orange)' }}>SHARE</span></span>
          </div>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>© 2024 CargoShare. The Airbnb for Cargo Space.</p>
          <div className="flex gap-6 text-sm" style={{ color: 'var(--text-secondary)' }}>
            <a href="#" className="hover:text-white">Terms</a>
            <a href="#" className="hover:text-white">Privacy</a>
            <a href="#" className="hover:text-white">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
