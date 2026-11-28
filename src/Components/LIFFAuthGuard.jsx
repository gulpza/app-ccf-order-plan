import { useLIFF } from '../hooks/useLIFF';

const LIFFAuthGuard = ({ children }) => {
  const { 
    isReady: liffReady, 
    isLoggedIn, 
    isLoading,
    login,
    error
  } = useLIFF();

  // Show loading while LIFF is initializing
  if (!liffReady && !error) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh', backgroundColor: '#f0f8ef' }}>
        <div className="text-center">
          <i className="fas fa-leaf fa-3x mb-3" style={{ color: '#2d5a3d' }}></i>
          <p className="text-muted small mb-0">กำลังเชื่อมต่อ LINE...</p>
        </div>
      </div>
    );
  }

  // Show error if LIFF failed to initialize
  if (error) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh' }}>
        <div className="text-center">
          <i className="fas fa-exclamation-triangle fa-3x text-warning mb-3"></i>
          <h5 className="text-danger">เกิดข้อผิดพลาดในการเชื่อมต่อ</h5>
          <p className="text-muted">{error}</p>
          <button 
            className="btn btn-primary"
            onClick={() => window.location.reload()}
          >
            <i className="fas fa-redo me-2"></i>
            ลองใหม่
          </button>
        </div>
      </div>
    );
  }

  // Show login screen if not logged in
  if (!isLoggedIn) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh', backgroundColor: '#f0f8ef' }}>
        <div className="card shadow-lg border-0" style={{ maxWidth: '400px', borderRadius: '15px' }}>
          <div className="card-body p-4 text-center">
            <div className="mb-4">
              <i className="fas fa-leaf fa-3x mb-3" style={{ color: '#2d5a3d' }}></i>
              <h4 className="fw-bold" style={{ color: '#2d5a3d' }}>CCF Order Plan</h4>
              <p className="text-muted small">ระบบจัดการแผนการส่งผัก</p>
            </div>

            <div className="mb-4">
              <h5 className="text-dark mb-3">ต้องการเข้าสู่ระบบ</h5>
              <p className="text-muted small">
                กรุณาเข้าสู่ระบบผ่าน LINE เพื่อใช้งานแอปพลิเคชัน
              </p>
            </div>

            <div className="d-grid gap-2">
              <button 
                className="btn btn-success btn-lg"
                disabled={isLoading}
                onClick={login}
                style={{ 
                  background: 'linear-gradient(135deg, #06c755, #00b04f)', 
                  border: 'none',
                  borderRadius: '10px'
                }}
              >
                <i className="fab fa-line me-2"></i>
                เข้าสู่ระบบด้วย LINE
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // User is logged in, show the protected content
  return <>{children}</>;
};

export default LIFFAuthGuard;