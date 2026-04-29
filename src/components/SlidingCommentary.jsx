// src/components/SlidingCommentary.jsx
import React, { useState, useEffect } from 'react';

export default function SlidingCommentary({ action }) {
  const [visible, setVisible] = useState(false);
  const [currentAction, setCurrentAction] = useState(null);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (action) {
      // If there's already a toast, clear it first or just update
      setExiting(false);
      setCurrentAction(action);
      setVisible(true);

      // Auto-hide timer
      const hideTimer = setTimeout(() => {
        setExiting(true);
      }, 5000); // stay for 5 seconds

      const removeTimer = setTimeout(() => {
        setVisible(false);
        setExiting(false);
      }, 5500); // remove after exit animation

      return () => {
        clearTimeout(hideTimer);
        clearTimeout(removeTimer);
      };
    }
  }, [action]);

  if (!visible || !currentAction) return null;

  const isWarning = currentAction.type === 'wait' || currentAction.type === 'block';
  const isSuccess = currentAction.type === 'done' || currentAction.type === 'signal';

  let typeClass = 'info';
  if (isWarning) typeClass = 'warning';
  if (isSuccess) typeClass = 'success';

  return (
    <div className="commentary-overlay">
      <div className={`commentary-toast ${typeClass} ${exiting ? 'exit' : ''}`}>
        <div className="toast-icon-wrap">
          {currentAction.type === 'wait' && '⏳'}
          {currentAction.type === 'block' && '🛑'}
          {currentAction.type === 'info' && '⚙️'}
          {currentAction.type === 'signal' && '✅'}
          {currentAction.type === 'done' && '🎉'}
        </div>
        <div className="toast-content">
          <div className="toast-label">{currentAction.thread} · {currentAction.action}</div>
          <div className="toast-text">{currentAction.detail}</div>
        </div>
      </div>
    </div>
  );
}
