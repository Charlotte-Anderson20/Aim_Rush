import { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, ArrowRight, Award, Check, Crosshair, MousePointer2, RotateCcw, Target, Timer, Trophy, Zap } from 'lucide-react';
import {
  TOTAL_TARGETS, DIFFICULTIES, calculateStats, formatTime,
  getRandomPosition, getTargetDiameter, readBestScore, saveBestScore, calculateElapsedMs
} from './gameLogic';

const STORAGE_KEY = 'aimrush-best-v1';

function App() {
  const [difficulty, setDifficulty] = useState('Normal');
  const [phase, setPhase] = useState('ready'); // ready | playing | finished
  const [target, setTarget] = useState(null);
  const [completed, setCompleted] = useState(0);
  const [misses, setMisses] = useState(0);
  const [hitTimes, setHitTimes] = useState([]);
  const [elapsed, setElapsed] = useState(0);
  const [best, setBest] = useState(() => readBestScore(window.localStorage));
  const [lastHit, setLastHit] = useState(null);
  const [newBest, setNewBest] = useState(false);

  const fieldRef = useRef(null);
  const startRef = useRef(0);
  const targetStartRef = useRef(0);
  const frameRef = useRef(null);
  const hitTimesRef = useRef([]);
  const missesRef = useRef(0);
  const completedRef = useRef(0);

  const spawnTarget = useCallback((nextCompleted = completedRef.current) => {
    const field = fieldRef.current;
    if (!field) return;
    const rect = field.getBoundingClientRect();
    const diameter = getTargetDiameter(difficulty, nextCompleted, TOTAL_TARGETS);
    const position = getRandomPosition(rect.width, rect.height, diameter);
    setTarget({ ...position, diameter, id: `${performance.now()}-${Math.random()}` });
    targetStartRef.current = performance.now();
  }, [difficulty]);

  const startGame = () => {
    hitTimesRef.current = [];
    missesRef.current = 0;
    completedRef.current = 0;
    setHitTimes([]);
    setMisses(0);
    setCompleted(0);
    setElapsed(0);
    setLastHit(null);
    setNewBest(false);
    startRef.current = performance.now();
    setPhase('playing');
  };

  useEffect(() => {
    if (phase !== 'playing') return;
    const tick = () => {
      setElapsed(calculateElapsedMs(startRef.current, performance.now()));
      frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameRef.current);
  }, [phase]);

  useEffect(() => {
    if (phase === 'playing' && !target) spawnTarget(completed);
  }, [phase, target, completed, spawnTarget]);

  const finishGame = (finalHits, finalMisses) => {
    const end = performance.now();
    const totalTime = calculateElapsedMs(startRef.current, end);
    setElapsed(totalTime);
    setTarget(null);
    setPhase('finished');
    const stats = calculateStats(finalHits, finalMisses, TOTAL_TARGETS, totalTime);
    const previous = readBestScore(window.localStorage);
    const saved = saveBestScore(window.localStorage, {
      elapsedMs: totalTime,
      accuracy: stats.accuracy,
      difficulty,
      completedAt: new Date().toISOString()
    });
    setBest(saved || previous);
    setNewBest(Boolean(saved && (!previous || totalTime < previous.elapsedMs)));
  };

  const hitTarget = (event) => {
    event.stopPropagation();
    if (phase !== 'playing' || !target) return;
    const now = performance.now();
    const acquisition = now - targetStartRef.current;
    const nextHits = [...hitTimesRef.current, acquisition];
    const nextCompleted = completedRef.current + 1;
    hitTimesRef.current = nextHits;
    completedRef.current = nextCompleted;
    setHitTimes(nextHits);
    setCompleted(nextCompleted);
    setLastHit(acquisition);
    if (nextCompleted >= TOTAL_TARGETS) {
      finishGame(nextHits, missesRef.current);
    } else {
      spawnTarget(nextCompleted);
    }
  };

  const handleMiss = (event) => {
    if (phase !== 'playing') return;
    // Ignore bubbled events from the target; its handler stops propagation.
    if (event.target.closest?.('.target')) return;
    missesRef.current += 1;
    setMisses(missesRef.current);
  };

  const currentStats = calculateStats(hitTimes, misses, TOTAL_TARGETS, elapsed);
  const progress = (completed / TOTAL_TARGETS) * 100;

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="AimRush home">
          <span className="brand-mark"><Crosshair size={21} strokeWidth={2.5} /></span>
          <span>Aim<span className="brand-accent">Rush</span></span>
        </a>
        <div className="topbar-right">
          <span className="live-dot" /> <span className="topbar-note">REFLEX TRAINING</span>
          <span className="version-pill">BETA 1.0</span>
        </div>
      </header>

      <main className="main-content">
        <section className="intro">
          <div className="eyebrow"><span className="eyebrow-line" /> CLICK ACCURACY & SPEED TEST</div>
          <h1>Find your <span>focus.</span><br />Beat your best.</h1>
          <p className="intro-copy">A little precision goes a long way. Hit 30 targets as quickly as you can, and see how sharp your aim really is.</p>
        </section>

        <section className="game-layout">
          <div className="game-column">
            <div className="game-toolbar">
              <div className="toolbar-label"><span className="toolbar-icon"><Activity size={15} /></span> TRAINING ARENA</div>
              <div className="round-count">{String(completed).padStart(2, '0')} <span>/ {TOTAL_TARGETS}</span></div>
            </div>

            <div className={`playfield ${phase === 'playing' ? 'is-playing' : ''}`} ref={fieldRef} onPointerDown={handleMiss}>
              <div className="field-grid" />
              {phase === 'ready' && (
                <div className="field-overlay">
                  <div className="ready-icon"><Target size={30} /></div>
                  <h2>Ready when you are</h2>
                  <p>Targets appear one at a time. Click or tap each one.</p>
                  <button className="primary-button" onClick={startGame}>Start challenge <ArrowRight size={17} /></button>
                  <span className="keyboard-hint"><MousePointer2 size={13} /> Mouse or touchscreen</span>
                </div>
              )}
              {phase === 'playing' && target && (
                <button
                  className="target"
                  style={{ left: target.x, top: target.y, width: target.diameter, height: target.diameter }}
                  onPointerDown={hitTarget}
                  aria-label="Hit target"
                >
                  <span className="target-core" />
                  <span className="target-ring" />
                </button>
              )}
              {phase === 'finished' && (
                <div className="field-overlay result-overlay">
                  <div className="ready-icon success-icon"><Trophy size={29} /></div>
                  <div className="eyebrow result-eyebrow">{newBest ? 'NEW PERSONAL BEST' : 'CHALLENGE COMPLETE'}</div>
                  <h2>{newBest ? 'That was your best.' : 'Nice work. Run it back?'}</h2>
                  <div className="result-time">{formatTime(elapsed)}</div>
                  <p>30 targets cleared in {difficulty.toLowerCase()} mode.</p>
                  <button className="primary-button" onClick={startGame}><RotateCcw size={16} /> Play again</button>
                </div>
              )}
              {phase === 'playing' && (
                <div className="field-status"><span className="status-pulse" /> LIVE SESSION</div>
              )}
            </div>

            <div className="progress-row">
              <div className="progress-track"><div className="progress-fill" style={{ width: `${progress}%` }} /></div>
              <span>{Math.round(progress)}% complete</span>
            </div>
          </div>

          <aside className="side-column">
            <div className="panel difficulty-panel">
              <div className="panel-heading"><span>DIFFICULTY</span><Zap size={15} /></div>
              <div className="difficulty-options">
                {Object.entries(DIFFICULTIES).map(([name, config]) => (
                  <button key={name} className={`difficulty-option ${difficulty === name ? 'selected' : ''}`} onClick={() => phase !== 'playing' && setDifficulty(name)} disabled={phase === 'playing'}>
                    <span className={`difficulty-dot ${name.toLowerCase()}`} />
                    <span className="difficulty-text"><strong>{name}</strong><small>{config.description}</small></span>
                    {difficulty === name && <Check size={16} className="selected-check" />}
                  </button>
                ))}
              </div>
              {phase === 'playing' && <p className="locked-note">Difficulty is locked during a run.</p>}
            </div>

            <div className="panel stats-panel">
              <div className="panel-heading"><span>SESSION STATS</span><Activity size={15} /></div>
              <div className="timer-stat">
                <div className="stat-icon timer-icon"><Timer size={17} /></div>
                <div><small>TOTAL TIME</small><strong>{formatTime(elapsed)}</strong></div>
                <span className="stat-live">{phase === 'playing' ? 'LIVE' : '—'}</span>
              </div>
              <div className="mini-stats">
                <div><small>AVG. HIT</small><strong>{hitTimes.length ? formatTime(currentStats.averageMs) : '—'}</strong></div>
                <div><small>LAST HIT</small><strong>{lastHit ? formatTime(lastHit) : '—'}</strong></div>
              </div>
              <div className="stats-divider" />
              <div className="mini-stats">
                <div><small>MISSED CLICKS</small><strong>{misses}</strong></div>
                <div><small>ACCURACY</small><strong>{currentStats.accuracy.toFixed(1)}%</strong></div>
              </div>
            </div>

            <div className="personal-best">
              <div className="best-icon"><Award size={19} /></div>
              <div className="best-copy"><small>PERSONAL BEST</small><strong>{best ? formatTime(best.elapsedMs) : 'Not set yet'}</strong><span>{best ? `${best.difficulty} · ${new Date(best.completedAt || best.savedAt).toLocaleDateString()}` : 'Complete a run to set a record'}</span></div>
              <Trophy size={19} className="best-trophy" />
            </div>
          </aside>
        </section>

        {phase === 'finished' && (
          <section className="details-panel">
            <div className="details-title"><div><span className="eyebrow">RUN BREAKDOWN</span><h2>Your results</h2></div><span className="completed-badge"><Check size={13} /> VERIFIED SESSION</span></div>
            <div className="result-grid">
              <Result label="Targets completed" value={`${completed} / ${TOTAL_TARGETS}`} />
              <Result label="Average acquisition" value={formatTime(currentStats.averageMs)} />
              <Result label="Fastest hit" value={formatTime(currentStats.fastestMs)} />
              <Result label="Slowest hit" value={formatTime(currentStats.slowestMs)} />
              <Result label="Missed clicks" value={misses} />
              <Result label="Accuracy" value={`${currentStats.accuracy.toFixed(1)}%`} />
            </div>
          </section>
        )}

        <section className="how-section">
          <div className="how-heading"><span className="eyebrow">HOW IT WORKS</span><h2>Three steps. One goal.</h2></div>
          <div className="steps">
            <Step number="01" icon={<MousePointer2 size={18} />} title="Start the clock" text="Press start and your first target appears in the arena." />
            <Step number="02" icon={<Target size={18} />} title="Trust your reflexes" text="Hit each target. Every acquisition is timed with a high-resolution clock." />
            <Step number="03" icon={<Trophy size={18} />} title="Beat your record" text="Review your stats and chase a faster, more accurate run." />
          </div>
        </section>
      </main>

      <footer className="footer"><span>© {new Date().getFullYear()} AIMRUSH</span><span className="footer-center">Built for focus. Designed for speed.</span><strong>Powered by Codyza</strong></footer>
    </div>
  );
}

function Result({ label, value }) {
  return <div className="result-cell"><small>{label}</small><strong>{value}</strong></div>;
}

function Step({ number, icon, title, text }) {
  return <div className="step-card"><div className="step-top"><span>{number}</span><div className="step-icon">{icon}</div></div><h3>{title}</h3><p>{text}</p></div>;
}

export default App;
