import React from 'react';

interface NovelParticlesBackdropProps {
  reduceMotion?: boolean;
  accentColor?: string;
}

const FLOATING_ORBS = [
  { id: 1, left: '6%', top: '12%', size: 6, delay: '0s', duration: '14s', color: '#f472b6' },
  { id: 2, left: '18%', top: '68%', size: 4, delay: '2s', duration: '17s', color: '#c084fc' },
  { id: 3, left: '34%', top: '24%', size: 5, delay: '4s', duration: '15s', color: '#f9a8d4' },
  { id: 4, left: '52%', top: '80%', size: 6, delay: '1s', duration: '19s', color: '#a855f7' },
  { id: 5, left: '67%', top: '18%', size: 4, delay: '3s', duration: '16s', color: '#ec4899' },
  { id: 6, left: '81%', top: '55%', size: 5, delay: '5s', duration: '18s', color: '#d8b4fe' },
  { id: 7, left: '92%', top: '28%', size: 6, delay: '2.5s', duration: '15s', color: '#f472b6' },
  { id: 8, left: '26%', top: '88%', size: 4, delay: '6s', duration: '20s', color: '#e879f9' },
  { id: 9, left: '74%', top: '84%', size: 5, delay: '1.5s', duration: '16s', color: '#f9a8d4' },
  { id: 10, left: '44%', top: '42%', size: 3, delay: '4.5s', duration: '14s', color: '#c084fc' },
];

export const NovelParticlesBackdrop: React.FC<NovelParticlesBackdropProps> = ({
  reduceMotion = false,
  accentColor = '#ec4899',
}) => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      {/* Deep Dark Purple / Obsidian atmospheric base glows */}
      <div
        className="absolute -top-32 -left-24 w-[34rem] h-[34rem] rounded-full blur-[120px] opacity-20"
        style={{
          background: `radial-gradient(circle, ${accentColor} 0%, rgba(88,28,135,0.45) 45%, transparent 75%)`,
        }}
      />
      <div
        className="absolute top-1/3 -right-32 w-[36rem] h-[36rem] rounded-full blur-[130px] opacity-20"
        style={{
          background:
            'radial-gradient(circle, rgba(168,85,247,0.75) 0%, rgba(59,7,100,0.4) 50%, transparent 75%)',
        }}
      />
      <div
        className="absolute -bottom-40 left-1/3 w-[32rem] h-[32rem] rounded-full blur-[130px] opacity-15"
        style={{
          background:
            'radial-gradient(circle, rgba(236,72,153,0.6) 0%, rgba(30,10,60,0.35) 55%, transparent 75%)',
        }}
      />

      {/* Lightweight GPU-friendly floating light particles */}
      {!reduceMotion &&
        FLOATING_ORBS.map((orb) => (
          <span
            key={orb.id}
            className="absolute rounded-full opacity-45 animate-pulse"
            style={{
              left: orb.left,
              top: orb.top,
              width: `${orb.size}px`,
              height: `${orb.size}px`,
              backgroundColor: orb.color,
              boxShadow: `0 0 ${orb.size * 3}px ${orb.color}`,
              animationDelay: orb.delay,
              animationDuration: orb.duration,
            }}
          />
        ))}
    </div>
  );
};
