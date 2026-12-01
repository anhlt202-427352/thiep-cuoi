import { lazy, Suspense } from 'react';
import { BootCover } from './components/BootCover';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { InvitePage } from './pages/InvitePage';
import { NotFoundPage } from './pages/NotFoundPage';

// Trang phụ được tách riêng để không làm nặng trang thiệp chính
const AdminGuestsPage = lazy(() => import('./pages/AdminGuestsPage').then((m) => ({ default: m.AdminGuestsPage })));

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<BootCover />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/invite/:token" element={<InvitePage />} />
          <Route path="/admin" element={<Navigate to="/admin/guests" replace />} />
          <Route path="/admin/guests" element={<AdminGuestsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
