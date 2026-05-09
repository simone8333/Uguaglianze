/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Delete, Check } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

interface KeypadProps {
  onDigit: (digit: string) => void;
  onClear: () => void;
  onConfirm: () => void;
  className?: string;
  disabled?: boolean;
}

export const Keypad: React.FC<KeypadProps> = ({ onDigit, onClear, onConfirm, className, disabled }) => {
  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'];

  return (
    <div className={cn("grid grid-cols-3 gap-2 sm:gap-3 w-full max-w-[340px] mx-auto", className)}>
      {digits.map((key) => {
        const isClear = key === 'C';
        const isOk = key === 'OK';
        
        return (
          <motion.button
            key={key}
            whileTap={{ y: 2 }}
            disabled={disabled}
            onClick={() => {
              if (isClear) onClear();
              else if (isOk) onConfirm();
              else onDigit(key);
            }}
            id={`keypad-btn-${key}`}
            className={cn(
              "h-14 sm:h-20 rounded-2xl text-2xl sm:text-3xl font-black flex items-center justify-center transition-all shadow-sm select-none border-b-4",
              isClear ? "bg-slate-100 text-slate-600 border-slate-200 active:bg-slate-200 active:border-b-2 active:translate-y-0.5" :
              isOk ? "bg-emerald-500 text-white border-emerald-700 active:bg-emerald-600 active:border-b-2 active:translate-y-0.5" :
              "bg-white text-slate-800 border-slate-200 active:bg-slate-50 active:border-b-2 active:translate-y-0.5",
              disabled && "opacity-50 cursor-not-allowed"
            )}
          >
            {isClear ? <Delete className="w-6 h-6 sm:w-8 sm:h-8" /> : isOk ? 'OK' : key}
          </motion.button>
        );
      })}
    </div>
  );
};
