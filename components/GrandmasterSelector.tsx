import React, { useState } from 'react';
import { FamousGame } from '../types';
import { FAMOUS_GAMES } from '../constants';

interface GrandmasterSelectorProps {
  onSelectGame: (game: FamousGame) => void;
  onBack: () => void;
}

export const GrandmasterSelector: React.FC<GrandmasterSelectorProps> = ({ onSelectGame, onBack }) => {
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null);

  // Get unique list of players
  const players = Array.from(new Set(FAMOUS_GAMES.map(g => g.playerName)));

  const handlePlayerSelect = (player: string) => {
    setSelectedPlayer(player);
  };

  const handleBack = () => {
    if (selectedPlayer) {
      setSelectedPlayer(null);
    } else {
      onBack();
    }
  };

  if (!selectedPlayer) {
    // LEVEL 1: Select Player
    return (
      <div className="w-full max-w-3xl bg-[#262421] rounded-xl shadow-2xl border border-[#3C3B39] overflow-hidden p-8 animate-fade-in">
        <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold text-[#EAEAEA]">Select a Legend</h2>
            <button onClick={onBack} className="text-gray-500 hover:text-white transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        </div>

        <p className="text-gray-400 text-sm mb-6">
            Choose a Grandmaster to study their most iconic games and strategies.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto pr-2 scrollbar-thin">
            {players.map((player) => {
                // Find first game to use meta info if needed, or just count games
                const gameCount = FAMOUS_GAMES.filter(g => g.playerName === player).length;
                
                return (
                    <button 
                        key={player}
                        onClick={() => handlePlayerSelect(player)}
                        className="bg-[#302E2B] border border-[#3C3B39] hover:border-[#81b64c] hover:bg-[#363431] p-6 rounded-lg group transition-all text-left flex flex-col justify-between h-32 relative overflow-hidden"
                    >
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M13 7H7v6h6V7z" />
                                <path fillRule="evenodd" d="M7 2a1 1 0 012 0v1h2V2a1 1 0 112 0v1h2a2 2 0 012 2v2h1a1 1 0 110 2h-1v2h1a1 1 0 110 2h-1v2a2 2 0 01-2 2h-2v1a1 1 0 11-2 0v-1H9v1a1 1 0 11-2 0v-1H5a2 2 0 01-2-2v-2H2a1 1 0 110-2h1V9H2a1 1 0 010-2h1V5a2 2 0 012-2h2V2zM5 5h10v10H5V5z" clipRule="evenodd" />
                            </svg>
                        </div>
                        
                        <div>
                            <h3 className="text-xl font-bold text-white group-hover:text-[#81b64c] transition-colors">{player}</h3>
                            <span className="text-xs font-mono text-gray-500 uppercase tracking-widest">Grandmaster</span>
                        </div>

                        <div className="flex items-center gap-2 mt-2">
                             <span className="text-xs bg-[#21201D] text-gray-400 px-2 py-1 rounded border border-[#3C3B39] shadow-sm">
                                {gameCount} Games Available
                             </span>
                        </div>
                    </button>
                );
            })}
        </div>
      </div>
    );
  }

  // LEVEL 2: Select Game (Filtered by Player)
  const games = FAMOUS_GAMES.filter(g => g.playerName === selectedPlayer);

  return (
    <div className="w-full max-w-2xl bg-[#262421] rounded-xl shadow-2xl border border-[#3C3B39] overflow-hidden p-6 animate-fade-in">
       <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
                 <button onClick={handleBack} className="text-gray-500 hover:text-white transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
                    </svg>
                 </button>
                 <h2 className="text-xl font-bold text-[#EAEAEA]">{selectedPlayer}</h2>
            </div>
            <button onClick={onBack} className="text-gray-500 hover:text-white transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
      </div>

      <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1 scrollbar-thin">
        {games.map((game) => (
            <button 
                key={game.id}
                onClick={() => onSelectGame(game)}
                className="w-full text-left bg-[#302E2B] border border-[#3C3B39] hover:border-[#81b64c] hover:bg-[#363431] p-5 rounded-lg group transition-all"
            >
                <div className="flex justify-between items-start mb-2">
                    <span className="font-bold text-lg text-white group-hover:text-[#81b64c] transition-colors">
                        {game.white} <span className="text-gray-500 mx-1">vs</span> {game.black}
                    </span>
                    <span className="text-xs font-mono text-gray-500 bg-[#21201D] px-2 py-1 rounded border border-[#3C3B39]">
                        {game.date}
                    </span>
                </div>
                
                <div className="flex items-center gap-2 mb-2 text-xs font-medium text-[#81b64c]">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                    </svg>
                    <span>{game.event}</span>
                    <span className="text-gray-500">•</span>
                    <span className="text-gray-400">Result: {game.result}</span>
                </div>

                <p className="text-sm text-gray-400 leading-relaxed">
                    {game.description}
                </p>
                
                <div className="mt-3 text-xs text-blue-400 font-bold uppercase tracking-wider flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    Play as {game.heroColor === 'w' ? 'White' : 'Black'}
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                </div>
            </button>
        ))}
      </div>
    </div>
  );
};