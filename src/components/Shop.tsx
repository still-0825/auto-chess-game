import React from 'react';
import { ShopItem } from '../types';
import { PIECE_METADATA } from '../pieces';
import { Coins, RefreshCw, ShoppingCart, Info, Lock, Unlock } from 'lucide-react';
import { PieceMiniPreview } from './Backpack';
import { motion } from 'motion/react';

interface ShopProps {
  shopItems: ShopItem[];
  onBuyItem: (item: ShopItem) => void;
  onRefreshShop: () => void;
  coins: number;
  refreshCost: number;
  waveNum: number;
  isShopLocked: boolean;
  onToggleLockShop: () => void;
}

export default function Shop({
  shopItems,
  onBuyItem,
  onRefreshShop,
  coins,
  refreshCost,
  waveNum,
  isShopLocked,
  onToggleLockShop,
}: ShopProps) {
  return (
    <div className="bg-slate-800/85 backdrop-blur rounded-2xl p-6 border border-slate-700 shadow-2xl flex flex-col h-full justify-between">
      <div>
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <span>🛒 ヨロズ屋（ピースショップ）</span>
              <div className="relative group inline-block">
                <span className="w-5 h-5 rounded-full bg-slate-900 border border-slate-600 hover:bg-slate-705 text-slate-300 hover:text-white flex items-center justify-center text-xs font-mono font-black cursor-help transition-all shadow-md select-none transform hover:scale-105">
                  !
                </span>
                {/* Tooltip dynamic overlay */}
                <div className="absolute left-0 top-7 hidden group-hover:block bg-slate-950 border border-slate-700 rounded-xl p-4 shadow-2xl z-50 w-64 text-xs text-slate-300 leading-relaxed font-normal normal-case transition-all backdrop-blur-md">
                  <div className="border-b border-slate-800 pb-2 mb-2">
                    <h5 className="font-bold text-slate-200 text-xs flex items-center gap-1.5">
                      <span>💎 ピース出現確率</span>
                      <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 rounded border border-indigo-500/30">Wave {waveNum}</span>
                    </h5>
                  </div>
                  <div className="space-y-1.5 font-mono">
                    <div className={`flex justify-between items-center px-2 py-1 rounded bg-slate-905/40 border border-transparent ${waveNum <= 2 ? 'bg-emerald-950/30 border-emerald-500/20 text-emerald-300 font-extrabold' : 'text-slate-400'}`}>
                      <span>コモン (★)</span>
                      <span>{waveNum <= 2 ? 90 : waveNum <= 5 ? 60 : 30}%</span>
                    </div>
                    <div className={`flex justify-between items-center px-2 py-1 rounded bg-slate-905/40 border border-transparent ${waveNum >= 3 && waveNum <= 5 ? 'bg-blue-950/30 border-blue-500/20 text-blue-300 font-extrabold' : 'text-slate-400'}`}>
                      <span>レア (★★)</span>
                      <span>{waveNum <= 2 ? 10 : waveNum <= 5 ? 30 : 50}%</span>
                    </div>
                    <div className={`flex justify-between items-center px-2 py-1 rounded bg-slate-905/40 border border-transparent ${waveNum >= 6 ? 'bg-amber-950/30 border-amber-500/20 text-amber-300 font-extrabold' : 'text-slate-400'}`}>
                      <span>エピック (★★★)</span>
                      <span>{waveNum <= 2 ? 0 : waveNum <= 5 ? 10 : 20}%</span>
                    </div>
                  </div>
                  
                  {/* Comparison Reference Table */}
                  <div className="mt-3 pt-2.5 border-t border-slate-800 text-[10px] text-slate-400 space-y-1">
                    <p className="font-bold text-slate-300 mb-1">ウェーブ別確率一覧:</p>
                    <div className="grid grid-cols-4 gap-1 border-b border-slate-900 pb-1 text-slate-500 font-bold">
                      <span>Wave</span>
                      <span className="text-center">★1</span>
                      <span className="text-center">★2</span>
                      <span className="text-center">★3</span>
                    </div>
                    <div className={`grid grid-cols-4 gap-1 py-0.5 ${waveNum <= 2 ? 'text-emerald-300 font-bold bg-emerald-950/20 px-1 rounded' : ''}`}>
                      <span>1 - 2</span>
                      <span className="text-center">90%</span>
                      <span className="text-center">10%</span>
                      <span className="text-center">0%</span>
                    </div>
                    <div className={`grid grid-cols-4 gap-1 py-0.5 ${waveNum >= 3 && waveNum <= 5 ? 'text-blue-300 font-bold bg-blue-950/20 px-1 rounded' : ''}`}>
                      <span>3 - 5</span>
                      <span className="text-center">60%</span>
                      <span className="text-center">30%</span>
                      <span className="text-center">10%</span>
                    </div>
                    <div className={`grid grid-cols-4 gap-1 py-0.5 ${waveNum >= 6 ? 'text-amber-300 font-bold bg-amber-950/20 px-1 rounded' : ''}`}>
                      <span>6 - 9</span>
                      <span className="text-center">30%</span>
                      <span className="text-center">50%</span>
                      <span className="text-center">20%</span>
                    </div>
                  </div>
                </div>
              </div>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Wave {waveNum} に適したピースが入荷中！
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onToggleLockShop}
              className={`flex items-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-bold border transition-all ${
                isShopLocked
                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 hover:bg-amber-500/30 active:scale-95 cursor-pointer shadow-[0_0_12px_rgba(245,158,11,0.1)]'
                  : 'bg-slate-700/60 border-slate-600 text-slate-300 hover:bg-slate-600 hover:text-slate-200 active:scale-95 cursor-pointer'
              }`}
              id="lock-shop-btn"
              title="次のウェーブ突入時にショップの商品が自動更新されるのを防ぎます"
            >
              {isShopLocked ? (
                <>
                  <Lock className="w-3.5 h-3.5 text-amber-400" />
                  <span>商品固定中</span>
                </>
              ) : (
                <>
                  <Unlock className="w-3.5 h-3.5 text-slate-400" />
                  <span>商品を固定</span>
                </>
              )}
            </button>

            <button
              onClick={onRefreshShop}
              disabled={coins < refreshCost}
              className={`flex items-center gap-1 py-1.5 px-3 rounded-lg text-xs font-bold border transition-all ${
                coins >= refreshCost
                  ? 'bg-slate-700 border-slate-600 text-slate-200 hover:bg-slate-650 active:scale-95 cursor-pointer'
                  : 'bg-slate-800 border-slate-750 text-slate-600 cursor-not-allowed'
              }`}
              id="refresh-shop-btn"
            >
              <RefreshCw className="w-3.5 h-3.5 inline animate-pulse-slow" />
              更新: <span className="font-mono">{refreshCost}</span>
              <Coins className="w-3.5 h-3.5 text-yellow-400 inline" />
            </button>
          </div>
        </div>

        {/* Shop items cards list */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {shopItems.map((item) => {
            if (item.sold) {
              return (
                <div
                  key={item.id}
                  className="bg-slate-900/45 border-2 border-dashed border-slate-800 rounded-xl p-4 flex flex-col items-center justify-center text-slate-600 aspect-square select-none relative"
                >
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-950/80 px-4 py-1.5 rounded-full border border-slate-800 text-slate-400 font-bold text-sm tracking-wider transform -rotate-12 shadow-md">
                    SOLD OUT
                  </div>
                  <ShoppingCart className="w-8 h-8 opacity-20 mb-1" />
                  <span className="text-xs font-semibold uppercase tracking-wider opacity-35">売却済</span>
                </div>
              );
            }

            const { piece, price } = item;
            const meta = PIECE_METADATA[piece.type];
            const starLabel = '★'.repeat(piece.rarity);

            // Rarity tag and borders
            const borderColors = {
              1: 'border-slate-700 bg-slate-900/65 focus:border-slate-500',
              2: 'border-blue-700 bg-slate-900/75 hover:shadow-blue-950/20 ring-1 ring-blue-900/30',
              3: 'border-amber-500 bg-slate-900/90 hover:shadow-amber-500/10 ring-1 ring-amber-500/30 animate-pulse-subtle',
            };

            const textColors = {
              1: 'text-slate-400',
              2: 'text-blue-400 font-bold',
              3: 'text-amber-400 font-bold',
            };

            const rarityLabels = {
              1: 'コモン (Common)',
              2: 'レア (Rare)',
              3: 'エピック (Epic)',
            };

            return (
              <div
                key={item.id}
                className={`border-2 rounded-xl p-4 flex flex-col justify-between hover:scale-[1.02] transition-all duration-250 hover:bg-slate-850/50 relative shadow-lg ${borderColors[piece.rarity]}`}
              >
                {/* Rarity & Star indicators */}
                <div className="absolute top-2.5 right-2.5 flex flex-col items-end">
                  <span className={`text-[10px] font-bold ${textColors[piece.rarity]}`}>
                    {rarityLabels[piece.rarity]}
                  </span>
                  <span className="text-xs text-yellow-500 font-semibold tracking-tight">{starLabel}</span>
                </div>

                {/* Grid Visual Shape Preview */}
                <div className="flex items-center justify-center h-20 w-full mb-3 bg-slate-950/40 rounded-lg border border-slate-800/60 p-2 relative">
                  <PieceMiniPreview coords={piece.coords} type={piece.type} rarity={piece.rarity} size="sm" />
                </div>

                {/* Piece Details */}
                <div className="mb-4">
                  <h4 className="text-sm font-bold text-slate-100 flex items-center gap-1">
                    <span>{meta.name}</span>
                  </h4>
                  <p className="text-[11px] text-teal-400 font-semibold mt-1 flex items-center gap-1">
                    <Info className="w-3 h-3" />
                    <span>{meta.effectName} +{meta.effectScaling[piece.rarity - 1]}{meta.effectUnit}</span>
                  </p>
                  <p className="text-[10px] text-slate-500 leading-normal mt-1.5">
                    クアッドピース（4マス）・配置可能
                  </p>
                </div>

                {/* Buy Button */}
                <button
                  onClick={() => onBuyItem(item)}
                  disabled={coins < price}
                  id={`buy-piece-${piece.type}-${piece.rarity}`}
                  className={`w-full py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 text-xs font-bold border transition-all ${
                    coins >= price
                      ? 'bg-slate-100 hover:bg-white text-slate-950 border-white hover:shadow-md cursor-pointer'
                      : 'bg-slate-800 border-slate-750 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  購入: <span className="font-mono text-sm leading-none font-extrabold">{price}</span>
                  <Coins className="w-4 h-4 text-amber-500 fill-amber-500" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 bg-slate-900/30 border border-slate-750/50 rounded-xl p-3 text-[11px] text-slate-400 flex items-center gap-2">
        <span className="text-base">💡</span>
        <span>
          WAVE数が上がるにつれて、ショップにレアリティの高い「コモン」「レア」「エピック」ピースが並びやすくなります。
        </span>
      </div>
    </div>
  );
}
