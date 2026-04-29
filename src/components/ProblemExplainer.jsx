// src/components/ProblemExplainer.jsx
import React from 'react';

const explanations = {
  'producer-consumer': {
    title: 'The Warehouse Problem',
    problem: 'Imagine a warehouse (buffer) with limited space. Producers add boxes, and Consumers take them. If the warehouse is full, producers must wait. If it is empty, consumers must wait.',
    approach: 'We use three semaphores: "empty" to track available slots, "full" to track occupied slots, and a "mutex" to ensure only one person touches the shelf at a time.',
    terms: ['Buffer (Warehouse)', 'Deadlock (Stuck)', 'Mutex (Lock)']
  },
  'dining-philosophers': {
    title: 'The Round Table Deadlock',
    problem: 'Five philosophers need two forks to eat. If everyone picks up their left fork simultaneously, they all get stuck forever waiting for a right fork.',
    approach: 'We use an "Asymmetric" solution. Four philosophers pick up the left fork first, but the fifth one picks up the right fork first. This breaks the cycle and prevents deadlock.',
    terms: ['Deadlock (Cycle)', 'Resource Contention', 'Asymmetry']
  },
  'readers-writers': {
    title: 'The Shared Database',
    problem: 'Multiple people can read a database at once, but if someone is writing (changing) the data, nobody else can access it to prevent corruption.',
    approach: 'This is the "Readers-Preferred" variant. The first reader locks the door against writers. New readers can keep entering, but writers must wait until every last reader has left.',
    terms: ['Shared Resource', 'Starvation (Waiting)', 'Exclusive Access']
  }
};

export default function ProblemExplainer({ problemType }) {
  const info = explanations[problemType];
  if (!info) return null;

  return (
    <div className="section-card explainer-card">
      <h3 className="section-title">Concept Overview</h3>
      <div className="explainer-content">
        <h4 className="explainer-subtitle">{info.title}</h4>
        <p className="explainer-text"><strong>Problem:</strong> {info.problem}</p>
        <p className="explainer-text"><strong>Our Approach:</strong> {info.approach}</p>
        <div className="explainer-tags">
          {info.terms.map(tag => (
            <span key={tag} className="term-tag">{tag}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
