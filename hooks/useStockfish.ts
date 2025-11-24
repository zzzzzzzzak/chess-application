import { useEffect, useState, useRef } from 'react';
import { EngineLine, Evaluation } from '../types';

// Using a stable version of Stockfish.js from CDN
const STOCKFISH_URL = 'https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.0/stockfish.js';

export const useStockfish = (fen: string) => {
  const [lines, setLines] = useState<EngineLine[]>([]);
  const [evaluation, setEvaluation] = useState<Evaluation>({ score: 0, isMate: false, turn: 'w' });
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    // Robust worker initialization using Blob and importScripts to bypass strict CORS checks on some platforms
    const blob = new Blob([`importScripts('${STOCKFISH_URL}');`], { type: 'application/javascript' });
    const workerUrl = URL.createObjectURL(blob);
    
    const worker = new Worker(workerUrl);
    workerRef.current = worker;

    worker.onmessage = (e) => {
      const msg = e.data;
      
      // Initialize engine options once ready
      if (msg === 'uciok') {
        // Optimize for speed in browser environment
        worker.postMessage('setoption name MultiPV value 3');
        worker.postMessage('setoption name Threads value 2'); 
        worker.postMessage('setoption name Hash value 32');
        worker.postMessage('isready');
      }

      // Parse analysis info
      if (typeof msg === 'string' && msg.startsWith('info depth')) {
        parseInfoLine(msg);
      }
    };

    // Start UCI Mode
    worker.postMessage('uci');

    return () => {
      worker.terminate();
      URL.revokeObjectURL(workerUrl);
    };
  }, []);

  // Parsing logic for UCI 'info' strings
  const parseInfoLine = (line: string) => {
    // Only parse lines that actually contain a score and moves
    if (!line.includes(' score ') || !line.includes(' pv ')) return;

    const multipvMatch = line.match(/multipv (\d+)/);
    const multipv = multipvMatch ? parseInt(multipvMatch[1], 10) : 1;

    const depthMatch = line.match(/depth (\d+)/);
    const depth = depthMatch ? parseInt(depthMatch[1], 10) : 0;

    // Score parsing
    let scoreValue = 0;
    let scoreUnit: 'cp' | 'mate' = 'cp';
    
    const scoreMateMatch = line.match(/score mate (-?\d+)/);
    const scoreCpMatch = line.match(/score cp (-?\d+)/);

    if (scoreMateMatch) {
      scoreValue = parseInt(scoreMateMatch[1], 10);
      scoreUnit = 'mate';
    } else if (scoreCpMatch) {
      scoreValue = parseInt(scoreCpMatch[1], 10);
    }

    // PV (Principal Variation) parsing
    const pvMatch = line.match(/ pv (.+)/);
    const pv = pvMatch ? pvMatch[1] : '';

    const engineLine: EngineLine = {
      id: multipv,
      depth,
      multipv,
      score: { value: scoreValue, unit: scoreUnit },
      pv
    };

    setLines(prev => {
      // Replace existing line with same multipv ID, or add new
      const newLines = prev.filter(l => l.multipv !== multipv);
      newLines.push(engineLine);
      return newLines.sort((a, b) => a.multipv - b.multipv);
    });
  };

  // Trigger analysis when FEN changes
  useEffect(() => {
    if (!workerRef.current) return;

    // Short debounce to allow UI updates but start engine quickly
    const timeoutId = setTimeout(() => {
        // Update current turn info for evaluation context
        const turn = fen.split(' ')[1] as 'w' | 'b';
        setEvaluation(prev => ({ ...prev, turn }));

        // Stop previous search and start new one
        setLines([]); // Clear old lines to indicate new analysis starting
        workerRef.current?.postMessage('stop');
        workerRef.current?.postMessage(`position fen ${fen}`);
        // Depth 15 is much faster for JS engine while still providing good evaluation
        workerRef.current?.postMessage('go depth 15'); 
    }, 50);

    return () => clearTimeout(timeoutId);
  }, [fen]);

  // Update the main evaluation object based on the best line (MultiPV 1)
  useEffect(() => {
    const bestLine = lines.find(l => l.multipv === 1);
    if (bestLine) {
        // UCI score is always relative to the side to move.
        // We convert it here to be relative to WHITE for the global state.
        // If Turn is Black and Score is 100 (Black winning), White Score is -100.
        const turnMultiplier = evaluation.turn === 'w' ? 1 : -1;
        
        setEvaluation(prev => ({
            ...prev,
            score: bestLine.score.value * turnMultiplier,
            isMate: bestLine.score.unit === 'mate'
        }));
    }
  }, [lines, evaluation.turn]);

  return { lines, evaluation };
};