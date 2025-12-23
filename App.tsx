
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameState, GamePhase, Chapter, MemoryCard, ChatMessage, CardCategory } from './types';
import IntroScreen from './components/IntroScreen';
import StoryBoard from './components/StoryBoard';
import GameDashboard from './components/GameDashboard';
import LogoAnimation from './components/LogoAnimation';
import { synthesizeSpeech, decodeAudioData } from './services/geminiService';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.LOGO_ANIMATION);
  const [currentChapter, setCurrentChapter] = useState<Chapter>(Chapter.CH1_PROXIMA);
  const [currentPhase, setCurrentPhase] = useState<GamePhase>(GamePhase.OBSERVE);
  const [memories, setMemories] = useState<MemoryCard[]>([]);
  const [exposure, setExposure] = useState(0); // 0-100%
  const [activeRule, setActiveRule] = useState<string | null>(null);
  
  const audioContextRef = useRef<AudioContext | null>(null);

  const initAudio = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  };

  const playEffect = useCallback((freq: number, delay: boolean = true) => {
    initAudio();
    const ctx = audioContextRef.current!;
    const waitTime = delay ? 4.22 : 0;

    setTimeout(() => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1);
    }, waitTime * 1000);
  }, []);

  const handleScientistVoice = async (text: string) => {
    initAudio();
    const data = await synthesizeSpeech(text);
    if (data) {
      const buffer = await decodeAudioData(data, audioContextRef.current!);
      const source = audioContextRef.current!.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContextRef.current!.destination);
      source.start();
    }
  };

  return (
    <div className="relative w-full h-screen bg-[#050505] overflow-hidden text-white font-serif selection:bg-sky-500/30">
      {gameState === GameState.LOGO_ANIMATION && (
        <LogoAnimation onFinish={() => setGameState(GameState.INITIAL_QUESTION)} />
      )}

      {gameState === GameState.INITIAL_QUESTION && (
        <IntroScreen onFinish={() => setGameState(GameState.STORY_INTRO)} />
      )}
      
      {gameState === GameState.STORY_INTRO && (
        <StoryBoard onFinish={() => setGameState(GameState.GAMEPLAY)} />
      )}
      
      {gameState === GameState.GAMEPLAY && (
        <GameDashboard 
          chapter={currentChapter}
          phase={currentPhase}
          setPhase={setCurrentPhase}
          memories={memories}
          setMemories={setMemories}
          exposure={exposure}
          setExposure={setExposure}
          activeRule={activeRule}
          setActiveRule={setActiveRule}
          onAction={playEffect}
          onVoice={handleScientistVoice}
          onChapterEnd={() => {
            if (currentChapter === Chapter.CH1_PROXIMA) setCurrentChapter(Chapter.CH2_EARTH_2025);
            else if (currentChapter === Chapter.CH2_EARTH_2025) setCurrentChapter(Chapter.CH3_EARTH_2026);
            else setGameState(GameState.ENDING);
          }}
        />
      )}

      {/* Exposure Grain Overlay */}
      <div 
        className="fixed inset-0 pointer-events-none mix-blend-screen opacity-10 transition-opacity duration-1000"
        style={{ background: exposure > 50 ? 'rgba(255,255,255,0.1)' : 'transparent' }}
      >
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-20"></div>
      </div>
    </div>
  );
};

export default App;
