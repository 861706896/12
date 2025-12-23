
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Chapter, GamePhase, MemoryCard, CardCategory, ChatMessage, CardEffect } from '../types';
import { getArisResponse, ZhipuMessage } from '../services/geminiService';

interface Props {
  chapter: Chapter;
  phase: GamePhase;
  setPhase: (p: GamePhase) => void;
  memories: MemoryCard[];
  setMemories: React.Dispatch<React.SetStateAction<MemoryCard[]>>;
  exposure: number;
  setExposure: (n: number) => void;
  activeRule: string | null;
  setActiveRule: (s: string | null) => void;
  onAction: (f: number, delay?: boolean) => void;
  onVoice: (t: string) => void;
  onChapterEnd: () => void;
}

const PHASE_LIMITS = {
  [GamePhase.OBSERVE]: 10,
  [GamePhase.ENCODE]: 20,
  [GamePhase.FEEDBACK]: 30,
  [GamePhase.PUZZLE]: 25,
  [GamePhase.HARVEST]: 5,
  [GamePhase.CARD_BATTLE]: 0 // No timer for manual card game
};

const GameDashboard: React.FC<Props> = (props) => {
  const { chapter, phase, setPhase, memories, setMemories, exposure, setExposure, activeRule, setActiveRule, onAction, onVoice, onChapterEnd } = props;
  const [timer, setTimer] = useState(0);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [laserPulse, setLaserPulse] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [showCamera, setShowCamera] = useState(false);
  const [showCenteredDialogue, setShowCenteredDialogue] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Chapter 2 Specific States
  const [towerProgress, setTowerProgress] = useState(0);
  const [grid, setGrid] = useState<(MemoryCard | null)[]>(new Array(9).fill(null));
  const [enemies, setEnemies] = useState<{ id: number, pos: number, hp: number }[]>([]);
  const [battleLog, setBattleLog] = useState<string>("跃迁舱坠毁... 发现大量硅基光胞靠近。");

  useEffect(() => {
    if (chapter === Chapter.CH1_PROXIMA || chapter === Chapter.CH2_EARTH_2025) {
      setTimer(0);
      return;
    }

    const interval = setInterval(() => {
      setTimer((t) => {
        if (t >= PHASE_LIMITS[phase]) {
          autoProgress();
          return 0;
        }
        return t + 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [phase, chapter]);

  const autoProgress = () => {
    const phases = Object.values(GamePhase);
    const currentIndex = phases.indexOf(phase);
    const nextPhase = phases[(currentIndex + 1) % phases.length];
    
    if (phase === GamePhase.ENCODE && chapter !== Chapter.CH1_PROXIMA && chapter !== Chapter.CH2_EARTH_2025) {
      triggerLaserCommunication();
    }
    
    setPhase(nextPhase);
    setTimer(0);
  };

  const manualProgress = () => {
    autoProgress();
  };

  const triggerLaserCommunication = async () => {
    if (!laserPulse.trim() && chapter === Chapter.CH1_PROXIMA) return;
    setIsProcessing(true);
    onAction(440, chapter === Chapter.CH1_PROXIMA);

    try {
      const history: ZhipuMessage[] = chat.map(c => ({
        role: c.role === 'user' ? 'user' : 'assistant',
        content: c.text
      }));
      
      const res = await getArisResponse(history, laserPulse || "[量子心跳脉冲]");
      const newMessage: ChatMessage = { role: 'assistant', text: res.text, xmlRule: res.xmlRule };
      
      setChat(prev => [...prev, { role: 'user', text: laserPulse || "[无声的呼唤]" }, newMessage]);
      if (res.xmlRule) setActiveRule(res.xmlRule);
      onVoice(res.text);

      if (chapter === Chapter.CH1_PROXIMA) {
        setShowCenteredDialogue(true);
      }
    } catch (e) {
      console.error("Communication error:", e);
    } finally {
      setIsProcessing(false);
      setLaserPulse('');
    }
  };

  // --- Chapter 2 Card Game Logic ---
  const spawnEnemy = () => {
    const pos = Math.floor(Math.random() * 9);
    setEnemies(prev => [...prev, { id: Date.now(), pos, hp: 2 }]);
  };

  const playCard = (card: MemoryCard, index: number) => {
    if (grid[index]) return;
    const newGrid = [...grid];
    newGrid[index] = card;
    setGrid(newGrid);
    setMemories(prev => prev.filter(c => c.id !== card.id));
    onAction(880, false);
    processTurn();
  };

  const processTurn = () => {
    // 1. Light Pulse Path: From Center (4)
    const center = 4;
    setBattleLog("光能涌动，正在通过镜面迷宫...");
    
    let progressGain = 0;
    const hitEnemies = new Set<number>();

    grid.forEach((card, i) => {
      if (!card) return;
      if (card.category === CardCategory.YELLOW_CONCEPT) progressGain += 10;
      if (card.category === CardCategory.RED_SCENE) {
        // Red purifies adjacent enemies
        enemies.forEach(e => {
          if (Math.abs(e.pos - i) <= 1) hitEnemies.add(e.id);
        });
      }
    });

    setTowerProgress(prev => Math.min(100, prev + progressGain));
    setEnemies(prev => prev.map(e => hitEnemies.has(e.id) ? { ...e, hp: e.hp - 1 } : e).filter(e => e.hp > 0));
    
    // Spawn new enemies
    if (Math.random() > 0.5) spawnEnemy();
    
    if (towerProgress >= 90) {
      setBattleLog("逆熅塔建设完成！光芒正在净化这片区域。");
      setTimeout(() => onChapterEnd(), 3000);
    }
  };

  const startCamera = async () => {
    setShowCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      console.error("Camera error:", err);
    }
  };

  const captureCard = (category: CardCategory) => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = 400; canvas.height = 300;
    canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0);
    const data = canvas.toDataURL('image/png');
    
    const newCard: MemoryCard = {
      id: Math.random().toString(36).substr(2, 9),
      category,
      name: category === CardCategory.RED_SCENE ? "烈焰意志" : category === CardCategory.BLUE_CHARACTER ? "如水思念" : "黄金智慧",
      image: data,
      description: "这一刻，星光见证了我们的存在。",
      isDeleted: false,
      effect: category === CardCategory.RED_SCENE ? CardEffect.PURIFY : category === CardCategory.BLUE_CHARACTER ? CardEffect.REFLECT : CardEffect.BUILD
    };
    setMemories(prev => [newCard, ...prev]);
    setShowCamera(false);
    if (videoRef.current.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
    }
    onAction(600, false);
  };

  const lastMessage = chat.length > 0 ? chat[chat.length - 1] : null;

  // Render Logic
  if (chapter === Chapter.CH2_EARTH_2025) {
    return (
      <div className="flex h-full p-8 gap-8 bg-[#08080c] relative animate-fade-in">
        {/* Left Side: Mirror Maze Grid */}
        <div className="flex-1 flex flex-col gap-8 relative">
          <div className="absolute top-0 left-0 opacity-40 text-[10px] tracking-[0.5em] font-bold uppercase z-10 flex gap-4">
             <span>{chapter}</span>
             <span>/</span>
             <span>镜面迷宫防御</span>
          </div>

          <div className="flex-1 flex items-center justify-center p-12">
            <div className="grid grid-cols-3 gap-6 w-[500px] h-[500px]">
              {grid.map((card, i) => {
                const enemyInCell = enemies.find(e => e.pos === i);
                return (
                  <div 
                    key={i} 
                    className={`relative rounded-[2rem] border transition-all duration-700 flex flex-col items-center justify-center overflow-hidden
                      ${i === 4 ? 'bg-sky-400/10 border-sky-400/30' : 'bg-white/[0.02] border-white/10 hover:border-white/20'}`}
                  >
                    {i === 4 && !card && (
                      <div className="text-center">
                        <div className="text-2xl animate-pulse">🛰️</div>
                        <div className="text-[8px] opacity-30 mt-2 font-bold uppercase tracking-widest">坠毁舱/塔基</div>
                      </div>
                    )}
                    {card && (
                      <div className="absolute inset-0 animate-fade-in">
                        <img src={card.image} className="w-full h-full object-cover opacity-60" alt="card" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                        <div className="absolute bottom-4 left-0 right-0 text-center">
                          <div className={`text-[9px] font-bold uppercase tracking-widest ${card.category === CardCategory.RED_SCENE ? 'text-red-400' : card.category === CardCategory.BLUE_CHARACTER ? 'text-sky-400' : 'text-yellow-400'}`}>
                            {card.name}
                          </div>
                        </div>
                      </div>
                    )}
                    {enemyInCell && (
                      <div className="absolute z-20 animate-bounce text-red-500 text-3xl drop-shadow-[0_0_10px_rgba(239,68,68,0.5)]">
                        👾
                        <div className="text-[8px] text-white absolute -bottom-2 w-full text-center">HP: {enemyInCell.hp}</div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Player Hand / Memory Bar */}
          <div className="h-44 rounded-[3rem] bg-white/[0.01] border border-white/5 p-8 flex items-center gap-8 overflow-x-auto scrollbar-hide shadow-inner">
            <button 
              onClick={startCamera} 
              className="shrink-0 w-32 h-full rounded-3xl bg-white/[0.02] border border-dashed border-white/10 flex flex-col items-center justify-center hover:bg-white/5 transition-all group"
            >
               <span className="text-2xl mb-2 opacity-40 group-hover:scale-125 transition-transform">📷</span>
               <span className="text-[9px] uppercase tracking-[0.4em] opacity-30 font-bold">观测补牌</span>
            </button>
            {memories.map(m => (
              <button 
                key={m.id} 
                onClick={() => {
                   // Manual target selection: for now play at random free spot or prompt
                   const freeIdx = grid.findIndex(g => g === null && grid.indexOf(g) !== 4);
                   if (freeIdx !== -1) playCard(m, freeIdx);
                }}
                className="shrink-0 w-36 h-full rounded-3xl overflow-hidden border border-white/10 relative group shadow-2xl transition-transform hover:translate-y-[-10px]"
              >
                <img src={m.image} className="w-full h-full object-cover" alt="memory" />
                <div className="absolute inset-0 bg-black/40 group-hover:bg-transparent transition-all" />
                <div className={`absolute top-3 right-3 w-2.5 h-2.5 rounded-full ${m.category === CardCategory.RED_SCENE ? 'bg-red-400' : m.category === CardCategory.BLUE_CHARACTER ? 'bg-sky-400' : 'bg-yellow-400'}`} />
                <div className="absolute bottom-2 left-0 right-0 text-[8px] font-bold text-white uppercase tracking-widest">{m.name}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-80 flex flex-col gap-8">
          <div className="rounded-[3.5rem] bg-white/[0.03] p-10 border border-white/5 flex flex-col gap-10 shadow-2xl">
            <div>
               <div className="text-[10px] tracking-[0.4em] opacity-30 uppercase mb-5 font-bold">塔基建设进度</div>
               <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden shadow-inner">
                  <div className="bg-sky-400 h-full transition-all duration-1000 shadow-[0_0_15px_rgba(56,189,248,0.6)]" style={{ width: `${towerProgress}%` }} />
               </div>
               <div className="text-right text-[10px] opacity-40 mt-2 font-bold">{towerProgress}%</div>
            </div>

            <div className="flex-1 rounded-3xl bg-black/40 border border-white/5 p-6 overflow-y-auto h-40 scrollbar-hide">
               <div className="text-[9px] text-sky-300 font-bold uppercase tracking-widest mb-4">实时战讯</div>
               <div className="text-xs italic opacity-70 font-serif leading-relaxed text-sky-50/70">
                 {battleLog}
               </div>
            </div>
          </div>

          <div className="flex-1 rounded-[3.5rem] bg-white/[0.01] border border-white/5 p-10 italic font-serif text-[13px] opacity-60 leading-loose text-sky-50/70">
            “逆熅塔需要‘光’的折射。硅基光胞正在吞噬波长，我们必须利用留存的记忆卡牌建立反射点，净化它们并完成建设。”
          </div>
        </div>

        {/* Camera Capture Modal */}
        {showCamera && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/95 backdrop-blur-3xl p-10">
            <div className="relative max-w-2xl w-full rounded-[4.5rem] overflow-hidden border border-white/10 shadow-2xl bg-[#050505]">
              <video ref={videoRef} autoPlay playsInline className="w-full aspect-video object-cover opacity-90 scale-x-[-1]" />
              <div className="bg-black/80 p-14 flex justify-center gap-14 border-t border-white/5">
                <button onClick={() => captureCard(CardCategory.RED_SCENE)} className="flex flex-col items-center gap-5 group">
                  <div className="w-18 h-18 rounded-full border-2 border-red-400/20 flex items-center justify-center group-hover:bg-red-400/10 transition-all shadow-lg group-hover:scale-110 duration-500">
                    <div className="w-12 h-12 rounded-full bg-red-400/80 shadow-[0_0_30px_rgba(248,113,113,0.4)]" />
                  </div>
                  <span className="text-[10px] tracking-[0.4em] opacity-40 font-bold uppercase group-hover:opacity-80">净化之力</span>
                </button>
                <button onClick={() => captureCard(CardCategory.BLUE_CHARACTER)} className="flex flex-col items-center gap-5 group">
                  <div className="w-18 h-18 rounded-full border-2 border-sky-400/20 flex items-center justify-center group-hover:bg-sky-400/10 transition-all shadow-lg group-hover:scale-110 duration-500">
                    <div className="w-12 h-12 rounded-full bg-sky-400/80 shadow-[0_0_30px_rgba(56,189,248,0.4)]" />
                  </div>
                  <span className="text-[10px] tracking-[0.4em] opacity-40 font-bold uppercase group-hover:opacity-80">镜面反射</span>
                </button>
                <button onClick={() => captureCard(CardCategory.YELLOW_CONCEPT)} className="flex flex-col items-center gap-5 group">
                  <div className="w-18 h-18 rounded-full border-2 border-yellow-400/20 flex items-center justify-center group-hover:bg-yellow-400/10 transition-all shadow-lg group-hover:scale-110 duration-500">
                    <div className="w-12 h-12 rounded-full bg-yellow-400/80 shadow-[0_0_30px_rgba(250,204,21,0.4)]" />
                  </div>
                  <span className="text-[10px] tracking-[0.4em] opacity-40 font-bold uppercase group-hover:opacity-80">智慧塔基</span>
                </button>
              </div>
              <button 
                onClick={() => {
                  setShowCamera(false);
                  if (videoRef.current?.srcObject) (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
                }} 
                className="absolute top-12 right-12 text-[10px] tracking-[0.5em] opacity-30 hover:opacity-100 uppercase font-bold transition-opacity"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Chapter 1 and 3 Default Render
  return (
    <div className="flex h-full p-8 gap-8 bg-[#08080c] relative">
      
      {/* HUD Header */}
      {chapter !== Chapter.CH1_PROXIMA && (
        <div className="absolute top-0 left-0 right-0 h-1 z-50 flex">
          <div 
            className="bg-sky-400 h-full transition-all duration-1000 shadow-[0_0_15px_rgba(56,189,248,0.5)]" 
            style={{ width: `${(timer / PHASE_LIMITS[phase]) * 100}%` }} 
          />
        </div>
      )}

      {/* Main Gameplay Screen */}
      <div className="flex-1 flex flex-col gap-8 relative">
        <div className="absolute top-0 left-0 opacity-40 text-[10px] tracking-[0.5em] font-bold uppercase z-10 flex gap-4">
          <span>{chapter}</span>
          <span>/</span>
          <span>{phase}</span>
          <span>/</span>
          <span>{chapter === Chapter.CH1_PROXIMA ? "无时限" : timer + "s"}</span>
        </div>

        {/* Dynamic Phase Modules */}
        <div className="flex-1 rounded-[3.5rem] bg-white/[0.02] border border-white/5 relative overflow-hidden backdrop-blur-3xl shadow-2xl">
          
          {phase === GamePhase.OBSERVE && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-12">
              <div className="text-[10px] tracking-[0.8em] text-sky-200/50 mb-12 uppercase font-bold">Spectral Alignment</div>
              <div 
                className="w-4 h-4 rounded-full bg-blue-300 blur-[2px] shadow-[0_0_60px_rgba(186,230,253,1)] transition-transform duration-700"
                style={{ transform: `scale(${zoom + Math.sin(Date.now() / 600) * 0.15})` }}
              />
              <div className="mt-24 w-1/2 flex items-center gap-6">
                <span className="text-[9px] opacity-20 tracking-widest font-bold">1PX</span>
                <input 
                  type="range" 
                  min="1" 
                  max="50" 
                  step="0.1" 
                  value={zoom} 
                  onChange={(e) => setZoom(parseFloat(e.target.value))} 
                  className="flex-1 accent-sky-400 h-0.5 bg-white/10" 
                />
                <span className="text-[9px] opacity-20 tracking-widest font-bold">8X8</span>
              </div>
              {chapter === Chapter.CH1_PROXIMA && (
                <button 
                  onClick={manualProgress} 
                  className="mt-16 px-10 py-3 bg-white/5 border border-white/10 rounded-full text-[10px] tracking-[0.4em] hover:bg-white/10 transition-all font-bold uppercase"
                >
                  确认观测并继续
                </button>
              )}
            </div>
          )}

          {phase === GamePhase.ENCODE && (
            <div className="absolute inset-0 p-12 flex flex-col items-center justify-center">
              <div className="text-[10px] tracking-[0.8em] text-sky-200/50 mb-10 uppercase font-bold">Quantum Pulse Encoding</div>
              <textarea 
                value={laserPulse}
                onChange={(e) => setLaserPulse(e.target.value.slice(0, 140))}
                className="w-full max-w-lg h-32 bg-white/5 border border-white/10 rounded-3xl p-8 text-sm italic font-serif placeholder:text-white/5 focus:outline-none focus:border-sky-400/20 transition-all resize-none"
                placeholder="在此输入你要发往2021年的讯息..."
              />
              <div className="mt-6 text-[10px] opacity-30 tabular-nums mb-8 tracking-[0.2em]">{laserPulse.length} / 140 CHARS</div>
              {chapter === Chapter.CH1_PROXIMA && (
                <button 
                  onClick={triggerLaserCommunication} 
                  disabled={isProcessing || !laserPulse.trim()}
                  className="px-12 py-4 bg-sky-400/10 border border-sky-400/20 rounded-full text-[10px] tracking-[0.5em] hover:bg-sky-400/20 transition-all disabled:opacity-20 font-bold uppercase shadow-lg shadow-sky-400/5"
                >
                  {isProcessing ? '发射中...' : '手动发射脉冲'}
                </button>
              )}
            </div>
          )}

          {(phase === GamePhase.FEEDBACK || phase === GamePhase.PUZZLE) && (
            <div className="absolute inset-0 p-10 flex flex-col">
              {chapter === Chapter.CH1_PROXIMA ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center italic opacity-60 font-serif p-12">
                  <p className="mb-12 text-lg">脉冲正在跨越4.22光年的虚无，等待时空的回响...</p>
                  <button 
                    onClick={manualProgress} 
                    className="not-italic opacity-100 px-10 py-4 bg-sky-400/10 border border-sky-400/20 rounded-full text-[10px] tracking-[0.4em] hover:bg-sky-400/20 transition-all font-bold uppercase shadow-xl"
                  >
                    进入下一阶段
                  </button>
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto space-y-8 scrollbar-hide px-6">
                  {chat.map((c, i) => (
                    <div key={i} className={`flex flex-col ${c.role === 'user' ? 'items-end' : 'items-start'}`}>
                      <div className="text-[9px] uppercase tracking-[0.3em] opacity-20 mb-3 font-bold">{c.role === 'user' ? 'Transmission' : 'Aris · 2021'}</div>
                      <div className={`p-6 rounded-[2.5rem] text-sm leading-relaxed max-w-[85%] shadow-sm ${c.role === 'user' ? 'bg-white/5 border border-white/5' : 'bg-sky-400/5 italic border border-sky-400/10 text-sky-50/90'}`}>
                        {c.text}
                        {c.xmlRule && (
                          <div className="mt-4 pt-4 border-t border-white/5 text-[9px] text-sky-400 uppercase tracking-[0.2em] font-bold opacity-60">
                            Delta Received: {c.xmlRule}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {isProcessing && <div className="text-sky-300/30 text-[9px] animate-pulse tracking-widest font-bold uppercase">Establishing Connection...</div>}
                </div>
              )}
            </div>
          )}

          {phase === GamePhase.HARVEST && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-sky-200/[0.02]">
              <div className="text-center animate-pulse mb-10">
                <div className="text-3xl mb-4">✨</div>
                <div className="text-[10px] tracking-[0.8em] font-bold text-sky-300 uppercase">Fragment Harvested</div>
              </div>
              {chapter === Chapter.CH1_PROXIMA && (
                <button 
                  onClick={manualProgress} 
                  className="px-10 py-3 bg-white/5 border border-white/10 rounded-full text-[10px] tracking-[0.4em] font-bold hover:bg-white/10 transition-all uppercase"
                >
                  开启新的观测循环
                </button>
              )}
            </div>
          )}
        </div>

        {/* Memory Bar */}
        <div className="h-44 rounded-[3rem] bg-white/[0.01] border border-white/5 p-8 flex items-center gap-8 overflow-x-auto scrollbar-hide shadow-inner">
          <button 
            onClick={startCamera} 
            className="shrink-0 w-32 h-full rounded-3xl bg-white/[0.02] border border-dashed border-white/10 flex flex-col items-center justify-center hover:bg-white/5 transition-all group"
          >
             <span className="text-2xl mb-2 opacity-40 group-hover:scale-125 transition-transform duration-500">✨</span>
             <span className="text-[9px] uppercase tracking-[0.4em] opacity-30 font-bold">Record</span>
          </button>
          {memories.map(m => (
            <div key={m.id} className="shrink-0 w-36 h-full rounded-3xl overflow-hidden border border-white/10 relative group shadow-2xl transition-transform hover:scale-105">
              <img src={m.image} className="w-full h-full object-cover" alt="memory" />
              <div className={`absolute top-3 right-3 w-2.5 h-2.5 rounded-full shadow-[0_0_10px_rgba(0,0,0,0.5)] ${m.category === CardCategory.RED_SCENE ? 'bg-red-400 shadow-red-400/50' : m.category === CardCategory.BLUE_CHARACTER ? 'bg-sky-400 shadow-sky-400/50' : 'bg-yellow-400 shadow-yellow-400/50'}`} />
              <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-all duration-500 text-center px-4 backdrop-blur-md">
                <span className="text-[10px] font-bold tracking-[0.3em] mb-3 text-white">SACRIFICE</span>
                <button 
                  onClick={() => setMemories(prev => prev.filter(x => x.id !== m.id))} 
                  className="text-[9px] underline opacity-70 text-white font-medium hover:opacity-100 uppercase tracking-widest"
                >
                  Confirm
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Sidebar */}
      <div className="w-80 flex flex-col gap-8">
        <div className="rounded-[3.5rem] bg-white/[0.03] p-10 border border-white/5 flex flex-col gap-10 shadow-2xl">
           {chapter === Chapter.CH1_PROXIMA && (
             <button 
               onClick={onChapterEnd}
               className="py-5 bg-sky-400/5 hover:bg-sky-400/10 border border-sky-400/10 rounded-3xl text-[10px] tracking-[0.5em] font-bold uppercase transition-all shadow-lg active:scale-95 text-sky-100"
             >
               Skip Chapter 1
             </button>
           )}
           <div>
             <div className="text-[10px] tracking-[0.4em] opacity-30 uppercase mb-5 font-bold">Signal Integrity</div>
             <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden shadow-inner">
                <div className="bg-sky-400 h-full transition-all duration-1000 shadow-[0_0_15px_rgba(56,189,248,0.6)]" style={{ width: '88%' }} />
             </div>
           </div>
           <div>
             <div className="text-[10px] tracking-[0.4em] opacity-30 uppercase mb-5 font-bold">Exposure Level</div>
             <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden shadow-inner">
                <div className="bg-white h-full transition-all duration-1000 shadow-[0_0_15px_rgba(255,255,255,0.4)]" style={{ width: exposure + "%" }} />
             </div>
           </div>
           {activeRule && (
             <div className="mt-2 p-6 rounded-3xl bg-sky-400/[0.03] border border-sky-400/20 animate-pulse-slow">
                <div className="text-[9px] text-sky-300 font-bold uppercase tracking-[0.4em] mb-3">Active Delta</div>
                <div className="text-[11px] italic opacity-70 font-serif leading-relaxed text-sky-100">{activeRule}</div>
             </div>
           )}
        </div>

        {/* Narrative Box */}
        <div className="flex-1 rounded-[3.5rem] bg-white/[0.01] border border-white/5 p-10 italic font-serif text-[13px] opacity-60 leading-loose shadow-sm text-sky-50/70">
          {chapter === Chapter.CH1_PROXIMA ? (
            "“在这里，光不是速度，光是重量。每一次发出的指令，都在消耗我们最后的记忆。Aris能否听见，决定了我们是否曾经存在过。”"
          ) : (
            "“降落在荒芜的边际，我们成了时间的弃子。每一张泛黄的照片，都是对抗虚无的最后锚点。”"
          )}
        </div>
      </div>

      {/* Chapter 1 Centered Dialogue Popup */}
      {showCenteredDialogue && lastMessage && lastMessage.role === 'assistant' && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-3xl p-10 transition-all duration-1000 animate-fade-in">
          <div className="max-w-xl w-full bg-[#10121a] border border-sky-400/20 rounded-[4.5rem] p-16 text-center shadow-[0_0_120px_rgba(56,189,248,0.15)] relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-sky-400/40 to-transparent" />
            <div className="text-[11px] tracking-[0.8em] text-sky-400/60 uppercase mb-12 font-bold">Incoming Echo · 2021</div>
            <p className="text-2xl font-serif italic text-sky-50/90 leading-relaxed mb-16 px-4">
              “{lastMessage.text}”
            </p>
            {lastMessage.xmlRule && (
              <div className="mb-12 p-5 bg-sky-400/5 rounded-2xl border border-sky-400/10 text-[10px] text-sky-300 tracking-[0.4em] font-bold uppercase">
                Delta Pattern Detected: {lastMessage.xmlRule}
              </div>
            )}
            <button 
              onClick={() => setShowCenteredDialogue(false)}
              className="px-16 py-5 bg-sky-400/10 hover:bg-sky-400/20 border border-sky-400/20 rounded-full text-[11px] tracking-[0.5em] font-bold uppercase transition-all shadow-inner active:scale-95 text-sky-100"
            >
              Continue Observation
            </button>
          </div>
        </div>
      )}

      {/* Camera Capture Modal */}
      {showCamera && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/95 backdrop-blur-3xl p-10">
          <div className="relative max-w-2xl w-full rounded-[4.5rem] overflow-hidden border border-white/10 shadow-2xl bg-[#050505]">
            <video ref={videoRef} autoPlay playsInline className="w-full aspect-video object-cover opacity-90 scale-x-[-1]" />
            <div className="bg-black/80 p-14 flex justify-center gap-14 border-t border-white/5">
              <button onClick={() => captureCard(CardCategory.RED_SCENE)} className="flex flex-col items-center gap-5 group">
                <div className="w-18 h-18 rounded-full border-2 border-red-400/20 flex items-center justify-center group-hover:bg-red-400/10 transition-all shadow-lg group-hover:scale-110 duration-500">
                  <div className="w-12 h-12 rounded-full bg-red-400/80 shadow-[0_0_30px_rgba(248,113,113,0.4)]" />
                </div>
                <span className="text-[10px] tracking-[0.4em] opacity-40 font-bold uppercase group-hover:opacity-80">Red Scene</span>
              </button>
              <button onClick={() => captureCard(CardCategory.BLUE_CHARACTER)} className="flex flex-col items-center gap-5 group">
                <div className="w-18 h-18 rounded-full border-2 border-sky-400/20 flex items-center justify-center group-hover:bg-sky-400/10 transition-all shadow-lg group-hover:scale-110 duration-500">
                  <div className="w-12 h-12 rounded-full bg-sky-400/80 shadow-[0_0_30px_rgba(56,189,248,0.4)]" />
                </div>
                <span className="text-[10px] tracking-[0.4em] opacity-40 font-bold uppercase group-hover:opacity-80">Blue Perso</span>
              </button>
              <button onClick={() => captureCard(CardCategory.YELLOW_CONCEPT)} className="flex flex-col items-center gap-5 group">
                <div className="w-18 h-18 rounded-full border-2 border-yellow-400/20 flex items-center justify-center group-hover:bg-yellow-400/10 transition-all shadow-lg group-hover:scale-110 duration-500">
                  <div className="w-12 h-12 rounded-full bg-yellow-400/80 shadow-[0_0_30px_rgba(250,204,21,0.4)]" />
                </div>
                <span className="text-[10px] tracking-[0.4em] opacity-40 font-bold uppercase group-hover:opacity-80">Yellow Idea</span>
              </button>
            </div>
            <button 
              onClick={() => {
                setShowCamera(false);
                if (videoRef.current?.srcObject) (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
              }} 
              className="absolute top-12 right-12 text-[10px] tracking-[0.5em] opacity-30 hover:opacity-100 uppercase font-bold transition-opacity"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GameDashboard;
