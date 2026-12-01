import { useState } from 'react';
import moment from 'moment';
import { formatDateShort, formatDateForInput, convertBuddhistToGregorian } from '../utils/dateUtils';
import BottomNavigation from '../Components/BottomNavigation';
import LoadingLeaf from '../Components/LoadingLeaf';
import AppHeader from '../Components/AppHeader';
import axios from "axios";


function ReportWeight() {
  // Get the start and end of the current month
  const getStartOfMonth = () => moment().startOf('month').toDate(); // ✅ แก้เป็น 'month'
  const getEndOfMonth = () => moment().endOf('month').toDate();     // ✅ แก้เป็น 'month'

  const [filteredData, setFilteredData] = useState([]);
  const [startDate, setStartDate] = useState(formatDateForInput(getStartOfMonth())); // Start date for API calls
  const [endDate, setEndDate] = useState(formatDateForInput(getEndOfMonth())); // End date for API calls
  const [loading, setLoading] = useState(false); // State variable for loading indicator
  const [loseError, setLoseError] = useState(false); // โหลดข้อมูลของเสียไม่สำเร็จ
  const [loseData, setLoseData] = useState([]); // ข้อมูลจาก action "lose"
  const apiUrl = import.meta.env.VITE_SHEET_FARM_API_KEY;
  const apiProductionUrl = import.meta.env.VITE_SHEET_PRODUCTION_VOLUME_API_KEY;

  const onGetReport = async () => { 
    try {
      let farmCode = null;
      let userStatus = null;
      const profile = localStorage.getItem('profile') || null;

      if (profile) {
        try {
          const profileData = JSON.parse(profile);
          farmCode = profileData.FarmCode || null;
          userStatus = profileData.Status || null;
        } catch (error) {
          console.error("Error parsing profile:", error)
           return null;
        }
      }

      if (!farmCode || !userStatus || userStatus !== 'active') {
        return null;
      }

      // ✅ แปลง Buddhist date string เป็น Gregorian date string ก่อนส่ง API
      const gregorianStartDate = convertBuddhistToGregorian(startDate);
      const gregorianEndDate = convertBuddhistToGregorian(endDate);
      const response = await axios.get(apiUrl, {
       params: {
        action: "get-farm-weight-report",
        farmCode,
        startDate: gregorianStartDate, // ✅ ใช้ string ที่แปลงแล้ว
        endDate: gregorianEndDate,     // ✅ ใช้ string ที่แปลงแล้ว
      },
        timeout: 30000,
      });
      return response.data;
    } catch (error) {
      console.error("Error fetching orders:", error);
      return []; // ✅ return empty array แทน null
    }
  };

  const onGetLose = async () => {
    try {
      let profileData = null;
      try {
        profileData = JSON.parse(localStorage.getItem('profile') || 'null');
      } catch (e) {
        console.error("Error parsing profile:", e);
      }
      const farmCode = profileData?.FarmCode || null;
      if (!farmCode || profileData?.Status !== 'active') {
        return []; // ไม่มีสิทธิ์/ไม่มีฟาร์ม = ไม่มีข้อมูล (ไม่ใช่ error)
      }

      const gregorianStartDate = convertBuddhistToGregorian(startDate);
      const gregorianEndDate = convertBuddhistToGregorian(endDate);
      const response = await axios.get(apiProductionUrl, {
        params: {
          action: "lose",
          farmCode,
          startDate: gregorianStartDate,
          endDate: gregorianEndDate,
        },
        timeout: 30000,
      });
      return response.data;
    } catch (error) {
      console.error("Error fetching lose data:", error);
      return null; // null = โหลดไม่สำเร็จ (ต่างจาก [] = ไม่มีข้อมูล)
    }
  };

  // Function to handle filtering
  const handleFilter = async () => {
    setLoading(true);
    try {
      const [reportResult, loseResult] = await Promise.all([onGetReport(), onGetLose()]);
      let result = reportResult;
      // กรองเฉพาะรายการที่ "สาเหตุ" เป็น "เคลมไร่"
      setLoseError(loseResult === null);
      const claimFarmData = Array.isArray(loseResult)
        ? loseResult.filter(item => String(item["สาเหตุ"] ?? '').trim() === 'เคลมไร่')
        : [];
      setLoseData(claimFarmData);

      if (result && result.length > 0) {
        result = result.map(item => ({
          genId: item['GenId'],
          deliveryDate: item['วันที่สั่ง'],
          vegetableType: item["ประเภทผัก"] || '',
          plannedQuantity: parseFloat(item["แผน"]) || 0,
          farmQuantity: item["ยอดชั่งหน้าสวน"] ? parseFloat(item["ยอดชั่งหน้าสวน"]) : null,
          actualQuantity: Number.isFinite(parseFloat(item["ส่งจริง"])) ? parseFloat(item["ส่งจริง"]) : null
        }));

        // Sort โดยแปลง string date เป็น Date object ชั่วคราว
        result.sort((a, b) => new Date(a.deliveryDate) - new Date(b.deliveryDate));
        setFilteredData(result);
      } else {
        setFilteredData([]);
      }
    } finally {
      setLoading(false);
    }
  };

  // ปัดทศนิยม 2 ตำแหน่ง และตัด 0 ท้ายทิ้ง
  const formatQty = (n) => String(parseFloat(n.toFixed(2)));

  // รวมยอดเคลมไร่ ตาม MapCode ของ lose (MapCode ซ้ำ → รวมจำนวน) แล้วจับคู่กับ GenId ของรายงาน
  const claimTotals = loseData.reduce((acc, item) => {
    const mapCode = item["MapCode"];
    if (!mapCode) return acc;
    acc[mapCode] = (acc[mapCode] || 0) + (parseFloat(item["จำนวน"]) || 0);
    return acc;
  }, {});

  // Function to handle form reset
  const handleReset = () => {
    setStartDate(formatDateForInput(getStartOfMonth())); // ✅ รีเซ็ตเป็นวันแรกของเดือน
    setEndDate(formatDateForInput(getEndOfMonth()));     // ✅ รีเซ็ตเป็นวันสุดท้ายของเดือน
    setFilteredData([]);
  };

  const hasData = filteredData.length > 0;

  return (
    <div style={{ paddingBottom: '90px' }}>
      <div className="container-fluid px-2 px-md-3 pt-0 mt-2" style={{ maxWidth: 720 }}>
        <AppHeader title="รายงานน้ำหนัก" />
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
              <i className="fas fa-weight-hanging me-2"></i>
              รายการน้ำหนัก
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
                    <th scope="col" style={{ width: '20%', whiteSpace: 'nowrap' }}>วันที่ส่ง</th>
                    <th scope="col" style={{ width: '20%', whiteSpace: 'nowrap' }}>ผัก</th>
                    <th scope="col" className="text-end" style={{ width: '12%', whiteSpace: 'nowrap' }}>แผน</th>
                    <th scope="col" className="text-end" style={{ width: '12%', whiteSpace: 'nowrap' }}>หน้าสวน</th>
                    <th scope="col" className="text-end" style={{ width: '12%', whiteSpace: 'nowrap' }}>ส่งจริง</th>
                    <th scope="col" className="text-end" style={{ width: '12%', whiteSpace: 'nowrap' }}>ของเสีย{loseError && <i className="fas fa-exclamation-triangle text-warning ms-1" title="โหลดข้อมูลของเสียไม่สำเร็จ"></i>}</th>
                    <th scope="col" className="text-end" style={{ width: '12%', whiteSpace: 'nowrap' }}>คงเหลือ</th>
                  </tr>
                </thead>
                <tbody>
                  {hasData ? (
                    filteredData.map((item, index) => (
                      <tr key={index}>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {formatDateShort(item.deliveryDate)}
                        </td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {item.vegetableType}
                        </td>
                        <td className="text-end fw-bold text-primary" style={{ whiteSpace: 'nowrap' }}>
                          {item.plannedQuantity}
                        </td>
                        <td className="text-end fw-bold text-warning" style={{ whiteSpace: 'nowrap' }}>
                          {Number.isFinite(item.farmQuantity) ? item.farmQuantity : '-'}
                        </td>
                        <td className="text-end fw-bold text-success" style={{ whiteSpace: 'nowrap' }}>
                          {item.actualQuantity == null ? '-' : item.actualQuantity}
                        </td>
                        {/* ของเสีย = ยอดเคลมไร่ (action "lose") */}
                        <td className="text-end fw-bold text-danger" style={{ whiteSpace: 'nowrap' }}>
                          {claimTotals[item.genId] ? formatQty(claimTotals[item.genId]) : '-'}
                        </td>
                        {/* คงเหลือ = ส่งจริง - ของเสีย */}
                        <td className="text-end fw-bold text-secondary" style={{ whiteSpace: 'nowrap' }}>
                          {item.actualQuantity == null
                            ? '-'
                            : formatQty(item.actualQuantity - (claimTotals[item.genId] || 0))}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="7" className="text-center py-4">
                        <div className="text-muted">
                          <i className="fas fa-info-circle fa-2x mb-2 d-block"></i>
                          ไม่พบข้อมูลในช่วงวันที่ที่เลือก
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <BottomNavigation activeTab="report-weight" />
      </div>
    </div>
  );
}

export default ReportWeight;
