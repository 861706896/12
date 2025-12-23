
import React, { useEffect, useState } from 'react';

interface Props {
  onFinish: () => void;
}

const IntroScreen: React.FC<Props> = ({ onFinish }) => {
  const [visible, setVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    // Starts fading in almost immediately to catch the tail of LogoAnimation's fade out
    const timer = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  const handleInitiate = () => {
    setIsExiting(true);
    setTimeout(onFinish, 1500);
  };

  return (
    <div className={`flex flex-col items-center justify-center w-full h-full bg-black px-10 transition-opacity duration-[1500ms] ${isExiting ? 'opacity-0' : 'opacity-100'}`}>
      <div className={`transition-all duration-[4000ms] ease-out ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <p className="text-lg md:text-xl font-light text-center leading-[2.5] tracking-[0.4em] max-w-3xl text-white/70 italic font-serif">
          “不妨假设在离我们最近的一颗适于居住的地外星球上有生命存在，”
        </p>
        <p className="mt-4 text-lg md:text-xl font-light text-center leading-[2.5] tracking-[0.4em] max-w-3xl text-white/70 italic font-serif">
          “而且他们拥有和我们人类相近的科技。”
        </p>
        
        <div className="h-24 flex items-center justify-center">
           <div className={`w-[1px] h-12 bg-white/10 transition-all duration-[3000ms] ${visible ? 'h-16 opacity-30' : 'h-0 opacity-0'}`} />
        </div>

        <p className="text-2xl md:text-3xl font-medium text-center leading-relaxed tracking-[0.5em] text-white">
          “如果他们现在朝我们这边看过来，”
        </p>
        <p className="mt-6 text-2xl md:text-3xl font-medium text-center leading-relaxed tracking-[0.5em] text-white">
          “会看到什么?”
        </p>
      </div>
      
      <button 
        onClick={handleInitiate}
        className={`mt-32 px-14 py-4 border border-white/10 rounded-full hover:bg-white hover:text-black transition-all duration-1000 ${visible ? 'opacity-40 translate-y-0' : 'opacity-0 translate-y-10'} hover:opacity-100 uppercase tracking-[0.6em] text-[10px] font-bold shadow-[0_0_30px_rgba(255,255,255,0.05)]`}
      >
        Initiate Observation
      </button>

      {/* Subtle Dust/Particle Background Effect */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden opacity-30">
        <div className="absolute top-1/4 left-1/3 w-1 h-1 bg-white rounded-full blur-[1px] animate-pulse" />
        <div className="absolute top-2/3 left-2/3 w-1.5 h-1.5 bg-white rounded-full blur-[2px] animate-pulse delay-1000" />
      </div>
    </div>
  );
};

export default IntroScreen;
