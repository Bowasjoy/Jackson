import { useState, type ReactNode } from 'react';
import {
  ExternalLink,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { WEDDING_CONFIG } from '../../config/weddingConfig';
import { useAdminAuth } from '../../context/AdminAuthContext';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: string;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/invitations/new', label: 'Create Invitation', icon: UserPlus },
  { to: '/admin/guests', label: 'Guest Management', icon: Users },
  { to: '/admin/media', label: 'Photo & Media', icon: ImageIcon },
  { to: '/admin/settings', label: 'Wedding Settings', icon: Settings, badge: 'Phase 3' },
];

export function AdminLayout({ children }: { children: ReactNode }) {
  const { adminName, user, signOut } = useAdminAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    await signOut();
    navigate('/admin/login', { replace: true });
  };

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav aria-label="Admin Navigation" className="flex-1 px-3 py-4 space-y-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `min-h-[44px] px-3.5 py-2.5 rounded-lg text-sm font-medium flex items-center justify-between gap-2 transition-colors ${
                isActive
                  ? 'bg-[#1D5339] text-[#FFF9EF] border border-[#C5A45D]/55 shadow-xs'
                  : 'text-[#E7EFE9]/85 hover:bg-[#194A33] hover:text-[#FFF9EF]'
              }`
            }
          >
            <span className="flex items-center gap-3">
              <Icon className="w-4 h-4 text-[#E6CE8C] shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </span>
            {item.badge && (
              <span className="px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider bg-[#0C2B1E] text-[#E6CE8C] border border-[#C5A45D]/35">
                {item.badge}
              </span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F9F6ED] text-[#40382F] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-68 lg:flex-col lg:fixed lg:inset-y-0 bg-[#123D2B] text-[#FFF9EF] border-r border-[#C5A45D]/35">
        <div className="px-5 py-5 border-b border-[#C5A45D]/25">
          <p className="font-ornament text-[10px] tracking-[0.24em] uppercase text-[#E6CE8C]">
            Wedding Management
          </p>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-[#FFF9EF]">
            {WEDDING_CONFIG.coupleNames}
          </h1>
          <p className="mt-0.5 text-xs text-[#D7E3DC]/75">{WEDDING_CONFIG.shortDateLabel}</p>
        </div>

        {renderNavLinks()}

        <div className="p-4 border-t border-[#C5A45D]/25 space-y-2.5">
          <div className="px-2">
            <p className="text-xs font-medium text-[#FFF9EF] truncate">
              {adminName || 'Wedding Administrator'}
            </p>
            {user?.email && (
              <p className="text-[11px] text-[#D7E3DC]/70 truncate">{user.email}</p>
            )}
          </div>

          <Link
            to="/"
            className="min-h-[40px] px-3 rounded-lg border border-[#C5A45D]/40 text-xs font-medium text-[#E6CE8C] hover:bg-[#194A33] flex items-center justify-between transition-colors"
          >
            <span>Open Public Invitation</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[42px] px-3 rounded-lg bg-[#0D2E20] hover:bg-[#082217] border border-[#C5A45D]/35 text-xs font-medium text-[#FFF9EF] flex items-center gap-2.5 cursor-pointer transition-colors"
          >
            <LogOut className="w-4 h-4 text-[#E6CE8C]" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#123D2B] text-[#FFF9EF] border-b border-[#C5A45D]/40 px-4 py-3 flex items-center justify-between">
        <div>
          <p className="font-ornament text-[9px] tracking-[0.22em] uppercase text-[#E6CE8C]">
            Admin Portal
          </p>
          <p className="font-serif text-lg font-semibold leading-tight">
            {WEDDING_CONFIG.coupleNames}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileMenuOpen}
          className="min-w-[44px] min-h-[44px] rounded-lg border border-[#C5A45D]/45 bg-[#17452F] text-[#FFF9EF] flex items-center justify-center cursor-pointer"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Slide-down Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-50 w-72 max-w-[85vw] bg-[#123D2B] text-[#FFF9EF] flex flex-col h-full shadow-2xl border-r border-[#C5A45D]/40">
            <div className="px-5 py-4 border-b border-[#C5A45D]/25 flex items-center justify-between">
              <div>
                <p className="font-ornament text-[10px] tracking-[0.22em] uppercase text-[#E6CE8C]">
                  Wedding Admin
                </p>
                <p className="font-serif text-xl font-semibold">{WEDDING_CONFIG.coupleNames}</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#E6CE8C]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {renderNavLinks(() => setMobileMenuOpen(false))}

            <div className="p-4 border-t border-[#C5A45D]/25 space-y-2.5">
              <div className="px-1">
                <p className="text-xs font-medium text-[#FFF9EF] truncate">
                  {adminName || 'Wedding Administrator'}
                </p>
                {user?.email && (
                  <p className="text-[11px] text-[#D7E3DC]/70 truncate">{user.email}</p>
                )}
              </div>

              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[42px] px-3 rounded-lg border border-[#C5A45D]/40 text-xs font-medium text-[#E6CE8C] flex items-center justify-between"
              >
                <span>Open Public Invitation</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full min-h-[44px] px-3 rounded-lg bg-[#0D2E20] border border-[#C5A45D]/40 text-xs font-medium text-[#FFF9EF] flex items-center gap-2.5 cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-[#E6CE8C]" aria-hidden="true" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-68 min-w-0 flex flex-col">
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
