import { BrowserRouter as Router, Route, Routes, Navigate, useLocation, useNavigate } from 'react-router-dom';
import React, { useEffect } from 'react';
import './App.css';
import Reports from './Pages/Reports';
import PlanOrders from './Pages/PlanOrders';
import Profile from './Pages/Profile';
import UserRegistration from './Pages/UserRegistration';
import '@fortawesome/fontawesome-free/css/all.min.css';
import LIFFAuthGuard from './Components/LIFFAuthGuard';
import { useLIFF } from './hooks/useLIFF';
import useUser from './hooks/useUser';
import ReportWeight from './Pages/ReportWeight';
import ReportDelivery from './Pages/ReportDelivery'; 

// Keep query/hash when redirecting so LIFF can read the login callback params (code, state, liff.state)
const RootRedirect = () => {
  const { search, hash } = useLocation();
  return <Navigate to={{ pathname: '/plan/orders', search, hash }} replace />;
};

const ProtectedRoute = ({ children }) => {
  const { userProfile } = useLIFF();
  const { getUserProfile } = useUser();
  const navigate = useNavigate();
  const [status, setStatus] = React.useState('checking'); // checking | ok | error

  const userId = userProfile?.userId;

  const checkUserProfile = React.useCallback(async () => {
    if (!userId) return;
    setStatus('checking');
    const res = await getUserProfile(userId); // เก็บ profile ลง localStorage ให้เอง
    if (res.success && res.data) {
      localStorage.setItem('userId', userId);
      setStatus('ok');
    } else if (res.error) {
      // network/timeout/server error: อย่าส่งไปสมัครใหม่
      setStatus('error');
    } else {
      // ไม่พบผู้ใช้จริง ๆ
      navigate('/register', { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  React.useEffect(() => {
    checkUserProfile();
  }, [checkUserProfile]);

  if (status === 'error') {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh' }}>
        <div className="text-center">
          <i className="fas fa-exclamation-triangle fa-3x text-warning mb-3"></i>
          <p className="text-muted">ไม่สามารถตรวจสอบข้อมูลผู้ใช้ได้ กรุณาลองใหม่</p>
          <button className="btn btn-primary" onClick={checkUserProfile}>
            <i className="fas fa-redo me-2"></i>ลองใหม่
          </button>
        </div>
      </div>
    );
  }

  if (status !== 'ok') {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh', backgroundColor: '#f0f8ef' }}>
        <div className="text-center">
          <i className="fas fa-leaf fa-3x mb-3" style={{ color: '#2d5a3d' }}></i>
          <p className="text-muted fw-bold">กำลังตรวจสอบข้อมูล</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

function App() {
    const env = import.meta.env.VITE_ENV;

  // Initialize VConsole for mobile debugging
  useEffect(() => {
    // Only load VConsole in development or when debug=true is in URL
    if (env === 'development' || window.location.search.includes('debug=true')) {
      // Try to load vconsole dynamically
      import('vconsole').then((VConsole) => {
        new VConsole.default();
      }).catch((error) => {
        console.warn('VConsole not available, loading from CDN:', error);     
        // Fallback: Load VConsole from CDN
        const script = document.createElement('script');
        script.src = 'https://unpkg.com/vconsole@latest/dist/vconsole.min.js';
        script.onload = () => {
          // eslint-disable-next-line no-undef
          new VConsole();
        };
        document.head.appendChild(script);
      });
    }
  }, []);

  return (
    <Router>
      <LIFFAuthGuard>
      <div className="container mt-10 mb-10">
        <Routes>
          <Route path="/" element={<RootRedirect />} />

          {/* Protected Routes */}
          <Route
            path="/plan/orders"
            element={
              <ProtectedRoute>
                <PlanOrders />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports"
            element={
              <ProtectedRoute>
                <Reports />
              </ProtectedRoute>
            }
          />
          <Route
            path="/report/weight"
            element={
              <ProtectedRoute>
                <ReportWeight />
              </ProtectedRoute>
            }
          />
          <Route
            path="/report/delivery"
            element={
              <ProtectedRoute>
                <ReportDelivery />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          
          {/* ✅ Public Route - Register */}
          <Route path="/register" element={<UserRegistration />} />
        </Routes>
      </div>
      </LIFFAuthGuard>
    </Router>
  );
}

export default App;