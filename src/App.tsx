import { lazy, Suspense } from 'react';
import { BootCover } from './components/BootCover';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { InvitePage } from './pages/InvitePage';
import { NotFoundPage } from './pages/NotFoundPage';

// Trang phụ được tách riêng để không làm nặng trang thiệp chính
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<BootCover />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/invite/:token" element={<InvitePage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
