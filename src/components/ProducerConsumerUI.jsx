// src/components/ProducerConsumerUI.jsx
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createSemaphores, createSharedState, runProducerConsumer } from '../problems/ProducerConsumer';
import ProblemExplainer from './ProblemExplainer';
import SlidingCommentary from './SlidingCommentary';

const MAX_LOGS = 200;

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

function SemaphoreBar({ name, value, max }) {
  const pct = Math.max(0, Math.min(100, ((value + Math.abs(max < 0 ? max : 0)) / (Math.abs(max) + 1)) * 100));
  return (
    <div className="semaphore-row">
      <span className="sem-name">{name}</span>
      <span className={`sem-value ${value < 0 ? 'neg' : ''}`}>{value}</span>
      <div className="sem-bar-bg">
        <div
          className="sem-bar-fill"
          style={{ width: `${Math.max(0, (value / (max || 1)) * 100)}%` }}
        />
      </div>
    </div>
  );
}

export default function ProducerConsumerUI() {
  const [uiBuffer, setUiBuffer] = useState(new Array(5).fill(null));
  const [uiInPtr, setUiInPtr] = useState(0);
  const [uiOutPtr, setUiOutPtr] = useState(0);
  const [semValues, setSemValues] = useState({ mutex: 1, empty: 5, full: 0 });
  const [threadStates, setThreadStates] = useState({
    'Producer-1': { state: 'IDLE', count: 0 },
    'Producer-2': { state: 'IDLE', count: 0 },
    'Consumer-1': { state: 'IDLE', count: 0 },
    'Consumer-2': { state: 'IDLE', count: 0 },
  });
  const [logs, setLogs] = useState([]);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [isManual, setIsManual] = useState(false);
  const [currentStep, setCurrentStep] = useState(null);
  const [flashSlots, setFlashSlots] = useState({});

  const semRef = useRef(null);
  const sharedRef = useRef(null);
  const cancelledRef = useRef(false);
  const logRef = useRef([]);
  const logPanelRef = useRef(null);

  const syncUI = useCallback(() => {
    if (!sharedRef.current || !semRef.current) return;
    const { buffer, inPtr, outPtr } = sharedRef.current;
    const { mutex, empty, full } = semRef.current;
    setUiBuffer([...buffer]);
    setUiInPtr(inPtr);
    setUiOutPtr(outPtr);
    setSemValues({ mutex: mutex.getValue(), empty: empty.getValue(), full: full.getValue() });
  }, []);

  const addLog = useCallback((entry) => {
    const log = { ...entry, time: Date.now() };
    logRef.current = [...logRef.current, log].slice(-MAX_LOGS);
    setLogs([...logRef.current]);
    setCurrentStep(log);

    // Update thread state tracking
    const threadName = entry.thread;
    if (threadName) {
      setThreadStates((prev) => {
        const cur = prev[threadName] || { state: 'IDLE', count: 0 };
        let newState = cur.state;
        let newCount = cur.count;
        if (entry.type === 'wait') newState = 'BLOCKED';
        if (entry.type === 'signal' || entry.type === 'info') newState = 'RUNNING';
        if (entry.type === 'done') newState = 'DONE';
        if (entry.action === 'INFO') {
          if (entry.detail.includes('Added') || entry.detail.includes('Consumed')) newCount = cur.count + 1;
        }
        return { ...prev, [threadName]: { state: newState, count: newCount } };
      });
    }

    // Flash slots
    if (entry.detail && sharedRef.current) {
      const addMatch = entry.detail.match(/slot \[(\d)\]/);
      if (addMatch) {
        const slot = parseInt(addMatch[1]);
        const flashType = entry.detail.includes('Added') ? 'add' : 'remove';
        setFlashSlots((prev) => ({ ...prev, [slot]: flashType }));
        setTimeout(() => setFlashSlots((prev) => { const n = { ...prev }; delete n[slot]; return n; }), 600);
      }
    }

    // Sync semaphore values on every log
    if (semRef.current) {
      const { mutex, empty, full } = semRef.current;
      setSemValues({ mutex: mutex.getValue(), empty: empty.getValue(), full: full.getValue() });
    }
  }, []);

  useEffect(() => {
    if (logPanelRef.current) {
      logPanelRef.current.scrollTop = logPanelRef.current.scrollHeight;
    }
  }, [logs]);

  const handleStart = () => {
    cancelledRef.current = false;
    semRef.current = createSemaphores();
    sharedRef.current = createSharedState();

    // Initialize manual mode state
    sharedRef.current.isManual = isManual;
    sharedRef.current.stepResolvers = [];

    logRef.current = [];
    setLogs([]);
    setRunning(true);
    setDone(false);
    setCurrentStep(null);
    setFlashSlots({});
    setThreadStates({
      'Producer-1': { state: 'RUNNING', count: 0 },
      'Producer-2': { state: 'RUNNING', count: 0 },
      'Consumer-1': { state: 'RUNNING', count: 0 },
      'Consumer-2': { state: 'RUNNING', count: 0 },
    });
    syncUI();

    runProducerConsumer(
      semRef.current,
      sharedRef.current,
      addLog,
      syncUI,
      () => cancelledRef.current,
      () => { setRunning(false); setDone(true); }
    );
  };

  const handleReset = () => {
    cancelledRef.current = true;
    if (semRef.current) {
      semRef.current.mutex.reset();
      semRef.current.empty.reset();
      semRef.current.full.reset();
    }
    semRef.current = null;
    sharedRef.current = null;
    logRef.current = [];
    setLogs([]);
    setRunning(false);
    setDone(false);
    setCurrentStep(null);
    setUiBuffer(new Array(5).fill(null));
    setUiInPtr(0);
    setUiOutPtr(0);
    setSemValues({ mutex: 1, empty: 5, full: 0 });
    setFlashSlots({});
    setThreadStates({
      'Producer-1': { state: 'IDLE', count: 0 },
      'Producer-2': { state: 'IDLE', count: 0 },
      'Consumer-1': { state: 'IDLE', count: 0 },
      'Consumer-2': { state: 'IDLE', count: 0 },
    });
  };

  const handleNext = () => {
    if (sharedRef.current && sharedRef.current.stepResolvers.length > 0) {
      const resolve = sharedRef.current.stepResolvers.shift();
      resolve();
    }
  };

  const toggleManual = (e) => {
    const val = e.target.checked;
    setIsManual(val);
    if (sharedRef.current) {
      sharedRef.current.isManual = val;
      if (!val) {
        // Flush queue if switching back to auto
        while (sharedRef.current.stepResolvers.length > 0) {
          sharedRef.current.stepResolvers.shift()();
        }
      }
    }
  };

  const threadCards = [
    { id: 'Producer-1', label: 'Producer-1', color: 'blue' },
    { id: 'Producer-2', label: 'Producer-2', color: 'blue' },
    { id: 'Consumer-1', label: 'Consumer-1', color: 'purple' },
    { id: 'Consumer-2', label: 'Consumer-2', color: 'purple' },
  ];

  return (
    <div className="problem-container">
      <div className="problem-header">
        <div>
          <h2 className="problem-title">Producer — Consumer</h2>
          <p className="problem-subtitle">
            2 Producers · 2 Consumers · Buffer size 5 · 3 Semaphores (mutex, empty, full)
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

      <ProblemExplainer problemType="producer-consumer" />

      {done && (
        <div className="done-banner">✓ Simulation Complete — All producers and consumers finished</div>
      )}

      <div className="two-col">
        {/* LEFT COLUMN */}
        <div className="col-left">
          {/* Buffer */}
          <div className="section-card">
            <h3 className="section-title">Circular Buffer (N=5)</h3>
            <div className="buffer-row">
              {uiBuffer.map((item, i) => (
                <div
                  key={i}
                  className={`buffer-slot ${item ? 'filled' : 'empty'} ${flashSlots[i] === 'add' ? 'flash-add' : ''} ${flashSlots[i] === 'remove' ? 'flash-remove' : ''}`}
                >
                  <span className="slot-label">{i}</span>
                  {item ? (
                    <span className="slot-item">{item}</span>
                  ) : (
                    <span className="slot-empty-text">—</span>
                  )}
                </div>
              ))}
            </div>
            <div className="buffer-pointers">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="pointer-cell">
                  {i === uiInPtr && <span className="ptr ptr-in" title="in">IN ↑</span>}
                  {i === uiOutPtr && <span className="ptr ptr-out" title="out">OUT ↑</span>}
                </div>
              ))}
            </div>
          </div>

          {/* Thread Cards */}
          <div className="section-card">
            <h3 className="section-title">Threads</h3>
            <div className="thread-grid">
              {threadCards.map(({ id, label, color }) => {
                const ts = threadStates[id] || { state: 'IDLE', count: 0 };
                return (
                  <div
                    key={id}
                    className={`thread-card thread-${color} state-${ts.state.toLowerCase()} ${currentStep?.thread === id ? 'thread-active' : ''}`}
                  >
                    <div className="thread-name">{label}</div>
                    <div className={`thread-state state-badge-${ts.state.toLowerCase()}`}>
                      {ts.state === 'BLOCKED' && '🔴 '}
                      {ts.state === 'RUNNING' && '🟢 '}
                      {ts.state === 'DONE' && '⬜ '}
                      {ts.state === 'IDLE' && '⚪ '}
                      {ts.state}
                    </div>
                    <div className="thread-count">
                      {color === 'blue' ? 'Produced' : 'Consumed'}: <strong>{ts.count}</strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="col-right">
          {/* Semaphores */}
          <div className="section-card">
            <h3 className="section-title">Semaphores</h3>
            <SemaphoreBar name="mutex" value={semValues.mutex} max={1} />
            <SemaphoreBar name="empty" value={semValues.empty} max={5} />
            <SemaphoreBar name="full" value={semValues.full} max={5} />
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
