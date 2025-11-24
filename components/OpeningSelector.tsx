import React, { useState } from 'react';
import { Opening } from '../types';
import { OPENINGS } from '../constants';

interface OpeningSelectorProps {
  onSelectOpening: (opening: Opening, playerColor: 'w' | 'b') => void;
  onBack: () => void;
}

export const OpeningSelector: React.FC<OpeningSelectorProps> = ({ onSelectOpening, onBack }) => {
  const [selectedSide, setSelectedSide] = useState<'w' | 'b' | null>(null);

  if (!selectedSide) {
    return (
      <div className="w-full max-w-md bg-[#262421] rounded-xl shadow-2xl border border-[#3C3B39] overflow-hidden p-6 animate-fade-in">
         <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-[#EAEAEA]">Select Side</h2>
            <button onClick={onBack} className="text-gray-500 hover:text-white transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        </div>
        <div className="grid grid-cols-2 gap-4">
            <button 
                onClick={() => setSelectedSide('w')}
                className="aspect-square bg-[#EAEAEA] text-[#262421] rounded-lg flex flex-col items-center justify-center gap-2 hover:scale-105 transition-transform"
            >
                <div className="w-12 h-12 border-4 border-[#262421] rounded-full"></div>
                <span className="font-bold text-lg">White</span>
            </button>
            <button 
                onClick={() => setSelectedSide('b')}
                className="aspect-square bg-[#302E2B] border-2 border-[#4D4B48] text-white rounded-lg flex flex-col items-center justify-center gap-2 hover:scale-105 transition-transform"
            >
                <div className="w-12 h-12 bg-[#262421] border-4 border-[#4D4B48] rounded-full"></div>
                <span className="font-bold text-lg">Black</span>
            </button>
        </div>
        <p className="text-center text-gray-500 text-xs mt-4">Practice openings for White or Black</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-lg bg-[#262421] rounded-xl shadow-2xl border border-[#3C3B39] overflow-hidden p-6 animate-fade-in">
       <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
                 <button onClick={() => setSelectedSide(null)} className="text-gray-500 hover:text-white">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
                    </svg>
                 </button>
                 <h2 className="text-xl font-bold text-[#EAEAEA]">{selectedSide === 'w' ? 'White Openings' : 'Black Openings'}</h2>
            </div>
            <button onClick={onBack} className="text-gray-500 hover:text-white transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
      </div>

      <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1 scrollbar-thin">
        {OPENINGS[selectedSide].map((op, idx) => (
            <button 
                key={idx}
                onClick={() => onSelectOpening(op, selectedSide)}
                className="w-full text-left bg-[#302E2B] border border-[#3C3B39] hover:border-[#81b64c] hover:bg-[#363431] p-4 rounded-lg group transition-all"
            >
                <div className="flex justify-between items-start mb-1">
                    <span className="font-bold text-white group-hover:text-[#81b64c] transition-colors">{op.name}</span>
                    <span className="text-xs font-mono text-gray-500">{op.eco}</span>
                </div>
                <p className="text-xs text-gray-400 font-mono mb-2 bg-[#21201D] inline-block px-2 py-1 rounded border border-[#3C3B39] w-full truncate">{op.pgn}</p>
                <p className="text-sm text-gray-400">{op.description}</p>
            </button>
        ))}
      </div>
    </div>
  );
};