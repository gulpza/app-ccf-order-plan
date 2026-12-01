// ไอคอนโหลดรูปใบกระเพรา (SVG) พร้อมอนิเมชันโบกเบา ๆ
const LoadingLeaf = ({ size = 64, className = '' }) => (
  <>
    <style>{`
      @keyframes basil-sway {
        0%, 100% { transform: rotate(-8deg) scale(1); }
        50% { transform: rotate(8deg) scale(1.08); }
      }
      .basil-leaf { transform-origin: 50% 90%; animation: basil-sway 1.4s ease-in-out infinite; }
      @media (prefers-reduced-motion: reduce) { .basil-leaf { animation: none; } }
    `}</style>
    <svg
      className={`basil-leaf ${className}`}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="กำลังโหลด"
    >
      {/* ก้านใบ */}
      <path d="M32 62 L32 54" stroke="#2d5a3d" strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* ตัวใบ: รูปไข่ ปลายแหลม */}
      <path
        d="M32 56 C14 50 8 30 32 4 C56 30 50 50 32 56 Z"
        fill="#4f9a55"
        stroke="#2d5a3d"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* ครึ่งใบด้านขวาสีอ่อนให้ดูมีมิติ */}
      <path d="M32 56 C50 50 56 30 32 4 Z" fill="#6cb866" opacity="0.55" />
      {/* เส้นกลางใบ + เส้นใบย่อย */}
      <g stroke="#e4f4e2" strokeWidth="1.6" strokeLinecap="round" fill="none">
        <path d="M32 54 L32 12" />
        <path d="M32 44 C26 42 22 38 19 33" />
        <path d="M32 44 C38 42 42 38 45 33" />
        <path d="M32 34 C27 32 24 28 22 23" />
        <path d="M32 34 C37 32 40 28 42 23" />
        <path d="M32 24 C29 22 27 19 26 16" />
        <path d="M32 24 C35 22 37 19 38 16" />
      </g>
    </svg>
  </>
);

export default LoadingLeaf;
