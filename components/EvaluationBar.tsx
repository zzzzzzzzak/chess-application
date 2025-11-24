import React from 'react';
import { Evaluation } from '../types';

interface EvaluationBarProps {
  evaluation: Evaluation;
  isFlipped: boolean;
}

export const EvaluationBar: React.FC<EvaluationBarProps> = ({ evaluation, isFlipped }) => {
  // Calculate percentage for white's winning chance
  // 50% is equal. 100% is White winning. 0% is Black winning.
  let percentage = 50;

  if (evaluation.isMate) {
    if (evaluation.score > 0) percentage = 100; // White has mate
    else percentage = 0; // Black has mate
  } else {
    // Sigmoid function: score 0 -> 50%. +100 -> ~55%. +400 -> ~85%
    // We clamp it slightly so it never looks "full" unless it's mate
    const k = 0.005; 
    const v = 1 / (1 + Math.exp(-k * evaluation.score));
    percentage = v * 100;
  }

  // Visual clamping
  percentage = Math.max(5, Math.min(95, percentage));

  // Display Text logic
  let scoreText = "";
  if (evaluation.isMate) {
    scoreText = `M${Math.abs(evaluation.score)}`;
  } else {
    const val = evaluation.score / 100;
    scoreText = Math.abs(val).toFixed(1);
  }

  // Determine filling strategy
  // If !isFlipped (White Bottom): Bar is dark background. White fills from bottom.
  // If isFlipped (Black Bottom): Bar is dark background. White fills from top.
  
  const whiteHeight = `${percentage}%`;

  return (
    <div className="h-full w-full bg-[#262421] rounded-sm border border-[#3C3B39] overflow-hidden flex flex-col relative shadow-xl">
        {/* Dark Background (represents Black) */}
        <div className="absolute inset-0 bg-[#403d39] w-full h-full"></div>
        
        {/* White Bar (represents White) */}
        <div 
            className="absolute w-full bg-[#EAEAEA] transition-all duration-700 ease-in-out shadow-[0_0_10px_rgba(255,255,255,0.2)]"
            style={{ 
                height: whiteHeight,
                bottom: isFlipped ? 'auto' : 0,
                top: isFlipped ? 0 : 'auto'
            }}
        ></div>

        {/* Middle Marker */}
        <div className="absolute top-1/2 left-0 w-full h-[1px] bg-gray-400/50 z-10"></div>

        {/* Score Label */}
        <div 
          className={`absolute w-full text-[10px] font-bold font-mono flex justify-center z-20 transition-colors duration-300 
            ${evaluation.score >= 0 
                ? (isFlipped ? 'top-1 text-[#262421]' : 'bottom-1 text-[#262421]') 
                : (isFlipped ? 'bottom-1 text-[#EAEAEA]' : 'top-1 text-[#EAEAEA]')
            }`}
        >
            {scoreText}
        </div>
    </div>
  );
};