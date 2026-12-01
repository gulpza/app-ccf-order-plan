import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLIFF } from '../hooks/useLIFF';
import BottomNavigation from '../Components/BottomNavigation';

const THEME = {
  dark: '#2d5a3d',
  light: '#6cb866',
  soft: '#eef7ec',
  border: '#d6ebd3'
};

const formatDate = (value) => {
  if (!value) return '-';
  const d = new Date(value);
  if (isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
};

// แถวข้อมูล 1 รายการ: ไอคอนวงกลม + หัวข้อ + ค่า
const InfoRow = ({ icon, color = THEME.dark, label, value, small, last }) => (
  <div
    className="d-flex align-items-center py-3"
    style={{ borderBottom: last ? 'none' : `1px solid ${THEME.soft}` }}
  >
    <div
      className="d-flex align-items-center justify-content-center flex-shrink-0 me-3"
      style={{
        width: 40,
        height: 40,
        borderRadius: '50%',
        backgroundColor: `${color}1a`,
        color
      }}
    >
      <i className={`fas ${icon}`}></i>
    </div>
    <div className="flex-grow-1" style={{ minWidth: 0 }}>
      <div className="text-muted" style={{ fontSize: '0.9rem' }}>{label}</div>
      <div
        className="fw-semibold text-break"
        style={{ fontSize: small ? '0.85rem' : '1.15rem', color: '#212529' }}
      >
        {value || '-'}
      </div>
    </div>
  </div>
);

const Profile = () => {
  const navigate = useNavigate();
  const { userProfile } = useLIFF();

  const [userData, setUserData] = useState({
    name: '',
    phone: '',
    email: userProfile?.email || '-',
    location: '',
    farmName: '',
    address: '',
    userName: userProfile?.displayName ?? '-',
    displayName: '',
    joinDate: '',
    status: '',
    farmCode: '',
    userType: '',
    latestDate: '',
    lineId: '',
    rating: 5.0
  });
  const [error, setError] = useState(null);

  const getStatusLabel = (status) => {
    const statusMap = {
      'active': 'ปกติ',
      'inactive': 'ยกเลิก',
      'wait-approve': 'รออนุมัติ'
    };
    return statusMap[status] || status;
  };

  const getStatusColor = (status) => {
    const colorMap = {
      'active': '#28a745',
      'inactive': '#dc3545',
      'wait-approve': '#ffc107'
    };
    return colorMap[status] || '#6c757d';
  };

  useEffect(() => {
    const loadProfileFromLocalStorage = () => {
      try {
        const profileData = localStorage.getItem('profile');

        if (profileData) {
          const parsedProfile = JSON.parse(profileData);

          setUserData(prevData => ({
            ...prevData,
            name: parsedProfile.Name || '',
            phone: parsedProfile.Phone || '',
            farmName: parsedProfile.FarmName || '',
            address: parsedProfile.Address || '',
            rating: parsedProfile.Rating || '',
            status: parsedProfile.Status || '',
            farmCode: parsedProfile.FarmCode || '',
            userType: parsedProfile.UserType || '',
            lineId: parsedProfile.LineId || '',
            displayName: parsedProfile.DisplayName || '',
            joinDate: parsedProfile.CreatedDate || '',
            latestDate: parsedProfile.LatestDate || ''
          }));
        } else {
          console.error('❌ No profile found in localStorage');
          setError('ไม่พบข้อมูลผู้ใช้');
          navigate('/register');
        }
      } catch (error) {
        console.error('❌ Error loading profile from localStorage:', error);
        setError('เกิดข้อผิดพลาดในการโหลดข้อมูลผู้ใช้');
      }
    };

    loadProfileFromLocalStorage();
  }, []);

  if (error) {
    return (
      <div className="container-fluid px-2 px-md-3 py-3">
        <div className="alert alert-danger" role="alert">
          <h4 className="alert-heading">เกิดข้อผิดพลาด</h4>
          <p>{error}</p>
          <hr />
          <button className="btn btn-outline-danger" onClick={() => navigate('/register')}>
            ไปหน้าลงทะเบียน
          </button>
        </div>
      </div>
    );
  }

  const statusColor = getStatusColor(userData.status);

  return (
    <div style={{ backgroundColor: '#f6f9f5', minHeight: '100vh', paddingBottom: '90px' }}>
      {/* Hero banner */}
      <div
        style={{
          background: `linear-gradient(135deg, ${THEME.dark}, ${THEME.light})`,
          height: 130,
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28
        }}
      />

      <div className="container-fluid px-3" style={{ marginTop: -70, maxWidth: 720 }}>
        {/* Identity card */}
        <div
          className="card border-0 text-center mb-3"
          style={{ borderRadius: 20, boxShadow: '0 6px 20px rgba(45,90,61,0.15)' }}
        >
          <div className="card-body pt-0 pb-4 px-3">
            <div
              className="rounded-circle mx-auto d-flex align-items-center justify-content-center overflow-hidden"
              style={{
                width: 96,
                height: 96,
                marginTop: -48,
                border: '4px solid #fff',
                background: `linear-gradient(135deg, ${THEME.dark}, ${THEME.light})`,
                color: '#fff',
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
              }}
            >
              {userProfile?.pictureUrl ? (
                <img
                  src={userProfile.pictureUrl}
                  alt="LINE Profile"
                  className="w-100 h-100"
                  style={{ objectFit: 'cover' }}
                />
              ) : (
                <i className="fas fa-user fa-2x"></i>
              )}
            </div>

            <h5 className="fw-bold fs-4 mt-3 mb-1" style={{ color: THEME.dark }}>
              <i className="fas fa-seedling me-2"></i>
              {userData.farmName || '-'}
            </h5>
            <div className="text-muted mb-3" style={{ fontSize: '1.1rem' }}>
              {userData.name}
            </div>

            <div className="d-flex justify-content-center align-items-center gap-2 flex-wrap">
              <span
                className="badge rounded-pill px-3 py-2"
                style={{
                  backgroundColor: `${statusColor}22`,
                  color: statusColor === '#ffc107' ? '#9a7400' : statusColor,
                  border: `1px solid ${statusColor}55`,
                  fontSize: '0.95rem'
                }}
              >
                <i className="fas fa-circle me-1" style={{ fontSize: '0.5rem', verticalAlign: 'middle' }}></i>
                {getStatusLabel(userData.status) || '-'}
              </span>
              <span
                className="badge rounded-pill px-3 py-2"
                style={{ backgroundColor: '#fff8e1', color: '#9a7400', border: '1px solid #ffe08a', fontSize: '0.95rem' }}
              >
                <i className="fas fa-star me-1" style={{ color: '#ffc107' }}></i>
                {userData.rating || '-'}
              </span>
            </div>

            {/* Quick stats */}
            <div
              className="row g-0 mt-4 text-center"
              style={{ backgroundColor: THEME.soft, borderRadius: 14 }}
            >
              <div className="col-4 py-2" style={{ borderRight: `1px solid ${THEME.border}` }}>
                <div className="text-muted" style={{ fontSize: '0.8rem' }}>รหัสฟาร์ม</div>
                <div className="fw-bold" style={{ color: THEME.dark, fontSize: '1.05rem' }}>
                  {userData.farmCode || '-'}
                </div>
              </div>
              <div className="col-4 py-2" style={{ borderRight: `1px solid ${THEME.border}` }}>
                <div className="text-muted" style={{ fontSize: '0.8rem' }}>ประเภท</div>
                <div className="fw-bold" style={{ color: THEME.dark, fontSize: '1.05rem' }}>
                  {userData.userType || '-'}
                </div>
              </div>
              <div className="col-4 py-2">
                <div className="text-muted" style={{ fontSize: '0.8rem' }}>สมาชิกตั้งแต่</div>
                <div className="fw-bold" style={{ color: THEME.dark, fontSize: '1.05rem' }}>
                  {formatDate(userData.joinDate)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Personal info card */}
        <div
          className="card border-0 mb-3"
          style={{ borderRadius: 20, boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}
        >
          <div className="card-body px-3 py-3">
            <h6 className="fw-bold mb-1" style={{ color: THEME.dark }}>
              <i className="fas fa-address-card me-2"></i>
              ข้อมูลส่วนตัว
            </h6>

            <InfoRow icon="fa-user" color="#0d6efd" label="ชื่อ" value={userData.name} />
            <InfoRow
              icon="fa-phone"
              color="#198754"
              label="เบอร์โทรศัพท์"
              value={
                userData.phone ? (
                  <a href={`tel:${userData.phone}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                    {userData.phone}
                  </a>
                ) : '-'
              }
            />
            <InfoRow icon="fa-map-marker-alt" color="#dc3545" label="ที่อยู่" value={userData.address} />

            {/* LINE ID with copy */}
            <div className="d-flex align-items-center py-3">
              <div
                className="d-flex align-items-center justify-content-center flex-shrink-0 me-3"
                style={{ width: 40, height: 40, borderRadius: '50%', backgroundColor: '#06c7551a', color: '#06c755' }}
              >
                <i className="fab fa-line fa-lg"></i>
              </div>
              <div className="flex-grow-1" style={{ minWidth: 0 }}>
                <div className="text-muted" style={{ fontSize: '0.9rem' }}>LINE User ID</div>
                <div className="fw-semibold text-break" style={{ fontSize: '0.85rem' }}>
                  {userData.lineId || 'ไม่พบข้อมูล'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center py-3">
          <div className="d-flex align-items-center justify-content-center mb-1">
            <i className="fas fa-leaf me-2" style={{ color: THEME.dark }}></i>
            <span className="fw-bold" style={{ color: THEME.dark }}>CCF ฟาร์มแพลน</span>
          </div>
          <div className="text-muted small">
            <i className="fas fa-code-branch me-1"></i>
            Version 1.2.0
          </div>
          <div className="text-muted small mt-1">© 2026 CCF. All rights reserved.</div>
        </div>
      </div>

      <BottomNavigation activeTab="profile" />
    </div>
  );
};

export default Profile;
