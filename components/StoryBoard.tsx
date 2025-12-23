
import React, { useState, useEffect } from 'react';
import { generateStoryImage } from '../services/geminiService';

interface Props {
  onFinish: () => void;
}

const STORY_STEPS = [
  {
    text: "你在比邻星b。这里有一颗永不落下的红矮星，映照着无尽的红沙与静谧。",
    prompt: "A lone observer on the surface of Proxima b, looking at a giant dim red dwarf star in the sky, endless red sand dunes, calm and silent atmosphere.",
    fallback: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&q=80&w=1200",
  },
  {
    text: "2025年，你观测到地球大气中的‘白蚀’。那是跨维度的阴影，将在2026年吞噬一切生命。",
    prompt: "Planet Earth seen from space, but half of it is covered by beautiful yet terrifying white crystalline dimensional erosion, glowing with a soft but lethal light.",
    fallback: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=1200",
  },
  {
    text: "传统的激光报文需要4.22年。如果你现在发信，抵达时的地球已是一片死寂。",
    prompt: "A small, pale blue dot (Earth) seen from the deep dark void of space, feeling of immense distance and cold loneliness, soft stars.",
    fallback: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&q=80&w=1200",
  },
  {
    text: "你必须激活量子脉冲。这需要你奉献记忆。哪怕4.22光年无法跨越，心跳也能同步。",
    prompt: "Ethereal pillars of light rising from a futuristic station on a desert planet, floating glowing memory cards turning into particles of light and pulsing through a portal.",
    fallback: "https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?auto=format&fit=crop&q=80&w=1200",
  }
];

const StoryBoard: React.FC<Props> = ({ onFinish }) => {
  const [step, setStep] = useState(0);
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    const generateAll = async () => {
      setIsGenerating(true);
      const images: string[] = [];
      for (const s of STORY_STEPS) {
        const img = await generateStoryImage(s.prompt);
        images.push(img || s.fallback);
      }
      setGeneratedImages(images);
      setIsGenerating(false);
    };
    generateAll();
  }, []);

  const handleNext = () => {
    if (step < STORY_STEPS.length - 1) {
      setStep(step + 1);
    } else {
      onFinish();
    }
  };

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center bg-black overflow-hidden">
      {/* Background Image with Ethereal Transitions */}
      <div className="absolute inset-0 w-full h-full overflow-hidden">
        {STORY_STEPS.map((s, i) => (
          <img 
            key={i}
            src={generatedImages[i] || s.fallback} 
            className={`absolute inset-0 w-full h-full object-cover transition-all duration-[3000ms] ease-in-out ${i === step ? 'opacity-50 scale-110' : 'opacity-0 scale-100'}`}
            alt="vision"
          />
        ))}
      </div>

      {/* Generation Loading State */}
      {isGenerating && (
        <div className="absolute top-12 left-0 right-0 flex flex-col items-center gap-2 animate-pulse z-20">
          <div className="text-[10px] tracking-[0.5em] text-sky-200 font-bold uppercase">正在构建时空视觉...</div>
          <div className="w-48 h-0.5 bg-white/10 rounded-full overflow-hidden">
             <div className="h-full bg-sky-400/50 animate-[shimmer_2s_infinite]" style={{ width: '40%' }} />
          </div>
        </div>
      )}
      
      {/* Healing Style Content Box */}
      <div className="relative z-10 p-12 rounded-[3.5rem] max-w-2xl mx-4 text-center border border-white/5 bg-white/[0.04] backdrop-blur-3xl shadow-[0_0_100px_rgba(255,255,255,0.03)] transition-all duration-1000">
        <div className="mb-6 text-[10px] tracking-[1em] opacity-30 uppercase font-bold text-sky-200">
          Transmission Step {step + 1}
        </div>
        <p className="text-xl md:text-2xl font-light leading-loose mb-14 text-white/90 tracking-wide font-serif italic px-4">
          {STORY_STEPS[step].text}
        </p>
        <button 
          onClick={handleNext}
          className="group relative px-16 py-5 rounded-full overflow-hidden transition-all active:scale-95 shadow-xl hover:shadow-sky-400/10"
        >
          <div className="absolute inset-0 bg-white/5 group-hover:bg-white/10 border border-white/10 transition-colors" />
          <span className="relative z-10 text-[11px] font-bold tracking-[0.6em] uppercase text-white/80">
            {step === STORY_STEPS.length - 1 ? '同步量子心跳' : '向深空而行'}
          </span>
        </button>
      </div>

      {/* Progress Dots */}
      <div className="absolute bottom-20 flex gap-8">
        {STORY_STEPS.map((_, i) => (
          <div 
            key={i} 
            className={`w-1 h-1 rounded-full transition-all duration-1000 ${i === step ? 'bg-sky-300 scale-[2.5] shadow-[0_0_15px_rgba(125,211,252,0.8)]' : 'bg-white/10'}`} 
          />
        ))}
      </div>

      {/* Aesthetic Overlay */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_50%,_transparent_0%,_rgba(0,0,0,0.6)_100%)]"></div>
      
      {/* Healing Particles Overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
         <div className="absolute top-1/4 left-1/4 w-1 h-1 bg-white rounded-full animate-pulse shadow-[0_0_10px_white]" />
         <div className="absolute top-1/2 left-3/4 w-0.5 h-0.5 bg-white rounded-full animate-pulse delay-700 shadow-[0_0_10px_white]" />
         <div className="absolute top-3/4 left-1/2 w-1.5 h-1.5 bg-white rounded-full animate-pulse delay-1000 shadow-[0_0_10px_white]" />
      </div>
    </div>
  );
};

export default StoryBoard;
