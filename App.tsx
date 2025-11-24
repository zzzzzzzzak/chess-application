import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { Chess, Square, Move } from 'chess.js';
import { ChessBoard } from './components/ChessBoard';
import { Sidebar } from './components/Sidebar';
import { PlayerInfo } from './components/PlayerInfo';
import { EvaluationBar } from './components/EvaluationBar';
import { BOARD_THEMES, PIECE_THEMES } from './constants';
import { soundManager } from './utils/sound';
import { useStockfish } from './hooks/useStockfish';
import { HomeScreen } from './components/HomeScreen';
import { TimeSelector } from './components/TimeSelector';
import { OpeningSelector } from './components/OpeningSelector';
import { GrandmasterSelector } from './components/GrandmasterSelector';
import { GameView, TimeControl, GameMode, Opening, HintMove, PreMove, MoveAnnotation, FamousGame } from './types';

const App: React.FC = () => {
  // Navigation State
  const [view, setView] = useState<GameView>('home');
  
  // Game Logic State
  const [game, setGame] = useState(new Chess());
  const [forceUpdate, setForceUpdate] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [gameOverMessage, setGameOverMessage] = useState<string | null>(null);
  const [gameMode, setGameMode] = useState<GameMode>('practice');
  const [playerColor, setPlayerColor] = useState<'w' | 'b'>('w');
  const [preMove, setPreMove] = useState<PreMove>(null);
  const [lastMoveAnnotation, setLastMoveAnnotation] = useState<MoveAnnotation>(null);
  
  // Visual State
  const [boardTheme, setBoardTheme] = useState(BOARD_THEMES[0]);
  const [pieceTheme, setPieceTheme] = useState(PIECE_THEMES[0]);

  // Timer State
  const [timeControl, setTimeControl] = useState<TimeControl | null>(null);
  const [whiteTime, setWhiteTime] = useState<number>(0);
  const [blackTime, setBlackTime] = useState<number>(0);
  const [lastTick, setLastTick] = useState<number>(0);
  const timerIntervalRef = useRef<number | null>(null);
  const [gameStarted, setGameStarted] = useState(false); 
  
  // Opening / Master Game State
  const [currentOpening, setCurrentOpening] = useState<Opening | null>(null);
  const [currentFamousGame, setCurrentFamousGame] = useState<FamousGame | null>(null);
  const [openingBookMoves, setOpeningBookMoves] = useState<Move[]>([]); // Full sequence of moves to learn

  // Engine Hook
  const { lines, evaluation } = useStockfish(game.fen());

  // --- Derived State for Learning Mode ---
  
  // Calculate the next expected move in the book (Opening or Master Game)
  const nextBookMove = useMemo(() => {
     if ((gameMode !== 'opening' && gameMode !== 'master_game') || openingBookMoves.length === 0) return null;
     const historyIndex = game.history().length;
     if (historyIndex < openingBookMoves.length) {
        return openingBookMoves[historyIndex];
     }
     return null;
  }, [gameMode, openingBookMoves, game, forceUpdate]);

  // Calculate Hint for Player (Book Move)
  const hintMove: HintMove = useMemo(() => {
      if ((gameMode !== 'opening' && gameMode !== 'master_game') || !nextBookMove) return null;
      // Only show hint if it's Player's turn
      if (game.turn() === playerColor) {
          return { from: nextBookMove.from, to: nextBookMove.to };
      }
      return null;
  }, [gameMode, nextBookMove, game.turn(), playerColor]);

  // Calculate Engine Best Move Hint
  const engineBestMove: HintMove = useMemo(() => {
     if (lines.length > 0 && lines[0].pv) {
         const bestUci = lines[0].pv.split(' ')[0];
         if (bestUci && bestUci.length >= 4) {
             return {
                 from: bestUci.substring(0, 2) as Square,
                 to: bestUci.substring(2, 4) as Square
             };
         }
     }
     return null;
  }, [lines]);

  // --- Move Handling Definition (Hoisted) ---

  const onMove = useCallback((from: Square, to: Square, promotion: string = 'q') => {
    if (gameOverMessage) return false;
    
    // Opening / Master Game Validation:
    // If we are in training mode, and there is a book move expected...
    if ((gameMode === 'opening' || gameMode === 'master_game') && nextBookMove) {
        // 1. If it's player's turn, allow ONLY the correct move
        if (game.turn() === playerColor) {
            const isCorrectMove = from === nextBookMove.from && to === nextBookMove.to;
            if (!isCorrectMove) {
                // Block incorrect moves in training
                // Optional: Play an "error" sound or shake effect could be added here
                return false; 
            } else {
                setLastMoveAnnotation('best'); // Correct book moves are always "Best"
            }
        }
    }

    try {
      const gameCopy = new Chess();
      gameCopy.loadPgn(game.pgn());
      
      const move = gameCopy.move({ from, to, promotion }); 

      if (move) {
        // Move Annotation Logic (Practice Mode)
        if (gameMode === 'practice' && game.turn() === playerColor && lines.length > 0) {
            const uci = move.from + move.to + (move.promotion || '');
            const bestLine = lines[0];
            const playedLine = lines.find(l => l.pv.startsWith(uci));
            
            let annotation: MoveAnnotation = null;

            if (playedLine) {
                const diff = Math.abs((bestLine?.score?.value || 0) - playedLine.score.value);
                // Top Move
                if (playedLine.multipv === 1 || diff < 10) {
                    if ((move.captured || move.san.includes('+')) && diff < 5) {
                         annotation = 'brilliant'; // Heuristic: Top move + Capture/Check
                    } else {
                         annotation = 'best';
                    }
                } else if (diff < 30) {
                    annotation = 'excellent';
                } else if (diff < 90) {
                    annotation = 'good';
                } else {
                    annotation = 'inaccuracy';
                }
            } else {
                 // Not in top 3 engine lines
                 annotation = 'mistake';
            }
            setLastMoveAnnotation(annotation);
        } else if (gameMode === 'friend') {
            setLastMoveAnnotation(null);
        }

        // Timer Start
        if (!gameStarted && timeControl?.initial && timeControl.initial > 0) {
            setGameStarted(true);
            setLastTick(Date.now());
        } else if (gameStarted && timeControl?.increment) {
             if (game.turn() === 'w') {
                 setWhiteTime(t => t + (timeControl.increment * 1000));
             } else {
                 setBlackTime(t => t + (timeControl.increment * 1000));
             }
             setLastTick(Date.now());
        }

        // Sounds
        const isCapture = move.captured !== undefined;
        const isPromotion = move.flags.includes('p');
        const isCastling = move.flags.includes('k') || move.flags.includes('q');

        if (gameCopy.isCheckmate()) {
          soundManager.play('notify');
        } else if (gameCopy.inCheck()) {
          soundManager.play('check');
        } else if (isCapture) {
          move.captured === 'q' ? soundManager.play('promote') : soundManager.play('capture');
        } else if (isCastling) {
          soundManager.play('castle');
        } else if (isPromotion) {
          soundManager.play('promote');
        } else {
          soundManager.play('move');
        }

        setGame(gameCopy);
        setForceUpdate(prev => prev + 1);
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  }, [game, gameStarted, timeControl, gameOverMessage, gameMode, playerColor, nextBookMove, lines]);

  // --- Auto-Move Logic (PvE & Openings & Master Games) ---
  
  useEffect(() => {
    if (game.isGameOver() || gameOverMessage) return;

    // 1. Opening / Master Game Mode Logic
    if (gameMode === 'opening' || gameMode === 'master_game') {
        if (game.turn() !== playerColor) {
            if (nextBookMove) {
                const timerId = setTimeout(() => {
                    onMove(nextBookMove.from, nextBookMove.to, nextBookMove.promotion);
                }, 600); // Fast response for tutor mode
                return () => clearTimeout(timerId);
            } 
        } else {
            return;
        }
    } else if (gameMode === 'friend') {
        // PvP mode, no auto moves
        return;
    }

    // 2. Standard Engine Logic
    if (gameMode === 'practice' && game.turn() !== playerColor) {
        const bestLine = lines.find(l => l.multipv === 1);
        if (bestLine && (bestLine.depth >= 5 || bestLine.score.unit === 'mate')) {
            const pv = bestLine.pv.split(' ');
            if (pv.length > 0) {
                const moveUci = pv[0];
                const from = moveUci.substring(0, 2) as Square;
                const to = moveUci.substring(2, 4) as Square;
                const promotion = moveUci.length > 4 ? moveUci.substring(4, 5) : undefined;
                
                const timerId = setTimeout(() => {
                    if (game.turn() !== playerColor) {
                        onMove(from, to, promotion);
                    }
                }, 800);
                return () => clearTimeout(timerId);
            }
        }
    }
  }, [lines, gameMode, playerColor, game.turn(), nextBookMove, gameOverMessage, onMove]); 


  // --- Pre-Move Execution ---
  useEffect(() => {
      if (preMove && game.turn() === playerColor && !gameOverMessage) {
          // Attempt to execute pre-move immediately
          const success = onMove(preMove.from, preMove.to, preMove.promotion);
          // If move was successful (or even if invalid in new position), we clear the pre-move
          // Standard behavior: invalid pre-move just disappears
          setPreMove(null);
      }
  }, [game.turn(), playerColor, preMove, onMove, gameOverMessage]);


  // --- Timer Logic ---
  
  useEffect(() => {
    if (view !== 'game' || !timeControl || timeControl.initial === 0 || !gameStarted || game.isGameOver()) {
      if (timerIntervalRef.current) {
        window.clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      return;
    }

    timerIntervalRef.current = window.setInterval(() => {
       const now = Date.now();
       const delta = now - lastTick;
       setLastTick(now);

       const turn = game.turn();
       if (turn === 'w') {
         setWhiteTime(prev => {
            const next = Math.max(0, prev - delta);
            if (next === 0) handleTimeout('w');
            return next;
         });
       } else {
         setBlackTime(prev => {
            const next = Math.max(0, prev - delta);
            if (next === 0) handleTimeout('b');
            return next;
         });
       }
    }, 100);

    return () => {
        if (timerIntervalRef.current) window.clearInterval(timerIntervalRef.current);
    };
  }, [view, timeControl, gameStarted, game, lastTick]);

  const handleTimeout = (color: 'w' | 'b') => {
      setGameOverMessage(`${color === 'w' ? 'White' : 'Black'} lost on time`);
  };

  // --- Game Setup ---

  const startPractice = () => {
      setGameMode('practice');
      setPlayerColor('w');
      setIsFlipped(false);
      setTimeControl({ name: 'Unlimited', initial: 0, increment: 0, category: 'custom' });
      initGame();
  };

  const selectTimeControl = (tc: TimeControl) => {
      setGameMode('friend'); 
      setPlayerColor('w'); 
      setIsFlipped(false);
      setTimeControl(tc);
      initGame(tc);
  };
  
  const startOpeningPractice = (opening: Opening, side: 'w' | 'b') => {
      setGameMode('opening');
      setPlayerColor(side);
      setCurrentOpening(opening);
      setCurrentFamousGame(null);
      setIsFlipped(side === 'b');
      setTimeControl(null); 
      
      const newGame = new Chess();
      setGame(newGame);
      
      const tempGame = new Chess();
      try {
        tempGame.loadPgn(opening.pgn);
        const history = tempGame.history({ verbose: true });
        setOpeningBookMoves(history);
      } catch (e) {
        console.error("Failed to parse opening PGN", e);
        setOpeningBookMoves([]);
      }

      setGameOverMessage(null);
      setForceUpdate(0);
      setGameStarted(false);
      setWhiteTime(0);
      setBlackTime(0);
      setPreMove(null);
      setLastMoveAnnotation(null);
      
      setView('game');
      soundManager.play('notify');
  };

  const startMasterGame = (famousGame: FamousGame) => {
      setGameMode('master_game');
      setPlayerColor(famousGame.heroColor);
      setCurrentFamousGame(famousGame);
      setCurrentOpening(null);
      setIsFlipped(famousGame.heroColor === 'b');
      setTimeControl(null);

      const newGame = new Chess();
      setGame(newGame);

      const tempGame = new Chess();
      try {
        tempGame.loadPgn(famousGame.pgn);
        const history = tempGame.history({ verbose: true });
        setOpeningBookMoves(history);
      } catch (e) {
         console.error("Failed to parse master game PGN", e);
         setOpeningBookMoves([]);
      }

      setGameOverMessage(null);
      setForceUpdate(0);
      setGameStarted(false);
      setWhiteTime(0);
      setBlackTime(0);
      setPreMove(null);
      setLastMoveAnnotation(null);

      setView('game');
      soundManager.play('notify');
  };

  const initGame = (tc?: TimeControl) => {
      const newGame = new Chess();
      setGame(newGame);
      setGameOverMessage(null);
      setForceUpdate(0);
      setGameStarted(false);
      setCurrentOpening(null);
      setCurrentFamousGame(null);
      setOpeningBookMoves([]);
      setPreMove(null);
      setLastMoveAnnotation(null);
      
      if (tc && tc.initial > 0) {
          setWhiteTime(tc.initial * 60 * 1000);
          setBlackTime(tc.initial * 60 * 1000);
      } else {
          setWhiteTime(0);
          setBlackTime(0);
      }
      
      setView('game');
      soundManager.play('notify');
  };


  const onUndo = useCallback(() => {
    if (gameOverMessage) return; 
    
    const gameCopy = new Chess();
    gameCopy.loadPgn(game.pgn());
    
    if (gameMode === 'opening' || gameMode === 'practice' || gameMode === 'master_game') {
        if (game.turn() === playerColor) {
             gameCopy.undo(); // Undo Engine/Opponent
             gameCopy.undo(); // Undo Player
        } else {
            gameCopy.undo();
        }
    } else {
        gameCopy.undo();
    }
    
    setGame(gameCopy);
    setForceUpdate(prev => prev + 1);
    setPreMove(null);
    setLastMoveAnnotation(null);
  }, [game, gameOverMessage, gameMode, playerColor]);

  // --- Stats ---

  const { captured, whiteScore, blackScore } = useMemo(() => {
    const history = game.history({ verbose: true });
    const capturedW: string[] = [];
    const capturedB: string[] = [];

    history.forEach(move => {
      if (move.captured) {
        if (move.color === 'w') {
          capturedW.push(move.captured);
        } else {
          capturedB.push(move.captured);
        }
      }
    });

    const values: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
    const wScore = capturedW.reduce((acc, p) => acc + values[p], 0);
    const bScore = capturedB.reduce((acc, p) => acc + values[p], 0);

    return { 
      captured: { w: capturedW, b: capturedB }, 
      whiteScore: wScore, 
      blackScore: bScore 
    };
  }, [game, forceUpdate]);

  const topPlayerColor = isFlipped ? 'w' : 'b';
  const bottomPlayerColor = isFlipped ? 'b' : 'w';
  const topPlayerScoreDiff = topPlayerColor === 'w' ? whiteScore - blackScore : blackScore - whiteScore;
  const bottomPlayerScoreDiff = bottomPlayerColor === 'w' ? whiteScore - blackScore : blackScore - whiteScore;
  
  // Determine Opponent Name
  let opponentName = 'Opponent';
  if (gameMode === 'opening') opponentName = 'Trainer (Book)';
  else if (gameMode === 'practice') opponentName = 'Stockfish 14';
  else if (gameMode === 'master_game' && currentFamousGame) {
      opponentName = playerColor === 'w' ? currentFamousGame.black : currentFamousGame.white;
  }

  const renderContent = () => {
    if (view === 'home') {
        return (
            <HomeScreen 
                onPlayFriend={() => setView('setup')} 
                onPractice={startPractice} 
                onOpenings={() => setView('openings')}
                onMasterGames={() => setView('master_selection')}
            />
        );
    }
    if (view === 'setup') {
        return (
            <TimeSelector 
                onSelect={selectTimeControl} 
                onBack={() => setView('home')} 
            />
        );
    }
    if (view === 'openings') {
        return (
            <OpeningSelector 
                onSelectOpening={startOpeningPractice}
                onBack={() => setView('home')}
            />
        );
    }
    if (view === 'master_selection') {
        return (
            <GrandmasterSelector
                onSelectGame={startMasterGame}
                onBack={() => setView('home')}
            />
        )
    }

    return (
      <div className="max-w-6xl w-full flex flex-col lg:flex-row gap-4 lg:gap-6 items-start justify-center animate-fade-in">
        
        <div className="flex flex-col w-full max-w-[600px] gap-0">
            {/* Opponent */}
            <div className="p-3 pb-1 bg-[#262421] border-b border-[#3C3B39]/50 rounded-t-xl border-x border-t border-[#3C3B39]">
                <PlayerInfo 
                  name={opponentName}
                  isSelf={false}
                  color={topPlayerColor}
                  captured={topPlayerColor === 'w' ? captured.w : captured.b} 
                  scoreDiff={topPlayerScoreDiff}
                  turn={game.turn() === topPlayerColor && !gameOverMessage}
                  pieceTheme={pieceTheme}
                  timeMs={topPlayerColor === 'w' ? whiteTime : blackTime}
                  hasTimer={!!timeControl && timeControl.initial > 0}
                />
            </div>

            {/* Board */}
            <div className="w-full grid grid-cols-[24px_1fr] gap-1 bg-[#262421] border-x border-[#3C3B39] px-1 relative">
                <div className="h-full py-1">
                   <EvaluationBar evaluation={evaluation} isFlipped={isFlipped} />
                </div>
                <div className="relative z-10 shadow-2xl">
                    <ChessBoard 
                      game={game} 
                      onMove={(from, to, promotion) => {
                          // If we make a manual move, clear any pre-move just in case
                          setPreMove(null);
                          return onMove(from, to, promotion);
                      }}
                      boardTheme={boardTheme}
                      pieceTheme={pieceTheme}
                      flipped={isFlipped}
                      hintMove={hintMove}
                      bestMove={engineBestMove} 
                      playerColor={playerColor}
                      allowPreMove={gameMode !== 'friend'}
                      preMove={preMove}
                      onPreMove={setPreMove}
                      lastMoveAnnotation={lastMoveAnnotation}
                    />

                    {/* Timeout / Game Over Overlay */}
                    {(gameOverMessage || (gameMode === 'friend' && (whiteTime === 0 || blackTime === 0) && timeControl?.initial! > 0)) && (
                        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 rounded-lg backdrop-blur-sm">
                            <div className="bg-[#262421] p-6 rounded-xl border border-[#3C3B39] shadow-2xl text-center animate-bounce-in">
                                <h3 className="text-xl font-bold text-white mb-2">Game Over</h3>
                                <p className="text-[#81b64c] font-mono uppercase tracking-widest mb-4">
                                    {gameOverMessage || (whiteTime === 0 ? "White lost on time" : "Black lost on time")}
                                </p>
                                <div className="flex space-x-3 justify-center">
                                    <button 
                                        onClick={() => {
                                            if (gameMode === 'opening' && currentOpening) {
                                                startOpeningPractice(currentOpening, playerColor);
                                            } else if (gameMode === 'master_game' && currentFamousGame) {
                                                startMasterGame(currentFamousGame);
                                            } else {
                                                initGame(timeControl || undefined);
                                            }
                                        }}
                                        className="px-4 py-2 bg-[#81b64c] hover:bg-[#a3d160] rounded text-sm font-bold text-white transition-colors shadow-lg"
                                    >
                                        Rematch
                                    </button>
                                    <button 
                                        onClick={() => setView('home')}
                                        className="px-4 py-2 bg-[#3C3B39] hover:bg-[#4D4B48] rounded text-sm font-bold text-gray-200 transition-colors shadow-lg"
                                    >
                                        Menu
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* You */}
            <div className="p-3 pt-1 bg-[#262421] border-t border-[#3C3B39]/50 rounded-b-xl border-x border-b border-[#3C3B39]">
                <PlayerInfo 
                  name={gameMode === 'master_game' && currentFamousGame ? (playerColor === 'w' ? currentFamousGame.white : currentFamousGame.black) : "You"} 
                  isSelf={true}
                  color={bottomPlayerColor}
                  captured={bottomPlayerColor === 'w' ? captured.w : captured.b}
                  scoreDiff={bottomPlayerScoreDiff}
                  turn={game.turn() === bottomPlayerColor && !gameOverMessage}
                  pieceTheme={pieceTheme}
                  timeMs={bottomPlayerColor === 'w' ? whiteTime : blackTime}
                  hasTimer={!!timeControl && timeControl.initial > 0}
                />
            </div>
        </div>

        {/* Sidebar */}
        <div className="w-full lg:w-96 flex-grow lg:h-[600px] h-[400px] lg:sticky lg:top-6 p-0 rounded-xl overflow-hidden shadow-2xl border border-[#3C3B39] bg-[#262421]">
          <Sidebar 
             game={game}
             currentBoardTheme={boardTheme}
             setBoardTheme={setBoardTheme}
             currentPieceTheme={pieceTheme}
             setPieceTheme={setPieceTheme}
             onReset={() => {
                 if (gameMode === 'opening' && currentOpening) {
                     startOpeningPractice(currentOpening, playerColor);
                 } else if (gameMode === 'master_game' && currentFamousGame) {
                     startMasterGame(currentFamousGame);
                 } else {
                     initGame(timeControl || undefined);
                 }
             }}
             onQuit={() => setView('home')}
             onFlip={() => setIsFlipped(!isFlipped)}
             onUndo={onUndo}
             engineLines={lines}
             evaluation={evaluation}
             gameMode={gameMode}
             currentOpening={currentOpening}
             currentFamousGame={currentFamousGame}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#302E2B] text-white flex flex-col items-center justify-center md:p-6 p-2 font-sans bg-gradient-to-b from-[#302E2B] to-[#252422]">
       {renderContent()}
    </div>
  );
};

export default App;
