// src/problems/DiningPhilosophers.js
// Dining Philosophers with asymmetric deadlock prevention.
// Philosopher 4 picks up RIGHT fork first, all others pick up LEFT fork first.

import Semaphore from '../core/Semaphore';

const sleep = (ms, isManual) => {
  if (isManual) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
};
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

async function waitForStep(sharedState, isCancelled) {
  if (isCancelled()) return;
  if (!sharedState.isManual) return;
  await new Promise((resolve) => {
    sharedState.stepResolvers.push(resolve);
  });
}

export function createForks() {
  return [0, 1, 2, 3, 4].map((i) => new Semaphore(1, `fork-${i}`));
}

export function createPhilosopherState() {
  return {
    states: ['THINKING', 'THINKING', 'THINKING', 'THINKING', 'THINKING'],
    eatCount: [0, 0, 0, 0, 0],
    forkHolder: [null, null, null, null, null], // which philosopher holds each fork
    isManual: false,
    stepResolvers: [],
  };
}

async function philosopher(id, forks, philState, addLog, syncUI, isCancelled) {
  const MEALS = 4;

  for (let meal = 0; meal < MEALS; meal++) {
    if (isCancelled()) return;

    // THINKING
    philState.states[id] = 'THINKING';
    syncUI();
    addLog({ thread: `Phil-${id}`, action: 'INFO', detail: `Philosopher ${id} is deep in thought... pondering the universe.`, type: 'info' });
    await sleep(rand(4000, 7000), philState.isManual);
    if (isCancelled()) return;

    // HUNGRY
    philState.states[id] = 'HUNGRY';
    syncUI();
    await waitForStep(philState, isCancelled);
    addLog({ thread: `Phil-${id}`, action: 'INFO', detail: `Philosopher ${id} has stopped thinking. They are now HUNGRY and looking for forks.`, type: 'info' });

    // ASYMMETRIC DEADLOCK PREVENTION
    if (id !== 4) {
      // Pick up LEFT fork first
      await waitForStep(philState, isCancelled);
      addLog({ thread: `Phil-${id}`, action: 'WAIT', detail: `Philosopher ${id} is reaching for their LEFT fork (fork ${id}). Waiting for it to be available...`, type: 'wait' });
      await forks[id].wait();
      if (isCancelled()) return;
      philState.forkHolder[id] = id;
      philState.states[id] = 'HAS_ONE_FORK';
      syncUI();

      // Pick up RIGHT fork second
      await waitForStep(philState, isCancelled);
      addLog({ thread: `Phil-${id}`, action: 'WAIT', detail: `Philosopher ${id} has the left fork! Now reaching for the RIGHT fork (fork ${(id + 1) % 5})...`, type: 'wait' });
      await forks[(id + 1) % 5].wait();
      if (isCancelled()) return;
      philState.forkHolder[(id + 1) % 5] = id;
    } else {
      // Philosopher 4: Pick up RIGHT fork (fork[0]) first — breaks circular wait
      await waitForStep(philState, isCancelled);
      addLog({ thread: `Phil-4`, action: 'WAIT', detail: `Philosopher 4 is reaching for the RIGHT fork first (fork 0) to prevent a deadlock cycle.`, type: 'wait' });
      await forks[0].wait();
      if (isCancelled()) return;
      philState.forkHolder[0] = 4;
      philState.states[4] = 'HAS_ONE_FORK';
      syncUI();

      // Then LEFT fork
      await waitForStep(philState, isCancelled);
      addLog({ thread: `Phil-4`, action: 'WAIT', detail: `Philosopher 4 has the right fork. Now reaching for the LEFT fork (fork 4)...`, type: 'wait' });
      await forks[4].wait();
      if (isCancelled()) return;
      philState.forkHolder[4] = 4;
    }

    // EATING
    philState.states[id] = 'EATING';
    philState.eatCount[id]++;
    syncUI();
    await waitForStep(philState, isCancelled);
    addLog({ thread: `Phil-${id}`, action: 'INFO', detail: `SUCCESS! Philosopher ${id} has BOTH forks and is now EATING meal #${philState.eatCount[id]}.`, type: 'info' });

    await sleep(rand(3000, 6000), philState.isManual);
    if (isCancelled()) return;

    // Put down forks (same asymmetric order)
    if (id !== 4) {
      philState.forkHolder[id] = null;
      philState.forkHolder[(id + 1) % 5] = null;
      forks[id].signal();
      forks[(id + 1) % 5].signal();
    } else {
      philState.forkHolder[0] = null;
      philState.forkHolder[4] = null;
      forks[0].signal();
      forks[4].signal();
    }

    addLog({ thread: `Phil-${id}`, action: 'SIGNAL', detail: `Philosopher ${id} is full. They are putting down both forks and returning to a state of thought.`, type: 'signal' });
    syncUI();
  }

  philState.states[id] = 'DONE';
  syncUI();
  addLog({ thread: `Phil-${id}`, action: 'DONE', detail: `Philosopher ${id} finished all meals`, type: 'done' });
}

export function runDiningPhilosophers(forks, philState, addLog, syncUI, isCancelled, onDone) {
  Promise.all(
    [0, 1, 2, 3, 4].map((id) => philosopher(id, forks, philState, addLog, syncUI, isCancelled))
  ).then(() => {
    if (!isCancelled()) onDone();
  });
}
