import React, { useState, useEffect, useRef } from 'react';
import { HeroStats, GamePiece, EnemyType } from '../types';
import { PIECE_METADATA } from '../pieces';
import { Shield, Sword, Heart, Skull, Zap, Play, RotateCcw, Award } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface BattleProps {
  heroStats: HeroStats;
  waveNum: number;
  onClearWave: (rewardCoins: number) => void;
  onLoseWave: () => void;
}

interface FloatingText {
  id: string;
  text: string;
  type: 'damage_dealt' | 'damage_taken' | 'crit' | 'heal' | 'dodge' | 'lifesteal';
}

export default function Battle({
  heroStats,
  waveNum,
  onClearWave,
  onLoseWave,
}: BattleProps) {
  // Battle state machine
  const [battleActive, setBattleActive] = useState<boolean>(false);
  const [battleOver, setBattleOver] = useState<boolean>(false);
  const [battleWon, setBattleWon] = useState<boolean>(false);

  // Health and progress track
  const [heroHp, setHeroHp] = useState<number>(heroStats.maxHp);
  const [enemyQueue, setEnemyQueue] = useState<EnemyType[]>([]);
  const [currentEnemyIndex, setCurrentEnemyIndex] = useState<number>(0);
  const [currentEnemyHp, setCurrentEnemyHp] = useState<number>(0);

  // Live references to prevent stale closures and interval timing drift during state batching
  const heroHpRef = useRef<number>(heroStats.maxHp);
  const currentEnemyHpRef = useRef<number>(0);
  const currentEnemyIndexRef = useRef<number>(0);
  const heroChargeRef = useRef<number>(0);
  const enemyChargeRef = useRef<number>(0);
  const enemyQueueRef = useRef<EnemyType[]>([]);

  // Floating text feedback and combat log
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [logs, setLogs] = useState<string[]>([]);

  // Charge/Cooldown meters
  const [heroCharge, setHeroCharge] = useState<number>(0); // 0 to 100
  const [enemyCharge, setEnemyCharge] = useState<number>(0); // 0 to 100

  // Animation triggers
  const [isHeroAttacking, setIsHeroAttacking] = useState<boolean>(false);
  const [isEnemyAttacking, setIsEnemyAttacking] = useState<boolean>(false);

  // Interval reference
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Generate enemies for this wave when starting
  const setupEnemies = () => {
    const queue: EnemyType[] = [];
    const enemyNames = [
      ['プチスライム', 'スライム・ヒーラー', 'アイアンスライム'],
      ['ゴブリン歩兵', 'ゴブリン弓兵', 'チーフ・ゴブリン'],
      ['シャドウウルフ', 'マッドドッグ', 'ヘルハウンド'],
      ['オークソルジャー', 'オークファイター', 'オーク・ロード'],
      ['スケルトンナイト', 'ネクロマンサー', 'デス・サモナー'],
      ['ロックゴーレム', '溶岩ゴーレム', '金剛ゴーレム'],
      ['ウィンドグリフォン', 'サンダードラゴン', '古代ワイバーン'],
      ['カオスデビル', 'デーモン・ウォーロード', 'アビス・ベヒモス'],
      ['王宮ガーディアン', '堕ちた英雄ダグラス', '魔王アバドン'],
    ];

    const colors = {
      slime: 'from-green-400 to-emerald-600',
      goblin: 'from-amber-600 to-amber-800',
      wolf: 'from-slate-600 to-slate-800',
      orc: 'from-rose-800 to-red-950',
      undead: 'from-indigo-700 to-purple-900',
      golem: 'from-yellow-700 to-orange-900',
      dragon: 'from-sky-500 to-indigo-800',
      demon: 'from-violet-750 to-pink-900',
      boss: 'from-red-600 via-purple-700 to-slate-900 animate-pulse',
    };

    const icons = {
      slime: '💧',
      goblin: '👺',
      wolf: '🐺',
      orc: '🐗',
      undead: '💀',
      golem: '🗿',
      dragon: '🐉',
      demon: '😈',
      boss: '👑',
    };

    const waveIdx = Math.min(8, waveNum - 1);
    const namesForWave = enemyNames[waveIdx];

    // Total count of enemies
    const enemyCount = waveNum === 9 ? 3 : Math.min(5, 2 + Math.floor(waveNum / 2));

    for (let i = 0; i < enemyCount; i++) {
      const isLast = i === enemyCount - 1;
      let name = namesForWave[i % namesForWave.length];
      let maxHp = Math.floor((35 + waveNum * 18) * (isLast ? 1.8 : 1.0));
      let attack = Math.floor((4 + waveNum * 2.8) * (isLast ? 1.3 : 0.9));
      let speed = 0.8 + waveNum * 0.08 + (isLast ? 0.15 : 0);
      let colorClass = colors.slime;
      let icon = icons.slime;

      // The final boss in Wave 9 is special
      if (waveNum === 9 && isLast) {
        name = '混沌の覇王アバドン (BOSS)';
        maxHp = 700;
        attack = 38;
        speed = 1.6;
        colorClass = colors.boss;
        icon = icons.boss;
      } else {
        // Assign visual styles dynamically based on wave progression
        if (waveNum === 1) { colorClass = colors.slime; icon = icons.slime; }
        else if (waveNum === 2) { colorClass = colors.goblin; icon = icons.goblin; }
        else if (waveNum === 3) { colorClass = colors.wolf; icon = icons.wolf; }
        else if (waveNum === 4) { colorClass = colors.orc; icon = icons.orc; }
        else if (waveNum === 5) { colorClass = colors.undead; icon = icons.undead; }
        else if (waveNum === 6) { colorClass = colors.golem; icon = icons.golem; }
        else if (waveNum === 7) { colorClass = colors.dragon; icon = icons.dragon; }
        else { colorClass = colors.demon; icon = icons.demon; }
      }

      queue.push({
        name,
        maxHp,
        hp: maxHp,
        attack,
        speed,
        color: colorClass,
        icon,
      });
    }

    setEnemyQueue(queue);
    enemyQueueRef.current = queue;

    setCurrentEnemyIndex(0);
    currentEnemyIndexRef.current = 0;

    setCurrentEnemyHp(queue[0].maxHp);
    currentEnemyHpRef.current = queue[0].maxHp;

    setHeroHp(heroStats.maxHp);
    heroHpRef.current = heroStats.maxHp;

    setHeroCharge(0);
    heroChargeRef.current = 0;

    setEnemyCharge(0);
    enemyChargeRef.current = 0;
  };

  // Start battle trigger
  const handleStartBattle = () => {
    setupEnemies();
    setLogs([`Wave ${waveNum} の防衛戦闘が開始されました！`]);
    setFloatingTexts([]);
    setBattleOver(false);
    setBattleWon(false);
    setBattleActive(true);
  };

  const addFloatingText = (text: string, type: FloatingText['type']) => {
    const id = `${Date.now()}_float_${Math.random()}`;
    setFloatingTexts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setFloatingTexts((prev) => prev.filter((p) => p.id !== id));
    }, 1200);
  };

  // Run automatically on mount
  useEffect(() => {
    handleStartBattle();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Main combat interval simulation with unified single-authority precise ticking
  useEffect(() => {
    if (!battleActive || battleOver) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    const TICK_RATE_MS = 60; // Tick every 60ms for smooth meters
    let regenerationAccumulator = 0;

    timerRef.current = setInterval(() => {
      if (enemyQueueRef.current.length === 0) return;
      const currentEnemy = enemyQueueRef.current[currentEnemyIndexRef.current];
      if (!currentEnemy) return;

      // Hero regen timer
      regenerationAccumulator += TICK_RATE_MS;
      if (regenerationAccumulator >= 1000) {
        regenerationAccumulator = 0;
        if (heroStats.recovery > 0 && heroHpRef.current < heroStats.maxHp) {
          const actualHeal = Math.min(heroStats.recovery, heroStats.maxHp - heroHpRef.current);
          if (actualHeal > 0) {
            heroHpRef.current += actualHeal;
            setHeroHp(heroHpRef.current);
            addFloatingText(`+${actualHeal}`, 'heal');
            setLogs((prev) => [`💚 [リジェネ] ヒーローのHPが ${actualHeal} 回復した。`, ...prev.slice(0, 15)]);
          }
        }
      }

      // Hero charges up to attack
      const chargingSpeed = heroStats.speed * 2.2; // Attack Speed modifier
      heroChargeRef.current += chargingSpeed;
      if (heroChargeRef.current >= 100) {
        heroChargeRef.current = 0;
        setHeroCharge(0);
        setIsHeroAttacking(true);
        setTimeout(() => setIsHeroAttacking(false), 200);

        // Calculate Damage
        const isCrit = Math.random() < heroStats.critRate;
        const rawDamage = isCrit ? Math.floor(heroStats.attack * 1.8) : heroStats.attack;
        
        // Enemies have simple mitigation
        const defenseMitigation = Math.floor(waveNum * 0.8);
        const finalDamage = Math.max(8, rawDamage - defenseMitigation);

        const oldHp = currentEnemyHpRef.current;
        const nextHp = Math.max(0, oldHp - finalDamage);
        currentEnemyHpRef.current = nextHp;
        setCurrentEnemyHp(nextHp);

        if (isCrit) {
          addFloatingText(`💥 CRIT ${finalDamage}!`, 'crit');
          setLogs((prev) => [`⚡ [会心の一撃] 敵に ${finalDamage} のダメージ！`, ...prev.slice(0, 15)]);
        } else {
          addFloatingText(`⚔️ ${finalDamage}`, 'damage_dealt');
          setLogs((prev) => [`⚔️ ヒーローのアタック：敵に ${finalDamage} のダメージを与えた。`, ...prev.slice(0, 15)]);
        }

        // Apply Life Steal
        if (heroStats.lifeSteal > 0 && heroHpRef.current < heroStats.maxHp) {
          const stealAmount = Math.floor(finalDamage * heroStats.lifeSteal);
          if (stealAmount > 0) {
            const healed = Math.min(heroStats.maxHp, heroHpRef.current + stealAmount);
            heroHpRef.current = healed;
            setHeroHp(healed);
            addFloatingText(`💚 吸血+${stealAmount}`, 'lifesteal');
          }
        }

        // Check if enemy died
        if (nextHp <= 0) {
          const currentEnemyObj = enemyQueueRef.current[currentEnemyIndexRef.current];
          setLogs((prev) => [`🎉 ${currentEnemyObj.name} を討伐した！ (+2コイン獲得)`, ...prev.slice(0, 15)]);
          
          const nextIndex = currentEnemyIndexRef.current + 1;
          if (nextIndex < enemyQueueRef.current.length) {
            // Prepare next enemy
            currentEnemyIndexRef.current = nextIndex;
            setCurrentEnemyIndex(nextIndex);
            
            const nextEnemyMaxHp = enemyQueueRef.current[nextIndex].maxHp;
            currentEnemyHpRef.current = nextEnemyMaxHp;
            setCurrentEnemyHp(nextEnemyMaxHp);
            
            enemyChargeRef.current = 0;
            setEnemyCharge(0);
          } else {
            // Defeated all enemies! Wave Clear!
            setBattleActive(false);
            setBattleOver(true);
            setBattleWon(true);
            
            if (timerRef.current) {
              clearInterval(timerRef.current);
              timerRef.current = null;
            }
            return;
          }
        }
      } else {
        setHeroCharge(heroChargeRef.current);
      }

      // Enemy charges up to attack
      if (currentEnemyHpRef.current > 0 && heroHpRef.current > 0) {
        const next = enemyChargeRef.current + currentEnemy.speed * 1.8;
        enemyChargeRef.current = next;
        if (next >= 100) {
          enemyChargeRef.current = 0;
          setEnemyCharge(0);
          setIsEnemyAttacking(true);
          setTimeout(() => setIsEnemyAttacking(false), 200);

          // Dodge test
          const isDodged = Math.random() < heroStats.dodgeRate;
          if (isDodged) {
            addFloatingText('回避!', 'dodge');
            setLogs((prev) => [`💨 [回避] 敵の攻撃を素早くすり抜けた！`, ...prev.slice(0, 15)]);
          } else {
            // Apply Damage
            const finalDamage = Math.max(3, currentEnemy.attack - heroStats.defense);
            const oldHeroHp = heroHpRef.current;
            const nextHeroHp = Math.max(0, oldHeroHp - finalDamage);
            heroHpRef.current = nextHeroHp;
            setHeroHp(nextHeroHp);
            addFloatingText(`💥 -${finalDamage}`, 'damage_taken');
            setLogs((prev) => [`👹 痛恨：${currentEnemy.name}の攻撃で ${finalDamage} の被ダメージ！`, ...prev.slice(0, 15)]);
            
            if (nextHeroHp <= 0) {
              // Hero died!
              setBattleActive(false);
              setBattleOver(true);
              setBattleWon(false);
              if (timerRef.current) {
                clearInterval(timerRef.current);
                timerRef.current = null;
              }
              return;
            }
          }
        } else {
          setEnemyCharge(enemyChargeRef.current);
        }
      }

    }, TICK_RATE_MS);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [battleActive, battleOver, heroStats, waveNum, onClearWave, onLoseWave]);

  const activeEnemy = enemyQueue[currentEnemyIndex];

  return (
    <div className="bg-slate-900 border-2 border-slate-700/80 rounded-2xl overflow-hidden shadow-2xl relative">
      {/* Wave Header Status Bar */}
      <div className="bg-slate-950 px-6 py-4 flex justify-between items-center border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-r from-red-500 to-amber-500 text-white font-extrabold px-3 py-1 text-sm rounded-full shadow tracking-wide animate-pulse">
            ⚔️ WAVE {waveNum} / 9
          </div>
          <span className="text-xs text-slate-400">
            {battleActive ? '戦闘シミュレーション中' : '準備フェーズ'}
          </span>
        </div>
        <div className="text-right">
          {battleActive && activeEnemy && (
            <span className="text-xs font-mono font-bold text-red-400">
              討伐数: {currentEnemyIndex + 1} / {enemyQueue.length}
            </span>
          )}
        </div>
      </div>

      {/* Floating Combat Text Container Overlay */}
      {battleActive && (
        <div className="absolute inset-0 pointer-events-none z-30">
          <div className="relative w-full h-[180px] overflow-hidden mt-10">
            <AnimatePresence>
              {floatingTexts.map((txt) => {
                let colorClass = 'text-white text-sm font-bold';
                if (txt.type === 'crit') colorClass = 'text-yellow-400 font-extrabold text-xl shadow-yellow-500';
                if (txt.type === 'damage_dealt') colorClass = 'text-amber-100 text-sm font-semibold';
                if (txt.type === 'damage_taken') colorClass = 'text-red-500 font-bold text-lg';
                if (txt.type === 'heal') colorClass = 'text-emerald-400 font-bold text-base';
                if (txt.type === 'dodge') colorClass = 'text-sky-300 font-bold text-base italic';
                if (txt.type === 'lifesteal') colorClass = 'text-rose-400 font-semibold text-xs';

                // Distribute float text randomly horizontally for readability
                const isHeroTarget = txt.type === 'damage_taken' || txt.type === 'heal' || txt.type === 'dodge' || txt.type === 'lifesteal';
                const sideClass = isHeroTarget ? 'left-[20%]' : 'right-[20%]';

                return (
                  <motion.div
                    key={txt.id}
                    initial={{ opacity: 1, y: 150, scale: 0.8 }}
                    animate={{ opacity: 1, y: 60, scale: 1.1 }}
                    exit={{ opacity: 0, y: 20 }}
                    transition={{ duration: 0.9, ease: 'easeOut' }}
                    className={`absolute ${sideClass} font-mono tracking-tight transform -translate-x-1/2 drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)] ${colorClass}`}
                  >
                    {txt.text}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Main Duel Stage Area */}
      <div className="p-8 bg-slate-950 relative overflow-hidden min-h-[220px] flex flex-col justify-end">
        {/* Stage Grid Background */}
        <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] opacity-35 pointer-events-none" />

        {!battleActive && !battleOver ? (
          <div className="m-auto text-center py-6 flex flex-col items-center justify-center max-w-sm relative z-40">
            <div className="w-12 h-12 rounded-full border-2 border-dashed border-indigo-500 flex items-center justify-center mb-4 animate-spin">
              <Zap className="w-6 h-6 text-indigo-400" />
            </div>
            <h4 className="text-slate-200 font-bold text-sm">防衛戦闘をセットアップ中...</h4>
          </div>
        ) : battleOver ? (
          <div className="m-auto text-center py-6 flex flex-col items-center justify-center max-w-sm relative z-50">
            {battleWon ? (
              <>
                <div className="w-16 h-16 rounded-full bg-yellow-500/10 border-2 border-yellow-500 flex items-center justify-center mb-3 animate-pulse">
                  <Award className="w-8 h-8 text-yellow-500" />
                </div>
                <h4 className="text-yellow-400 font-extrabold text-lg">🎉 WAVE {waveNum} クリア！</h4>
                <p className="text-xs text-slate-300 mt-2">
                  全ての襲来モンスターを打ち倒しました！
                  コインを受け取り、次のWaveの準備に進みましょう。
                </p>
                <button
                  onClick={() => {
                    const rewardCoins = 8 + waveNum * 4;
                    onClearWave(rewardCoins);
                  }}
                  id="wave-cleared-continue"
                  className="mt-5 py-2.5 px-6 bg-gradient-to-r from-yellow-400 via-amber-400 to-yellow-500 active:scale-[0.98] text-slate-950 font-black rounded-lg text-xs transition-all cursor-pointer shadow-md hover:brightness-110 flex items-center justify-center gap-1.5"
                >
                  <span>次のウェーブへ</span>
                  <span className="font-mono bg-slate-950/20 px-1.5 py-0.5 rounded text-[10px] font-extrabold text-slate-900 leading-none">+{8 + waveNum * 4}g</span>
                </button>
              </>
            ) : (
              <>
                <div className="w-16 h-16 rounded-full bg-red-500/10 border-2 border-red-500 flex items-center justify-center mb-3">
                  <Skull className="w-8 h-8 text-red-500" />
                </div>
                <h4 className="text-red-500 font-extrabold text-lg">⚠️ 防衛ライン突破（敗北）</h4>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  ヒーローのHPがゼロになりました。
                  ピースの配置を見直して、今一度挑戦しましょう！
                </p>
                <button
                  onClick={() => {
                    onLoseWave();
                  }}
                  id="retry-battle-btn"
                  className="mt-5 py-2.5 px-6 bg-red-600 hover:bg-red-500 text-white font-bold rounded-lg text-xs transition-transform cursor-pointer flex items-center gap-1.5 active:scale-98 shadow-md"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>準備フェーズに戻って見直す</span>
                </button>
              </>
            )}
          </div>
        ) : (
          /* ACTIVE DUEL SCREEN SIDES */
          <div className="grid grid-cols-2 gap-4 relative z-10">
            {/* HERO SIDE */}
            <div className="flex flex-col items-center">
              <motion.div
                animate={isHeroAttacking ? { x: [0, 45, 0] } : {}}
                transition={{ duration: 0.2 }}
                className="w-14 h-14 rounded-2xl bg-indigo-900 border-2 border-indigo-400 flex items-center justify-center text-3xl shadow-lg relative"
              >
                🧙‍♂️
                {/* Attack Charging Circular Ring */}
                <svg className="absolute -inset-1.5 w-[68px] h-[68px] -rotate-90 pointer-events-none">
                  <circle
                    cx="34"
                    cy="34"
                    r="32"
                    fill="transparent"
                    stroke="#6366f1"
                    strokeWidth="3"
                    strokeDasharray={`${(heroCharge / 100) * 201} 201`}
                    className="transition-all duration-75"
                  />
                </svg>
              </motion.div>
              <div className="mt-4 text-center w-full max-w-[150px]">
                <h5 className="text-xs font-bold text-indigo-200">防衛者ヒーロー</h5>
                
                {/* Hero HP Numerical and Bar */}
                <div className="mt-1.5 w-full bg-slate-900 rounded-full h-3 border border-slate-850 overflow-hidden relative">
                  <div
                    className="bg-gradient-to-r from-red-500 to-rose-600 h-full transition-all duration-150"
                    style={{ width: `${Math.max(0, (heroHp / heroStats.maxHp) * 100)}%` }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center text-[8px] font-bold text-white font-mono leading-none">
                    {heroHp} / {heroStats.maxHp}
                  </div>
                </div>

                {/* Hero stats icons */}
                <div className="flex justify-center gap-3 mt-2 text-[10px] text-slate-400">
                  <span className="flex items-center gap-0.5" title="アタックダメージ">
                    <Sword className="w-3 h-3 text-red-400" />
                    {heroStats.attack}
                  </span>
                  <span className="flex items-center gap-0.5" title="防御ブロック">
                    <Shield className="w-3 h-3 text-blue-400" />
                    {heroStats.defense}
                  </span>
                </div>
              </div>
            </div>

            {/* ENEMY SIDE */}
            {activeEnemy && (
              <div className="flex flex-col items-center">
                <motion.div
                  animate={isEnemyAttacking ? { x: [0, -45, 0] } : {}}
                  transition={{ duration: 0.2 }}
                  className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${activeEnemy.color} border-2 border-slate-600 flex items-center justify-center text-3xl shadow-lg relative`}
                >
                  {activeEnemy.icon}
                  {/* Attack charging speed loop */}
                  <svg className="absolute -inset-1.5 w-[68px] h-[68px] -rotate-90 pointer-events-none">
                    <circle
                      cx="34"
                      cy="34"
                      r="32"
                      fill="transparent"
                      stroke="#ef4444"
                      strokeWidth="3"
                      strokeDasharray={`${(enemyCharge / 100) * 201} 201`}
                      className="transition-all duration-75"
                    />
                  </svg>
                </motion.div>
                <div className="mt-4 text-center w-full max-w-[150px]">
                  <h5 className="text-xs font-bold text-rose-200 truncate">{activeEnemy.name}</h5>

                  {/* Enemy HP bar */}
                  <div className="mt-1.5 w-full bg-slate-900 rounded-full h-3 border border-slate-850 overflow-hidden relative">
                    <div
                      className="bg-gradient-to-r from-red-600 to-red-400 h-full transition-all duration-150"
                      style={{ width: `${Math.max(0, (currentEnemyHp / activeEnemy.maxHp) * 100)}%` }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center text-[8px] font-bold text-white font-mono leading-none">
                      {currentEnemyHp} / {activeEnemy.maxHp}
                    </div>
                  </div>

                  {/* Enemy attack value */}
                  <div className="flex justify-center gap-1.5 mt-2 text-[10px] text-slate-400">
                    <span className="flex items-center gap-0.5">
                      ⚔️ ATK: <strong className="text-rose-400">{activeEnemy.attack}</strong>
                    </span>
                    <span className="flex items-center gap-0.5">
                      ⚡ SPD: <strong className="text-amber-400">{(activeEnemy.speed).toFixed(1)}</strong>
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Slideout Live Battle Log Console */}
      <div className="bg-slate-950/90 border-t border-slate-800 p-4 h-36 overflow-y-auto">
        <h4 className="text-[11px] uppercase tracking-wider text-slate-500 font-extrabold mb-1.5 font-mono">
          Combat Log Server
        </h4>
        <div className="space-y-1 font-mono text-[11px] leading-relaxed">
          {logs.map((log, lIdx) => {
            let textColor = 'text-slate-400';
            if (log.includes('会心')) textColor = 'text-yellow-400 font-semibold';
            else if (log.includes('痛恨') || log.includes('敗北')) textColor = 'text-rose-400 font-semibold';
            else if (log.includes('クリア') || log.includes('討伐した')) textColor = 'text-emerald-400 font-semibold';
            else if (log.includes('回復') || log.includes('吸血')) textColor = 'text-teal-400';

            return (
              <div key={`log-${lIdx}`} className={`border-b border-slate-900/40 pb-0.5 ${textColor}`}>
                {log}
              </div>
            );
          })}
          {logs.length === 0 && (
            <div className="text-slate-600 italic">待機中...</div>
          )}
        </div>
      </div>
    </div>
  );
}
