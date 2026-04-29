// src/components/Navbar.jsx
import React from 'react';

const tabs = [
  { id: 'producer-consumer', label: 'Producer-Consumer' },
  { id: 'dining-philosophers', label: 'Dining Philosophers' },
  { id: 'readers-writers', label: 'Readers-Writers' },
];

export default function Navbar({ activeTab, setActiveTab }) {
  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <span className="navbar-icon">⚙</span>
        <span className="navbar-title">Process Sync Toolkit</span>
      </div>
      <div className="navbar-tabs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`nav-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </nav>
  );
}
