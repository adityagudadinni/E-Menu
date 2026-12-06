import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CustomerMenu } from './pages/CustomerMenu';

const WaiterFloorDashboard = lazy(() =>
  import('./pages/WaiterFloorDashboard').then((m) => ({
    default: m.WaiterFloorDashboard,
  }))
);

const AdminLogin = lazy(() =>
  import('./pages/AdminLogin').then((m) => ({
    default: m.AdminLogin,
  }))
);

const AdminDashboard = lazy(() =>
  import('./pages/AdminDashboard').then((m) => ({
    default: m.AdminDashboard,
  }))
);

const AdminQRPage = lazy(() =>
  import('./pages/AdminQRPage').then((m) => ({
    default: m.AdminQRPage,
  }))
);

const KitchenCounterBoard = lazy(() =>
  import('./pages/KitchenCounterBoard').then((m) => ({
    default: m.KitchenCounterBoard,
  }))
);

const RouteFallback: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-stone-50 text-stone-500 text-sm font-medium">
    Loading NoWave...
  </div>
);

export function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<Navigate to="/table/T1" replace />} />
          <Route path="/menu" element={<CustomerMenu />} />
          <Route path="/table/:tableId" element={<CustomerMenu />} />
          <Route path="/waiter" element={<WaiterFloorDashboard />} />
          <Route path="/kitchen" element={<KitchenCounterBoard />} />
          <Route path="/kds" element={<Navigate to="/waiter" replace />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/qr" element={<AdminQRPage />} />
          <Route path="*" element={<Navigate to="/menu" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
