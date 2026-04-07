'use client'

import { useEffect, useState } from 'react'

interface StartScreenProps {
  onStart: () => void
}

export function StartScreen({ onStart }: StartScreenProps) {
  const [loaded, setLoaded] = useState(false)
  const [glitch, setGlitch] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setLoaded(true), 300)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    const interval = setInterval(() => {
      setGlitch(true)
      setTimeout(() => setGlitch(false), 100)
    }, 4000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center"
      style={{ backgroundColor: '#0a0f1a' }}
    >
      {/* Scan line effect */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.03) 2px, rgba(0,0,0,0.03) 4px)',
          zIndex: 5,
        }}
      />

      {/* Main content */}
      <div
        className={`relative flex flex-col items-center gap-8 transition-all duration-700 ${loaded ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}`}
      >
        {/* Title */}
        <div className="relative">
          <h1
            className="font-mono text-6xl font-black tracking-[0.3em] md:text-8xl"
            style={{
              color: '#22c55e',
              textShadow: glitch
                ? '3px 0 #ef4444, -3px 0 #3b82f6'
                : '0 0 20px rgba(34, 197, 94, 0.5), 0 0 40px rgba(34, 197, 94, 0.2)',
              transform: glitch ? 'translateX(2px)' : 'translateX(0)',
              transition: 'all 0.05s',
            }}
          >
            WARZONE
          </h1>
          <div
            className="mt-2 text-center font-mono text-xs tracking-[0.5em] md:text-sm"
            style={{ color: '#4a6a9a' }}
          >
            UTILITY-BASED PUZZLE SHOOTER
          </div>
        </div>

        {/* Decorative line */}
        <div className="flex items-center gap-4">
          <div className="h-px w-20 md:w-32" style={{ backgroundColor: 'rgba(34, 197, 94, 0.3)' }} />
          <div className="h-2 w-2 rotate-45" style={{ backgroundColor: '#22c55e' }} />
          <div className="h-px w-20 md:w-32" style={{ backgroundColor: 'rgba(34, 197, 94, 0.3)' }} />
        </div>

        {/* Features */}
        <div className="flex flex-wrap justify-center gap-4">
          {[
            { label: 'ADAPTIVE AI', color: '#ef4444' },
            { label: 'PUZZLE SYSTEM', color: '#eab308' },
            { label: 'COMBAT ARENA', color: '#22c55e' },
            { label: 'Q-LEARNING', color: '#3b82f6' },
          ].map((feature) => (
            <div
              key={feature.label}
              className="rounded px-3 py-1 font-mono text-[10px] tracking-wider"
              style={{
                border: `1px solid ${feature.color}40`,
                color: feature.color,
                backgroundColor: `${feature.color}10`,
              }}
            >
              {feature.label}
            </div>
          ))}
        </div>

        {/* Zone preview */}
        <div className="flex gap-3">
          {[
            { zone: 'Z1', label: 'ENTRY', color: '#22c55e' },
            { zone: 'Z2', label: 'PUZZLE', color: '#eab308' },
            { zone: 'Z3', label: 'COMBAT', color: '#ef4444' },
            { zone: 'Z4', label: 'FINAL', color: '#3b82f6' },
          ].map((z) => (
            <div
              key={z.zone}
              className="flex flex-col items-center gap-1 rounded p-2"
              style={{
                backgroundColor: `${z.color}08`,
                border: `1px solid ${z.color}25`,
                minWidth: '64px',
              }}
            >
              <span className="font-mono text-xs font-bold" style={{ color: z.color }}>{z.zone}</span>
              <span className="font-mono text-[8px]" style={{ color: `${z.color}80` }}>{z.label}</span>
            </div>
          ))}
        </div>

        {/* Start button */}
        <button
          onClick={onStart}
          className="group relative mt-4 overflow-hidden rounded px-10 py-3 font-mono text-sm font-bold tracking-[0.3em] transition-all duration-300 hover:scale-105"
          style={{
            backgroundColor: '#22c55e',
            color: '#0a0f1a',
            boxShadow: '0 0 30px rgba(34, 197, 94, 0.3)',
          }}
        >
          <span className="relative z-10">START MISSION</span>
          <div
            className="absolute inset-0 -translate-x-full transition-transform duration-300 group-hover:translate-x-0"
            style={{ backgroundColor: 'rgba(255,255,255,0.1)' }}
          />
        </button>

        {/* AI info */}
        <div
          className="mt-4 max-w-md rounded p-4 text-center font-mono text-[10px] leading-relaxed"
          style={{
            backgroundColor: 'rgba(42, 58, 90, 0.15)',
            border: '1px solid rgba(42, 58, 90, 0.3)',
            color: '#4a6a9a',
          }}
        >
          {'AI ENGINE: Utility-Based Decision Making + Q-Learning Reinforcement. Enemy behavior adapts to your accuracy, reaction time, and puzzle solving performance in real-time.'}
        </div>

        {/* Credits */}
        <div className="font-mono text-[10px] tracking-wider" style={{ color: '#2a3650' }}>
          PROTOTYPE v1.0 - FINAL YEAR PROJECT
        </div>
      </div>
    </div>
  )
}
