import { useEffect, useRef, useState } from 'react'
import Icon from './Icons'

const fmt = (s) => {
  if (!Number.isFinite(s)) return '0:00'
  const m = Math.floor(s / 60)
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}
const SPEEDS = [1, 1.25, 1.5, 2]

export default function AudioPlayer({ src, title }) {
  const ref = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [dur, setDur] = useState(0)
  const [speed, setSpeed] = useState(1)

  useEffect(() => { if (ref.current) ref.current.playbackRate = speed }, [speed])
  const toggle = () => { const a = ref.current; if (!a) return; a.paused ? a.play() : a.pause() }
  const skip = (d) => { const a = ref.current; if (a) a.currentTime = Math.max(0, Math.min(a.duration || 0, a.currentTime + d)) }
  const pct = dur ? (time / dur) * 100 : 0

  return (
    <div className="player">
      <audio ref={ref} src={src} preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setDur(e.currentTarget.duration)} />
      <div className="row gap-12">
        <button className="player-play" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}><Icon name={playing ? 'pause' : 'play'} size={20} filled /></button>
        <div className="grow stack gap-8">
          {title && <span className="small player-title">{title}</span>}
          <input className="player-seek" type="range" min="0" max={dur || 0} step="0.1" value={time} aria-label="Seek" onChange={(e) => { if (ref.current) ref.current.currentTime = Number(e.target.value) }} style={{ '--p': `${pct}%` }} />
          <div className="row between small muted"><span>{fmt(time)}</span><span>{fmt(dur)}</span></div>
        </div>
      </div>
      <div className="row gap-8 player-tools">
        <button className="btn sm" onClick={() => skip(-15)} aria-label="Back 15 seconds">−15s</button>
        <button className="btn sm" onClick={() => skip(30)} aria-label="Forward 30 seconds">+30s</button>
        <button className="btn sm" onClick={() => setSpeed((s) => SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length])} aria-label={`Playback speed ${speed}x`}>{speed}x</button>
      </div>
    </div>
  )
}
