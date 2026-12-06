import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { ToastProvider } from './hooks/useToast.jsx';
import { NotificationsProvider } from './hooks/useNotifications.jsx';
import { HomeAssistantProvider } from './hooks/useHomeAssistant.jsx';
import AppLayout from './layout/AppLayout.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import RouteLoading from './components/RouteLoading.jsx';

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const MapPage = lazy(() => import('./pages/MapPage.jsx'));
const AutomationsPage = lazy(() => import('./pages/AutomationsPage.jsx'));
const EnergyPage = lazy(() => import('./pages/EnergyPage.jsx'));
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx'));
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx'));
const HomeAssistantSettings = lazy(() => import('./pages/HomeAssistantSettings.jsx'));

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <NotificationsProvider>
          <HomeAssistantProvider>
            <Suspense fallback={<RouteLoading />}>
              <Routes>
                <Route element={<AppLayout />}>
                  <Route index element={<Dashboard />} />
                  <Route path="map" element={<MapPage />} />
                  <Route path="automations" element={<AutomationsPage />} />
                  <Route path="energy" element={<EnergyPage />} />
                  <Route path="profile" element={<ProfilePage />} />
                  <Route path="settings" element={<SettingsPage />} />
                  <Route path="settings/home-assistant" element={<HomeAssistantSettings />} />
                </Route>
              </Routes>
            </Suspense>
          </HomeAssistantProvider>
        </NotificationsProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
