import React, { useState, useEffect } from 'react';
import { GamePiece, ShopItem, HeroStats } from './types';
import {
  generatePiece,
  generateRandomPiece,
  calculateHeroStats,
  rotateCoords,
  PIECE_METADATA,
} from './pieces';
import Grid from './components/Grid';
import Backpack from './components/Backpack';
import Shop from './components/Shop';
import Battle from './components/Battle';
import {
  Coins,
  Shield,
  Sword,
  Heart,
  Zap,
  Eye,
  Wind,
  Droplet,
  Shuffle,
  ChevronRight,
  Info,
  HelpCircle,
  Trophy,
  RotateCcw,
  Sparkles,
  BookOpen,
  ArrowLeft,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  // --- STATE ---
  const [waveNum, setWaveNum] = useState<number>(1);
  const [coins, setCoins] = useState<number>(10); // Start with 10 coins
  const [pieces, setPieces] = useState<GamePiece[]>([]);
  const [shopItems, setShopItems] = useState<ShopItem[]>([]);
  const [gridSize, setGridSize] = useState<number>(4); // Starts with 4x4 grid size
  const [selectedPieceId, setSelectedPieceId] = useState<string | null>(null);
  const [phase, setPhase] = useState<'title' | 'how_to_play' | 'preparation' | 'battle' | 'victory'>('title');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isShopLocked, setIsShopLocked] = useState<boolean>(false);

  const bagCapacity = 8; // Backpack is now always fully open at 8 capacity
  const MAX_GRID_SIZE = 6; // Grid can go 4x4 -> 5x5 -> 6x6

  // --- INITIALIZATION ---
  useEffect(() => {
    resetGame(false);
  }, []);

  const resetGame = (goToPreparation = false) => {
    // 1. Give 4 balanced starter pieces (all rarity 1) to fit perfectly in 4 starting slots!
    const starter1 = generatePiece('sword', 1);
    const starter2 = generatePiece('shield', 1);
    const starter3 = generatePiece('heart', 1);
    const starter4 = generatePiece('lightning', 1);

    setPieces([starter1, starter2, starter3, starter4]);
    setWaveNum(1);
    setCoins(10);
    setGridSize(4);
    setSelectedPieceId(null);
    setPhase(goToPreparation ? 'preparation' : 'title');
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsShopLocked(false);

    // 2. Generate initial shop items for wave 1
    const initShop = generateShopItems(1);
    setShopItems(initShop);
  };

  // Helper to generate new shop items
  const generateShopItems = (wave: number): ShopItem[] => {
    return Array.from({ length: 3 }).map((_, i) => {
      const p = generateRandomPiece(wave);
      let price = 5;
      if (p.rarity === 2) price = 12;
      if (p.rarity === 3) price = 22;
      return {
        id: `shop_${Date.now()}__${i}_${Math.random().toString(36).substr(2, 5)}`,
        piece: p,
        price,
        sold: false,
      };
    });
  };

  // --- COMPUTED PROPERTIES ---
  const backpackPieces = pieces.filter((p) => !p.isPlaced);
  const placedPieces = pieces.filter((p) => p.isPlaced);
  const selectedPiece = pieces.find((p) => p.id === selectedPieceId) || null;
  const heroStats = calculateHeroStats(placedPieces);

  // Grid expansion cost calculation: From 4x4 to 5x5 costs 12, From 5x5 to 6x6 costs 25
  const expandGridCost = gridSize === 4 ? 12 : 25;

  // --- HANDLERS ---

  // Select piece handler
  const handleSelectPiece = (piece: GamePiece | null) => {
    if (!piece) {
      setSelectedPieceId(null);
      return;
    }

    // If already placed, we pick it back up! (Unplace it and set as selected)
    if (piece.isPlaced) {
      setPieces((prev) =>
        prev.map((p) =>
          p.id === piece.id
            ? { ...p, isPlaced: false, gridRow: null, gridCol: null }
            : p
        )
      );
      setSelectedPieceId(piece.id);
      showTemporarySuccess('ピースを手元に回収しました。');
    } else {
      setSelectedPieceId(piece.id);
    }
  };

  // Place piece handler
  const handlePlacePiece = (piece: GamePiece, r: number, c: number) => {
    setPieces((prev) =>
      prev.map((p) =>
        p.id === piece.id ? { ...p, isPlaced: true, gridRow: r, gridCol: c } : p
      )
    );
    setSelectedPieceId(null);
    showTemporarySuccess('ピースをグリッドに配置しました！');
  };

  // Remove/Recall piece back to backpack
  const handleRemovePiece = (piece: GamePiece) => {
    if (backpackPieces.length >= bagCapacity) {
      showTemporaryError('バッグがいっぱいです！売却して枠を空けてください。');
      return;
    }

    setPieces((prev) =>
      prev.map((p) =>
        p.id === piece.id ? { ...p, isPlaced: false, gridRow: null, gridCol: null } : p
      )
    );
    setSelectedPieceId(null);
    showTemporarySuccess('ピースをバッグに戻しました。');
  };

  // Rotate selected piece clockwise
  const handleRotatePiece = () => {
    if (!selectedPieceId) return;

    setPieces((prev) =>
      prev.map((p) => {
        if (p.id === selectedPieceId) {
          const nextCoords = rotateCoords(p.coords);
          const nextRotation = ((p.rotation + 90) % 360) as 0 | 90 | 180 | 270;
          return { ...p, coords: nextCoords, rotation: nextRotation };
        }
        return p;
      })
    );
    showTemporarySuccess('回転しました！');
  };

  // Sell piece for coins
  const handleSellPiece = (piece: GamePiece) => {
    const sellPrices = { 1: 3, 2: 6, 3: 10 };
    const price = sellPrices[piece.rarity];

    setPieces((prev) => prev.filter((p) => p.id !== piece.id));
    setCoins((prev) => prev + price);
    setSelectedPieceId(null);
    showTemporarySuccess(`${price} コインでピースを売却しました。`);
  };

  // Expand defense grid size
  const handleExpandGrid = () => {
    if (coins < expandGridCost) {
      showTemporaryError('コインが不足しています！');
      return;
    }
    if (gridSize >= MAX_GRID_SIZE) {
      showTemporaryError('これ以上防衛配置マスを拡張できません！');
      return;
    }

    setCoins((prev) => prev - expandGridCost);
    setGridSize((prev) => prev + 1);
    showTemporarySuccess(`防衛配置マスを ${gridSize + 1}×${gridSize + 1} に拡張しました！`);
  };

  // Buy piece from shop
  const handleBuyItem = (item: ShopItem) => {
    if (coins < item.price) {
      showTemporaryError('コインが不足しています！');
      return;
    }
    if (backpackPieces.length >= bagCapacity) {
      showTemporaryError('バッグがいっぱいで購入できません！不要なピースを売却してください。');
      return;
    }

    // Add piece to player inventory, mark sold
    setPieces((prev) => [...prev, item.piece]);
    setShopItems((prev) =>
      prev.map((s) => (s.id === item.id ? { ...s, sold: true } : s))
    );
    setCoins((prev) => prev - item.price);
    showTemporarySuccess(`${PIECE_METADATA[item.piece.type].name} を購入しました！`);
  };

  // Refresh Shop items (Reroll)
  const handleRefreshShop = () => {
    const refreshCost = 2;
    if (coins < refreshCost) {
      showTemporaryError('ショップ更新に必要なコインが足りません！');
      return;
    }

    setCoins((prev) => prev - refreshCost);
    setShopItems(generateShopItems(waveNum));
    showTemporarySuccess('ショップを更新しました！');
  };

  // Switch to Battle Screen
  const handleGoToBattle = () => {
    if (placedPieces.length === 0) {
      showTemporaryError('ピースを1つも配置していません！ヒーローが丸裸になってしまいます！');
      return;
    }
    setSelectedPieceId(null); // Deselect held piece
    setPhase('battle');
  };

  // Clear battle successfully
  const handleClearWave = (rewardCoins: number) => {
    setCoins((prev) => prev + rewardCoins);
    if (waveNum === 9) {
      // Completed last wave!
      setPhase('victory');
    } else {
      const nextWave = waveNum + 1;
      setWaveNum(nextWave);
      if (!isShopLocked) {
        setShopItems(generateShopItems(nextWave));
      } else {
        setIsShopLocked(false);
      }
      setPhase('preparation');
      showTemporarySuccess(`Wave ${waveNum} 防衛完了！+${rewardCoins}コイン獲得！${isShopLocked ? '（ショップを固定しました）' : ''}`);
    }
  };

  const handleLoseWave = () => {
    // Return to preparation, keeping pieces and coins so they can rewrite layout
    setPhase('preparation');
    showTemporaryError('防衛失敗！ピースの配置を見直して再挑戦しましょう。');
  };

  // Log notifications & Toast simulation
  const showTemporaryError = (msg: string) => {
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(null), 3000);
  };

  const showTemporarySuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col antialiased relative overflow-hidden">
      {/* BACKGROUND DECORATIVE EFFECTS */}
      {(phase === 'title' || phase === 'how_to_play') && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-40 -left-40 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
          <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-80 h-80 bg-rose-500/5 rounded-full blur-3xl" />
        </div>
      )}

      {/* HEADER NAV STATE BAR */}
      {phase !== 'title' && phase !== 'how_to_play' && (
        <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 shadow-xl px-4 sm:px-8 py-3.5 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-black tracking-wider bg-gradient-to-r from-indigo-200 via-slate-100 to-amber-200 bg-clip-text text-transparent">
                クアッド・タクティクス
              </h1>
              <p className="text-[10px] sm:text-xs text-slate-400 font-medium leading-none mt-0.5">
                5×5パズル防衛タクティクス
              </p>
            </div>
          </div>

          {/* Top bar economy stat indices */}
          <div className="flex items-center gap-4">
            <div className="bg-slate-950/70 border border-slate-800 px-4 py-1.5 rounded-full flex items-center gap-2">
              <Coins className="w-4.5 h-4.5 text-yellow-500 animate-bounce" />
              <span className="font-mono text-sm font-black text-amber-300 leading-none">
                {coins}
              </span>
              <span className="text-[9px] text-slate-500 font-bold uppercase leading-none">Coins</span>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 px-4 py-1.5 rounded-full flex items-center gap-2">
              <span className="text-rose-400 font-bold text-xs">🛡️ WAVE</span>
              <span className="font-mono text-sm font-black text-rose-400 leading-none">
                {waveNum} <span className="text-[10px] text-slate-500 font-medium">/ 9</span>
              </span>
            </div>
          </div>
        </header>
      )}

      {/* ERROR / SUCCESS NOTIFIERS - AnimatePresence Toast */}
      <div className="fixed top-20 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        <AnimatePresence>
          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, x: 100, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 100, scale: 0.9 }}
              className="bg-red-950/90 border-2 border-red-800 text-red-200 px-4 py-2.5 rounded-xl text-xs font-bold shadow-2xl flex items-center gap-2 max-w-sm backdrop-blur"
            >
              <span>⚠️</span>
              <span>{errorMessage}</span>
            </motion.div>
          )}
          {successMessage && (
            <motion.div
              initial={{ opacity: 0, x: 100, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 100, scale: 0.9 }}
              className="bg-slate-900/90 border-2 border-indigo-500 text-indigo-300 px-4 py-2.5 rounded-xl text-xs font-bold shadow-2xl flex items-center gap-2 max-w-sm backdrop-blur"
            >
              <span>✨</span>
              <span>{successMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* CORE GAME LAYOUTS */}
      <main className="flex-1 p-4 sm:p-8 max-w-7xl mx-auto w-full flex flex-col gap-8 justify-center">
        {phase === 'title' && (
          <div className="max-w-3xl mx-auto w-full flex flex-col items-center justify-center py-6 sm:py-12 px-4 text-center animate-fade-in">
            {/* Title Badge representing shield/swords */}
            <div className="w-20 h-20 bg-indigo-500/10 border-2 border-indigo-500/30 flex items-center justify-center rounded-3xl mb-6 shadow-2xl relative group">
              <div className="absolute inset-0 bg-indigo-500/10 rounded-3xl blur-md scale-110 opacity-75 group-hover:scale-125 transition-all" />
              <Sparkles className="w-10 h-10 text-indigo-400 group-hover:rotate-12 transition-transform duration-500" />
            </div>

            {/* Title logo and slogan */}
            <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-none bg-gradient-to-r from-indigo-200 via-slate-100 to-amber-200 bg-clip-text text-transparent">
              クアッド・タクティクス
            </h1>
            <p className="text-sm sm:text-base text-slate-400 font-semibold tracking-widest mt-3 uppercase">
              5×5 パズル防衛タクティクス
            </p>

            <div className="w-16 h-1 bg-gradient-to-r from-transparent via-indigo-500 to-transparent my-6" />

            <p className="text-xs sm:text-sm text-slate-300 max-w-lg leading-relaxed mb-10">
              4マスで構成されたクアッドピースを防衛陣（5×5）にハメ込み、ヒーローのステータスを極限までブースト！迫りくる魔獣を自動戦闘で打ち倒す、新感覚パズルディフェンスゲーム。
            </p>

            {/* Action buttons with Start Game and How to Play separated */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full max-w-md mx-auto">
              <button
                onClick={() => resetGame(true)}
                id="start-game-btn"
                className="w-full py-4 px-8 bg-gradient-to-r from-indigo-500 via-purple-600 to-rose-500 hover:from-indigo-400 hover:via-purple-500 hover:to-rose-450 text-white font-extrabold text-sm rounded-2xl shadow-xl shadow-indigo-500/20 transition-all hover:scale-[1.03] active:scale-97 cursor-pointer flex items-center justify-center gap-2"
              >
                <Sword className="w-4.5 h-4.5 text-white animate-pulse" />
                <span>ゲームを開始する</span>
              </button>

              <button
                onClick={() => setPhase('how_to_play')}
                id="how-to-play-btn"
                className="w-full py-4 px-8 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-indigo-300 hover:text-indigo-200 font-extrabold text-sm rounded-2xl shadow-xl transition-all hover:scale-[1.03] active:scale-97 cursor-pointer flex items-center justify-center gap-2"
              >
                <BookOpen className="w-4.5 h-4.5" />
                <span>遊び方を見る</span>
              </button>
            </div>
          </div>
        )}

        {phase === 'how_to_play' && (
          <div className="max-w-4xl mx-auto w-full py-4 sm:py-8 px-4 animate-fade-in flex flex-col items-center">
            {/* Guide Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-indigo-400" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-slate-100 to-indigo-300 bg-clip-text text-transparent">
                クアッド・タクティクス 遊び方ガイド
              </h2>
            </div>
            
            <p className="text-xs sm:text-sm text-slate-300 text-center max-w-xl leading-relaxed mb-8">
              4つの連結マスで構成された「クアッドピース」を5x5の防衛陣に配置し、ヒーローを極限まで強化してモンスターを打ち倒す、盤面配置型の防衛シミュレーションゲームです。
            </p>

            {/* Steps Container */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full mb-8">
              <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl flex flex-col relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-xl translate-x-8 -translate-y-8" />
                <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 text-sm font-black mb-4">
                  STEP 01
                </div>
                <h3 className="text-sm font-bold text-slate-100 mb-2">防衛盤面への配置</h3>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  手元にある4マスのピースを、5x5の防衛グリッドに配置します。ピースは自在に回転でき、敷き詰め方を工夫して、より多くのステータスを重複させることが鍵となります。
                </p>
              </div>

              <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl flex flex-col relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-xl translate-x-8 -translate-y-8" />
                <div className="w-10 h-10 rounded-xl bg-amber-600/20 border border-amber-500/30 flex items-center justify-center text-amber-400 text-sm font-black mb-4">
                  STEP 02
                </div>
                <h3 className="text-sm font-bold text-slate-100 mb-2">マージとヨロズ屋</h3>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  ピースの種類（剣、盾、ハートなど）や「コモン」「レア」「エピック」といったレアリティで能力値が超ブースト！コインを使ってヨロズ屋で強力なピースを入手・整理しましょう。
                </p>
              </div>

              <div className="bg-slate-900/60 border border-slate-800 p-6 rounded-2xl flex flex-col relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/5 rounded-full blur-xl translate-x-8 -translate-y-8" />
                <div className="w-10 h-10 rounded-xl bg-red-600/20 border border-red-500/30 flex items-center justify-center text-red-400 text-sm font-black mb-4">
                  STEP 03
                </div>
                <h3 className="text-sm font-bold text-slate-100 mb-2">全9ウェーブの防衛戦</h3>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  配置ができたらバトルへ！防衛戦は自動進行します。敵モンスターはウェーブ毎にパワーアップを遂げるため、防衛グリッドの配置の美しさが戦況を直接書き換えます。
                </p>
              </div>
            </div>

            {/* Piece Guide Section */}
            <div className="w-full bg-slate-900/40 border border-slate-800/85 rounded-2xl p-6 mb-8 text-left">
              <h3 className="text-xs font-extrabold uppercase tracking-widest text-slate-400 mb-4 inline-flex items-center gap-1.5 border-b border-slate-800 pb-2 w-full">
                <span>🛡️ クアッドピースの種類と効果</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800/60 flex items-start gap-2.5">
                  <span className="text-base">🔴</span>
                  <div className="flex-1">
                    <h4 className="text-xs font-bold text-slate-200">攻撃の剣 (I形)</h4>
                    <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">ヒーローの攻撃力を大幅に押し上げ、敵を薙ぎ払います。</p>
                  </div>
                </div>
                <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800/60 flex items-start gap-2.5">
                  <span className="text-base">🔵</span>
                  <div className="flex-1">
                    <h4 className="text-xs font-bold text-slate-200">鉄壁の盾 (O形)</h4>
                    <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">最大HPと防御力を加算。盤石の生存能力をもたらします。</p>
                  </div>
                </div>
                <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800/60 flex items-start gap-2.5">
                  <span className="text-base">💗</span>
                  <div className="flex-1">
                    <h4 className="text-xs font-bold text-slate-200">心魂の結晶 (T形)</h4>
                    <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">戦闘中、ヒーローのHPを1秒毎に永続自動回復します。</p>
                  </div>
                </div>
                <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800/60 flex items-start gap-2.5">
                  <span className="text-base">🟡</span>
                  <div className="flex-1">
                    <h4 className="text-xs font-bold text-slate-200">疾風の雷 (L形)</h4>
                    <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">攻撃間隔を短縮（攻撃速度向上）。秒間ヒットを増加。</p>
                  </div>
                </div>
                <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800/60 flex items-start gap-2.5">
                  <span className="text-base">🟣</span>
                  <div className="flex-1">
                    <h4 className="text-xs font-bold text-slate-200">賢者の魔眼 (J形)</h4>
                    <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">会心率を引き上げ、確率で2倍のクリティカルを与えます。</p>
                  </div>
                </div>
                <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800/60 flex items-start gap-2.5">
                  <span className="text-base">🟢</span>
                  <div className="flex-1">
                    <h4 className="text-xs font-bold text-slate-200">神速の翼 (S形)</h4>
                    <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">回避率をアップ。敵の強烈なダメージを完全に無効化。</p>
                  </div>
                </div>
                <div className="bg-slate-950/40 p-3.5 rounded-xl border border-slate-800/60 flex items-start gap-2.5">
                  <span className="text-base">🟤</span>
                  <div className="flex-1">
                    <h4 className="text-xs font-bold text-slate-200">不死の血晶 (Z形)</h4>
                    <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">ライフ吸血効果。攻撃ヒット時に与ダメの一部を回復。</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Return button */}
            <button
              onClick={() => setPhase('title')}
              className="py-3.5 px-8 bg-slate-900 border border-slate-800 hover:border-slate-700 hover:bg-slate-800 text-slate-300 hover:text-white font-bold text-xs rounded-xl transition-all hover:scale-[1.02] active:scale-98 flex items-center gap-2 cursor-pointer shadow-md"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>タイトル画面に戻る</span>
            </button>
          </div>
        )}

        {phase === 'preparation' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* GRID LAYOUT PANEL (LG: 5) */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              <Grid
                placedPieces={placedPieces}
                selectedPiece={selectedPiece}
                onSelectPiece={handleSelectPiece}
                onPlacePiece={handlePlacePiece}
                onRemovePiece={handleRemovePiece}
                gridSize={gridSize}
                maxGridSize={MAX_GRID_SIZE}
                coins={coins}
                expandGridCost={expandGridCost}
                onExpandGrid={handleExpandGrid}
              />

              {/* Dynamic Live Stat Stats Display Shield */}
              <div className="bg-slate-800/80 backdrop-blur rounded-2xl p-5 border border-slate-705 shadow-xl">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1">
                  <span>📊 現在のヒーローステータス</span>
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950/40 p-3.5 rounded-xl border border-slate-900">
                  <div className="flex flex-col">
                    <span className="text-[10px] text-slate-500">HP</span>
                    <span className="text-sm font-black text-rose-400 font-mono">
                      {heroStats.maxHp} <span className="text-[10px] text-slate-500">（+{(heroStats.maxHp - 100)}）</span>
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] text-slate-500">攻撃力</span>
                    <span className="text-sm font-black text-red-400 font-mono">
                      {heroStats.attack} <span className="text-[10px] text-slate-500">（+{(heroStats.attack - 12)}）</span>
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] text-slate-500">防御力</span>
                    <span className="text-sm font-black text-blue-400 font-mono">
                      {heroStats.defense}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] text-slate-500">秒間回復</span>
                    <span className="text-sm font-black text-emerald-400 font-mono">
                      +{heroStats.recovery}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] text-slate-500">攻撃速度</span>
                    <span className="text-sm font-black text-amber-400 font-mono">
                      {heroStats.speed.toFixed(2)}x
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] text-slate-500">会心率</span>
                    <span className="text-sm font-black text-purple-400 font-mono">
                      {(heroStats.critRate * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] text-slate-500">回避率</span>
                    <span className="text-sm font-black text-sky-400 font-mono">
                      {(heroStats.dodgeRate * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] text-slate-500">ライフ吸血</span>
                    <span className="text-sm font-black text-pink-500 font-mono">
                      {(heroStats.lifeSteal * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* BACKPACK & BENCH PANEL (LG: 7) */}
            <div className="lg:col-span-7 flex flex-col gap-6 justify-between">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 h-full">
                <div className="md:col-span-12">
                  <Backpack
                    backpackPieces={backpackPieces}
                    selectedPiece={selectedPiece}
                    onSelectPiece={handleSelectPiece}
                    onRotatePiece={handleRotatePiece}
                    onSellPiece={handleSellPiece}
                  />
                </div>
              </div>

              {/* SHOP MERCHANDISE SHELF */}
              <div className="w-full">
                <Shop
                  shopItems={shopItems}
                  onBuyItem={handleBuyItem}
                  onRefreshShop={handleRefreshShop}
                  coins={coins}
                  refreshCost={2}
                  waveNum={waveNum}
                  isShopLocked={isShopLocked}
                  onToggleLockShop={() => setIsShopLocked((prev) => !prev)}
                />
              </div>

              {/* DEFENSE BUTTON TRIGGER PANELS */}
              <div className="bg-slate-900 border border-indigo-950 p-5 rounded-2xl flex flex-col sm:flex-row justify-between items-center gap-4">
                <div>
                  <h4 className="text-sm font-bold text-slate-300">⚔️ モンスターの防衛戦に臨む</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    ピースの並べ方によって、ヒーローの勝率が大幅に変化します。
                  </p>
                </div>
                <button
                  onClick={handleGoToBattle}
                  id="go-to-battle-trigger"
                  className="w-full sm:w-auto py-3 px-8 bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 text-white font-extrabold text-sm rounded-xl transition-all hover:shadow-lg shadow-red-500/20 active:scale-95 cursor-pointer flex items-center justify-center gap-2 hover:brightness-110"
                >
                  <span>準備完了、戦闘へ！</span>
                  <ChevronRight className="w-4.5 h-4.5 text-white" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* COMBAT BATTLE SCENE PANEL */}
        {phase === 'battle' && (
          <div className="max-w-2xl mx-auto w-full">
            <Battle
              heroStats={heroStats}
              waveNum={waveNum}
              onClearWave={handleClearWave}
              onLoseWave={handleLoseWave}
            />

            <div className="mt-4 text-center">
              <p className="text-[11px] text-slate-500 leading-normal">
                バトルは自動で進行します。クアッドピースの高いステータス効果で迫りくる敵を倒しましょう。
              </p>
            </div>
          </div>
        )}

        {/* GAME EPIC VICTORY COMPLETION CONGRATULATIONS */}
        {phase === 'victory' && (
          <div className="max-w-md mx-auto w-full bg-slate-900 border-2 border-yellow-500 rounded-3xl p-8 text-center shadow-2xl relative overflow-hidden">
            {/* Sparkle animations */}
            <div className="absolute inset-0 bg-radial-gradient from-yellow-500/5 to-transparent top-0 scale-150 pointer-events-none" />

            <div className="w-20 h-20 bg-yellow-500/15 circle border-2 border-yellow-500 flex items-center justify-center m-auto rounded-full mb-6 animate-bounce">
              <Trophy className="w-10 h-10 text-yellow-500" />
            </div>

            <h2 className="text-2xl font-black bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-500 bg-clip-text text-transparent">
              🏆 パズル防衛 完全勝利！
            </h2>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              魔王アバドンの恐怖から、5×5の領土を完全に守りきりました！
              あなたの配置タクティクスは国中に語り継がれることでしょう。
            </p>

            <div className="my-6 p-4 bg-slate-950/60 rounded-2xl border border-slate-800 text-left">
              <h4 className="text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-2 font-mono">
                あなたの栄光の記録 (Hero Statistics):
              </h4>
              <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
                <span className="text-slate-400">クリアWave:</span>
                <span className="text-right text-yellow-400">9 (完全制覇)</span>

                <span className="text-slate-400 font-medium">最終所持金:</span>
                <span className="text-right text-amber-300 font-mono">{coins} コイン</span>

                <span className="text-slate-400">配置ピース数:</span>
                <span className="text-right text-indigo-400">{placedPieces.length} 個</span>

                <span className="text-slate-400">ヒーロー最終攻撃力:</span>
                <span className="text-right text-red-400">{heroStats.attack}</span>

                <span className="text-slate-400">ヒーロー最終最大HP:</span>
                <span className="text-right text-rose-400">{heroStats.maxHp} HP</span>
              </div>
            </div>

            <button
              onClick={resetGame}
              id="reset-victory-restart"
              className="w-full py-3 px-6 bg-gradient-to-r from-yellow-500 to-amber-500 text-slate-950 font-bold rounded-xl text-xs hover:from-yellow-400 hover:to-amber-400 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md active:scale-95"
            >
              <RotateCcw className="w-4 h-4" />
              <span>もう一度、最初からプレイする</span>
            </button>
          </div>
        )}
      </main>

      {/* FOOTER LEGEND */}
      <footer className="mt-auto py-5 border-t border-slate-900 bg-slate-950/60 text-center text-xs text-slate-600 px-4">
        <div className="max-w-md mx-auto">
          <p className="flex justify-center items-center gap-1.5 flex-wrap">
            <span>🔴 剣(I): 攻撃力</span> | 
            <span>🔵 盾(O): 最大HP/防御力</span> | 
            <span>💗 心(T): 秒間回復</span> | 
            <span>🟡 雷(L): 速度</span> | 
            <span>🟣 眼(J): クリティカル</span> | 
            <span>🟢 翼(S): 回避</span> | 
            <span>🟤 血(Z): 吸血</span>
          </p>
          <p className="mt-2 text-[10px] text-slate-700">
            &copy; 2026 クアッド・タクティクス. Crafted in tactile Grid Puzzle Defence.
          </p>
        </div>
      </footer>
    </div>
  );
}
