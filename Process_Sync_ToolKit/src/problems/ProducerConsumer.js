// src/problems/ProducerConsumer.js
// Producer-Consumer problem logic using semaphores.
// N = 5 buffer slots, 2 producers, 2 consumers, each producing/consuming 6 items.

import Semaphore from '../core/Semaphore';

const sleep = (ms, isManual) => {
  if (isManual) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
};
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// Helper to wait for the user to click "Next" in manual mode
async function waitForStep(sharedState, isCancelled) {
  if (isCancelled()) return;
  if (!sharedState.isManual) return;

  // We wait on a promise that the UI will resolve
  await new Promise((resolve) => {
    sharedState.stepResolvers.push(resolve);
  });
}

export function createSemaphores() {
  return {
    mutex: new Semaphore(1, 'mutex'),
    empty: new Semaphore(5, 'empty'),
    full: new Semaphore(0, 'full'),
  };
}

export function createSharedState() {
  return {
    buffer: new Array(5).fill(null),
    inPtr: 0,
    outPtr: 0,
    itemCounter: 0,
    isManual: false,
    stepResolvers: [],
  };
}

async function producer(id, count, semaphores, sharedState, addLog, syncUI, isCancelled) {
  const { mutex, empty, full } = semaphores;

  for (let i = 0; i < count; i++) {
    if (isCancelled()) return;

    // Simulate production time
    await sleep(rand(4000, 7000), sharedState.isManual);
    if (isCancelled()) return;

    const item = `P${id}-${i + 1}`;
    sharedState.itemCounter++;

    await waitForStep(sharedState, isCancelled);
    addLog({
      thread: `Producer-${id}`,
      action: 'WAIT',
      detail: `Producer ${id} is checking the buffer... It needs an empty slot to place an item. (Current empty slots: ${empty.getValue()})`,
      type: 'wait',
    });

    await empty.wait();
    if (isCancelled()) { empty.signal(); return; }

    await waitForStep(sharedState, isCancelled);
    await mutex.wait();
    if (isCancelled()) { empty.signal(); return; }

    // Critical section
    const slot = sharedState.inPtr;
    sharedState.buffer[slot] = item;
    sharedState.inPtr = (sharedState.inPtr + 1) % 5;

    addLog({
      thread: `Producer-${id}`,
      action: 'INFO',
      detail: `Producer ${id} successfully acquired the mutex! Now adding item "${item}" into buffer slot [${slot}].`,
      type: 'info',
    });

    syncUI();

    mutex.signal();
    full.signal();

    await waitForStep(sharedState, isCancelled);
    addLog({
      thread: `Producer-${id}`,
      action: 'SIGNAL',
      detail: `Producer ${id} finished update. Signaling "full" to notify consumers that a new item is ready. (Total items: ${full.getValue() + 1})`,
      type: 'signal',
    });

    await sleep(rand(3000, 5000), sharedState.isManual);
  }

  addLog({
    thread: `Producer-${id}`,
    action: 'DONE',
    detail: `Producer-${id} finished producing ${count} items`,
    type: 'done',
  });
}

async function consumer(id, count, semaphores, sharedState, addLog, syncUI, isCancelled) {
  const { mutex, empty, full } = semaphores;

  for (let i = 0; i < count; i++) {
    if (isCancelled()) return;

    await sleep(rand(5000, 8000), sharedState.isManual);
    if (isCancelled()) return;

    await waitForStep(sharedState, isCancelled);
    addLog({
      thread: `Consumer-${id}`,
      action: 'WAIT',
      detail: `Consumer ${id} is hungry for data. Checking if the buffer has any items... (Current full slots: ${full.getValue()})`,
      type: 'wait',
    });

    await full.wait();
    if (isCancelled()) { full.signal(); return; }

    await waitForStep(sharedState, isCancelled);
    await mutex.wait();
    if (isCancelled()) { full.signal(); return; }

    // Critical section
    const slot = sharedState.outPtr;
    const item = sharedState.buffer[slot];
    sharedState.buffer[slot] = null;
    sharedState.outPtr = (sharedState.outPtr + 1) % 5;

    addLog({
      thread: `Consumer-${id}`,
      action: 'INFO',
      detail: `Consumer ${id} has the lock! Taking item "${item}" out of buffer slot [${slot}].`,
      type: 'info',
    });

    syncUI();

    mutex.signal();
    empty.signal();

    await waitForStep(sharedState, isCancelled);
    addLog({
      thread: `Consumer-${id}`,
      action: 'SIGNAL',
      detail: `Consumer ${id} finished taking the item. Signaling "empty" so producers know there is a free slot.`,
      type: 'signal',
    });
  }

  addLog({
    thread: `Consumer-${id}`,
    action: 'DONE',
    detail: `Consumer-${id} finished consuming ${count} items`,
    type: 'done',
  });
}

export function runProducerConsumer(semaphores, sharedState, addLog, syncUI, isCancelled, onDone) {
  Promise.all([
    producer(1, 6, semaphores, sharedState, addLog, syncUI, isCancelled),
    producer(2, 6, semaphores, sharedState, addLog, syncUI, isCancelled),
    consumer(1, 6, semaphores, sharedState, addLog, syncUI, isCancelled),
    consumer(2, 6, semaphores, sharedState, addLog, syncUI, isCancelled),
  ]).then(() => {
    if (!isCancelled()) onDone();
  });
}
