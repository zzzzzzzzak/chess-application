import React, { useEffect, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Theme, PieceTheme, EngineLine, Evaluation, Opening, GameMode, FamousGame } from '../types';
import { BOARD_THEMES, PIECE_THEMES } from '../constants';

interface SidebarProps {
  game: Chess;
  currentBoardTheme: Theme;
  setBoardTheme: (t: Theme) => void;
  currentPieceTheme: PieceTheme;
  setPieceTheme: (t: PieceTheme) => void;
  onReset: () => void;
  onQuit: () => void;
  onFlip: () => void;
  onUndo: () => void;
  engineLines: EngineLine[];
  evaluation: Evaluation;
  gameMode: GameMode;
  currentOpening: Opening | null;
  currentFamousGame: FamousGame | null;
}

export const Sidebar: React.FC<SidebarProps> = ({
  game,
  currentBoardTheme,
  setBoardTheme,
  currentPieceTheme,
  setPieceTheme,
  onReset,
  onQuit,
  onFlip,
  onUndo,
  engineLines,
  evaluation,
  gameMode,
  currentOpening,
  currentFamousGame
}) => {
  const history = game.history();
  const moveListRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<'moves' | 'analysis'>('moves');

  // Switch to Analysis tab automatically if in Opening/Master mode to show Tutor
  useEffect(() => {
    if (gameMode === 'opening' || gameMode === 'master_game') {
        setActiveTab('analysis');
    }
  }, [gameMode]);

  const result = game.isGameOver() 
    ? game.isCheckmate() ? "Checkmate" : game.isDraw() ? "Draw" : "Game Over" 
    : null;

  // Auto-scroll to bottom of moves
  useEffect(() => {
    if (moveListRef.current && activeTab === 'moves') {
      moveListRef.current.scrollTop = moveListRef.current.scrollHeight;
    }
  }, [history.length, result, activeTab]);

  // Helper to convert UCI string (e2e4 g8f6) to SAN (e4 Nf6) for display
  const uciToSan = (fen: string, uciMoves: string) => {
    try {
      const tmpGame = new Chess(fen);
      const moves = uciMoves.split(' ');
      const sanMoves: string[] = [];
      
      for (const m of moves) {
        if (!m) continue;
        const from = m.substring(0, 2);
        const to = m.substring(2, 4);
        const promotion = m.length > 4 ? m.substring(4, 5) : undefined;
        
        try {
            const result = tmpGame.move({ from, to, promotion });
            if (result) {
                sanMoves.push(result.san);
            } else {
                break;
            }
        } catch (e) {
            break;
        }
      }
      return sanMoves.join(' ');
    } catch (e) {
      return uciMoves; // Fallback
    }
  };

  // --- Opening / Master Tutor Logic ---
  const currentMoveIndex = history.length;
  
  // Explanation Logic
  let lastMoveExplanation: string | undefined;
  let nextMoveExplanation: string | undefined;
  let headerTitle = "";
  let headerSubtitle = "";
  let headerDescription = "";

  if (gameMode === 'opening' && currentOpening) {
      lastMoveExplanation = currentOpening.explanations?.[currentMoveIndex - 1];
      nextMoveExplanation = currentOpening.explanations?.[currentMoveIndex];
      headerTitle = currentOpening.name;
      headerSubtitle = currentOpening.eco;
      headerDescription = currentOpening.description || "";
  } else if (gameMode === 'master_game' && currentFamousGame) {
      lastMoveExplanation = currentFamousGame.explanations?.[currentMoveIndex - 1];
      nextMoveExplanation = undefined; // We don't want to spoil the future move in "Guess the Move" style unless needed, or maybe we just show history.
      // Actually, for Master Game, let's show the commentary for the move that JUST happened.
      
      headerTitle = `${currentFamousGame.white} vs ${currentFamousGame.black}`;
      headerSubtitle = `${currentFamousGame.event}, ${currentFamousGame.date}`;
      headerDescription = currentFamousGame.description;
  }

  return (
    <div className="bg-[#262421] text-[#C3C3C3] w-full h-full flex flex-col">
      
      {/* Header / Tabs */}
      <div className="flex border-b border-[#3C3B39] bg-[#21201D]">
        <button 
            onClick={() => setActiveTab('moves')}
            className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-colors ${activeTab === 'moves' ? 'text-[#81b64c] border-b-2 border-[#81b64c]' : 'text-gray-500 hover:text-gray-300'}`}
        >
            Moves
        </button>
        <button 
            onClick={() => setActiveTab('analysis')}
            className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-colors ${activeTab === 'analysis' ? 'text-[#81b64c] border-b-2 border-[#81b64c]' : 'text-gray-500 hover:text-gray-300'}`}
        >
            {gameMode === 'opening' || gameMode === 'master_game' ? 'Tutor & Analysis' : 'Stockfish Analysis'}
        </button>
      </div>

      {/* Controls Bar */}
      <div className="px-4 py-2 bg-[#21201D] border-b border-[#3C3B39] flex justify-between items-center flex-shrink-0 shadow-sm">
         <span className="text-[10px] text-gray-500 font-mono flex items-center gap-1">
           <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
           {gameMode === 'opening' || gameMode === 'master_game' ? 'TUTOR MODE' : 'STOCKFISH 10'}
         </span>
         <div className="flex space-x-0.5">
           <button 
            onClick={onUndo} 
            disabled={history.length === 0}
            className="p-1.5 hover:bg-[#3C3B39] disabled:opacity-30 disabled:hover:bg-transparent rounded text-gray-400 hover:text-white transition-colors" 
            title="Undo Move"
           >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11"/></svg>
           </button>
           <button onClick={onFlip} className="p-1.5 hover:bg-[#3C3B39] rounded text-gray-400 hover:text-white transition-colors" title="Flip Board">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/></svg>
           </button>
           <button onClick={onReset} className="p-1.5 hover:bg-[#3C3B39] rounded text-gray-400 hover:text-white transition-colors" title="Rematch">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 12"/></svg>
           </button>
           <button onClick={onQuit} className="p-1.5 hover:bg-[#3C3B39] rounded text-gray-400 hover:text-[#ff4d4d] transition-colors" title="Quit to Menu">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
           </button>
        </div>
      </div>

      {/* Content Area */}
      <div 
        ref={moveListRef}
        className="flex-1 overflow-y-auto p-0 bg-[#262421] scrollbar-thin relative"
      >
        {activeTab === 'moves' ? (
            <>
                <table className="w-full text-sm border-collapse">
                <thead className="sticky top-0 z-10 shadow-md">
                    <tr>
                        <th className="px-3 py-2 bg-[#262421] text-[#666] font-mono text-xs w-8 border-b border-[#3C3B39]">#</th>
                        <th className="px-2 py-2 bg-[#262421] text-left text-xs font-bold text-gray-400 uppercase tracking-wider border-b border-[#3C3B39] w-[45%]">White</th>
                        <th className="px-2 py-2 bg-[#262421] text-left text-xs font-bold text-gray-400 uppercase tracking-wider border-b border-[#3C3B39] w-[45%]">Black</th>
                    </tr>
                </thead>
                <tbody className="bg-[#262421]">
                    {Array.from({ length: Math.ceil(history.length / 2) }).map((_, i) => (
                    <tr key={i} className={`group hover:bg-[#363431] transition-colors ${i % 2 === 1 ? 'bg-[#2A2926]' : ''}`}>
                        <td className="px-3 py-1.5 text-[#555] font-mono text-xs w-8 text-right border-r border-[#3C3B39]/30 select-none">
                        {i + 1}.
                        </td>
                        <td className="px-2 py-1.5 w-[45%] font-medium text-gray-200 hover:text-white cursor-pointer border-r border-[#3C3B39]/30">
                            <div className="flex items-center gap-2">
                            <span className="group-hover:text-white transition-colors">{history[i * 2]}</span>
                            </div>
                        </td>
                        <td className="px-2 py-1.5 w-[45%] font-medium text-gray-200 hover:text-white cursor-pointer">
                            {history[i * 2 + 1] ? (
                                <div className="flex items-center gap-2">
                                    <span className="group-hover:text-white transition-colors">{history[i * 2 + 1]}</span>
                                </div>
                            ) : null}
                        </td>
                    </tr>
                    ))}
                </tbody>
                </table>

                {history.length === 0 && !result && (
                    <div className="flex flex-col items-center justify-center py-12 text-gray-600 opacity-60">
                        <span className="text-sm font-medium">Game Start</span>
                    </div>
                )}
            </>
        ) : (
            <div className="p-3 space-y-4">
                {/* Tutor / Master Game View */}
                {(gameMode === 'opening' && currentOpening) || (gameMode === 'master_game' && currentFamousGame) ? (
                    <div className="space-y-3">
                        <div className="bg-[#302e2b] border border-[#3C3B39] rounded-lg p-3 shadow-lg">
                            <div className="flex justify-between items-center border-b border-[#3C3B39] pb-1 mb-2">
                                <h4 className="text-[#EAEAEA] font-bold text-sm truncate pr-2">
                                    {headerTitle}
                                </h4>
                                <span className="text-[10px] bg-[#3C3B39] text-[#81b64c] px-1.5 py-0.5 rounded font-mono whitespace-nowrap">{headerSubtitle}</span>
                            </div>
                            <p className="text-xs text-gray-400 italic line-clamp-3">{headerDescription}</p>
                        </div>

                        {/* Master Game Specific: Grandmaster Commentary */}
                        {gameMode === 'master_game' && lastMoveExplanation && (
                             <div className="bg-[#2a2522] border-l-4 border-[#b58863] rounded-r-lg p-4 shadow-lg animate-fade-in relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-2 opacity-5">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" fill="currentColor" viewBox="0 0 16 16"><path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0zm-3.97-3.03a.75.75 0 0 0-1.08.022L7.477 9.417 5.384 7.323a.75.75 0 0 0-1.06 1.06L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-.01-1.05z"/></svg>
                                </div>
                                <span className="block text-[10px] uppercase text-[#b58863] font-bold mb-2 tracking-widest">Grandmaster Commentary</span>
                                <p className="text-sm text-[#EAEAEA] leading-relaxed font-serif">
                                    "{lastMoveExplanation}"
                                </p>
                            </div>
                        )}

                        {/* Opening Tutor: What just happened? */}
                        {gameMode === 'opening' && lastMoveExplanation && (
                            <div className="bg-[#302e2b] border-l-4 border-[#81b64c] rounded-r-lg p-3 shadow-lg animate-fade-in relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-1 opacity-10">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 16 16"><path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0zm-3.97-3.03a.75.75 0 0 0-1.08.022L7.477 9.417 5.384 7.323a.75.75 0 0 0-1.06 1.06L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-.01-1.05z"/></svg>
                                </div>
                                <span className="block text-[10px] uppercase text-[#81b64c] font-bold mb-1">Previous Move</span>
                                <p className="text-sm text-gray-200 leading-relaxed">
                                    {lastMoveExplanation}
                                </p>
                            </div>
                        )}

                        {/* Opening Tutor: What to do next? */}
                        {gameMode === 'opening' && nextMoveExplanation && (
                            <div className="bg-[#302e2b] border-l-4 border-blue-500/70 rounded-r-lg p-3 shadow-lg relative animate-fade-in">
                                <div className="absolute top-0 right-0 p-1 opacity-10">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 16 16"><path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16zm.93-9.412-1 4.705c-.07.34.029.533.304.533.194 0 .487-.07.686-.246l-.088.416c-.287.346-.92.598-1.465.598-.703 0-1.002-.422-.808-1.319l.738-3.468c.064-.293.006-.399-.287-.47l-.451-.081.082-.381 2.29-.287zM8 5.5a1 1 0 1 1 0-2 1 1 0 0 1 0 2z"/></svg>
                                </div>
                                <span className="block text-[10px] uppercase text-blue-400 font-bold mb-1">Next Step Idea</span>
                                <p className="text-sm text-gray-300 leading-relaxed italic">
                                    {nextMoveExplanation}
                                </p>
                            </div>
                        )}
                        
                        {/* Completion message */}
                         {(gameMode === 'opening' || gameMode === 'master_game') && history.length >= (gameMode === 'opening' ? (currentOpening?.explanations?.length || 999) : (currentFamousGame?.explanations?.length || 999)) && (
                            <div className="bg-[#81b64c]/10 border border-[#81b64c]/30 p-3 rounded text-center">
                                <p className="text-xs text-[#81b64c] font-bold">Lesson Complete</p>
                                <p className="text-[10px] text-gray-400">Proceeding with Stockfish assistance</p>
                            </div>
                        )}

                        <div className="border-t border-[#3C3B39] pt-2 mt-2">
                            <span className="text-[10px] uppercase text-gray-500 font-bold">Engine Analysis (Live)</span>
                        </div>
                    </div>
                ) : null}

                {/* Stockfish Lines */}
                {engineLines.length > 0 ? engineLines.map((line) => {
                    const turnMultiplier = evaluation.turn === 'w' ? 1 : -1;
                    const absScore = line.score.value * turnMultiplier;
                    
                    const scoreText = line.score.unit === 'mate' 
                        ? `M${Math.abs(line.score.value)}` 
                        : (absScore / 100).toFixed(2);
                    
                    const scoreLabel = absScore > 0 ? `+${scoreText}` : scoreText;
                    
                    const scoreColor = absScore > 0 
                        ? 'bg-white text-black' 
                        : absScore < 0 ? 'bg-[#403d39] text-white border border-white/20' : 'bg-gray-500 text-white';

                    const sanPv = uciToSan(game.fen(), line.pv);

                    return (
                        <div key={line.id} className="bg-[#302e2b] p-2 rounded border border-[#3C3B39] text-xs shadow-sm">
                            <div className="flex items-center justify-between mb-1.5">
                                <span className="text-gray-500 font-mono text-[10px]">Depth {line.depth}</span>
                                <span className={`px-1.5 py-0.5 rounded font-bold font-mono text-[11px] ${scoreColor}`}>
                                    {scoreLabel}
                                </span>
                            </div>
                            <div className="text-gray-300 leading-relaxed break-words font-medium text-[12px] opacity-90">
                                <span className="text-[#81b64c] mr-2">{line.id}.</span>
                                {sanPv}
                            </div>
                        </div>
                    );
                }) : (
                    <div className="flex flex-col items-center justify-center py-4 text-gray-500 text-xs">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-400 mb-2"></div>
                        <span>Calculating...</span>
                    </div>
                )}
            </div>
        )}
        
        {result && activeTab === 'moves' && (
           <div className="p-4 m-4 bg-[#3C3B39] rounded border border-white/10 shadow-lg animate-fade-in">
             <div className="text-center">
                <div className="text-lg text-white font-bold mb-1">{result}</div>
                <div className="text-xs text-gray-400 uppercase tracking-wider">{game.turn() === 'w' ? "Black" : "White"} Won</div>
             </div>
           </div>
        )}
        
        <div className="h-4"></div> 
      </div>

      {/* Settings Panel */}
      <div className="p-4 bg-[#21201D] border-t border-[#3C3B39] flex-shrink-0">
        <div className="space-y-4">
          <div>
            <div className="flex justify-between items-center mb-2">
                <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Board Theme</label>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {BOARD_THEMES.map(t => (
                <button 
                  key={t.name}
                  onClick={() => setBoardTheme(t)}
                  className={`w-full aspect-square rounded-md shadow-sm border-2 transition-all ${currentBoardTheme.name === t.name ? 'border-[#81b64c] ring-1 ring-[#81b64c]/50' : 'border-transparent hover:border-gray-600'}`}
                  style={{ background: `linear-gradient(135deg, ${t.light} 50%, ${t.dark} 50%)` }}
                  title={t.name}
                />
              ))}
            </div>
          </div>
          <div>
             <label className="block text-[10px] uppercase font-bold text-gray-500 mb-2 tracking-wider">Piece Style</label>
             <div className="flex space-x-1 bg-[#151412] p-1 rounded-lg border border-[#3C3B39]">
               {PIECE_THEMES.map(t => (
                 <button
                   key={t.code}
                   onClick={() => setPieceTheme(t)}
                   className={`flex-1 py-1.5 text-[10px] font-bold uppercase rounded-md transition-all ${currentPieceTheme.code === t.code ? 'bg-[#3C3B39] text-white shadow-sm' : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'}`}
                 >
                   {t.name}
                 </button>
               ))}
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};
