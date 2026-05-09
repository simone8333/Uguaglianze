/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Star, Zap, Flame, RefreshCcw, ChevronLeft } from 'lucide-react';
import confetti from 'canvas-confetti';
import { Keypad } from './components/Keypad';
import { generateProblem, Problem } from './logic/problemGenerator';
import { cn } from './lib/utils';

type GameState = 'home' | 'playing' | 'winner';

const LEVELS = [
  { id: 1, name: 'Primi Passi', max: 20, winAt: 30, description: 'Semplici uguaglianze', color: 'bg-emerald-500' },
  { id: 2, name: 'Esploratore', max: 50, winAt: 50, description: 'Bilancia i piatti', color: 'bg-blue-500' },
  { id: 3, name: 'Maestro', max: 100, winAt: 50, description: 'Sfida avanzata', color: 'bg-purple-600' },
  { id: 4, name: 'Doppia X', max: 150, winAt: 50, description: 'Immagina il numero', color: 'bg-rose-500' },
  { id: 5, name: 'Genius', max: 200, winAt: 50, description: 'Con tabelline', color: 'bg-amber-500' },
];

export default function App() {
  const [gameState, setGameState] = useState<GameState>('home');
  const [selectedLevel, setSelectedLevel] = useState(LEVELS[0]);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [userInput, setUserInput] = useState('');
  const [doubleInputs, setDoubleInputs] = useState(['', '']);
  const [activeSlot, setActiveSlot] = useState(0); 
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [lastProblemKey, setLastProblemKey] = useState('');

  const winScore = selectedLevel.winAt;

  useEffect(() => {
    const savedBest = localStorage.getItem('mathkids-best');
    if (savedBest) setBestScore(parseInt(savedBest));
  }, []);

  const generateNewProblem = useCallback((levelId: number) => {
    const level = LEVELS.find(l => l.id === levelId)!;
    const newProb = generateProblem(level.id, level.max);
    setProblem(newProb);
    setUserInput('');
    setDoubleInputs(['', '']);
    setActiveSlot(0);
    setFeedback(null);
    setLastProblemKey(`${newProb.left.val1}${newProb.left.op}${newProb.left.val2}`);
  }, []);

  const startGame = (levelId: number) => {
    const level = LEVELS.find(l => l.id === levelId)!;
    setSelectedLevel(level);
    setGameState('playing');
    setScore(0);
    setStreak(0);
    generateNewProblem(level.id);
  };

  const handleKeyPress = (key: string) => {
    if (feedback) return;

    if (key === 'clear') {
      if (problem?.isDoubleVar) {
        const newDouble = [...doubleInputs];
        newDouble[activeSlot] = '';
        setDoubleInputs(newDouble);
      } else {
        setUserInput('');
      }
      return;
    }

    if (key === 'ok') {
      checkAnswer();
      return;
    }

    if (problem?.isDoubleVar) {
      const newDouble = [...doubleInputs];
      if (newDouble[activeSlot].length < 2) {
        const newVal = newDouble[activeSlot] + key;
        newDouble[activeSlot] = newVal;
        setDoubleInputs(newDouble);
        
        // Auto-switch to second slot after 1 digit if 2nd is empty
        if (activeSlot === 0 && newDouble[1] === '') {
          setTimeout(() => setActiveSlot(1), 300);
        }
      }
    } else {
      if (userInput.length < 3) {
        setUserInput(userInput + key);
      }
    }
  };

  const checkAnswer = () => {
    if (!problem || feedback) return;

    // Helper to get the value for a specific slot (original or user input)
    const getValueForSlot = (originalVal: number, index: number) => {
      if (problem.isDoubleVar) {
        if (index === 1) return doubleInputs[0] === '' ? NaN : parseInt(doubleInputs[0]);
        if (index === 3) return doubleInputs[1] === '' ? NaN : parseInt(doubleInputs[1]);
      } else if (problem.answerIndex === index) {
        return userInput === '' ? NaN : parseInt(userInput);
      }
      return originalVal;
    };

    const vL1 = getValueForSlot(problem.left.val1, 0);
    const vL2 = getValueForSlot(problem.left.val2 || 0, 1);
    const vR1 = getValueForSlot(problem.right.val1, 2);
    const vR2 = getValueForSlot(problem.right.val2 || 0, 3);

    // If any input is missing, don't check yet
    if (isNaN(vL1) || isNaN(vL2) || isNaN(vR1) || isNaN(vR2)) return;

    const evalExp = (v1: number, op: string, v2: number) => {
      if (op === 'plus') return v1 + v2;
      if (op === 'minus') return v1 - v2;
      if (op === 'multiply') return v1 * v2;
      return v1;
    };

    const leftTotal = evalExp(vL1, problem.left.op, vL2);
    const rightTotal = evalExp(vR1, problem.right.op, vR2);

    const isCorrect = leftTotal === rightTotal;

    if (isCorrect) {
      setFeedback('correct');
      const newStreak = streak + 1;
      setStreak(newStreak);

      let pointsToAdd = 1;
      if (newStreak >= 8) pointsToAdd = 3;
      else if (newStreak >= 5) pointsToAdd = 2;

      const newScore = Math.min(score + pointsToAdd, winScore);
      setScore(newScore);

      if (newScore > bestScore) {
        setBestScore(newScore);
        localStorage.setItem('mathkids-best', newScore.toString());
      }

      confetti({
        particleCount: 50,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#10b981', '#34d399', '#6ee7b7']
      });

      if (newScore >= winScore) {
        setTimeout(() => {
          setGameState('winner');
          confetti({
            particleCount: 150,
            spread: 100,
            origin: { y: 0.5 },
            colors: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444']
          });
        }, 1000);
      } else {
        setTimeout(() => generateNewProblem(selectedLevel.id), 1200);
      }
    } else {
      setFeedback('wrong');
      setStreak(0);
      setTimeout(() => {
        setFeedback(null);
        if (problem.isDoubleVar) setDoubleInputs(['', '']);
        else setUserInput('');
      }, 1000);
    }
  };

  const renderMathElement = (val: number, index: number) => {
    let isTarget = false;
    let content = val.toString();
    let isActive = false;

    if (problem?.isDoubleVar) {
      if (index === 1) {
        isTarget = true;
        content = doubleInputs[0] || '?';
        isActive = activeSlot === 0;
      } else if (index === 3) {
        isTarget = true;
        content = doubleInputs[1] || '?';
        isActive = activeSlot === 1;
      }
    } else {
      if (problem?.answerIndex === index) {
        isTarget = true;
        content = userInput || '?';
        isActive = true;
      }
    }
    
    if (isTarget) {
      return (
        <motion.button
          whileTap={{ scale: 0.95 }}
          animate={isActive && !feedback ? { scale: [1, 1.05, 1], transition: { repeat: Infinity, duration: 2 } } : { scale: 1 }}
          onClick={() => {
            if (problem?.isDoubleVar) {
              if (index === 1) setActiveSlot(0);
              if (index === 3) setActiveSlot(1);
            }
          }}
          className={cn(
            "w-14 h-14 sm:w-24 sm:h-24 rounded-xl sm:rounded-2xl flex items-center justify-center transition-all font-mono text-2xl sm:text-5xl font-black shrink-0 relative",
            feedback === 'correct' ? "bg-emerald-600 text-white shadow-lg" :
            feedback === 'wrong' ? "bg-rose-600 text-white animate-shake shadow-lg" :
            isActive 
              ? "bg-white border-4 border-blue-500 text-blue-600 shadow-blue-100 shadow-lg" 
              : "bg-white border-4 border-dashed border-blue-200 text-blue-600 ring-4 ring-blue-50/50"
          )}
        >
          {content}
          {isActive && !feedback && (
            <motion.div 
              layoutId="cursor"
              className="absolute -bottom-1 left-1/4 right-1/4 h-1 bg-blue-500 rounded-full"
            />
          )}
        </motion.button>
      );
    }
    return <span className={cn(
      "text-2xl sm:text-6xl font-black shrink-0 text-slate-800"
    )}>{val}</span>;
  };

  const getOpSymbol = (op: 'plus' | 'minus' | 'multiply' | 'none') => {
    if (op === 'plus') return '+';
    if (op === 'minus') return '−';
    if (op === 'multiply') return '×';
    return '';
  };

  return (
    <div className="h-[100dvh] bg-[#F8FAFC] flex flex-col font-sans transition-colors duration-500 overflow-hidden">
      {/* Header / Navbar */}
      <nav className="w-full h-14 sm:h-20 px-3 sm:px-8 flex items-center justify-between border-b border-slate-200 bg-white z-40 shrink-0">
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          {gameState === 'playing' && (
            <button 
              onClick={() => setGameState('home')}
              className="p-1 sm:p-2 hover:bg-slate-100 rounded-full transition-colors mr-1"
              aria-label="Back"
            >
              <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6 text-slate-400" />
            </button>
          )}
          <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-blue-600 flex flex-col items-center justify-center text-white shadow-md shrink-0">
            <span className="text-[6px] sm:text-[8px] font-black uppercase leading-none mb-0.5">Liv.</span>
            <span className="text-xs sm:text-xl font-black leading-none">{gameState === 'home' ? '?' : selectedLevel.id}</span>
          </div>
          <div className="text-left hidden xs:block">
            <p className="text-[8px] sm:text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] leading-none mb-1">Livello</p>
            <p className="text-xs sm:text-lg font-black text-blue-900 leading-none truncate max-w-[80px] sm:max-w-none">
              {gameState === 'home' ? 'Seleziona' : selectedLevel.name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-12 bg-white px-2 sm:px-8 py-1 sm:py-2 rounded-xl sm:rounded-2xl border border-slate-100 shadow-sm shadow-slate-900/[0.02]">
                  <div className="flex flex-col items-center sm:items-start shrink-0">
            <p className="text-[8px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1 hidden sm:block">Punteggio</p>
            <motion.div 
              key={score}
              initial={{ scale: 1.2 }}
              animate={{ scale: 1 }}
              className="flex items-center gap-1 sm:gap-2"
            >
              <Star className={cn("w-4 h-4 sm:w-5 sm:h-5 fill-amber-400 text-amber-400", score >= winScore && "fill-emerald-500 text-emerald-500")} />
              <p className="text-sm sm:text-2xl font-black leading-none text-slate-900">
                {score}<span className="font-bold text-slate-300 ml-1">/ {winScore}</span>
              </p>
            </motion.div>
          </div>
          
          <div className="w-px h-4 sm:h-8 bg-slate-200 mx-0.5 sm:mx-0"></div>
          
          <div className="flex flex-col items-center sm:items-start shrink-0">
            <p className="text-[8px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1 hidden sm:block">Migliore</p>
            <div className="flex items-center gap-1 sm:gap-2">
              <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-blue-500 fill-blue-500" />
              <p className="text-sm sm:text-2xl font-black text-blue-600 leading-none">{bestScore}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center min-w-[40px] sm:min-w-[100px] justify-end">
          <AnimatePresence mode="wait">
            {streak >= 2 && (
              <motion.div 
                key="streak"
                initial={{ opacity: 0, x: 20, scale: 0.8 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 20, scale: 0.8 }}
                className="flex items-center gap-1 sm:gap-2 bg-orange-500 px-2 sm:px-4 py-1 sm:py-2 rounded-lg sm:rounded-2xl shadow-lg shadow-orange-100 text-white"
              >
                <Flame className="w-4 h-4 sm:w-6 sm:h-6 fill-white animate-pulse" />
                <span className="font-black text-xs sm:text-xl italic">x{streak}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </nav>

      <main className="flex-1 flex flex-col items-center justify-center p-2 sm:p-6 gap-1 sm:gap-8 relative overflow-hidden">
        {/* Background shapes */}
        <div className="absolute top-10 left-10 w-48 sm:w-64 h-48 sm:h-64 bg-blue-100 rounded-full blur-3xl opacity-20" />
        <div className="absolute bottom-10 right-10 w-48 sm:w-64 h-48 sm:h-64 bg-emerald-100 rounded-full blur-3xl opacity-20" />

        <AnimatePresence mode="wait">
          {gameState === 'home' ? (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-4xl flex flex-col gap-4 sm:gap-10 items-center justify-center text-center overflow-hidden h-full max-h-full"
            >
              <div className="space-y-1 sm:space-y-2">
                <h1 className="text-3xl sm:text-7xl font-black text-slate-900 tracking-tight leading-tight">
                  Math<span className="text-blue-600">Kids</span>
                </h1>
                <p className="text-sm sm:text-2xl font-medium text-slate-400 leading-relaxed max-w-lg mx-auto">
                  Scegli un livello e sfida la logica!
                </p>
              </div>

              <div className="w-full grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-4 px-2 sm:px-4 overflow-y-auto no-scrollbar max-h-[60vh] pb-4">
                {LEVELS.map((level) => (
                  <motion.button
                    key={level.id}
                    whileHover={{ scale: 1.05, y: -5 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => startGame(level.id)}
                    className={cn(
                      "p-3 sm:p-6 rounded-xl sm:rounded-[2rem] text-center border-2 transition-all shadow-md flex flex-col items-center justify-center gap-1 sm:gap-2",
                      selectedLevel.id === level.id 
                        ? "bg-blue-600 text-white border-blue-600 shadow-blue-200" 
                        : "bg-white text-slate-500 border-slate-100 active:border-blue-200 shadow-slate-100"
                    )}
                  >
                    <Star className={cn("w-5 h-5 sm:w-8 sm:h-8", selectedLevel.id === level.id ? "fill-white" : "fill-blue-100 text-blue-200")} />
                    <p className="text-[8px] sm:text-[10px] font-black uppercase tracking-widest opacity-80 leading-none">Livello {level.id}</p>
                    <p className="text-sm sm:text-lg font-black truncate w-full">{level.name}</p>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          ) : gameState === 'playing' ? (
            <motion.div
              key="playing"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-5xl flex flex-col items-center gap-2 sm:gap-6 px-2 h-full max-h-full justify-center overflow-hidden"
            >
              {/* Progress Bar */}
              <div className="w-full max-w-sm flex items-center gap-3 shrink-0">
                <div className="flex-1 h-3 bg-white rounded-full overflow-hidden border border-slate-100 shadow-inner">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(score / winScore) * 100}%` }}
                    className={cn(
                      "h-full transition-colors duration-500",
                      score / winScore > 0.8 ? "bg-emerald-500" : "bg-blue-600"
                    )}
                  />
                </div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  {Math.round((score / winScore) * 100)}%
                </span>
              </div>

              <div className="w-full bg-white rounded-2xl sm:rounded-[3rem] shadow-lg shadow-blue-900/5 p-1.5 sm:p-8 border-2 sm:border-4 border-white flex flex-col items-center shrink-0">
                <div className="flex flex-row items-center justify-center gap-1 sm:gap-6 w-full py-1 sm:py-4">
                  {/* Left Side */}
                  <div className="flex items-center gap-1 sm:gap-4 px-1.5 sm:px-8 py-1.5 sm:py-6 bg-slate-50 rounded-lg sm:rounded-2xl border-2 border-slate-100 shadow-sm shrink-0">
                    {renderMathElement(problem!.left.val1, 0)}
                    {problem!.left.op !== 'none' && (
                      <>
                        <span className="text-xl sm:text-4xl font-black text-slate-400">{getOpSymbol(problem!.left.op)}</span>
                        {renderMathElement(problem!.left.val2!, 1)}
                      </>
                    )}
                  </div>

                  {/* Equal Sign */}
                  <div className="text-2xl sm:text-7xl font-light text-slate-300 mx-1 sm:mx-4 shrink-0">=</div>

                  {/* Right Side */}
                  <div className="flex items-center gap-1 sm:gap-4 px-1.5 sm:px-8 py-1.5 sm:py-6 bg-slate-50 rounded-lg sm:rounded-2xl border-2 border-slate-100 shadow-sm shrink-0">
                    {renderMathElement(problem!.right.val1, 2)}
                    {problem!.right.op !== 'none' && (
                      <>
                        <span className="text-xl sm:text-4xl font-black text-slate-400">{getOpSymbol(problem!.right.op)}</span>
                        {renderMathElement(problem!.right.val2!, 3)}
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Interaction Controls */}
              <div className="w-full max-w-[320px] sm:max-w-sm shrink-0 relative z-[50]">
                <Keypad 
                  disabled={feedback !== null}
                  onDigit={(d) => handleKeyPress(d)}
                  onClear={() => handleKeyPress('clear')}
                  onConfirm={() => handleKeyPress('ok')}
                  className="w-full"
                />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="winner"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[60] bg-white flex flex-col items-center justify-center text-center p-4 sm:p-10 gap-6 sm:gap-10"
            >
              <motion.div 
                initial={{ scale: 0.5, rotate: -20 }}
                animate={{ scale: 1, rotate: 0 }}
                className="relative"
              >
                <div className="absolute inset-0 bg-amber-400/20 blur-3xl rounded-full scale-150 animate-pulse" />
                <div className="relative p-10 sm:p-16 bg-white rounded-full shadow-2xl border-4 border-amber-400">
                  <Trophy className="w-24 h-24 sm:w-36 sm:h-36 text-amber-500 fill-amber-500" />
                </div>
              </motion.div>

              <div className="space-y-4">
                <h2 className="text-5xl sm:text-9xl font-black text-slate-900 tracking-tighter leading-none">STUPENDO!</h2>
                <div className="space-y-2">
                  <p className="text-xl sm:text-3xl font-medium text-slate-500">
                    Hai dominato il livello <span className="text-emerald-600 font-black">{selectedLevel.name}</span>
                  </p>
                  <div className="inline-flex items-center gap-2 px-6 py-2 bg-blue-50 rounded-full border border-blue-100">
                     <Star className="w-5 h-5 text-blue-600 fill-blue-600" />
                     <p className="text-blue-600 font-black tracking-widest uppercase text-sm sm:text-lg">Campione di Matematica</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-4 w-full max-w-sm">
                {selectedLevel.id < LEVELS.length ? (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => startGame(selectedLevel.id + 1)}
                    className="w-full px-8 py-5 bg-emerald-500 text-white rounded-[2rem] text-xl sm:text-2xl font-black shadow-xl shadow-emerald-100 hover:bg-emerald-600 transition-all uppercase tracking-widest border-b-8 border-emerald-700"
                  >
                    Prossimo Livello
                  </motion.button>
                ) : null}
                
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    setGameState('home');
                    setScore(0);
                    setStreak(0);
                  }}
                  className={cn(
                    "w-full px-8 py-5 rounded-[2rem] text-xl sm:text-2xl font-black shadow-xl transition-all uppercase tracking-widest border-b-8",
                    selectedLevel.id < LEVELS.length 
                      ? "bg-white text-slate-400 border-slate-200 shadow-slate-100" 
                      : "bg-blue-600 text-white border-blue-800 shadow-blue-100"
                  )}
                >
                  {selectedLevel.id < LEVELS.length ? "Home" : "Domina ancora"}
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Visual Footer Decor removed for space */}

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
          20%, 40%, 60%, 80% { transform: translateX(5px); }
        }
        .animate-shake {
          animation: shake 0.5s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
        }
      `}</style>
    </div>
  );
}
