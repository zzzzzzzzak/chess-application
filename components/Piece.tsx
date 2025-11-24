import React from 'react';
import { PIECE_IMAGES } from '../constants';

interface PieceProps {
  type: string;
  color: 'w' | 'b';
  themeCode: string;
  isGhost?: boolean; // For drag preview or potential moves
}

export const Piece: React.FC<PieceProps> = ({ type, color, themeCode, isGhost }) => {
  const getUrl = PIECE_IMAGES[themeCode] || PIECE_IMAGES['neo'];
  const src = getUrl(color, type);

  return (
    <div 
      className={`w-full h-full flex items-center justify-center select-none pointer-events-none ${isGhost ? 'opacity-50' : ''}`}
      style={{
        backgroundImage: `url(${src})`,
        backgroundSize: 'contain',
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'center',
      }}
    />
  );
};
