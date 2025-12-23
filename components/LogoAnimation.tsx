
import React, { useEffect, useState } from 'react';

interface Props {
  onFinish: () => void;
}

const LogoAnimation: React.FC<Props> = ({ onFinish }) => {
  const [phase, setPhase] = useState(0);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 500);
    const t2 = setTimeout(() => setPhase(2), 1500);
    const t3 = setTimeout(() => setPhase(3), 2500);
    const t4 = setTimeout(() => {
      setPhase(4);
      setIsExiting(true);
    }, 4500);
    const t5 = setTimeout(() => onFinish(), 6000); // Increased time for smooth exit

    return () => {
      clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); clearTimeout(t4); clearTimeout(t5);
    };
  }, [onFinish]);

  return (
    <div className={`fixed inset-0 flex flex-col items-center justify-center bg-[#050505] z-[200] transition-opacity duration-[1500ms] ease-in-out ${isExiting ? 'opacity-0' : 'opacity-100'}`}>
      {/* Background soft nebula glow */}
      <div className={`absolute inset-0 transition-opacity duration-[2000ms] ${phase >= 1 ? 'opacity-20' : 'opacity-0'}`}>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-sky-500/10 blur-[150px] rounded-full" />
      </div>

      <div className={`relative flex flex-col items-center transition-transform duration-[2000ms] ease-out ${isExiting ? 'scale-105' : 'scale-100'}`}>
        {/* The "Corridor" Line */}
        <div 
          className={`h-[1px] bg-white/40 transition-all duration-[1500ms] ease-out shadow-[0_0_15px_rgba(255,255,255,0.2)] ${phase >= 1 ? 'w-64' : 'w-0'}`} 
        />

        <div className="flex items-baseline gap-4 mt-8">
          {/* Main Title Parts */}
          <span 
            className={`text-4xl md:text-5xl font-light tracking-[0.2em] transition-all duration-[1200ms] ${phase >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
            style={{ textShadow: '0 0 40px rgba(255,255,255,0.4)' }}
          >
            4.22
          </span>
          
          <span 
            className={`text-2xl md:text-3xl font-light tracking-[0.5em] text-white/80 transition-all duration-[1200ms] delay-500 ${phase >= 3 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
          >
            光年回廊
          </span>
        </div>

        {/* Subtitle / English Title */}
        <div 
          className={`mt-4 text-[9px] tracking-[1em] uppercase font-bold text-sky-300/40 transition-opacity duration-[1500ms] ${phase >= 3 ? 'opacity-100' : 'opacity-0'}`}
        >
          Light Year Corridor
        </div>

        {/* Pulsing Handshake Icon/Symbol */}
        <div className={`mt-14 transition-all duration-[2000ms] ${phase >= 1 ? 'opacity-100 scale-100' : 'opacity-0 scale-50'}`}>
          <div className="relative">
            <div className="absolute inset-0 w-8 h-8 -left-4 -top-4 rounded-full border border-sky-400/20 animate-ping" />
            <div className="absolute inset-0 w-8 h-8 -left-4 -top-4 rounded-full border border-sky-400/10 animate-pulse delay-700" />
            <div className="w-0.5 h-16 bg-gradient-to-b from-transparent via-white to-transparent opacity-40 shadow-[0_0_10px_white]" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default LogoAnimation;
