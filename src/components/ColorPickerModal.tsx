import React from 'react';
import { CardColor } from '../types/uno';

interface ColorPickerModalProps {
  isOpen: boolean;
  onSelectColor: (color: CardColor) => void;
  onCancel?: () => void;
  cardName?: string;
}

export const ColorPickerModal: React.FC<ColorPickerModalProps> = ({
  isOpen,
  onSelectColor,
  onCancel,
  cardName = 'Comodín',
}) => {
  if (!isOpen) return null;

  const colors: { id: CardColor; label: string; bg: string; border: string; text: string }[] = [
    {
      id: 'red',
      label: 'Rojo',
      bg: 'bg-[#d7262a] hover:bg-[#b81d21] active:bg-[#991418]',
      border: 'border-[#d7262a]',
      text: 'text-white',
    },
    {
      id: 'blue',
      label: 'Azul',
      bg: 'bg-[#0062b8] hover:bg-[#005199] active:bg-[#00407a]',
      border: 'border-[#0062b8]',
      text: 'text-white',
    },
    {
      id: 'green',
      label: 'Verde',
      bg: 'bg-[#2f9e41] hover:bg-[#258235] active:bg-[#1b6628]',
      border: 'border-[#2f9e41]',
      text: 'text-white',
    },
    {
      id: 'yellow',
      label: 'Amarillo',
      bg: 'bg-[#ffd400] hover:bg-[#e6bf00] active:bg-[#cca800]',
      border: 'border-[#ffd400]',
      text: 'text-slate-950',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm select-none">
      <div className="relative w-full max-w-xs sm:max-w-sm rounded-3xl bg-slate-900 border-2 border-slate-700 p-6 text-center shadow-2xl animate-scale-in">
        <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight font-['Outfit']">
          Elige el Color
        </h3>
        <p className="text-xs text-slate-400 mt-1 mb-5">
          Selecciona el nuevo color activo para {cardName}
        </p>

        <div className="grid grid-cols-2 gap-3">
          {colors.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelectColor(c.id)}
              className={`flex items-center justify-center py-4 rounded-2xl border-2 ${c.border} ${c.bg} ${c.text} font-black text-base shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer`}
            >
              <span>{c.label}</span>
            </button>
          ))}
        </div>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="mt-5 text-xs text-slate-400 hover:text-slate-200 transition-colors underline cursor-pointer"
          >
            Cancelar
          </button>
        )}
      </div>
    </div>
  );
};
