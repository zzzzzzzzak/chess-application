import React from 'react';
import { PIECE_IMAGES } from '../constants';
import { PieceTheme } from '../types';

interface PlayerInfoProps {
  name: string;
  isSelf: boolean;
  captured: string[]; 
  scoreDiff: number; 
  turn: boolean;
  pieceTheme: PieceTheme;
  color: 'w' | 'b';
  timeMs?: number;
  hasTimer: boolean;
}

export const PlayerInfo: React.FC<PlayerInfoProps> = ({ 
  name, 
  isSelf, 
  captured, 
  scoreDiff, 
  turn,
  pieceTheme,
  color,
  timeMs,
  hasTimer
}) => {
  // Determine the color of pieces captured (the captured pieces are of the OPPOSITE color of the player holding them)
  const capturedPiecesColor = color === 'w' ? 'b' : 'w';

  // Format Time
  const formatTime = (ms: number) => {
    const totalSeconds = Math.ceil(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    
    // If less than 10 seconds, show tenths? Standard usually stays MM:SS or just seconds.
    // Let's stick to standard MM:SS, but if minutes is 0, show just SS.
    // Actually standard chess.com behavior:
    // > 20s: MM:SS
    // < 20s: SS.t (tenths)
    
    if (ms < 20000 && ms > 0) {
        const secs = Math.floor(ms / 1000);
        const tenths = Math.floor((ms % 1000) / 100);
        return `0:${secs.toString().padStart(2, '0')}.${tenths}`;
    }

    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const isLowTime = (timeMs || 0) < 20000; // Red alert under 20s

  return (
    <div className={`flex items-center space-x-3 w-full transition-opacity duration-300 ${turn || hasTimer ? 'opacity-100' : 'opacity-80'}`}>
      
      {/* Avatar Box */}
      <div className="relative">
         <div className={`w-10 h-10 md:w-12 md:h-12 rounded-md flex items-center justify-center shadow-inner overflow-hidden border-2 transition-all ${turn ? 'border-[#81b64c]' : 'border-transparent bg-[#302e2b]'}`}>
            {isSelf ? (
                // User Avatar
                <div className="w-full h-full bg-[#3C3B39] flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 md:h-8 md:w-8 text-[#81b64c]" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                </div>
            ) : (
                // Opponent Avatar
                <div className="w-full h-full bg-[#3C3B39] flex items-center justify-center">
                     <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 md:h-8 md:w-8 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-6-3a2 2 0 11-4 0 2 2 0 014 0zm-2 4a5 5 0 00-4.546 2.916A5.986 5.986 0 0010 16a5.986 5.986 0 004.546-2.084A5 5 0 0010 11z" clipRule="evenodd" />
                    </svg>
                </div>
            )}
         </div>
         {turn && (
             <div className="absolute -top-1 -right-1 w-3 h-3 bg-[#81b64c] rounded-full border-2 border-[#262421]" />
         )}
      </div>
      
      {/* Info Area */}
      <div className="flex-1 min-w-0 flex flex-col justify-center h-full">
         <div className="flex items-center justify-between leading-none mb-1">
            <span className={`font-bold text-sm truncate ${turn ? 'text-white' : 'text-gray-400'}`}>{name}</span>
            {scoreDiff > 0 && (
                <span className="text-[10px] font-bold text-[#1b1a19] bg-white/90 px-1.5 py-0.5 rounded shadow-sm">+{scoreDiff}</span>
            )}
         </div>
         
         {/* Captured Pieces Tray */}
         <div className="flex items-center h-4 space-x-[-4px] overflow-hidden opacity-90">
            {captured.map((p, i) => (
                <div key={i} className="relative w-4 h-4 transform transition-transform hover:scale-125 z-0 hover:z-10">
                    <img 
                      src={PIECE_IMAGES[pieceTheme.code](capturedPiecesColor, p)} 
                      className="w-full h-full object-contain drop-shadow-md" 
                      alt={p} 
                      draggable={false}
                    />
                </div>
            ))}
         </div>
      </div>

      {/* Timer */}
      {hasTimer && timeMs !== undefined && (
          <div className={`px-3 py-1.5 rounded-md font-mono text-xl font-bold shadow-sm border border-black/20 flex-shrink-0 transition-colors ${
              turn 
               ? (isLowTime ? 'bg-[#ff4d4d] text-white' : 'bg-white text-black') 
               : 'bg-[#21201D] text-gray-400'
          }`}>
              {formatTime(timeMs)}
          </div>
      )}
    </div>
  );
};