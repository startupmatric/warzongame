'use client'

import type { GameState } from '@/lib/game-types'

interface GameOverScreenProps {
  state: GameState
  onRestart: () => void
  victory: boolean
}

export function GameOverScreen({ state, onRestart, victory }: GameOverScreenProps) {
  const { metrics, difficulty, score, gameTime } = state
  const formatTime = (frames: number) => {
    const seconds = Math.floor(frames / 60)
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center"
      style={{ backgroundColor: 'rgba(10, 15, 26, 0.95)' }}
    >
      <div className="flex flex-col items-center gap-6">
        <h1
          className="font-mono text-5xl font-black tracking-[0.2em]"
          style={{
            color: victory ? '#22c55e' : '#ef4444',
            textShadow: `0 0 30px ${victory ? 'rgba(34, 197, 94, 0.5)' : 'rgba(239, 68, 68, 0.5)'}`,
          }}
        >
          {victory ? 'MISSION COMPLETE' : 'MISSION FAILED'}
        </h1>

        <div className="h-px w-64" style={{ backgroundColor: victory ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)' }} />

        {/* Stats grid */}
        <div
          className="grid grid-cols-2 gap-x-8 gap-y-3 rounded-lg p-6"
          style={{
            backgroundColor: 'rgba(20, 28, 46, 0.8)',
            border: '1px solid rgba(42, 58, 90, 0.4)',
          }}
        >
          <StatItem label="FINAL SCORE" value={score.toLocaleString()} color="#fbbf24" />
          <StatItem label="TIME" value={formatTime(gameTime)} color="#94a3b8" />
          <StatItem label="KILLS" value={String(metrics.killCount)} color="#ef4444" />
          <StatItem label="ACCURACY" value={`${Math.round(metrics.accuracy * 100)}%`} color="#22c55e" />
          <StatItem label="PUZZLES SOLVED" value={String(metrics.puzzlesSolved)} color="#eab308" />
          <StatItem label="DAMAGE TAKEN" value={String(Math.round(metrics.damageTaken))} color="#ef4444" />
          <StatItem label="AI DIFFICULTY" value={`${Math.round(difficulty.level)}/100`} color="#3b82f6" />
          <StatItem label="PERF SCORE" value={String(metrics.performanceScore)} color="#22c55e" />
        </div>

        {/* AI Analysis */}
        <div
          className="rounded p-4 text-center font-mono text-xs"
          style={{
            backgroundColor: 'rgba(42, 58, 90, 0.15)',
            border: '1px solid rgba(42, 58, 90, 0.3)',
            color: '#4a6a9a',
            maxWidth: '400px',
          }}
        >
          {`AI ANALYSIS: Difficulty adapted from 30 to ${Math.round(difficulty.level)} based on your performance. `}
          {metrics.accuracy > 0.5
            ? 'High accuracy detected - enemies were made more aggressive.'
            : 'Lower accuracy detected - AI reduced enemy aggression for balance.'}
        </div>

        <button
          onClick={onRestart}
          className="mt-2 rounded px-8 py-3 font-mono text-sm font-bold tracking-[0.2em] transition-all hover:scale-105"
          style={{
            backgroundColor: victory ? '#22c55e' : '#ef4444',
            color: '#0a0f1a',
            boxShadow: `0 0 20px ${victory ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
          }}
        >
          {victory ? 'PLAY AGAIN' : 'RETRY MISSION'}
        </button>
      </div>
    </div>
  )
}

function StatItem({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="font-mono text-[9px] tracking-wider" style={{ color: '#4a6a9a' }}>{label}</span>
      <span className="font-mono text-lg font-bold" style={{ color }}>{value}</span>
    </div>
  )
}
