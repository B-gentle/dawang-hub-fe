export default function Loading() {
  return (
    <div className="min-h-[70vh] w-full flex flex-col items-center justify-center bg-white px-4 font-sans">
      <style>{`
        @keyframes gmLogoDraw {
          0% {
            stroke-dashoffset: 100;
            opacity: 0;
          }
          12% {
            opacity: 1;
          }
          50% {
            stroke-dashoffset: 0;
            opacity: 1;
          }
          82% {
            stroke-dashoffset: 0;
            opacity: 1;
          }
          100% {
            stroke-dashoffset: -100;
            opacity: 0;
          }
        }

        .gm-draw {
          stroke-dasharray: 100;
          stroke-dashoffset: 100;
          animation: gmLogoDraw 2.6s cubic-bezier(0.65, 0, 0.35, 1) infinite;
        }

        .gm-s1 { animation-delay: 0.00s; }
        .gm-s2 { animation-delay: 0.08s; }
        .gm-s3 { animation-delay: 0.16s; }
        .gm-s4 { animation-delay: 0.24s; }
        .gm-s5 { animation-delay: 0.32s; }
        .gm-s6 { animation-delay: 0.40s; }
      `}</style>

      <div className="flex flex-col items-center gap-4 text-center">
        {/* Exact Shopping Cart + D/G Monogram from logo-nobg.png */}
        <svg
          width="124"
          height="104"
          viewBox="0 0 180 150"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-label="GlobexMall Loading"
          className="overflow-visible"
        >
          {/* 1. Outer "D" Frame (Black) */}
          <path
            d="M 73 48 L 73 24 L 98 24 C 132 24, 150 48, 150 78 C 150 108, 132 132, 98 132 L 88 132"
            stroke="#0F0F0F"
            strokeWidth="7.5"
            strokeLinecap="square"
            strokeLinejoin="round"
            pathLength={100}
            className="gm-draw gm-s1"
          />

          {/* 2. Cart Handle, Left Side & Bottom Tray (Black) */}
          <path
            d="M 30 24 L 49 27 L 65 98 C 56 100, 56 114, 67 114 L 122 114"
            stroke="#0F0F0F"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={100}
            className="gm-draw gm-s2"
          />

          {/* 3. Cart Basket Top Rail & Inner Vertical Rib (Black) */}
          <path
            d="M 55 54 L 102 54"
            stroke="#0F0F0F"
            strokeWidth="6.5"
            strokeLinecap="round"
            pathLength={100}
            className="gm-draw gm-s3"
          />
          <path
            d="M 78 54 L 87 95"
            stroke="#0F0F0F"
            strokeWidth="6.5"
            strokeLinecap="round"
            pathLength={100}
            className="gm-draw gm-s3"
          />

          {/* 4. Inner Bronze/Copper Accent Hook & Lower Stem (#7A4E2D) */}
          <path
            d="M 106 67 L 111 54 L 134 54 L 128 73"
            stroke="#7A4E2D"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={100}
            className="gm-draw gm-s4"
          />
          <path
            d="M 105 84 L 102 93"
            stroke="#7A4E2D"
            strokeWidth="6.5"
            strokeLinecap="round"
            pathLength={100}
            className="gm-draw gm-s4"
          />

          {/* 5. Basket Mid Bar & Lower Right Frame (Black) */}
          <path
            d="M 96 73 L 128 73 L 121 93 L 65 98"
            stroke="#0F0F0F"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={100}
            className="gm-draw gm-s5"
          />

          {/* 6. Cart Wheel (Bronze/Copper #7A4E2D) */}
          <circle
            cx="75"
            cy="126"
            r="7.5"
            stroke="#7A4E2D"
            strokeWidth="6.5"
            pathLength={100}
            className="gm-draw gm-s6"
          />
        </svg>

        {/* Subtle Tracking Label */}
        <span className="text-[10px] font-medium tracking-[0.38em] text-[#76726E] uppercase animate-pulse">
          LOADING...
        </span>
      </div>
    </div>
  );
}
