// src/components/DiningPhilosophersUI.jsx
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createForks, createPhilosopherState, runDiningPhilosophers } from '../problems/DiningPhilosophers';
import ProblemExplainer from './ProblemExplainer';
import SlidingCommentary from './SlidingCommentary';

const MAX_LOGS = 200;

const STATE_COLORS = {
  THINKING: '#3b82f6',
  HUNGRY: '#f59e0b',
  HAS_ONE_FORK: '#f97316',
  EATING: '#22c55e',
  DONE: '#94a3b8',
  IDLE: '#2d2d4e',
};

const STATE_LABELS = {
  THINKING: 'Thinking',
  HUNGRY: 'Hungry',
  HAS_ONE_FORK: 'Has Fork',
  EATING: 'Eating',
  DONE: 'Done',
  IDLE: 'Idle',
};

function LogEntry({ log }) {
  return (
    <div className={`log-entry log-${log.type}`}>
      <span className="log-time">{new Date(log.time).toISOString().substr(11, 8)}</span>
      <span className="log-thread">{log.thread}</span>
      <span className={`log-action action-${log.type}`}>{log.action}</span>
      <span className="log-detail">{log.detail}</span>
    </div>
  );
}

// Circular table SVG visualization
function TableSVG({ philStates, eatCounts, forkHolders }) {
  const cx = 200, cy = 200, r = 130, pr = 28, fr = 14;

  const philPositions = [0, 1, 2, 3, 4].map((i) => {
    const angle = (i * 72 - 90) * (Math.PI / 180);
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  });

  const forkPositions = [0, 1, 2, 3, 4].map((i) => {
    const angle = ((i * 72 + 36) - 90) * (Math.PI / 180);
    return { x: cx + (r - 30) * Math.cos(angle), y: cy + (r - 30) * Math.sin(angle) };
  });

  return (
    <svg viewBox="0 0 400 400" className="table-svg">
      {/* Table */}
      <circle cx={cx} cy={cy} r={90} fill="#2d1a0e" stroke="#78350f" strokeWidth="3" />
      <circle cx={cx} cy={cy} r={35} fill="#1a1a2e" stroke="#2d2d4e" strokeWidth="1" />
      <text x={cx} y={cy + 5} textAnchor="middle" fill="#94a3b8" fontSize="10">TABLE</text>

      {/* Forks */}
      {forkPositions.map((fp, i) => {
        const holder = forkHolders[i];
        const color = holder !== null ? STATE_COLORS[philStates[holder] || 'IDLE'] : '#64748b';
        return (
          <g key={`fork-${i}`}>
            <rect
              x={fp.x - fr / 2}
              y={fp.y - fr * 1.4}
              width={fr}
              height={fr * 2.8}
              rx="4"
              fill={color}
              stroke={holder !== null ? '#fff' : '#2d2d4e'}
              strokeWidth="1.5"
              transform={`rotate(${i * 72 + 36}, ${fp.x}, ${fp.y})`}
              opacity={holder !== null ? 1 : 0.5}
            />
            <text
              x={fp.x}
              y={fp.y + 4}
              textAnchor="middle"
              fill="#fff"
              fontSize="8"
              fontWeight="bold"
            >
              F{i}
            </text>
          </g>
        );
      })}

      {/* Philosophers */}
      {philPositions.map((pp, i) => {
        const state = philStates[i] || 'IDLE';
        const color = STATE_COLORS[state];
        const isEating = state === 'EATING';
        return (
          <g key={`phil-${i}`}>
            {isEating && (
              <circle
                cx={pp.x}
                cy={pp.y}
                r={pr + 8}
                fill="none"
                stroke="#22c55e"
                strokeWidth="2"
                opacity="0.5"
              >
                <animate attributeName="r" values={`${pr + 4};${pr + 12};${pr + 4}`} dur="1s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.6;0.2;0.6" dur="1s" repeatCount="indefinite" />
              </circle>
            )}
            <circle
              cx={pp.x}
              cy={pp.y}
              r={pr}
              fill={color}
              stroke={isEating ? '#22c55e' : '#1a1a2e'}
              strokeWidth="2"
            />
            <text x={pp.x} y={pp.y - 2} textAnchor="middle" fill="#fff" fontSize="13" fontWeight="bold">
              P{i}
            </text>
            <text x={pp.x} y={pp.y + 11} textAnchor="middle" fill="rgba(255,255,255,0.8)" fontSize="7">
              {STATE_LABELS[state]}
            </text>
            {/* Eat count badge */}
            <circle cx={pp.x + pr - 4} cy={pp.y - pr + 4} r={9} fill="#0f0f1a" stroke={color} strokeWidth="1.5" />
            <text x={pp.x + pr - 4} y={pp.y - pr + 8} textAnchor="middle" fill={color} fontSize="8" fontWeight="bold">
              {eatCounts[i]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default function DiningPhilosophersUI() {
  const [philStates, setPhilStates] = useState(['IDLE', 'IDLE', 'IDLE', 'IDLE', 'IDLE']);
  const [eatCounts, setEatCounts] = useState([0, 0, 0, 0, 0]);
  const [forkHolders, setForkHolders] = useState([null, null, null, null, null]);
  const [forkValues, setForkValues] = useState([1, 1, 1, 1, 1]);
  const [logs, setLogs] = useState([]);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [isManual, setIsManual] = useState(false);
  const [currentStep, setCurrentStep] = useState(null);

  const forksRef = useRef(null);
  const philStateRef = useRef(null);
  const cancelledRef = useRef(false);
  const logRef = useRef([]);
  const logPanelRef = useRef(null);

  const syncUI = useCallback(() => {
    if (!philStateRef.current) return;
    const { states, eatCount, forkHolder } = philStateRef.current;
    setPhilStates([...states]);
    setEatCounts([...eatCount]);
    setForkHolders([...forkHolder]);
    if (forksRef.current) {
      setForkValues(forksRef.current.map((f) => f.getValue()));
    }
  }, []);

  const addLog = useCallback((entry) => {
    const log = { ...entry, time: Date.now() };
    logRef.current = [...logRef.current, log].slice(-MAX_LOGS);
    setLogs([...logRef.current]);
    setCurrentStep(log); // Update live commentary
    syncUI();
  }, [syncUI]);

  useEffect(() => {
    if (logPanelRef.current) {
      logPanelRef.current.scrollTop = logPanelRef.current.scrollHeight;
    }
  }, [logs]);

  const handleStart = () => {
    cancelledRef.current = false;
    forksRef.current = createForks();
    philStateRef.current = createPhilosopherState();

    // Initialize manual mode
    philStateRef.current.isManual = isManual;
    philStateRef.current.stepResolvers = [];

    logRef.current = [];
    setLogs([]);
    setRunning(true);
    setDone(false);
    setCurrentStep(null);
    syncUI();

    runDiningPhilosophers(
      forksRef.current,
      philStateRef.current,
      addLog,
      syncUI,
      () => cancelledRef.current,
      () => { setRunning(false); setDone(true); }
    );
  };

  const handleReset = () => {
    cancelledRef.current = true;
    if (forksRef.current) {
      forksRef.current.forEach((f) => f.reset());
    }
    forksRef.current = null;
    philStateRef.current = null;
    logRef.current = [];
    setLogs([]);
    setRunning(false);
    setDone(false);
    setCurrentStep(null);
    setPhilStates(['IDLE', 'IDLE', 'IDLE', 'IDLE', 'IDLE']);
    setEatCounts([0, 0, 0, 0, 0]);
    setForkHolders([null, null, null, null, null]);
    setForkValues([1, 1, 1, 1, 1]);
  };

  const handleNext = () => {
    if (philStateRef.current && philStateRef.current.stepResolvers.length > 0) {
      const resolve = philStateRef.current.stepResolvers.shift();
      resolve();
    }
  };

  const toggleManual = (e) => {
    const val = e.target.checked;
    setIsManual(val);
    if (philStateRef.current) {
      philStateRef.current.isManual = val;
      if (!val) {
        while (philStateRef.current.stepResolvers.length > 0) {
          philStateRef.current.stepResolvers.shift()();
        }
      }
    }
  };

  return (
    <div className="problem-container">
      <div className="problem-header">
        <div>
          <h2 className="problem-title">Dining Philosophers</h2>
          <p className="problem-subtitle">
            5 Philosophers · 5 Forks · Asymmetric deadlock prevention (Philosopher 4 picks right fork first)
          </p>
        </div>
        <div className="controls">
          <button className="btn btn-start" onClick={handleStart} disabled={running}>
            {running ? '⏳ Running...' : '▶ Start Simulation'}
          </button>
          <button className="btn btn-reset" onClick={handleReset} disabled={!running && !done && logs.length === 0}>
            ↺ Reset
          </button>
        </div>
      </div>

      <ProblemExplainer problemType="dining-philosophers" />

      {done && (
        <div className="done-banner">✓ Simulation Complete — All philosophers finished dining</div>
      )}

      <div className="two-col">
        {/* LEFT COLUMN */}
        <div className="col-left">
          <div className="section-card table-card">
            <h3 className="section-title">Round Table</h3>
            <TableSVG philStates={philStates} eatCounts={eatCounts} forkHolders={forkHolders} />

            {/* Legend */}
            <div className="state-legend">
              {Object.entries(STATE_COLORS).filter(([k]) => k !== 'IDLE').map(([state, color]) => (
                <div key={state} className="legend-item">
                  <span className="legend-dot" style={{ background: color }} />
                  <span className="legend-label">{STATE_LABELS[state]}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="col-right">
          {/* Fork Status */}
          <div className="section-card">
            <h3 className="section-title">Fork Status</h3>
            {[0, 1, 2, 3, 4].map((i) => {
              const holder = forkHolders[i];
              return (
                <div key={i} className="fork-status-row">
                  <span className="fork-label">Fork {i}</span>
                  <span
                    className={`fork-status-badge ${holder !== null ? 'fork-held' : 'fork-free'}`}
                  >
                    {holder !== null ? `Held by P-${holder}` : 'Available'}
                  </span>
                  <span
                    className="fork-dot"
                    style={{ background: holder !== null ? STATE_COLORS[philStates[holder] || 'IDLE'] : '#22c55e' }}
                  />
                </div>
              );
            })}
          </div>

          {/* Philosopher Status */}
          <div className="section-card">
            <h3 className="section-title">Philosopher Status</h3>
            {[0, 1, 2, 3, 4].map((i) => {
              const state = philStates[i] || 'IDLE';
              return (
                <div key={i} className={`phil-status-row ${currentStep?.thread === `Phil-${i}` ? 'thread-active' : ''}`}>
                  <span className="phil-label" style={{ color: STATE_COLORS[state] }}>P-{i}</span>
                  <span className="phil-state-text">{STATE_LABELS[state]}</span>
                  <span className="phil-eat-count">🍽 {eatCounts[i]} meals</span>
                </div>
              );
            })}
          </div>

          {/* Event Log */}
          <div className="section-card log-section">
            <h3 className="section-title">Event Log <span className="log-count">{logs.length} entries</span></h3>
            <div className="log-panel" ref={logPanelRef}>
              {logs.length === 0 && (
                <div className="log-empty">Start the simulation to see real-time logs…</div>
              )}
              {logs.map((log, i) => (
                <LogEntry key={i} log={log} />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="manual-controls-row">
        <label className="switch-group">
          <input
            type="checkbox"
            className="switch-input"
            checked={isManual}
            onChange={toggleManual}
          />
          <span className="switch-label">Manual Step Mode</span>
        </label>

        <button
          className="btn-next"
          onClick={handleNext}
          disabled={!running || !isManual}
        >
          <span>Next Step</span> ➜
        </button>

        {isManual && running && (
          <span className="manual-hint">Simulation paused. Click "Next Step" to proceed.</span>
        )}
      </div>

      <SlidingCommentary action={currentStep} />
    </div>
  );
}
