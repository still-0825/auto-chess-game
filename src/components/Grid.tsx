import React, { useState } from 'react';
import { GamePiece } from '../types';
import { PIECE_METADATA } from '../pieces';
import { Sword, Shield, Heart, Zap, Eye, Wind, Droplet, RefreshCw, Coins } from 'lucide-react';
import { motion } from 'motion/react';

// Help map lucide icons dynamically safely
export const IconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Sword: Sword,
  Shield: Shield,
  Heart: Heart,
  Zap: Zap,
  Eye: Eye,
  Wind: Wind,
  Droplet: Droplet,
};

interface GridProps {
  placedPieces: GamePiece[];
  selectedPiece: GamePiece | null;
  onSelectPiece: (piece: GamePiece | null) => void;
  onPlacePiece: (piece: GamePiece, r: number, c: number) => void;
  onRemovePiece: (piece: GamePiece) => void;
  gridSize: number;
  maxGridSize: number;
  coins: number;
  expandGridCost: number;
  onExpandGrid: () => void;
}

export default function Grid({
  placedPieces,
  selectedPiece,
  onSelectPiece,
  onPlacePiece,
  onRemovePiece,
  gridSize,
  maxGridSize,
  coins,
  expandGridCost,
  onExpandGrid,
}: GridProps) {
  const [hoveredCell, setHoveredCell] = useState<{ r: number; c: number } | null>(null);

  // Build grid representation to see which cells are currently occupied
  const cellOccupancy: Record<string, GamePiece> = {};
  placedPieces.forEach((p) => {
    if (p.isPlaced && p.gridRow !== null && p.gridCol !== null) {
      p.coords.forEach(([dr, dc]) => {
        const r = p.gridRow! + dr;
        const c = p.gridCol! + dc;
        if (r >= 0 && r < gridSize && c >= 0 && c < gridSize) {
          cellOccupancy[`${r}_${c}`] = p;
        }
      });
    }
  });

  // Check if a ghost preview cell coordinates would be valid
  const getGhostStatus = (pivotR: number, pivotC: number) => {
    if (!selectedPiece) return null;

    const ghostCoords = selectedPiece.coords.map(([dr, dc]) => [pivotR + dr, pivotC + dc]);
    let isValid = true;
    const occupiedByOther = false;

    for (const [r, c] of ghostCoords) {
      // 1. Check boundary
      if (r < 0 || r >= gridSize || c < 0 || c >= gridSize) {
        isValid = false;
        break;
      }
      // 2. Check collision with existing placed pieces (excluding selectedPiece itself if it's placed)
      const existing = cellOccupancy[`${r}_${c}`];
      if (existing && existing.id !== selectedPiece.id) {
        isValid = false;
        break;
      }
    }

    return {
      isValid,
      coords: ghostCoords.filter(([r, c]) => r >= 0 && r < gridSize && c >= 0 && c < gridSize),
    };
  };

  // Determine current cell color and rendering
  const renderCellContent = (r: number, c: number) => {
    const key = `${r}_${c}`;
    const occupiedPiece = cellOccupancy[key];

    // Check if this cell is part of the ghost preview
    let isGhost = false;
    let isGhostValid = false;

    if (selectedPiece && hoveredCell) {
      const ghostInfo = getGhostStatus(hoveredCell.r, hoveredCell.c);
      if (ghostInfo) {
        isGhost = ghostInfo.coords.some(([gr, gc]) => gr === r && gc === c);
        isGhostValid = ghostInfo.isValid;
      }
    }

    // Prioritize rendering placed physical piece
    if (occupiedPiece) {
      const meta = PIECE_METADATA[occupiedPiece.type];
      const TargetIcon = IconMap[meta.icon];
      const isPivot = occupiedPiece.gridRow === r && occupiedPiece.gridCol === c;

      // Determine Rarity border indicator
      const rarityColors = {
        1: 'border-slate-400 bg-opacity-95 shadow-md',
        2: 'border-amber-300 bg-opacity-95 shadow-lg animate-pulse-subtle',
        3: 'border-yellow-400 bg-opacity-100 shadow-xl ring-2 ring-yellow-400/50',
      };

      const starLabel = '★'.repeat(occupiedPiece.rarity);

      return (
        <button
          key={`${r}_${c}`}
          onClick={() => onRemovePiece(occupiedPiece)}
          id={`placed-cell-${r}-${c}`}
          className={`w-full h-full relative border-2 flex flex-col items-center justify-center transition-all cursor-pointer ${meta.color} ${rarityColors[occupiedPiece.rarity]} select-none`}
          title={`${meta.name} - ${starLabel}\nクリックしてバッグに戻します`}
        >
          {isPivot && (
            <div className="absolute top-0.5 right-1 text-[10px] font-bold text-yellow-300 drop-shadow">
              {starLabel}
            </div>
          )}
          {TargetIcon && <TargetIcon className={`${isPivot ? 'w-6 h-6' : 'w-4 h-4'} opacity-90`} />}
          {isPivot && (
            <span className="text-[10px] font-bold tracking-tight mt-0.5 leading-none">
              {meta.label}
            </span>
          )}
        </button>
      );
    }

    // Render ghost preview
    if (isGhost) {
      return (
        <div
          key={`${r}_${c}`}
          className={`w-full h-full border-2 ${
            isGhostValid
              ? 'bg-emerald-500/60 border-emerald-500 animate-pulse'
              : 'bg-red-500/60 border-red-500 animate-pulse'
          }`}
        />
      );
    }

    // Default empty cell
    return (
      <div
        key={`${r}_${c}`}
        className="w-full h-full bg-slate-900/40 border border-slate-700/50 rounded-sm hover:bg-slate-700/20 transition-all"
      />
    );
  };

  // Grid Cell Interaction Handlers
  const handleCellClick = (r: number, c: number) => {
    if (!selectedPiece) {
      // If no selected piece, check if we clicked on an occupied cell to pick it up/remove it
      const occupiedPiece = cellOccupancy[`${r}_${c}`];
      if (occupiedPiece) {
        onRemovePiece(occupiedPiece);
      }
      return;
    }

    // If there is a selected piece, attempt to place it
    const ghostInfo = getGhostStatus(r, c);
    if (ghostInfo && ghostInfo.isValid) {
      onPlacePiece(selectedPiece, r, c);
      setHoveredCell(null);
    }
  };

  const gridLayoutClass = gridSize === 4
    ? 'grid-cols-4 grid-rows-4'
    : gridSize === 5
    ? 'grid-cols-5 grid-rows-5'
    : 'grid-cols-6 grid-rows-6';

  return (
    <div className="bg-slate-800/85 backdrop-blur rounded-2xl p-6 border border-slate-700 shadow-2xl flex flex-col items-center">
      <div className="flex justify-between w-full mb-3 items-center">
        <div>
          <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <span>⚔️ 防衛配置マス ({gridSize} × {gridSize})</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            ピースを配置してヒーローのステータスを強化！
          </p>
        </div>
        {selectedPiece && (
          <div className="text-[11px] px-2 py-1 bg-yellow-500/25 border border-yellow-500/40 text-yellow-300 rounded font-medium animate-pulse">
            配置先をクリック
          </div>
        )}
      </div>

      {/* Grid Border Canvas */}
      <div className="relative w-full max-w-[340px] aspect-square bg-slate-950 p-[6px] rounded-xl border-4 border-slate-700/80 shadow-inner">
        <div className={`grid ${gridLayoutClass} gap-[6px] h-full w-full`}>
          {Array.from({ length: gridSize }).map((_, r) =>
            Array.from({ length: gridSize }).map((_, c) => (
              <div
                key={`cell-container-${r}-${c}`}
                id={`gridCell-${r}-${c}`}
                className="w-full h-full rounded overflow-hidden cursor-crosshair relative"
                onMouseEnter={() => selectedPiece && setHoveredCell({ r, c })}
                onMouseLeave={() => setHoveredCell(null)}
                onClick={() => handleCellClick(r, c)}
              >
                {renderCellContent(r, c)}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Defense Grid Expand Button */}
      {gridSize < maxGridSize && (
        <button
          onClick={onExpandGrid}
          disabled={coins < expandGridCost}
          id="expand-grid-btn"
          className={`w-full mt-4 py-2.5 px-4 rounded-xl text-xs font-bold border transition-all flex items-center justify-between gap-1.5 ${
            coins >= expandGridCost
              ? 'bg-gradient-to-r from-teal-500 via-emerald-500 to-green-500 hover:brightness-110 border-teal-400 text-white shadow-md active:scale-[0.98] cursor-pointer'
              : 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
          }`}
          title={`盤面を拡張します (${gridSize}x${gridSize} ➜ ${gridSize + 1}x${gridSize + 1})`}
        >
          <span className="flex items-center gap-1">🛠️ マス盤面を広げる ({gridSize}×{gridSize} ➜ {gridSize + 1}×{gridSize + 1})</span>
          <span className="font-mono bg-slate-950/40 px-2 py-0.5 rounded text-yellow-400 text-[10px] flex items-center gap-0.5 font-black">
            {expandGridCost} <Coins className="w-3 h-3 text-yellow-400" />
          </span>
        </button>
      )}

      <div className="mt-4 flex flex-col items-center w-full text-center">
        {selectedPiece ? (
          <div className="bg-slate-950/50 rounded-xl p-2.5 w-full border border-slate-700 flex flex-col items-center">
            <p className="text-xs text-slate-400 mb-1">
              ピースを掴んでいます：
              <span className="font-bold text-slate-200">
                {PIECE_METADATA[selectedPiece.type].name} (★{selectedPiece.rarity})
              </span>
            </p>
            <div className="flex gap-2 w-full justify-center">
              <button
                onClick={() => onSelectPiece(null)}
                className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 border border-slate-600 rounded text-xs font-bold text-slate-200 transition-colors"
                id="unselect-piece-btn"
              >
                キャンセル
              </button>
              <div className="text-xs text-slate-500 flex items-center justify-center">
                ※グリッド外クリックでもキャンセル
              </div>
            </div>
          </div>
        ) : (
          <div className="text-slate-400 text-xs px-2 py-1 bg-slate-900/30 border border-dashed border-slate-700 rounded-lg w-full">
            💡 配置されたピースをクリックするとバッグに戻せます。
          </div>
        )}
      </div>
    </div>
  );
}
