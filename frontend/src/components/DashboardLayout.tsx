'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { ReactNode } from 'react';

const NAV_ITEMS: Record<string, { label: string; href: string; icon: string }[]> = {
  trader: [
    { label: 'Dashboard', href: '/dashboard/trader', icon: '📊' },
    { label: 'Marketplace', href: '/marketplace', icon: '🔍' },
    { label: 'My Bookings', href: '/dashboard/trader/bookings', icon: '📦' },
    { label: 'Chat', href: '/chat', icon: '💬' },
  ],
  lsp: [
    { label: 'Dashboard', href: '/dashboard/lsp', icon: '📊' },
    { label: 'My Containers', href: '/dashboard/lsp/containers', icon: '🏗️' },
    { label: 'Bookings', href: '/dashboard/lsp/bookings', icon: '📋' },
    { label: 'Chat', href: '/chat', icon: '💬' },
  ],
  admin: [
    { label: 'Dashboard', href: '/dashboard/admin', icon: '📊' },
    { label: 'LSP Applications', href: '/dashboard/admin/applications', icon: '📝' },
    { label: 'Users', href: '/dashboard/admin/users', icon: '👥' },
  ],
};

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const items = NAV_ITEMS[user?.role || 'trader'] || NAV_ITEMS.trader;

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--navy-dark)' }}>
      {/* Sidebar */}
      <aside className="w-64 flex flex-col" style={{ background: 'var(--navy)', borderRight: '1px solid var(--border)' }}>
        <div className="p-5 flex items-center gap-3" style={{ borderBottom: '1px solid var(--border)' }}>
          <div className="w-7 h-7 flex items-center justify-center text-sm" style={{ background: 'var(--orange)' }}>📦</div>
          <Link href="/" className="font-bold text-lg">CARGO<span style={{ color: 'var(--orange)' }}>SHARE</span></Link>
        </div>

        <nav className="flex-1 p-4 flex flex-col gap-1">
          {items.map(item => (
            <Link key={item.href} href={item.href}
              className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-all"
              style={{
                background: pathname === item.href ? 'rgba(255,107,0,0.1)' : 'transparent',
                color: pathname === item.href ? 'var(--orange)' : 'var(--text-secondary)',
                borderLeft: pathname === item.href ? '2px solid var(--orange)' : '2px solid transparent'
              }}>
              <span>{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="p-4" style={{ borderTop: '1px solid var(--border)' }}>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 flex items-center justify-center text-sm font-bold" style={{ background: 'var(--steel)' }}>
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.name}</p>
              <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{user?.role?.toUpperCase()}</p>
            </div>
          </div>
          <button onClick={handleLogout} className="btn-secondary w-full py-2 text-xs">LOGOUT</button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <div className="p-8">{children}</div>
      </main>
    </div>
  );
}
