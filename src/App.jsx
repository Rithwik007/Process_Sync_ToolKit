// src/App.jsx
import React, { useState } from 'react';
import Navbar from './components/Navbar';
import ProducerConsumerUI from './components/ProducerConsumerUI';
import DiningPhilosophersUI from './components/DiningPhilosophersUI';
import ReadersWritersUI from './components/ReadersWritersUI';
import './styles.css';

export default function App() {
  const [activeTab, setActiveTab] = useState('producer-consumer');

  return (
    <div className="app">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Hero Section */}
      <div className="hero">
        <div className="hero-content">
          <h1 className="hero-title">Process Synchronization Toolkit</h1>
          <p className="hero-subtitle">
            Visual simulation of classic OS synchronization problems using Semaphores
          </p>
          <div className="hero-tags">
            <span className="tag">Semaphores</span>
            <span className="tag">Concurrency</span>
            <span className="tag">OS Concepts</span>
            <span className="tag">Promise-based Blocking</span>
            <span className="tag">Async/Await</span>
          </div>
        </div>
        <div className="hero-glow" />
      </div>

      {/* Problem Components */}
      <main className="main-content">
        {activeTab === 'producer-consumer' && <ProducerConsumerUI key="pc" />}
        {activeTab === 'dining-philosophers' && <DiningPhilosophersUI key="dp" />}
        {activeTab === 'readers-writers' && <ReadersWritersUI key="rw" />}
      </main>
    </div>
  );
}
