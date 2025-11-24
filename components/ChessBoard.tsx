import React, { useState, useEffect, useMemo } from 'react';
import { Chess, Square, Move } from 'chess.js';
import { Piece } from './Piece';
import { Theme, PieceTheme, HintMove, PreMove, MoveAnnotation } from '../types';

interface ChessBoardProps {
  game: Chess;
  onMove: (from: Square, to: Square, promotion?: string) => boolean;
  boardTheme: Theme;
  pieceTheme: PieceTheme;
  flipped: boolean;
  hintMove?: HintMove;
  bestMove?: HintMove;
  playerColor?: 'w' | 'b';
  allowPreMove?: boolean;
  preMove?: PreMove;
  onPreMove?: (move: PreMove) => void;
  lastMoveAnnotation?: MoveAnnotation;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export const ChessBoard: React.FC<ChessBoardProps> = ({ 
  game, 
  onMove, 
  boardTheme, 
  pieceTheme,
  flipped,
  hintMove,
  bestMove,
  playerColor,
  allowPreMove,
  preMove,
  onPreMove,
  lastMoveAnnotation
}) => {
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [possibleMoves, setPossibleMoves] = useState<Move[]>([]);
  const [pendingPromotion, setPendingPromotion] = useState<{from: Square, to: Square} | null>(null);
  
  const fen = game.fen();
  const board = game.board();
  const isMyTurn = playerColor ? game.turn() === playerColor : true;
  
  const lastMove = useMemo(() => {
    const history = game.history({ verbose: true });
    return history.length > 0 ? history[history.length - 1] : null;
  }, [fen, game]);

  const isCheck = game.inCheck();
  const kingSquare = useMemo(() => {
    if (!isCheck) return null;
    const turn = game.turn();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece && piece.type === 'k' && piece.color === turn) {
          return piece.square;
        }
      }
    }
    return null;
  }, [isCheck, board, game]);

  // Cancel pre-move or selection on right click
  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setSelectedSquare(null);
    setPossibleMoves([]);
    setPendingPromotion(null);
    if (onPreMove) onPreMove(null);
  };

  const finalizePromotion = (promotionPiece: string) => {
    if (pendingPromotion) {
        onMove(pendingPromotion.from, pendingPromotion.to, promotionPiece);
        setPendingPromotion(null);
        setSelectedSquare(null);
        setPossibleMoves([]);
    }
  };

  const handleSquareClick = (square: Square) => {
    // 0. If Promotion Modal is open, ignore clicks on board
    if (pendingPromotion) return;

    // 1. Normal Move Logic (My Turn)
    if (isMyTurn) {
        // If click on a possible move destination
        const move = possibleMoves.find(m => m.to === square);
        if (move && selectedSquare) {
            // CHECK FOR PROMOTION
            const piece = game.get(selectedSquare);
            const isPawn = piece && piece.type === 'p';
            const isPromotionRank = (piece.color === 'w' && square[1] === '8') || (piece.color === 'b' && square[1] === '1');

            if (isPawn && isPromotionRank) {
                setPendingPromotion({ from: selectedSquare, to: square });
                return;
            }

            const success = onMove(selectedSquare, square, 'q'); 
            if (success) {
                setSelectedSquare(null);
                setPossibleMoves([]);
                return;
            }
        }

        const piece = game.get(square);
        const isOwnPiece = piece && piece.color === game.turn();

        if (isOwnPiece) {
            if (selectedSquare === square) {
                setSelectedSquare(null);
                setPossibleMoves([]);
            } else {
                setSelectedSquare(square);
                const moves = game.moves({ square, verbose: true }) as Move[];
                setPossibleMoves(moves);
            }
            return;
        }

        // Deselect if clicking empty or enemy not in moves
        setSelectedSquare(null);
        setPossibleMoves([]);
        return;
    }

    // 2. Pre-Move Logic (Not My Turn)
    if (!isMyTurn && allowPreMove && onPreMove && playerColor) {
        // If clicking a destination for a pre-move
        const ghostMove = possibleMoves.find(m => m.to === square);
        if (ghostMove && selectedSquare) {
            // For pre-moves, we default to Queen to keep it fast, or we could add complex logic.
            // Standard behavior is usually Auto-Queen for pre-moves.
            onPreMove({ from: selectedSquare, to: square, promotion: 'q' });
            setSelectedSquare(null);
            setPossibleMoves([]);
            return;
        }

        const piece = game.get(square);
        const isOwnPiece = piece && piece.color === playerColor;

        if (isOwnPiece) {
             if (selectedSquare === square) {
                setSelectedSquare(null);
                setPossibleMoves([]);
            } else {
                setSelectedSquare(square);
                // To find valid "moves" for UI dots when it's not our turn
                try {
                    const ghostGame = new Chess(game.fen());
                    const fenParts = game.fen().split(' ');
                    fenParts[1] = playerColor; 
                    const ghostFen = fenParts.join(' ');
                    
                    ghostGame.load(ghostFen); 
                    const moves = ghostGame.moves({ square, verbose: true }) as Move[];
                    setPossibleMoves(moves);
                } catch (e) {
                    setPossibleMoves([]);
                }
            }
            return;
        }

        onPreMove(null);
        setSelectedSquare(null);
        setPossibleMoves([]);
    }
  };

  const getAnnotationStyle = (type: MoveAnnotation) => {
    switch (type) {
      case 'brilliant': return { bg: '#1baca6', icon: '!!' }; // Cyan
      case 'great': return { bg: '#5c8bb0', icon: '!' }; // Blue
      case 'best': return { bg: '#81b64c', icon: '★' }; // Green
      case 'excellent': return { bg: '#96bc4b', icon: '✓' }; // Light Green
      case 'good': return { bg: '#9ea0a2', icon: '✓' }; // Gray
      case 'inaccuracy': return { bg: '#f0c15c', icon: '?!' }; // Yellow
      case 'mistake': return { bg: '#e58f2a', icon: '?' }; // Orange
      case 'blunder': return { bg: '#ca3431', icon: '??' }; // Red
      default: return null;
    }
  };

  const displayRanks = flipped ? [...RANKS].reverse() : RANKS;
  const displayFiles = flipped ? [...FILES].reverse() : FILES;

  return (
    <div 
        className="relative select-none" 
        style={{ width: '100%', paddingBottom: '100%' }}
        onContextMenu={handleContextMenu}
    >
      <div className="absolute inset-0 grid grid-rows-8 grid-cols-8 shadow-2xl rounded-lg overflow-hidden border-4 border-gray-800">
        {displayRanks.map((rank, rIndex) => (
          displayFiles.map((file, fIndex) => {
            const square = `${file}${rank}` as Square;
            const piece = game.get(square);
            const isDark = (rIndex + fIndex) % 2 !== 0;
            const bgColor = isDark ? boardTheme.dark : boardTheme.light;

            const isSelected = selectedSquare === square;
            const isLastMoveFrom = lastMove?.from === square;
            const isLastMoveTo = lastMove?.to === square;
            const isPossibleMove = possibleMoves.some(m => m.to === square);
            const isCapture = isPossibleMove && piece;
            const isCheckSquare = square === kingSquare;

            const isHintSource = hintMove?.from === square;
            const isHintTarget = hintMove?.to === square;
            const isBestMoveSource = bestMove?.from === square;
            const isBestMoveTarget = bestMove?.to === square;
            const isPreMoveSource = preMove?.from === square;
            const isPreMoveTarget = preMove?.to === square;

            const annotation = isLastMoveTo && lastMoveAnnotation ? getAnnotationStyle(lastMoveAnnotation) : null;

            return (
              <div
                key={square}
                onClick={() => handleSquareClick(square)}
                className="relative flex items-center justify-center cursor-pointer"
                style={{ backgroundColor: bgColor }}
              >
                {/* Standard Highlight Layers */}
                {(isSelected || isLastMoveFrom || isLastMoveTo) && (
                  <div className="absolute inset-0" style={{ backgroundColor: boardTheme.highlight }} />
                )}
                
                {isCheckSquare && (
                   <div 
                     className="absolute inset-0" 
                     style={{ 
                       background: `radial-gradient(circle at center, ${boardTheme.check} 20%, transparent 80%)` 
                     }} 
                   />
                )}

                {(isPreMoveSource || isPreMoveTarget) && (
                   <div className="absolute inset-0" style={{ backgroundColor: 'rgba(235, 97, 80, 0.5)' }} />
                )}

                {isBestMoveSource && (
                  <div className="absolute inset-0 border-2 border-green-500/50 rounded opacity-60" />
                )}
                {isBestMoveTarget && (
                  <div className="absolute inset-0 flex items-center justify-center">
                     <div className="w-3 h-3 bg-green-500/50 rounded-full animate-pulse shadow-[0_0_5px_rgba(0,255,0,0.8)]"></div>
                     <div className="absolute inset-0 border-2 border-dashed border-green-500/40 rounded opacity-70"></div>
                  </div>
                )}

                {isHintSource && (
                  <div className="absolute inset-0 bg-blue-500/40 animate-pulse" />
                )}
                {isHintTarget && (
                   <div className="absolute inset-0 flex items-center justify-center z-10">
                       <div className="w-full h-full bg-blue-500/40 opacity-50 rounded-full transform scale-50 animate-ping"></div>
                       <div className="absolute w-full h-full border-4 border-blue-500/60 opacity-80"></div>
                   </div>
                )}

                {/* Coordinates */}
                {fIndex === 0 && (
                  <span className={`absolute top-0.5 left-0.5 text-[10px] font-bold ${isDark ? 'text-[rgba(255,255,255,0.7)]' : 'text-[rgba(0,0,0,0.5)]'}`}>
                    {rank}
                  </span>
                )}
                {rIndex === 7 && (
                  <span className={`absolute bottom-0.5 right-0.5 text-[10px] font-bold ${isDark ? 'text-[rgba(255,255,255,0.7)]' : 'text-[rgba(0,0,0,0.5)]'}`}>
                    {file}
                  </span>
                )}

                {/* Move Indicators */}
                {isPossibleMove && !isCapture && (
                  <div className="absolute w-3 h-3 rounded-full bg-[rgba(0,0,0,0.2)] z-10 pointer-events-none" />
                )}
                {isPossibleMove && isCapture && (
                  <div className="absolute w-full h-full border-[6px] rounded-full border-[rgba(0,0,0,0.15)] z-10 pointer-events-none" />
                )}

                {/* Piece */}
                {piece && (
                  <div className="w-[85%] h-[85%] z-20 relative">
                    <Piece 
                      type={piece.type} 
                      color={piece.color} 
                      themeCode={pieceTheme.code} 
                      isGhost={false}
                    />
                  </div>
                )}

                {/* Annotation Badge */}
                {annotation && (
                    <div 
                        className="absolute top-0 right-0 w-[40%] h-[40%] z-30 flex items-center justify-center rounded-bl-lg shadow-md animate-bounce-in"
                        style={{ backgroundColor: annotation.bg }}
                    >
                        <span className="text-white font-bold text-[10px] md:text-xs leading-none drop-shadow-sm">
                            {annotation.icon}
                        </span>
                    </div>
                )}
              </div>
            );
          })
        ))}
        
        {/* Promotion Modal Overlay */}
        {pendingPromotion && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] animate-fade-in">
                <div className="bg-[#262421] p-3 rounded-xl shadow-2xl border-2 border-[#81b64c] flex gap-2 animate-bounce-in">
                    {(['q', 'r', 'b', 'n'] as const).map((pType) => (
                        <button
                            key={pType}
                            onClick={() => finalizePromotion(pType)}
                            className="w-12 h-12 md:w-16 md:h-16 bg-[#3C3B39] hover:bg-[#81b64c] rounded-lg flex items-center justify-center transition-all transform hover:scale-110 shadow-lg border border-transparent hover:border-white"
                        >
                            <div className="w-[80%] h-[80%]">
                                <Piece 
                                    type={pType} 
                                    color={game.turn()} // The piece color matches the current turn
                                    themeCode={pieceTheme.code}
                                />
                            </div>
                        </button>
                    ))}
                </div>
            </div>
        )}
      </div>
    </div>
  );
};