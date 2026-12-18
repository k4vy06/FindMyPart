import {
  BarChart3,
  Boxes,
  ClipboardList,
  Database,
  ExternalLink,
  FileText,
  LayoutDashboard,
  MapPin,
  Search,
  Settings,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useFindMyPartAuth } from '../context/authContextObject';
import { BrandLogo } from './BrandMark';

export function Sidebar({
  activeView,
  onNavigate,
  onOpenLanding,
  healthState,
  mobileOpen,
  onCloseMobile,
}) {
  const { localUser, permissions } = useFindMyPartAuth();
  const isHealthy =
    healthState?.data?.backend === 'running' && healthState?.data?.database === 'connected';

  const accountType = permissions?.account_type || 'factory';
  const requestsLabel =
    accountType === 'dealer_supplier'
      ? 'Customer Enquiries'
      : accountType === 'repair_shop'
      ? 'Customer Requests'
      : 'My Requests';

  const allNavItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'catalogue', label: 'Part Catalogue', icon: Database },
    { id: 'find-part', label: 'Find My Part', icon: Search },
    { id: 'suppliers', label: 'Nearby Suppliers', icon: MapPin },
    { id: 'inventory', label: 'My Inventory', icon: Boxes },
    { id: 'requests', label: requestsLabel, icon: ClipboardList },
    { id: 'profile', label: 'Business Profile', icon: User },
    { id: 'verification', label: 'Verification', icon: ShieldCheck },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'about', label: 'About Us', icon: FileText },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const allowedSet = new Set(permissions?.allowed_views || allNavItems.map((i) => i.id));
  const visibleNavItems = allNavItems.filter((item) => allowedSet.has(item.id));

  const handleNavClick = (id) => {
    onNavigate(id);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 shrink-0 bg-[#101C54] text-white flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
            <BrandLogo />
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="rounded-lg p-1 text-blue-200 hover:bg-white/10 lg:hidden cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="px-4 pt-3">
            <span className="inline-flex w-full items-center justify-center rounded-full bg-[#FFF3D6] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#101C54]">
              Demo Mode
            </span>
          </div>

          <nav className="p-3 space-y-1" aria-label="Workspace navigation">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#4169F5] text-white shadow-sm'
                      : 'text-blue-100/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 space-y-3 border-t border-white/10">
          <div className="rounded-xl bg-white/10 px-3 py-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-blue-100/80 font-medium">Flask &amp; SQLite</span>
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  healthState.loading
                    ? 'text-blue-200'
                    : isHealthy
                    ? 'text-emerald-300'
                    : 'text-pink-300'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    healthState.loading
                      ? 'bg-blue-300 animate-pulse'
                      : isHealthy
                      ? 'bg-emerald-400'
                      : 'bg-pink-400'
                  }`}
                />
                {healthState.loading ? 'Checking' : isHealthy ? 'Connected' : 'Offline'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleNavClick('profile')}
            className="w-full flex items-center gap-3 rounded-xl bg-white/5 p-2.5 text-left hover:bg-white/10 transition-colors cursor-pointer"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F04487] text-xs font-extrabold text-white">
              DP
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-white">
                {localUser?.business_profile?.business_name || 'Demo Business Profile'}
              </p>
              <p className="truncate text-[11px] text-blue-200/80">
                {localUser?.full_name || 'Varun Deshmukh (Demo)'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenLanding}
            className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-white/20 px-2.5 py-2 text-[11px] font-semibold text-blue-100 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Landing Page
          </button>
        </div>
      </aside>
    </>
  );
}
