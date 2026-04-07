'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { GameState, GridPuzzle, MemoryPuzzle, DecryptPuzzle } from '@/lib/game-types'

interface PuzzleOverlayProps {
  state: GameState
  onSolved: () => void
  onFailed: () => void
}

export function PuzzleOverlay({ state, onSolved, onFailed }: PuzzleOverlayProps) {
  const puzzle = state.activePuzzle
  if (!puzzle) return null

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center" style={{ backgroundColor: 'rgba(10, 15, 26, 0.92)' }}>
      <div
        className="relative flex w-full max-w-lg flex-col items-center gap-6 rounded-lg p-8"
        style={{
          backgroundColor: 'rgba(20, 28, 46, 0.95)',
          border: '1px solid rgba(234, 179, 8, 0.3)',
          boxShadow: '0 0 40px rgba(234, 179, 8, 0.1)',
        }}
      >
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded px-3 py-1 font-mono text-xs font-bold tracking-widest" style={{ backgroundColor: '#eab308', color: '#0a0f1a' }}>
          PUZZLE CHAMBER
        </div>

        {puzzle.type === 'grid' && <GridPuzzleUI puzzle={puzzle} onSolved={onSolved} onFailed={onFailed} />}
        {puzzle.type === 'memory' && <MemoryPuzzleUI puzzle={puzzle} onSolved={onSolved} onFailed={onFailed} />}
        {puzzle.type === 'decrypt' && <DecryptPuzzleUI puzzle={puzzle} onSolved={onSolved} onFailed={onFailed} />}
      </div>
    </div>
  )
}

// ============================================
// GRID PUZZLE
// ============================================
function GridPuzzleUI({ puzzle, onSolved, onFailed }: { puzzle: GridPuzzle; onSolved: () => void; onFailed: () => void }) {
  const [playerPattern, setPlayerPattern] = useState<boolean[][]>(() =>
    Array.from({ length: puzzle.size }, () => new Array(puzzle.size).fill(false))
  )
  const [revealed, setRevealed] = useState(true)
  const [timeLeft, setTimeLeft] = useState(puzzle.timeLimit)
  const timerRef = useRef<ReturnType<typeof setInterval>>()

  useEffect(() => {
    // Show pattern for 3 seconds then hide
    const revealTimer = setTimeout(() => {
      setRevealed(false)
      // Start countdown
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current)
            setTimeout(() => onFailed(), 0)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    }, 3000)

    return () => {
      clearTimeout(revealTimer)
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [onFailed, puzzle.timeLimit])

  const toggleCell = (r: number, c: number) => {
    if (revealed) return
    const next = playerPattern.map(row => [...row])
    next[r][c] = !next[r][c]
    setPlayerPattern(next)
  }

  const checkSolution = useCallback(() => {
    let correct = true
    for (let r = 0; r < puzzle.size; r++) {
      for (let c = 0; c < puzzle.size; c++) {
        if (playerPattern[r][c] !== puzzle.pattern[r][c]) {
          correct = false
          break
        }
      }
    }
    if (correct) {
      if (timerRef.current) clearInterval(timerRef.current)
      onSolved()
    }
  }, [playerPattern, puzzle.pattern, puzzle.size, onSolved])

  return (
    <div className="flex flex-col items-center gap-4">
      <h3 className="font-mono text-sm font-bold tracking-wider" style={{ color: '#eab308' }}>
        LOGIC GRID PUZZLE
      </h3>
      <p className="font-mono text-xs" style={{ color: '#6a7a9a' }}>
        {revealed ? 'Memorize the pattern...' : 'Recreate the pattern you saw'}
      </p>

      {/* Timer */}
      <div className="flex items-center gap-2">
        <div className="h-2 w-32 overflow-hidden rounded-full" style={{ backgroundColor: 'rgba(42, 58, 90, 0.3)' }}>
          <div
            className="h-full rounded-full transition-all duration-1000"
            style={{
              width: `${(timeLeft / puzzle.timeLimit) * 100}%`,
              backgroundColor: timeLeft > 10 ? '#eab308' : '#ef4444',
            }}
          />
        </div>
        <span className="font-mono text-xs font-bold" style={{ color: timeLeft > 10 ? '#eab308' : '#ef4444' }}>
          {timeLeft}s
        </span>
      </div>

      {/* Grid */}
      <div className="flex flex-col gap-1" style={{ pointerEvents: revealed ? 'none' : 'auto' }}>
        {Array.from({ length: puzzle.size }, (_, r) => (
          <div key={r} className="flex gap-1">
            {Array.from({ length: puzzle.size }, (_, c) => {
              const isActive = revealed ? puzzle.pattern[r][c] : playerPattern[r][c]
              return (
                <button
                  key={c}
                  onClick={() => toggleCell(r, c)}
                  className="flex items-center justify-center rounded transition-all duration-150"
                  style={{
                    width: puzzle.size <= 3 ? 60 : 44,
                    height: puzzle.size <= 3 ? 60 : 44,
                    backgroundColor: isActive ? '#eab308' : 'rgba(42, 58, 90, 0.3)',
                    border: `1px solid ${isActive ? '#eab308' : 'rgba(42, 58, 90, 0.5)'}`,
                    cursor: revealed ? 'default' : 'pointer',
                  }}
                />
              )
            })}
          </div>
        ))}
      </div>

      {!revealed && (
        <button
          onClick={checkSolution}
          className="pointer-events-auto rounded px-6 py-2 font-mono text-sm font-bold tracking-wider transition-all hover:scale-105"
          style={{
            backgroundColor: '#eab308',
            color: '#0a0f1a',
          }}
        >
          SUBMIT
        </button>
      )}
    </div>
  )
}

// ============================================
// MEMORY PUZZLE
// ============================================
function MemoryPuzzleUI({ puzzle, onSolved, onFailed }: { puzzle: MemoryPuzzle; onSolved: () => void; onFailed: () => void }) {
  const [showIndex, setShowIndex] = useState(0)
  const [showing, setShowing] = useState(true)
  const [playerSeq, setPlayerSeq] = useState<number[]>([])
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null)
  const [timeLeft, setTimeLeft] = useState(puzzle.timeLimit)
  const timerRef = useRef<ReturnType<typeof setInterval>>()

  const colors = ['#ef4444', '#22c55e', '#3b82f6', '#eab308']
  const labels = ['RED', 'GREEN', 'BLUE', 'YELLOW']

  useEffect(() => {
    if (!showing) return

    const interval = setInterval(() => {
      setShowIndex(prev => {
        if (prev >= puzzle.sequence.length - 1) {
          clearInterval(interval)
          setTimeout(() => {
            setShowing(false)
            // Start timer
            timerRef.current = setInterval(() => {
              setTimeLeft(prev => {
                if (prev <= 1) {
                  clearInterval(timerRef.current)
                  setTimeout(() => onFailed(), 0)
                  return 0
                }
                return prev - 1
              })
            }, 1000)
          }, 600)
          return prev
        }
        return prev + 1
      })
    }, 800)

    return () => clearInterval(interval)
  }, [showing, puzzle.sequence.length, onFailed])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  const handlePress = (idx: number) => {
    if (showing) return
    const nextSeq = [...playerSeq, idx]
    setPlayerSeq(nextSeq)

    const step = nextSeq.length - 1
    if (puzzle.sequence[step] !== idx) {
      setFeedback('wrong')
      if (timerRef.current) clearInterval(timerRef.current)
      setTimeout(() => onFailed(), 500)
      return
    }

    setFeedback('correct')
    setTimeout(() => setFeedback(null), 200)

    if (nextSeq.length === puzzle.sequence.length) {
      if (timerRef.current) clearInterval(timerRef.current)
      setTimeout(() => onSolved(), 300)
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <h3 className="font-mono text-sm font-bold tracking-wider" style={{ color: '#eab308' }}>
        MEMORY SEQUENCE
      </h3>
      <p className="font-mono text-xs" style={{ color: '#6a7a9a' }}>
        {showing ? `Watch the sequence... (${showIndex + 1}/${puzzle.sequence.length})` : `Repeat the sequence (${playerSeq.length}/${puzzle.sequence.length})`}
      </p>

      {/* Timer */}
      {!showing && (
        <div className="flex items-center gap-2">
          <div className="h-2 w-32 overflow-hidden rounded-full" style={{ backgroundColor: 'rgba(42, 58, 90, 0.3)' }}>
            <div
              className="h-full rounded-full transition-all duration-1000"
              style={{
                width: `${(timeLeft / puzzle.timeLimit) * 100}%`,
                backgroundColor: timeLeft > 10 ? '#eab308' : '#ef4444',
              }}
            />
          </div>
          <span className="font-mono text-xs font-bold" style={{ color: timeLeft > 10 ? '#eab308' : '#ef4444' }}>
            {timeLeft}s
          </span>
        </div>
      )}

      {/* Buttons */}
      <div className="pointer-events-auto grid grid-cols-2 gap-3">
        {colors.map((color, i) => {
          const isHighlighted = showing && puzzle.sequence[showIndex] === i
          return (
            <button
              key={i}
              onClick={() => handlePress(i)}
              className="flex h-20 w-20 flex-col items-center justify-center rounded-lg font-mono text-xs font-bold transition-all"
              style={{
                backgroundColor: isHighlighted ? color : `${color}30`,
                border: `2px solid ${color}`,
                color: isHighlighted ? '#0a0f1a' : color,
                transform: isHighlighted ? 'scale(1.1)' : 'scale(1)',
                cursor: showing ? 'default' : 'pointer',
              }}
            >
              {labels[i]}
            </button>
          )
        })}
      </div>

      {feedback === 'wrong' && (
        <span className="font-mono text-xs font-bold" style={{ color: '#ef4444' }}>WRONG SEQUENCE!</span>
      )}
    </div>
  )
}

// ============================================
// DECRYPT PUZZLE
// ============================================
function DecryptPuzzleUI({ puzzle, onSolved, onFailed }: { puzzle: DecryptPuzzle; onSolved: () => void; onFailed: () => void }) {
  const [input, setInput] = useState('')
  const [timeLeft, setTimeLeft] = useState(puzzle.timeLimit)
  const [error, setError] = useState(false)
  const timerRef = useRef<ReturnType<typeof setInterval>>()

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current)
          setTimeout(() => onFailed(), 0)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [onFailed])

  const handleSubmit = () => {
    if (input.toUpperCase() === puzzle.answer) {
      if (timerRef.current) clearInterval(timerRef.current)
      onSolved()
    } else {
      setError(true)
      setTimeout(() => setError(false), 500)
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <h3 className="font-mono text-sm font-bold tracking-wider" style={{ color: '#eab308' }}>
        CODE DECRYPTION
      </h3>
      <p className="font-mono text-xs" style={{ color: '#6a7a9a' }}>
        Decode the encrypted message
      </p>

      {/* Timer */}
      <div className="flex items-center gap-2">
        <div className="h-2 w-32 overflow-hidden rounded-full" style={{ backgroundColor: 'rgba(42, 58, 90, 0.3)' }}>
          <div
            className="h-full rounded-full transition-all duration-1000"
            style={{
              width: `${(timeLeft / puzzle.timeLimit) * 100}%`,
              backgroundColor: timeLeft > 10 ? '#eab308' : '#ef4444',
            }}
          />
        </div>
        <span className="font-mono text-xs font-bold" style={{ color: timeLeft > 10 ? '#eab308' : '#ef4444' }}>
          {timeLeft}s
        </span>
      </div>

      {/* Cipher display */}
      <div className="flex gap-2">
        {puzzle.cipher.split('').map((char, i) => (
          <div
            key={i}
            className="flex h-12 w-12 items-center justify-center rounded font-mono text-lg font-bold"
            style={{
              backgroundColor: 'rgba(234, 179, 8, 0.15)',
              border: '1px solid rgba(234, 179, 8, 0.4)',
              color: '#eab308',
            }}
          >
            {char}
          </div>
        ))}
      </div>

      {/* Hint */}
      <div className="rounded px-3 py-1.5 font-mono text-xs" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.3)', color: '#3b82f6' }}>
        HINT: {puzzle.hint}
      </div>

      {/* Input */}
      <div className="pointer-events-auto flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value.toUpperCase())}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          maxLength={puzzle.answer.length}
          className="rounded px-4 py-2 font-mono text-sm uppercase tracking-widest outline-none"
          style={{
            backgroundColor: 'rgba(42, 58, 90, 0.3)',
            border: `1px solid ${error ? '#ef4444' : 'rgba(234, 179, 8, 0.4)'}`,
            color: '#eab308',
            width: puzzle.answer.length * 28 + 32,
          }}
          placeholder="ANSWER..."
          autoFocus
        />
        <button
          onClick={handleSubmit}
          className="rounded px-4 py-2 font-mono text-sm font-bold tracking-wider transition-all hover:scale-105"
          style={{
            backgroundColor: '#eab308',
            color: '#0a0f1a',
          }}
        >
          DECODE
        </button>
      </div>

      {error && (
        <span className="font-mono text-xs font-bold" style={{ color: '#ef4444' }}>INCORRECT - TRY AGAIN</span>
      )}
    </div>
  )
}
