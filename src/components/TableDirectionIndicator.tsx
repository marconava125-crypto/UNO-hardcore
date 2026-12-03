import React from 'react';

interface TableDirectionIndicatorProps {
  direction: 1 | -1;
  className?: string;
}

export const TableDirectionIndicator: React.FC<TableDirectionIndicatorProps> = ({
  direction,
  className = '',
}) => {
  const isClockwise = direction === 1;

  return (
    <div
      className={`inline-flex items-center justify-center select-none pointer-events-none ${className}`}
      title={isClockwise ? 'Sentido de giro: Derecha (Horario)' : 'Sentido de giro: Izquierda (Anti-horario)'}
    >
      {/* Outer Glowing Circle Ring */}
      <div
        className={`relative w-10 h-10 xs:w-11 xs:h-11 rounded-full border-2 flex items-center justify-center shadow-xl backdrop-blur-md transition-all duration-300 ${
          isClockwise
            ? 'border-amber-400 bg-slate-950/90 text-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.55)]'
            : 'border-cyan-400 bg-slate-950/90 text-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.55)]'
        }`}
      >
        {/* Center rotating arrows */}
        <div
          className={`w-6 h-6 xs:w-7 xs:h-7 flex items-center justify-center ${
            isClockwise ? 'animate-spin-slow' : 'animate-reverse-spin-slow'
          }`}
        >
          {isClockwise ? (
            /* CLOCKWISE: Arrows rotating to the right */
            <svg
              viewBox="0 0 36 36"
              className="w-full h-full fill-current"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Top half arc heading clockwise to the right */}
              <path
                d="M 9 18 A 9 9 0 0 1 16 9"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <polygon points="14,4 23,9 14,14" />

              {/* Bottom half arc heading clockwise to the left */}
              <path
                d="M 27 18 A 9 9 0 0 1 20 27"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <polygon points="22,32 13,27 22,22" />
            </svg>
          ) : (
            /* COUNTER-CLOCKWISE: Arrows rotating to the left */
            <svg
              viewBox="0 0 36 36"
              className="w-full h-full fill-current"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Top half arc heading counter-clockwise to the left */}
              <path
                d="M 27 18 A 9 9 0 0 0 20 9"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <polygon points="22,4 13,9 22,14" />

              {/* Bottom half arc heading counter-clockwise to the right */}
              <path
                d="M 9 18 A 9 9 0 0 0 16 27"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <polygon points="14,32 23,27 14,22" />
            </svg>
          )}
        </div>
      </div>
    </div>
  );
};
