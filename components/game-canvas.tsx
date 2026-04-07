'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { GameState } from '@/lib/game-types'
import { createInitialState, updateGame, generatePuzzle } from '@/lib/game-engine'
import { renderGame } from '@/lib/game-renderer'
import { GameHUD } from './game-hud'
import { PuzzleOverlay } from './puzzle-overlay'
import { StartScreen } from './start-screen'
import { GameOverScreen } from './game-over-screen'

export function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stateRef = useRef<GameState>(createInitialState())
  const animFrameRef = useRef<number>(0)
  const [phase, setPhase] = useState<GameState['phase']>('menu')
  const [, forceRender] = useState(0)

  // Keep a reactive snapshot for UI components
  const getState = useCallback(() => stateRef.current, [])

  // ============================================
  // INPUT HANDLING
  // ============================================
  useEffect(() => {
    const state = stateRef.current

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase()
      state.keys.add(key)

      // Reload
      if (key === 'r' && state.phase === 'playing') {
        state.player.ammo = state.player.maxAmmo
      }

      // Prevent scrolling
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        e.preventDefault()
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      state.keys.delete(e.key.toLowerCase())
    }

    const handleMouseMove = (e: MouseEvent) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      state.mouse.x = e.clientX - rect.left
      state.mouse.y = e.clientY - rect.top
    }

    const handleMouseDown = (e: MouseEvent) => {
      if (e.button === 0) {
        state.mouseDown = true
      }
    }

    const handleMouseUp = (e: MouseEvent) => {
      if (e.button === 0) {
        state.mouseDown = false
      }
    }

    const handleContextMenu = (e: Event) => {
      e.preventDefault()
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mousedown', handleMouseDown)
    window.addEventListener('mouseup', handleMouseUp)
    window.addEventListener('contextmenu', handleContextMenu)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mousedown', handleMouseDown)
      window.removeEventListener('mouseup', handleMouseUp)
      window.removeEventListener('contextmenu', handleContextMenu)
    }
  }, [])

  // ============================================
  // CANVAS RESIZE
  // ============================================
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }

    resize()
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])

  // ============================================
  // GAME LOOP
  // ============================================
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let lastPhase = stateRef.current.phase

    const loop = () => {
      const state = stateRef.current
      const w = canvas.width
      const h = canvas.height

      // Update game state
      updateGame(state, w, h)

      // Render
      renderGame(ctx, state, w, h)

      // Sync phase to React
      if (state.phase !== lastPhase) {
        lastPhase = state.phase
        setPhase(state.phase)
      }

      // Force HUD re-render periodically
      if (state.gameTime % 10 === 0 && state.phase === 'playing') {
        forceRender(prev => prev + 1)
      }

      animFrameRef.current = requestAnimationFrame(loop)
    }

    animFrameRef.current = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(animFrameRef.current)
    }
  }, [])

  // ============================================
  // GAME ACTIONS
  // ============================================
  const startGame = useCallback(() => {
    const state = stateRef.current
    state.phase = 'playing'
    setPhase('playing')
  }, [])

  const restartGame = useCallback(() => {
    stateRef.current = createInitialState()
    stateRef.current.phase = 'playing'
    setPhase('playing')
  }, [])

  const handlePuzzleSolved = useCallback(() => {
    const state = stateRef.current
    state.metrics.puzzlesSolved++
    state.score += 300
    state.activePuzzle = null
    state.phase = 'playing'
    setPhase('playing')

    // Mark zone as cleared (puzzle zones)
    const currentZone = state.zones.find(z => z.id === state.currentZone)
    if (currentZone && currentZone.puzzleRequired) {
      currentZone.cleared = true
    }

    // Check full victory
    if (state.zones.every(z => z.cleared)) {
      state.phase = 'victory'
      setPhase('victory')
    }
  }, [])

  const handlePuzzleFailed = useCallback(() => {
    const state = stateRef.current
    state.metrics.retryAttempts++
    // Generate a new puzzle
    state.activePuzzle = generatePuzzle(state.difficulty)
    // Defer state updates to avoid updating parent during child render
    setTimeout(() => {
      setPhase('playing')
      setTimeout(() => setPhase('puzzle'), 50)
    }, 0)
  }, [])

  const currentState = getState()

  return (
    <div className="relative h-screen w-screen overflow-hidden" style={{ cursor: phase === 'playing' ? 'none' : 'default' }}>
      <canvas ref={canvasRef} className="absolute inset-0" />

      {phase === 'menu' && <StartScreen onStart={startGame} />}

      {phase === 'playing' && <GameHUD state={currentState} />}

      {phase === 'puzzle' && currentState.activePuzzle && (
        <PuzzleOverlay state={currentState} onSolved={handlePuzzleSolved} onFailed={handlePuzzleFailed} />
      )}

      {phase === 'gameover' && (
        <GameOverScreen state={currentState} onRestart={restartGame} victory={false} />
      )}

      {phase === 'victory' && (
        <GameOverScreen state={currentState} onRestart={restartGame} victory={true} />
      )}
    </div>
  )
}
