
import React from 'react';
import { GameState, UpgradeOption, PlayerState, WeaponCore, WeaponElement, WeaponFunction, CharacterConfig } from '../types';
import { Play, RotateCcw, Zap, Shield, Skull, Clock, Cpu, Disc, Activity, Pause, User, Target, Heart } from 'lucide-react';
import { CHARACTERS } from '../constants';

interface MainMenuProps {
    onStart: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({ onStart }) => (
    <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-50 backdrop-blur-sm p-4">
        <div className="relative mb-6 group text-center">
            <h1 className="text-5xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-green-400 via-cyan-500 to-blue-600 tracking-widest glitch-text select-none">
                时空回响
            </h1>
            <div className="absolute -inset-1 bg-gradient-to-r from-green-500 to-blue-500 rounded-lg blur opacity-20 group-hover:opacity-40 transition duration-1000"></div>
        </div>
        <p className="text-gray-400 mb-12 font-mono text-sm md:text-xl tracking-[0.5em] text-center">
            TIME ECHO: PROTOCOL INITIALIZED
        </p>
        
        <button 
            onClick={onStart}
            className="group relative px-8 md:px-12 py-4 md:py-6 bg-green-900/20 border border-green-500/50 hover:bg-green-500/20 hover:border-green-400 text-green-400 font-mono text-xl md:text-2xl transition-all duration-200 flex items-center gap-4 overflow-hidden active:scale-95 rounded"
        >
            <Play size={32} className="group-hover:translate-x-1 transition-transform" />
            <span>进入系统</span>
            <div className="absolute inset-0 bg-green-500/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
        </button>
        
        <div className="mt-16 flex flex-col items-center text-xs md:text-sm text-gray-600 font-mono text-center opacity-70">
            <p className="mb-2">移动设备适配已优化</p>
            <div className="flex gap-4 md:gap-8 mb-4 flex-wrap justify-center">
                <span className="flex items-center gap-2 border border-gray-700 rounded px-2 py-1">🖥️ WASD 移动 / E 回响</span>
                <span className="flex items-center gap-2 border border-gray-700 rounded px-2 py-1">📱 左侧摇杆 / 右侧按钮</span>
            </div>
        </div>
    </div>
);

interface CharacterSelectProps {
    onSelect: (char: CharacterConfig) => void;
    onBack: () => void;
}

export const CharacterSelect: React.FC<CharacterSelectProps> = ({ onSelect, onBack }) => (
    <div className="absolute inset-0 bg-black/95 flex flex-col items-center justify-center z-50 p-4 overflow-y-auto">
        <h2 className="text-3xl md:text-5xl text-white font-bold mb-8 tracking-widest">选择机体</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl w-full px-4">
            {CHARACTERS.map((char) => (
                <button 
                    key={char.id}
                    onClick={() => onSelect(char)}
                    className="relative p-6 border border-gray-700 bg-gray-900/50 hover:bg-gray-800 hover:border-white/50 transition-all duration-300 group rounded-xl flex flex-col items-start text-left"
                >
                    <div className="absolute top-4 right-4 w-4 h-4 rounded-full" style={{ backgroundColor: char.color, boxShadow: `0 0 10px ${char.color}` }}></div>
                    <div className="mb-4 p-3 rounded-full bg-gray-800 border border-gray-600 group-hover:border-white/50">
                        <User size={32} style={{ color: char.color }} />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-2" style={{ color: char.color }}>{char.name}</h3>
                    <p className="text-gray-400 text-sm mb-6 h-12">{char.description}</p>
                    
                    <div className="w-full space-y-2 text-sm font-mono text-gray-500">
                        <div className="flex justify-between items-center border-b border-gray-800 pb-1">
                            <span className="flex items-center gap-2"><Heart size={14}/> HP</span>
                            <span className="text-white">{char.stats.hp}</span>
                        </div>
                        <div className="flex justify-between items-center border-b border-gray-800 pb-1">
                            <span className="flex items-center gap-2"><Zap size={14}/> SPEED</span>
                            <span className="text-white">{char.stats.speed}</span>
                        </div>
                        <div className="flex justify-between items-center border-b border-gray-800 pb-1">
                            <span className="flex items-center gap-2"><Target size={14}/> WEAPON</span>
                            <span className="text-white text-xs">{char.startingWeapon.core}</span>
                        </div>
                    </div>
                    
                    <div className="mt-6 w-full py-3 bg-white/5 text-center rounded text-sm font-bold text-white/50 group-hover:bg-white/10 group-hover:text-white transition-colors">
                        INITIATE
                    </div>
                </button>
            ))}
        </div>
        <button onClick={onBack} className="mt-8 text-gray-500 hover:text-white text-sm underline decoration-dotted">
            返回主菜单
        </button>
    </div>
);

interface LevelUpProps {
    options: UpgradeOption[];
    onSelect: (option: UpgradeOption) => void;
}

export const LevelUpScreen: React.FC<LevelUpProps> = ({ options, onSelect }) => (
    <div className="absolute inset-0 bg-black/95 flex flex-col items-center justify-center z-50 p-4">
        <h2 className="text-3xl md:text-5xl text-yellow-400 font-bold mb-8 tracking-widest flex items-center gap-4 animate-pulse">
            <Cpu size={32} className="md:w-12 md:h-12" /> 系统升级
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-8 max-w-6xl w-full px-4 md:px-12 overflow-y-auto max-h-[80vh]">
            {options.map((opt, idx) => (
                <button 
                    key={idx}
                    onClick={() => onSelect(opt)}
                    className={`
                        relative p-6 md:p-8 border-2 text-left transition-all duration-300 hover:scale-[1.02] active:scale-95 group h-full flex flex-col rounded-lg
                        ${opt.rarity === 'legendary' ? 'border-orange-500 bg-orange-900/20 hover:bg-orange-900/40' : 
                          opt.rarity === 'rare' ? 'border-cyan-500 bg-cyan-900/20 hover:bg-cyan-900/40' : 
                          'border-gray-600 bg-gray-800/40 hover:bg-gray-700/60'}
                    `}
                >
                    <div className="text-xs md:text-sm font-mono uppercase mb-4 opacity-70 flex justify-between items-center border-b border-white/10 pb-2">
                        <span>{opt.type === 'stat' ? '基础属性' : opt.type === 'weapon_upgrade' ? '武器改良' : '特殊技能'}</span>
                        <span className={`font-bold ${opt.rarity === 'legendary' ? 'text-orange-400' : opt.rarity === 'rare' ? 'text-cyan-400' : 'text-gray-400'}`}>
                            {opt.rarity === 'legendary' ? '传说' : opt.rarity === 'rare' ? '稀有' : '普通'}
                        </span>
                    </div>
                    <h3 className="text-xl md:text-2xl font-bold mb-4 text-white group-hover:text-green-300">{opt.title}</h3>
                    <p className="text-sm md:text-base text-gray-300 leading-relaxed flex-grow">{opt.description}</p>
                    <div className="mt-4 text-xs text-right opacity-0 group-hover:opacity-100 transition-opacity text-green-400">
                        [点击安装模块]
                    </div>
                </button>
            ))}
        </div>
    </div>
);

interface HUDProps {
    level: number;
    hp: number;
    maxHp: number;
    xp: number;
    nextXp: number;
    time: number; // in seconds
    weapon: { core: WeaponCore, element: WeaponElement, func: WeaponFunction };
    echoReady: boolean;
    echoCooldown: number;
    maxEchoCooldown: number;
}

export const HUD: React.FC<HUDProps> = ({ level, hp, maxHp, xp, nextXp, time, weapon, echoReady, echoCooldown, maxEchoCooldown }) => {
    const mins = Math.floor(time / 60).toString().padStart(2, '0');
    const secs = (time % 60).toString().padStart(2, '0');

    return (
        <div className="absolute inset-0 pointer-events-none p-2 md:p-6 flex flex-col justify-between overflow-hidden">
            {/* Top Bar */}
            <div className="flex justify-between items-start">
                <div className="flex flex-col gap-2 w-48 md:w-80 scale-90 origin-top-left md:scale-100">
                    {/* HP */}
                    <div className="flex items-center gap-2">
                         <span className="text-red-500 font-bold font-mono text-lg shadow-black drop-shadow-md">HP</span>
                         <div className="flex-1 bg-gray-900/80 h-6 border border-gray-600 relative skew-x-[-15deg] overflow-hidden shadow-lg">
                            <div 
                                className="h-full bg-gradient-to-r from-red-700 to-red-500 transition-all duration-300" 
                                style={{ width: `${Math.max(0, (hp/maxHp)*100)}%` }}
                            />
                            <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white drop-shadow skew-x-[15deg]">
                                {Math.ceil(Math.max(0, hp))} / {maxHp}
                            </span>
                        </div>
                    </div>

                    {/* XP */}
                    <div className="flex items-center gap-2">
                         <span className="text-yellow-400 font-bold font-mono text-lg shadow-black drop-shadow-md">XP</span>
                         <div className="flex-1 bg-gray-900/80 h-3 border border-gray-600 relative skew-x-[-15deg] overflow-hidden shadow-lg">
                            <div 
                                className="h-full bg-yellow-400 transition-all duration-300" 
                                style={{ width: `${Math.max(0, (xp/nextXp)*100)}%` }}
                            />
                        </div>
                    </div>
                    
                    <div className="text-yellow-400 font-mono font-bold text-xl drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">
                        LEVEL {level}
                    </div>
                </div>

                {/* Timer */}
                <div className="bg-black/60 px-4 py-1 md:px-6 md:py-2 rounded-b border-b-2 border-green-500/50 backdrop-blur scale-90 origin-top md:scale-100 shadow-lg">
                    <div className="text-3xl md:text-5xl font-mono font-bold text-white drop-shadow-[0_0_10px_rgba(0,255,0,0.5)] flex items-center gap-4">
                        <Clock size={24} className="md:w-8 md:h-8 text-green-400 animate-pulse" />
                        {mins}:{secs}
                    </div>
                </div>

                {/* Weapon Info - Simplified on Mobile */}
                <div className="hidden md:flex flex-col items-end gap-1 text-sm font-mono text-gray-300 bg-black/70 p-4 rounded-bl-2xl border-l-2 border-b-2 border-gray-700 backdrop-blur-md">
                    <div className="text-green-400 font-bold text-lg mb-1 whitespace-nowrap">{weapon.core}</div>
                    <div className="flex flex-col items-end gap-1">
                        <span className={`${weapon.element !== WeaponElement.NONE ? 'text-cyan-400' : 'text-gray-600'} whitespace-nowrap`}>
                            模块 A: {weapon.element}
                        </span>
                        <span className={`${weapon.func !== WeaponFunction.NONE ? 'text-purple-400' : 'text-gray-600'} whitespace-nowrap`}>
                            模块 B: {weapon.func}
                        </span>
                    </div>
                </div>
            </div>

            {/* Bottom Bar - Ability Indicator */}
            <div className="flex justify-center pb-4 md:pb-8 pointer-events-none opacity-50 md:opacity-100">
                <div className="relative">
                    <div className={`
                        relative z-10 border-4 p-4 rounded-full w-16 h-16 md:w-24 md:h-24 flex items-center justify-center transition-all duration-300
                        ${echoReady 
                            ? 'border-cyan-400 bg-cyan-900/40 shadow-[0_0_30px_rgba(34,211,238,0.6)] scale-110' 
                            : 'border-gray-700 bg-black/80 grayscale opacity-80'}
                    `}>
                        <Activity size={32} className={`md:w-12 md:h-12 ${echoReady ? "text-cyan-400 animate-pulse" : "text-gray-500"}`} />
                    </div>
                    
                    {!echoReady && (
                        <div className="absolute inset-0 z-20 flex items-center justify-center font-bold text-white text-lg">
                           {Math.ceil(echoCooldown / 60)}
                        </div>
                    )}

                    <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-sm font-mono text-cyan-400 font-bold tracking-widest whitespace-nowrap hidden md:block">
                        [E] 时空回响
                    </div>
                </div>
            </div>
        </div>
    );
};

interface GameOverProps {
    score: number;
    level: number;
    onRestart: () => void;
}

export const GameOver: React.FC<GameOverProps> = ({ score, level, onRestart }) => (
    <div className="absolute inset-0 bg-red-950/90 flex flex-col items-center justify-center z-50 backdrop-blur-md p-4">
        <Skull size={64} className="md:w-24 md:h-24 text-red-500 mb-6 animate-bounce" />
        <h2 className="text-5xl md:text-7xl font-black text-white mb-4 tracking-tighter text-center">同步断开</h2>
        <div className="bg-black/60 p-8 md:p-12 rounded-lg border border-red-500/30 mb-8 md:mb-12 text-center font-mono w-full max-w-md shadow-2xl">
            <div className="text-red-400 mb-2 text-sm tracking-widest uppercase">生存等级</div>
            <div className="text-4xl md:text-5xl text-white mb-6 md:mb-8 font-bold">{level}</div>
            <div className="text-red-400 mb-2 text-sm tracking-widest uppercase">综合评分</div>
            <div className="text-4xl md:text-5xl text-yellow-400 font-bold">{score}</div>
        </div>
        <button 
            onClick={onRestart}
            className="px-8 md:px-12 py-3 md:py-4 bg-white hover:bg-gray-200 text-black font-black text-lg md:text-xl tracking-widest transition-colors flex items-center gap-3 rounded active:scale-95"
        >
            <RotateCcw size={24} /> 重启系统
        </button>
    </div>
);
