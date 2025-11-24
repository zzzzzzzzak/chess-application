import React, { useState } from 'react';
import { TimeControl } from '../types';

interface TimeSelectorProps {
  onSelect: (tc: TimeControl) => void;
  onBack: () => void;
}

const TIME_CONTROLS: TimeControl[] = [
  // Bullet
  { name: '1 min', initial: 1, increment: 0, category: 'bullet' },
  { name: '1 | 1', initial: 1, increment: 1, category: 'bullet' },
  { name: '2 | 1', initial: 2, increment: 1, category: 'bullet' },
  
  // Blitz
  { name: '3 min', initial: 3, increment: 0, category: 'blitz' },
  { name: '3 | 2', initial: 3, increment: 2, category: 'blitz' },
  { name: '5 min', initial: 5, increment: 0, category: 'blitz' },
  { name: '5 | 5', initial: 5, increment: 5, category: 'blitz' },

  // Rapid
  { name: '10 min', initial: 10, increment: 0, category: 'rapid' },
  { name: '15 | 10', initial: 15, increment: 10, category: 'rapid' },
  { name: '30 min', initial: 30, increment: 0, category: 'rapid' },
  { name: '60 min', initial: 60, increment: 0, category: 'rapid' },

  // Classical
  { name: '45 | 45', initial: 45, increment: 45, category: 'classical' },
  { name: '90 min', initial: 90, increment: 0, category: 'classical' },
  { name: '90 | 30', initial: 90, increment: 30, category: 'classical' },
];

export const TimeSelector: React.FC<TimeSelectorProps> = ({ onSelect, onBack }) => {
  const [category, setCategory] = useState<'bullet' | 'blitz' | 'rapid' | 'classical'>('blitz');

  const filteredControls = TIME_CONTROLS.filter(tc => tc.category === category);

  const getCategoryIcon = (cat: string) => {
    switch(cat) {
      case 'bullet': return (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
           <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
        </svg>
      );
      case 'blitz': return (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
        </svg>
      );
      case 'rapid': return (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd" />
        </svg>
      );
      case 'classical': return (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
           <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
        </svg>
      );
      default: return null;
    }
  };

  return (
    <div className="w-full max-w-md bg-[#262421] rounded-xl shadow-2xl border border-[#3C3B39] overflow-hidden p-6 animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-[#EAEAEA]">Select Time</h2>
        <button onClick={onBack} className="text-gray-500 hover:text-white transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 bg-[#151412] p-1 rounded-lg border border-[#3C3B39] mb-6">
         {(['bullet', 'blitz', 'rapid', 'classical'] as const).map((cat) => (
             <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`flex-1 py-2 text-xs font-bold uppercase rounded-md transition-all flex items-center justify-center gap-1 ${category === cat ? 'bg-[#3C3B39] text-white shadow-sm' : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'}`}
             >
                {getCategoryIcon(cat)}
                <span className="hidden sm:inline">{cat}</span>
             </button>
         ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-3 gap-3 mb-6">
         {filteredControls.map((tc, idx) => (
             <button
                key={idx}
                onClick={() => onSelect(tc)}
                className="bg-[#302E2B] border border-[#3C3B39] hover:border-[#81b64c] hover:bg-[#3C3B39] rounded-lg p-4 flex flex-col items-center justify-center transition-all group"
             >
                <span className="text-lg font-bold text-gray-200 group-hover:text-white">{tc.name}</span>
                <span className="text-[10px] text-gray-500 uppercase tracking-wider mt-1">{tc.category}</span>
             </button>
         ))}
      </div>
      
      <button 
        onClick={() => onSelect({ name: 'Unlimited', initial: 0, increment: 0, category: 'custom' })}
        className="w-full py-3 bg-[#302E2B] hover:bg-[#3C3B39] border border-[#3C3B39] text-gray-300 font-bold rounded-lg transition-colors"
      >
        Play without Timer
      </button>
    </div>
  );
};