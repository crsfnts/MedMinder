import React from 'react';
import { Medication } from '../types';
import { Check, AlertTriangle, AlertCircle } from 'lucide-react';

interface MedicationCardProps {
  medication: Medication;
  onTake: (med: Medication) => void;
  takenToday: boolean;
  remainingSupply: number;
}

export const MedicationCard: React.FC<MedicationCardProps> = ({ 
  medication, 
  onTake, 
  takenToday,
  remainingSupply
}) => {
  const isLowSupply = remainingSupply <= medication.refillThreshold;
  const hasWarning = !!medication.safetyWarning;
  
  // Format name: Capitalize first letter
  const formattedName = medication.name.charAt(0).toUpperCase() + medication.name.slice(1);

  const handleClick = () => {
    if (!takenToday) {
      onTake(medication);
    }
  };

  return (
    <div 
      onClick={handleClick}
      className={`relative p-5 rounded-3xl mb-4 border-2 shadow-sm transition-all flex items-center justify-between ${
         takenToday 
           ? 'bg-slate-50 border-slate-200 cursor-default' // Taken styles
           : hasWarning 
             ? 'bg-red-50 border-red-200 cursor-pointer active:scale-[0.98]' 
             : 'bg-white border-slate-100 hover:border-primary/30 cursor-pointer active:scale-[0.98]'
      }`}
    >
      {/* Left Side: Name and Details */}
      <div className="flex-1 pr-2 min-w-0">
         <div className="flex items-center gap-2 mb-1">
            <h3 className={`text-2xl font-extrabold truncate ${
                takenToday 
                  ? 'text-slate-500 line-through decoration-2 decoration-slate-300' 
                  : hasWarning 
                    ? 'text-red-900' 
                    : 'text-slate-900'
            }`}>
                {formattedName}
            </h3>
            {hasWarning && !takenToday && <AlertTriangle className="text-red-600 shrink-0" size={20} />}
         </div>
         
         {!takenToday && (
           <>
             <p className="text-slate-500 font-bold text-lg mb-3">{medication.dosage}</p>
             <div className="flex flex-wrap gap-2">
                <span className="px-3 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs font-bold uppercase tracking-wider">
                  {medication.frequency}
                </span>
                {isLowSupply && (
                   <span className="px-3 py-1 rounded-lg bg-amber-100 text-amber-700 text-xs font-bold uppercase tracking-wider flex items-center gap-1">
                     <AlertCircle size={12} /> Low Supply
                   </span>
                )}
                {hasWarning && (
                  <span className="px-3 py-1 rounded-lg bg-red-100 text-red-700 text-xs font-bold uppercase tracking-wider">
                    Safety Alert
                  </span>
                )}
             </div>
             {hasWarning && (
               <p className="mt-3 text-red-700 text-sm font-medium leading-tight bg-red-100/50 p-3 rounded-xl border border-red-100">
                 {medication.safetyWarning}
               </p>
             )}
           </>
         )}
      </div>

      {/* Center: Taken Status (Only visible when taken) */}
      {takenToday && (
        <div className="px-4 flex-shrink-0">
           <div className="flex flex-col items-center justify-center gap-1 bg-emerald-100 text-emerald-700 px-4 py-2 rounded-xl border-2 border-emerald-200/50">
             <Check size={24} strokeWidth={3} />
             <span className="text-[10px] font-black uppercase tracking-widest leading-none">Taken</span>
           </div>
        </div>
      )}

      {/* Right Side: Big Remaining Count */}
      <div className={`flex flex-col items-center justify-center min-w-[80px] pl-4 border-l-2 flex-shrink-0 ${
          takenToday 
            ? 'border-slate-200 opacity-50' 
            : hasWarning 
                ? 'border-red-100' 
                : 'border-slate-100'
      }`}>
         <span className={`text-5xl font-black ${
             takenToday 
                ? 'text-slate-400' 
                : isLowSupply 
                    ? 'text-amber-500' 
                    : 'text-slate-800'
         }`}>
           {remainingSupply}
         </span>
         <span className="text-xs font-bold text-slate-400 uppercase tracking-wide mt-1">Left</span>
      </div>
    </div>
  );
};