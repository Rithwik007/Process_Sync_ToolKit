// src/components/ReadersWritersUI.jsx
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createSemaphores, createSharedState, runReadersWriters } from '../problems/ReadersWriters';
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
  return (
    <div className="semaphore-row">
      <span className="sem-name">{name}</span>
      <span className={`sem-value ${value < 0 ? 'neg' : ''}`}>{value}</span>
      <div className="sem-bar-bg">
        <div
          className="sem-bar-fill"
          style={{ width: `${Math.max(0, ((value / (max || 1)) * 100))}%` }}
        />
      </div>
    </div>
  );
}

function DatabaseIcon({ status }) {
  const glowColor = status === 'WRITING' ? '#ef4444' : status === 'READING' ? '#22c55e' : 'transparent';
  const labelColor = status === 'WRITING' ? '#ef4444' : status === 'READING' ? '#22c55e' : '#94a3b8';
  return (
    <svg viewBox="0 0 80 80" width="80" height="80">
      <ellipse cx="40" cy="18" rx="30" ry="10" fill="#2d2d4e" stroke={glowColor} strokeWidth="2" />
      <rect x="10" y="18" width="60" height="30" fill="#1a1a2e" stroke={glowColor} strokeWidth="2" />
      <ellipse cx="40" cy="48" rx="30" ry="10" fill="#2d2d4e" stroke={glowColor} strokeWidth="2" />
      {status === 'WRITING' && (
        <>
          <ellipse cx="40" cy="18" rx="30" ry="10" fill="none" stroke="#ef4444" strokeWidth="2">
            <animate attributeName="opacity" values="1;0.3;1" dur="0.8s" repeatCount="indefinite" />
          </ellipse>
        </>
      )}
      {status === 'READING' && (
        <ellipse cx="40" cy="48" rx="30" ry="10" fill="none" stroke="#22c55e" strokeWidth="2">
          <animate attributeName="opacity" values="1;0.3;1" dur="1.2s" repeatCount="indefinite" />
        </ellipse>
      )}
      <text x="40" y="37" textAnchor="middle" fill={labelColor} fontSize="8" fontWeight="bold">
        {status}
      </text>
    </svg>
  );
}

export default function ReadersWritersUI() {
  const [sharedDataVal, setSharedDataVal] = useState(0);
  const [readCount, setReadCount] = useState(0);
  const [dbStatus, setDbStatus] = useState('IDLE');
  const [readerStates, setReaderStates] = useState(['IDLE', 'IDLE', 'IDLE', 'IDLE']);
  const [writerStates, setWriterStates] = useState(['IDLE', 'IDLE']);
  const [readsCompleted, setReadsCompleted] = useState([0, 0, 0, 0]);
  const [writesCompleted, setWritesCompleted] = useState([0, 0]);
  const [semValues, setSemValues] = useState({ mutex: 1, rwLock: 1 });
  const [logs, setLogs] = useState([]);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [isManual, setIsManual] = useState(false);
  const [currentStep, setCurrentStep] = useState(null);
  const [dataFlash, setDataFlash] = useState(false);

  const semRef = useRef(null);
  const sharedRef = useRef(null);
  const cancelledRef = useRef(false);
  const logRef = useRef([]);
  const logPanelRef = useRef(null);

  const syncUI = useCallback(() => {
    if (!sharedRef.current) return;
    const s = sharedRef.current;
    setSharedDataVal(s.sharedData);
    setReadCount(s.readCount);
    setDbStatus(s.dbStatus);
    setReaderStates([...s.readerStates]);
    setWriterStates([...s.writerStates]);
    setReadsCompleted([...s.readsCompleted]);
    setWritesCompleted([...s.writesCompleted]);
    if (semRef.current) {
      setSemValues({
        mutex: semRef.current.mutex.getValue(),
        rwLock: semRef.current.rwLock.getValue(),
      });
    }
  }, []);

  const addLog = useCallback((entry) => {
    const log = { ...entry, time: Date.now() };
    logRef.current = [...logRef.current, log].slice(-MAX_LOGS);
    setLogs([...logRef.current]);
    setCurrentStep(log); // Update live commentary
    // Flash on write
    if (entry.detail && entry.detail.includes('wrote:')) {
      setDataFlash(true);
      setTimeout(() => setDataFlash(false), 700);
    }
    syncUI();
  }, [syncUI]);

  useEffect(() => {
    if (logPanelRef.current) {
      logPanelRef.current.scrollTop = logPanelRef.current.scrollHeight;
    }
  }, [logs]);

  const handleStart = () => {
    cancelledRef.current = false;
    semRef.current = createSemaphores();
    sharedRef.current = createSharedState();

    // Initialize manual mode
    sharedRef.current.isManual = isManual;
    sharedRef.current.stepResolvers = [];

    logRef.current = [];
    setLogs([]);
    setRunning(true);
    setDone(false);
    setCurrentStep(null);
    setDataFlash(false);
    syncUI();

    runReadersWriters(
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
      semRef.current.rwLock.reset();
    }
    semRef.current = null;
    sharedRef.current = null;
    logRef.current = [];
    setLogs([]);
    setRunning(false);
    setDone(false);
    setCurrentStep(null);
    setSharedDataVal(0);
    setReadCount(0);
    setDbStatus('IDLE');
    setReaderStates(['IDLE', 'IDLE', 'IDLE', 'IDLE']);
    setWriterStates(['IDLE', 'IDLE']);
    setReadsCompleted([0, 0, 0, 0]);
    setWritesCompleted([0, 0]);
    setSemValues({ mutex: 1, rwLock: 1 });
    setDataFlash(false);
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
        while (sharedRef.current.stepResolvers.length > 0) {
          sharedRef.current.stepResolvers.shift()();
        }
      }
    }
  };

  const stateColor = (st) => {
    if (st === 'READING' || st === 'WRITING') return '#22c55e';
    if (st === 'WAITING') return '#f59e0b';
    if (st === 'DONE') return '#94a3b8';
    return '#2d2d4e';
  };

  const writerStateColor = (st) => {
    if (st === 'WRITING') return '#ef4444';
    if (st === 'WAITING') return '#f59e0b';
    if (st === 'DONE') return '#94a3b8';
    return '#2d2d4e';
  };

  return (
    <div className="problem-container">
      <div className="problem-header">
        <div>
          <h2 className="problem-title">Readers — Writers</h2>
          <p className="problem-subtitle">
            4 Readers · 2 Writers · Readers-preferred variant · 2 Semaphores (mutex, rwLock)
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

      <ProblemExplainer problemType="readers-writers" />

      {done && (
        <div className="done-banner">✓ Simulation Complete — All readers and writers finished</div>
      )}

      <div className="two-col">
        {/* LEFT COLUMN */}
        <div className="col-left">
          {/* Shared Resource */}
          <div className="section-card">
            <h3 className="section-title">Shared Resource</h3>
            <div className={`db-resource ${dbStatus.toLowerCase()} ${dataFlash ? 'flash-add' : ''}`}>
              <DatabaseIcon status={dbStatus} />
              <div className="db-value-wrap">
                <div className={`db-value ${dataFlash ? 'value-pop' : ''}`}>{sharedDataVal}</div>
                <div className="db-value-label">sharedData</div>
              </div>
              <div className={`db-status-label status-${dbStatus.toLowerCase()}`}>{dbStatus}</div>
            </div>

            {/* Active readers indicator */}
            <div className="active-readers-row">
              <span className="active-readers-label">Active Readers</span>
              <span className={`active-readers-count ${readCount > 0 ? 'readers-active' : ''}`}>
                {readCount}
              </span>
            </div>
          </div>

          {/* Reader Threads */}
          <div className="section-card">
            <h3 className="section-title">Reader Threads</h3>
            <div className="rw-thread-grid">
              {[0, 1, 2, 3].map((i) => {
                const st = readerStates[i] || 'IDLE';
                return (
                  <div
                    key={i}
                    className={`thread-card rw-reader-card state-${st.toLowerCase()} ${currentStep?.thread === `Reader-${i + 1}` ? 'thread-active thread-blue' : ''}`}
                    style={{ borderColor: stateColor(st) }}
                  >
                    <div className="thread-name">Reader-{i + 1}</div>
                    <div className="thread-state" style={{ color: stateColor(st) }}>
                      {st === 'READING' && '📖 '}
                      {st === 'WAITING' && '⏳ '}
                      {st === 'DONE' && '✅ '}
                      {st === 'IDLE' && '⚪ '}
                      {st}
                    </div>
                    <div className="thread-count">Reads: <strong>{readsCompleted[i]}</strong></div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Writer Threads */}
          <div className="section-card">
            <h3 className="section-title">Writer Threads</h3>
            <div className="rw-thread-grid writers">
              {[0, 1].map((i) => {
                const st = writerStates[i] || 'IDLE';
                return (
                  <div
                    key={i}
                    className={`thread-card rw-writer-card state-${st.toLowerCase()} ${currentStep?.thread === `Writer-${i + 1}` ? 'thread-active thread-purple' : ''}`}
                    style={{ borderColor: writerStateColor(st) }}
                  >
                    <div className="thread-name">Writer-{i + 1}</div>
                    <div className="thread-state" style={{ color: writerStateColor(st) }}>
                      {st === 'WRITING' && '✍️ '}
                      {st === 'WAITING' && '⏳ '}
                      {st === 'DONE' && '✅ '}
                      {st === 'IDLE' && '⚪ '}
                      {st}
                    </div>
                    <div className="thread-count">Writes: <strong>{writesCompleted[i]}</strong></div>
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
            <SemaphoreBar name="rwLock" value={semValues.rwLock} max={1} />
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
