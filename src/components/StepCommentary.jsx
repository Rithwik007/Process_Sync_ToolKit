// src/components/StepCommentary.jsx
import React from 'react';

export default function StepCommentary({ action }) {
  if (!action) return (
    <div className="commentary-panel idle">
      <div className="commentary-icon">🕒</div>
      <div className="commentary-content">
        <div className="commentary-label">Status</div>
        <div className="commentary-text">Simulation ready. Click "Start" to begin step-by-step.</div>
      </div>
    </div>
  );

  const isWarning = action.type === 'wait' || action.type === 'block';

  return (
    <div className={`commentary-panel active ${isWarning ? 'warning' : 'info'}`}>
      <div className="commentary-icon-wrap">
        <div className="commentary-pulse" />
        <div className="commentary-icon">
          {action.type === 'wait' && '⏳'}
          {action.type === 'block' && '🛑'}
          {action.type === 'info' && '⚙️'}
          {action.type === 'signal' && '✅'}
          {action.type === 'done' && '🎉'}
        </div>
      </div>
      <div className="commentary-content">
        <div className="commentary-label">
          Current Action: <span className="commentary-thread">{action.thread}</span>
        </div>
        <div className="commentary-text">{action.detail}</div>
      </div>
    </div>
  );
}
