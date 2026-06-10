import React from 'react';
import { GamePiece } from '../types';
import { PIECE_METADATA } from '../pieces';
import { Lock, RotateCw, Coins, ArrowRight, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Shared small mini shape visualizer for backpack and shop lists
export function PieceMiniPreview({ coords, type, rarity, size = 'sm' }: { coords: [number, number][], type: string, rarity: number, size?: 'xs' | 'sm' | 'md' }) {
  const meta = PIECE_METADATA[type as any];
  if (!meta) return null;

  const rows = coords.map(([r]) => r);
  const cols = coords.map(([_, c]) => c);
  const minR = Math.min(...rows, 0);
  const maxR = Math.max(...rows, 0);
  const minC = Math.min(...cols, 0);
  const maxC = Math.max(...cols, 0);

  const height = maxR - minR + 1;
  const width = maxC - minC + 1;

  // Build grid relative to bounding box
  const miniGrid: boolean[][] = Array.from({ length: height }, () => Array(width).fill(false));
  coords.forEach(([r, c]) => {
    const relativeR = r - minR;
    const relativeC = c - minC;
    if (relativeR >= 0 && relativeR < height && relativeC >= 0 && relativeC < width) {
      miniGrid[relativeR][relativeC] = true;
    }
  });

  const cellSizeClass = size === 'xs' ? 'w-2 h-2 rounded-[1px]' : size === 'sm' ? 'w-3.5 h-3.5 rounded-[2px]' : 'w-5 h-5 rounded-[3px]';
  const gapClass = size === 'xs' ? 'gap-[1px]' : size === 'sm' ? 'gap-[2px]' : 'gap-[3px]';

  return (
    <div className={`grid ${gapClass}`} style={{ gridTemplateColumns: `repeat(${width}, minmax(0, 1fr))` }}>
      {miniGrid.map((rowArr, ri) =>
        rowArr.map((isFilled, ci) => (
          <div
            key={`mini-${ri}-${ci}`}
            className={`${cellSizeClass} ${
              isFilled ? meta.color + ' border' : 'bg-transparent border border-transparent'
            }`}
          />
        ))
      )}
    </div>
  );
}

interface BackpackProps {
  backpackPieces: GamePiece[];
  selectedPiece: GamePiece | null;
  onSelectPiece: (piece: GamePiece | null) => void;
  onRotatePiece: () => void;
  onSellPiece: (piece: GamePiece) => void;
}

export default function Backpack({
  backpackPieces,
  selectedPiece,
  onSelectPiece,
  onRotatePiece,
  onSellPiece,
}: BackpackProps) {
  // Back pack is statically 8 slots max
  const bagCapacity = 8;
  const maxBagCapacity = 8;
  const slots = Array.from({ length: maxBagCapacity });

  const getSellPrice = (rarity: number) => {
    if (rarity === 1) return 3;
    if (rarity === 2) return 6;
    return 10;
  };

  return (
    <div className="bg-slate-800/85 backdrop-blur rounded-2xl p-6 border border-slate-705 shadow-2xl flex flex-col h-full">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <span>🎒 手持ちバッグ (保管スロット)</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            現在容量: <span className="text-teal-400 font-bold font-mono">{backpackPieces.length}</span> / {bagCapacity}
          </p>
        </div>
      </div>

      {/* Grid of backpack slots */}
      <div className="grid grid-cols-4 gap-3 mb-5">
        {slots.map((_, index) => {
          const isUnlocked = index < bagCapacity;
          const piece = backpackPieces[index];
          const isSelected = selectedPiece && piece && selectedPiece.id === piece.id;

          if (!isUnlocked) {
            return (
              <div
                key={`slot-locked-${index}`}
                className="aspect-square bg-slate-900/60 border border-slate-800 rounded-xl flex flex-col items-center justify-center text-slate-600 select-none border-dashed"
                title="ロックされたスロット"
              >
                <Lock className="w-5 h-5 mb-1 opacity-40" />
                <span className="text-[10px] text-slate-600 font-bold">LOCKED</span>
              </div>
            );
          }

          if (piece) {
            const meta = PIECE_METADATA[piece.type];
            const starLabel = '★'.repeat(piece.rarity);
            return (
              <motion.div
                key={piece.id}
                layoutId={`piece-slot-${piece.id}`}
                onClick={() => onSelectPiece(isSelected ? null : piece)}
                id={`backpack-slot-${index}`}
                className={`aspect-square rounded-xl border flex flex-col items-center justify-center p-1 relative cursor-pointer select-none transition-all ${
                  isSelected
                    ? 'bg-indigo-950/80 border-indigo-500 shadow-lg shadow-indigo-500/20 ring-2 ring-indigo-500'
                    : 'bg-slate-900/90 border-slate-700 hover:border-slate-500 hover:bg-slate-850'
                }`}
              >
                {/* Rarity & Text */}
                <div className="absolute top-1 left-1.5 text-[9px] font-bold text-yellow-400">
                  {starLabel}
                </div>

                <div className="p-1 flex items-center justify-center h-12 w-full mt-1.5">
                  <PieceMiniPreview coords={piece.coords} type={piece.type} rarity={piece.rarity} size="sm" />
                </div>

                <span className="text-[10px] font-bold text-slate-300 mt-1 truncate max-w-full px-1">
                  {meta.label}
                </span>
              </motion.div>
            );
          }

          return (
            <div
              key={`slot-empty-${index}`}
              className="aspect-square bg-slate-900/40 border border-dashed border-slate-750 rounded-xl flex items-center justify-center text-slate-600 select-none"
              title="空スロット"
            >
              <span className="text-[10px] text-slate-600 font-medium">EMPTY</span>
            </div>
          );
        })}
      </div>

      {/* Selected Piece Actions Controls - Highly polished control drawer */}
      <AnimatePresence mode="wait">
        {selectedPiece ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="mt-auto bg-slate-950 p-4 rounded-xl border border-slate-700/80 flex flex-col gap-3"
          >
            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-lg ${PIECE_METADATA[selectedPiece.type].color} flex items-center justify-center text-xs font-bold shadow-md`}>
                  ★
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-200">
                    {PIECE_METADATA[selectedPiece.type].name}
                  </h4>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    レア度: <span className="text-yellow-400 font-bold">★{selectedPiece.rarity}</span>
                  </p>
                </div>
              </div>

              {/* Status change preview */}
              <div className="text-right">
                <span className="text-[10px] font-bold text-slate-400 block">
                  付与ステータス:
                </span>
                <span className="text-xs font-bold text-teal-400">
                  {PIECE_METADATA[selectedPiece.type].effectName} +
                  {PIECE_METADATA[selectedPiece.type].effectScaling[selectedPiece.rarity - 1]}
                  {PIECE_METADATA[selectedPiece.type].effectUnit}
                </span>
              </div>
            </div>

            {/* Actions list */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={onRotatePiece}
                className="flex items-center justify-center gap-1.5 py-2 px-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all hover:shadow-md active:scale-95 cursor-pointer"
                id="rotate-piece-button"
                title="ピースを90度右回転します"
              >
                <RotateCw className="w-4.5 h-4.5" />
                <span>右回転 (90°)</span>
              </button>

              <button
                onClick={() => onSellPiece(selectedPiece)}
                className="flex items-center justify-center gap-1.5 py-2 px-3 bg-red-950/70 hover:bg-red-900/80 border border-red-800 text-red-300 rounded-lg text-xs font-bold transition-all hover:shadow-md active:scale-95 cursor-pointer"
                id="sell-piece-button"
                title="このピースを売却してコインに変換します"
              >
                <Trash2 className="w-4.5 h-4.5" />
                <span>売却: +{getSellPrice(selectedPiece.rarity)}コイン</span>
              </button>
            </div>
            <div className="text-[10px] text-center text-indigo-400 bg-indigo-950/30 py-1 rounded">
              ※ グリッド上のマスをクリックして配置してください！
            </div>
          </motion.div>
        ) : (
          <div className="mt-auto bg-slate-900/30 border border-slate-800 p-4 rounded-xl text-center text-xs text-slate-500">
            バッグ内のピースをタップして、
            <br />
            回転や売却、またはグリッドへ配置します。
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
