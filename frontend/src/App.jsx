import { useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import { BrandLogo } from './components/BrandMark';
import { Sidebar } from './components/Sidebar';
import { useFindMyPartAuth } from './context/authContextObject';
import {
  INITIAL_INVENTORY,
  INITIAL_REQUESTS,
  INITIAL_SUPPLIERS,
} from './data/mockData';
import { AboutPage } from './pages/AboutPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { DashboardPage } from './pages/DashboardPage';
import { FindPartPage } from './pages/FindPartPage';
import { InventoryPage } from './pages/InventoryPage';
import { LandingPage } from './pages/LandingPage';
import { NearbySuppliersPage } from './pages/NearbySuppliersPage';
import { PartCataloguePage } from './pages/PartCataloguePage';
import { ProfilePage } from './pages/ProfilePage';
import { RequestsPage } from './pages/RequestsPage';
import { SettingsPage } from './pages/SettingsPage';
import { VerificationPage } from './pages/VerificationPage';
import { API_BASE_URL, fetchHealthStatus } from './services/api';

function App() {
  const { localUser } = useFindMyPartAuth();

  // 'landing' | 'workspace'
  const [surface, setSurface] = useState('landing');
  const [activeView, setActiveView] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [activePart, setActivePart] = useState(null);
  const [inventory] = useState(INITIAL_INVENTORY);
  const [requests] = useState(INITIAL_REQUESTS);
  const [toast, setToast] = useState('');

  // Live Flask + SQLite health connection (public endpoint)
  const [healthState, setHealthState] = useState({
    loading: true,
    error: '',
    data: null,
  });
  const [refreshCount, setRefreshCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    fetchHealthStatus(controller.signal)
      .then((result) => {
        setHealthState({
          loading: false,
          error: '',
          data: result.data,
        });
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setHealthState({
          loading: false,
          error: `Unable to reach the FindMyPart backend at ${API_BASE_URL}. Please ensure the Flask server is running.`,
          data: null,
        });
      });

    return () => controller.abort();
  }, [refreshCount]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleRetryHealth = () => {
    setHealthState((prev) => ({ ...prev, loading: true, error: '' }));
    setRefreshCount((count) => count + 1);
  };

  const handleEnterWorkspace = (targetView = 'dashboard') => {
    setActiveView(targetView);
    setMobileMenuOpen(false);
    setSurface('workspace');
  };

  const handleFindSuppliers = (part) => {
    setActivePart(part);
    setActiveView('suppliers');
  };

  const handleRequestCreated = (req) => {
    showToast(`Purchase request ${req.request_code} created (Pending).`);
    setActiveView('requests');
  };

  return (
    <div className="min-h-screen bg-[#F4F7FC] text-[#101C54]">
      {surface === 'landing' && (
        <LandingPage
          onEnterWorkspace={handleEnterWorkspace}
          onOpenAuthModal={() => handleEnterWorkspace('dashboard')}
          healthState={healthState}
        />
      )}

      {surface === 'workspace' && (
        <div className="flex min-h-screen flex-col lg:flex-row">
          <div className="flex items-center justify-between bg-[#101C54] px-4 py-3 text-white lg:hidden">
            <BrandLogo />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 hover:bg-white/10 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>

          <Sidebar
            activeView={activeView}
            onNavigate={setActiveView}
            onOpenLanding={() => setSurface('landing')}
            healthState={healthState}
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />

          <main className="flex-1 p-5 sm:p-6 lg:p-8 overflow-y-auto">
            <div className="mx-auto max-w-6xl">
              {activeView === 'dashboard' && (
                <DashboardPage
                  onNavigate={setActiveView}
                  inventory={inventory}
                  suppliers={INITIAL_SUPPLIERS}
                  requests={requests}
                  healthState={healthState}
                  onRetryHealth={handleRetryHealth}
                />
              )}
              {activeView === 'catalogue' && <PartCataloguePage />}
              {activeView === 'find-part' && (
                <FindPartPage
                  onFindSuppliers={handleFindSuppliers}
                  onPartCreated={(partCode) =>
                    showToast(`Spare part registered with ID ${partCode}.`)
                  }
                />
              )}
              {activeView === 'suppliers' && (
                <NearbySuppliersPage
                  key={activePart?.part_code || 'all-suppliers'}
                  activePart={activePart}
                  onClearPart={() => setActivePart(null)}
                  onRequestCreated={handleRequestCreated}
                />
              )}
              {activeView === 'inventory' && (
                <InventoryPage
                  onInventoryChanged={() => {}}
                />
              )}
              {activeView === 'requests' && (
                <RequestsPage
                  onRequestsChanged={() => {}}
                />
              )}
              {activeView === 'profile' && (
                <ProfilePage key={localUser?.id || 'profile'} />
              )}
              {activeView === 'verification' && <VerificationPage />}
              {activeView === 'analytics' && (
                <AnalyticsPage
                  inventoryCount={inventory.length}
                  requestsCount={requests.length}
                />
              )}
              {activeView === 'about' && <AboutPage />}
              {activeView === 'settings' && <SettingsPage />}
            </div>
          </main>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#101C54] px-4 py-3 text-xs font-bold text-white shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
