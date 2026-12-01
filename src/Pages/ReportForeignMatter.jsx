import React, { useState } from 'react';
import moment from 'moment';
import { formatDateShort, formatDateForInput, convertBuddhistToGregorian } from '../utils/dateUtils';
import BottomNavigation from '../Components/BottomNavigation';
import LoadingLeaf from '../Components/LoadingLeaf';
import AppHeader from '../Components/AppHeader';
import axios from "axios";

// คอลัมน์ในข้อมูลที่เป็นชนิดสิ่งแปลกปลอม (ค่าเป็นจำนวนที่พบ)
const FOREIGN_MATTER_TYPES = [
  'หนอน/แมลง', 'รังหนอน', 'รังไข่', 'เส้นด้าย', 'หญ้า', 'เส้นผม', 'เส้นขน', 'ขนสัตว์',
  'พลาสติก', 'ขนนก', 'ปลิง/ทาก/ไส้เดือน', 'ตั๊กแตน/แมลงปีกแข็ง', 'เศษถุงมือ', 'หนังยาง',
];

function ReportForeignMatter() {
  const getStartOfMonth = () => moment().startOf('month').toDate();
  const getEndOfMonth = () => moment().endOf('month').toDate();

  const [filteredData, setFilteredData] = useState([]);
  const [startDate, setStartDate] = useState(formatDateForInput(getStartOfMonth()));
  const [endDate, setEndDate] = useState(formatDateForInput(getEndOfMonth()));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [noAccess, setNoAccess] = useState(false); // ไม่มีสิทธิ์/ไม่มีรหัสไร่ (ไม่ได้เรียก API)
  const [expanded, setExpanded] = useState({}); // index แถวที่กางรายละเอียด
  const apiForeignMatterUrl = import.meta.env.VITE_SHEET_FOREIGN_MATTER_API_KEY;

  const getFarmCode = () => {
    try {
      const profileData = JSON.parse(localStorage.getItem('profile') || 'null');
      if (profileData?.Status !== 'active') return null;
      return String(profileData?.FarmCode ?? '').trim() || null;
    } catch (e) {
      console.error("Error parsing profile:", e);
      return null;
    }
  };

  const handleFilter = async () => {
    setLoading(true);
    setError(false);
    setNoAccess(false);
    try {
      const farmCode = getFarmCode();
      if (!farmCode) {
        setNoAccess(true);
        setFilteredData([]);
        return;
      }

      const response = await axios.get(apiForeignMatterUrl, {
        params: {
          action: "foreign-matter",
          farmCode: farmCode,
          startDate: convertBuddhistToGregorian(startDate),
          endDate: convertBuddhistToGregorian(endDate),
        },
        timeout: 60000, // API ช้า (~5 วินาทีขึ้นไป)
      });

      if (!Array.isArray(response.data)) {
        throw new Error('Unexpected response');
      }

      // group by InputRawmatCode: รวมจำนวนสิ่งแปลกปลอม ส่วนจำนวนที่ส่งใช้ค่าเดียว (ไม่บวกซ้ำ)
      const groups = new Map();
      response.data
        // กันไว้อีกชั้น เผื่อ API คืนข้อมูลไร่อื่น
        .filter(item => String(item['รหัสไร่'] ?? '').trim() === farmCode)
        .forEach((item, i) => {
          const code = String(item['InputRawmatCode'] ?? '').trim();
          // ไม่มีรหัส → แยกเป็นแถวของตัวเอง ไม่รวมมั่วกัน
          const key = code || `no-code-${i}`;
          let g = groups.get(key);
          if (!g) {
            g = {
              key,
              receiveDate: item['วันที่รับผัก'],
              vegetableType: item['ประเภทผัก'] || '',
              quantity: item['จำนวนที่ส่ง'],
              counts: new Map(), // ชื่อสิ่งแปลกปลอม -> จำนวนรวม
            };
            groups.set(key, g);
          }
          const bump = (map, name, n) => map.set(name, (map.get(name) || 0) + n);
          FOREIGN_MATTER_TYPES.forEach(name => {
            const raw = item[name];
            const n = parseFloat(raw) || 0;
            if (n > 0) bump(g.counts, name, n);
          });
        });

      // แสดงเฉพาะกลุ่มที่พบสิ่งแปลกปลอมอย่างน้อยหนึ่งอย่าง
      const rows = [...groups.values()]
        .map(g => ({
          ...g,
          total: [...g.counts.values()].reduce((s, n) => s + n, 0),
        }))
        .filter(r => r.total > 0);

      rows.sort((a, b) => new Date(a.receiveDate) - new Date(b.receiveDate));
      setExpanded({});
      setFilteredData(rows);
    } catch (err) {
      console.error("Error fetching foreign matter data:", err);
      setError(true);
      setFilteredData([]);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setStartDate(formatDateForInput(getStartOfMonth()));
    setEndDate(formatDateForInput(getEndOfMonth()));
    setFilteredData([]);
    setExpanded({});
    setError(false);
    setNoAccess(false);
  };

  const hasData = filteredData.length > 0;

  return (
    <div style={{ paddingBottom: '90px' }}>
      <div className="container-fluid px-2 px-md-3 pt-0 mt-2" style={{ maxWidth: 720 }}>
        <AppHeader title="บันทึกสิ่งแปลกปลอม" />
        {loading && (
          <div
            className="position-fixed top-0 start-0 w-100 h-100 d-flex justify-content-center align-items-center"
            style={{ backgroundColor: 'rgba(217, 215, 215, 0.6)', zIndex: 9999, backdropFilter: 'blur(2px)' }}
          >
            <div className="text-center bg-white rounded-3 shadow-lg p-4" style={{ minWidth: '200px' }}>
              <LoadingLeaf className="mb-3" size={56} />
              <div className="text-muted fw-medium">กำลังโหลดข้อมูล...</div>
            </div>
          </div>
        )}

        {/* ตัวกรอง */}
        <div className="card border-0 mb-3" style={{ borderRadius: 16, boxShadow: '0 2px 10px rgba(0,0,0,0.06)' }}>
          <div className="card-body p-3">
            <div className="fw-bold mb-3" style={{ color: '#2d5a3d' }}>
              <i className="fas fa-filter me-2"></i>
              ตัวกรองข้อมูล
            </div>
            <div className="row g-2">
              <div className="col-6">
                <label htmlFor="startDate" className="form-label small text-muted mb-1">วันที่เริ่ม</label>
                <input
                  type="date"
                  id="startDate"
                  className="form-control"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="col-6">
                <label htmlFor="endDate" className="form-label small text-muted mb-1">วันที่สิ้นสุด</label>
                <input
                  type="date"
                  id="endDate"
                  className="form-control"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  min={startDate}
                />
              </div>
              <div className="col-12 d-flex gap-2 mt-3">
                <button
                  className="btn flex-grow-1 text-white fw-semibold"
                  onClick={handleFilter}
                  style={{ backgroundColor: '#2d5a3d', borderRadius: 10 }}
                >
                  <i className="fas fa-search me-2"></i>
                  ค้นหา
                </button>
                <button
                  className="btn btn-outline-secondary"
                  onClick={handleReset}
                  style={{ borderRadius: 10 }}
                  aria-label="รีเซ็ต"
                >
                  <i className="fas fa-redo me-1"></i>
                  รีเซ็ต
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* รายการ */}
        <div className="card border-0" style={{ borderRadius: 16, boxShadow: '0 2px 10px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
          <div className="card-header border-0 d-flex justify-content-between align-items-center" style={{ backgroundColor: '#eef7ec' }}>
            <h6 className="mb-0 fw-bold" style={{ color: '#2d5a3d' }}>
              <i className="fas fa-table me-2"></i>
              รายการสิ่งแปลกปลอม
            </h6>
            {hasData && (
              <span className="badge rounded-pill" style={{ backgroundColor: '#2d5a3d' }}>
                {filteredData.length} รายการ
              </span>
            )}
          </div>
          <div className="card-body p-0">
            <div className="table-responsive" style={{ overflowX: 'auto' }}>
              <table className="table table-hover align-middle mb-0">
                <thead style={{ backgroundColor: '#e4f4e2' }}>
                  <tr>
                    <th scope="col" style={{ whiteSpace: 'nowrap' }}>วันที่รับผัก</th>
                    <th scope="col" style={{ whiteSpace: 'nowrap' }}>ประเภทผัก</th>
                    <th scope="col" className="text-end" style={{ whiteSpace: 'nowrap' }}>จำนวนที่ส่ง</th>
                    <th scope="col" className="text-end" style={{ whiteSpace: 'nowrap' }}>รวม</th>
                  </tr>
                </thead>
                <tbody>
                  {hasData ? (
                    filteredData.map((item) => {
                      const index = item.key;
                      const isOpen = !!expanded[index];
                      return (
                        <React.Fragment key={item.key}>
                          <tr
                            onClick={() => setExpanded(prev => ({ ...prev, [index]: !prev[index] }))}
                            style={{ cursor: 'pointer' }}
                            aria-expanded={isOpen}
                          >
                            <td style={{ whiteSpace: 'nowrap' }}>
                              <i className={`fas fa-chevron-${isOpen ? 'down' : 'right'} me-2 text-muted small`}></i>
                              {formatDateShort(item.receiveDate)}
                            </td>
                            <td>{item.vegetableType}</td>
                            <td className="text-end" style={{ whiteSpace: 'nowrap' }}>{item.quantity}</td>
                            <td className="text-end fw-bold text-danger" style={{ whiteSpace: 'nowrap' }}>{item.total}</td>
                          </tr>
                          {isOpen && (
                            <tr style={{ backgroundColor: '#f8fbf7' }}>
                              <td colSpan={4} className="py-2">
                                <div className="d-flex flex-wrap gap-2">
                                  {FOREIGN_MATTER_TYPES.filter(name => item.counts.has(name)).map(name => (
                                    <span key={name} className="badge rounded-pill bg-white border text-dark fw-normal px-3 py-2">
                                      {name} <span className="fw-bold text-danger ms-1">{item.counts.get(name)}</span>
                                    </span>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={4} className="text-center py-4">
                        <div className="text-muted">
                          <i className={`fas ${error || noAccess ? 'fa-exclamation-triangle text-warning' : 'fa-info-circle'} fa-2x mb-2 d-block`}></i>
                          {error
                            ? 'โหลดข้อมูลไม่สำเร็จ กรุณาลองใหม่'
                            : noAccess
                              ? 'ไม่มีสิทธิ์เข้าถึงข้อมูล หรือไม่พบรหัสไร่ของผู้ใช้'
                              : 'ไม่พบข้อมูลในช่วงวันที่ที่เลือก'}
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <BottomNavigation activeTab="report-foreign" />
      </div>
    </div>
  );
}

export default ReportForeignMatter;
