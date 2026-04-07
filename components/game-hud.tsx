'use client'

import type { GameState } from '@/lib/game-types'

interface GameHUDProps {
  state: GameState
}

export function GameHUD({ state }: GameHUDProps) {
  const { player, metrics, difficulty, score, currentZone, gameTime } = state
  const healthPercent = (player.health / player.maxHealth) * 100
  const ammoPercent = (player.ammo / player.maxAmmo) * 100

  const formatTime = (frames: number) => {
    const seconds = Math.floor(frames / 60)
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const zoneLabels: Record<string, { label: string; color: string }> = {
    tutorial: { label: 'ZONE 1 - ENTRY', color: '#22c55e' },
    puzzle: { label: 'ZONE 2 - PUZZLE', color: '#eab308' },
    combat: { label: 'ZONE 3 - COMBAT', color: '#ef4444' },
    final: { label: 'ZONE 4 - FINAL', color: '#3b82f6' },
  }

  const zone = zoneLabels[currentZone] || { label: 'UNKNOWN', color: '#888' }

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {/* Top left: Health and Ammo */}
      <div className="absolute left-4 top-4 flex flex-col gap-2">
        {/* Health bar */}
        <div className="flex items-center gap-2">
          <div className="flex h-5 w-5 items-center justify-center">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={healthPercent > 25 ? '#22c55e' : '#ef4444'} strokeWidth="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </div>
          <div className="h-3 w-40 overflow-hidden rounded-sm" style={{ backgroundColor: 'rgba(10, 15, 26, 0.8)', border: '1px solid rgba(34, 197, 94, 0.3)' }}>
            <div
              className="h-full transition-all duration-150"
              style={{
                width: `${healthPercent}%`,
                backgroundColor: healthPercent > 50 ? '#22c55e' : healthPercent > 25 ? '#eab308' : '#ef4444',
              }}
            />
          </div>
          <span className="font-mono text-xs" style={{ color: healthPercent > 50 ? '#22c55e' : healthPercent > 25 ? '#eab308' : '#ef4444' }}>
            {Math.round(player.health)}
          </span>
        </div>

        {/* Ammo bar */}
        <div className="flex items-center gap-2">
          <div className="flex h-5 w-5 items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2">
              <rect x="3" y="8" width="18" height="8" rx="1" />
              <line x1="7" y1="8" x2="7" y2="16" />
              <line x1="11" y1="8" x2="11" y2="16" />
              <line x1="15" y1="8" x2="15" y2="16" />
            </svg>
          </div>
          <div className="h-3 w-40 overflow-hidden rounded-sm" style={{ backgroundColor: 'rgba(10, 15, 26, 0.8)', border: '1px solid rgba(59, 130, 246, 0.3)' }}>
            <div
              className="h-full transition-all duration-150"
              style={{
                width: `${ammoPercent}%`,
                backgroundColor: '#3b82f6',
              }}
            />
          </div>
          <span className="font-mono text-xs" style={{ color: '#3b82f6' }}>
            {player.ammo}/{player.maxAmmo}
          </span>
        </div>
      </div>

      {/* Top center: Zone indicator */}
      <div className="absolute left-1/2 top-4 -translate-x-1/2">
        <div
          className="rounded px-4 py-1.5 font-mono text-xs font-bold tracking-widest"
          style={{
            backgroundColor: 'rgba(10, 15, 26, 0.85)',
            border: `1px solid ${zone.color}40`,
            color: zone.color,
            boxShadow: `0 0 15px ${zone.color}15`,
          }}
        >
          {zone.label}
        </div>
      </div>

      {/* Bottom left: Score and Time */}
      <div className="absolute bottom-4 left-4 flex flex-col gap-1">
        <div className="font-mono text-xs tracking-wider" style={{ color: '#6a7a9a' }}>
          SCORE <span style={{ color: '#fbbf24' }}>{score.toLocaleString()}</span>
        </div>
        <div className="font-mono text-xs tracking-wider" style={{ color: '#6a7a9a' }}>
          TIME <span style={{ color: '#94a3b8' }}>{formatTime(gameTime)}</span>
        </div>
      </div>

      {/* Bottom right: AI Metrics Panel */}
      <div
        className="absolute bottom-4 right-4 flex flex-col gap-1.5 rounded p-3"
        style={{
          backgroundColor: 'rgba(10, 15, 26, 0.9)',
          border: '1px solid rgba(42, 58, 90, 0.5)',
          minWidth: '200px',
        }}
      >
        <div className="mb-1 font-mono text-[10px] font-bold tracking-widest" style={{ color: '#4a6a9a' }}>
          AI ANALYSIS
        </div>

        <MetricRow label="DIFFICULTY" value={`${Math.round(difficulty.level)}/100`} color="#ef4444" barPercent={difficulty.level} />
        <MetricRow label="ACCURACY" value={`${Math.round(metrics.accuracy * 100)}%`} color="#22c55e" barPercent={metrics.accuracy * 100} />
        <MetricRow label="KILLS" value={String(metrics.killCount)} color="#fbbf24" />
        <MetricRow label="PERF SCORE" value={String(metrics.performanceScore)} color="#3b82f6" barPercent={metrics.performanceScore} />

        <div className="mt-1 border-t pt-1" style={{ borderColor: 'rgba(42, 58, 90, 0.5)' }}>
          <div className="flex items-center gap-1">
            <div className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: '#22c55e', boxShadow: '0 0 4px #22c55e' }} />
            <span className="font-mono text-[9px]" style={{ color: '#4a6a9a' }}>
              AI ADAPTING - {difficulty.enemyAggression > 0.5 ? 'AGGRESSIVE' : 'CAUTIOUS'}
            </span>
          </div>
        </div>
      </div>

      {/* Controls hint */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
        <div className="flex gap-3 font-mono text-[10px]" style={{ color: '#3a4a6a' }}>
          <span>WASD Move</span>
          <span>|</span>
          <span>Mouse Aim</span>
          <span>|</span>
          <span>Click Shoot</span>
          <span>|</span>
          <span>R Reload</span>
        </div>
      </div>
    </div>
  )
}

function MetricRow({ label, value, color, barPercent }: { label: string; value: string; color: string; barPercent?: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-20 font-mono text-[9px] tracking-wider" style={{ color: '#4a6a9a' }}>{label}</span>
      {barPercent !== undefined && (
        <div className="h-1.5 w-16 overflow-hidden rounded-sm" style={{ backgroundColor: 'rgba(42, 58, 90, 0.3)' }}>
          <div className="h-full rounded-sm transition-all duration-300" style={{ width: `${Math.min(100, barPercent)}%`, backgroundColor: color }} />
        </div>
      )}
      <span className="font-mono text-[10px] font-bold" style={{ color }}>{value}</span>
    </div>
  )
}
