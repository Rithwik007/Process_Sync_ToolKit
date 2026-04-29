// src/problems/ReadersWriters.js
// Readers-Writers (readers-preferred) using semaphores.
// Multiple readers can read simultaneously; writers get exclusive access.
// Note: This is the readers-preferred variant — writers may starve.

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

export function createSemaphores() {
  return {
    mutex: new Semaphore(1, 'mutex'),
    rwLock: new Semaphore(1, 'rwLock'),
  };
}

export function createSharedState() {
  return {
    readCount: 0,
    sharedData: 0,
    readerStates: ['IDLE', 'IDLE', 'IDLE', 'IDLE'],
    writerStates: ['IDLE', 'IDLE'],
    readsCompleted: [0, 0, 0, 0],
    writesCompleted: [0, 0],
    dbStatus: 'IDLE', // 'IDLE' | 'READING' | 'WRITING'
    isManual: false,
    stepResolvers: [],
  };
}

async function reader(id, count, semaphores, sharedState, addLog, syncUI, isCancelled) {
  const { mutex, rwLock } = semaphores;
  const idx = id - 1;

  for (let i = 0; i < count; i++) {
    if (isCancelled()) return;

    await sleep(rand(4000, 7000), sharedState.isManual);
    if (isCancelled()) return;

    await waitForStep(sharedState, isCancelled);
    addLog({ thread: `Reader-${id}`, action: 'WAIT', detail: `Reader ${id} has arrived and wants to read the database. Checking if a writer is currently active...`, type: 'wait' });
    sharedState.readerStates[idx] = 'WAITING';
    syncUI();

    // Enter section
    await mutex.wait();
    if (isCancelled()) { mutex.signal(); return; }

    sharedState.readCount++;
    if (sharedState.readCount === 1) {
      // First reader locks out writers
      await waitForStep(sharedState, isCancelled);
      addLog({ thread: `Reader-${id}`, action: 'BLOCK', detail: `Reader ${id} is the FIRST reader! Acquiring the rwLock to block all writers from entering.`, type: 'block' });
      await rwLock.wait();
      if (isCancelled()) { mutex.signal(); return; }
      sharedState.dbStatus = 'READING';
    }
    mutex.signal();

    // Reading section
    sharedState.readerStates[idx] = 'READING';
    syncUI();
    await waitForStep(sharedState, isCancelled);
    addLog({
      thread: `Reader-${id}`,
      action: 'INFO',
      detail: `Reader ${id} is now READING sharedData (Value: ${sharedState.sharedData}). Total active readers: ${sharedState.readCount}.`,
      type: 'info',
    });

    await sleep(rand(3000, 5000), sharedState.isManual);
    if (isCancelled()) return;

    sharedState.readsCompleted[idx]++;

    // Exit section
    await mutex.wait();
    if (isCancelled()) { mutex.signal(); return; }

    sharedState.readCount--;
    if (sharedState.readCount === 0) {
      // Last reader — release writers
      await waitForStep(sharedState, isCancelled);
      addLog({ thread: `Reader-${id}`, action: 'SIGNAL', detail: `Reader ${id} was the LAST reader to finish. Releasing the rwLock so writers can finally enter if they are waiting.`, type: 'signal' });
      sharedState.dbStatus = 'IDLE';
      rwLock.signal();
    }
    mutex.signal();

    sharedState.readerStates[idx] = 'IDLE';
    syncUI();
  }

  sharedState.readerStates[idx] = 'DONE';
  syncUI();
  addLog({ thread: `Reader-${id}`, action: 'DONE', detail: `Reader ${id} finished all reads`, type: 'done' });
}

async function writer(id, count, semaphores, sharedState, addLog, syncUI, isCancelled) {
  const { rwLock } = semaphores;
  const idx = id - 1;

  for (let i = 0; i < count; i++) {
    if (isCancelled()) return;

    await sleep(rand(5000, 9000), sharedState.isManual);
    if (isCancelled()) return;

    await waitForStep(sharedState, isCancelled);
    addLog({ thread: `Writer-${id}`, action: 'WAIT', detail: `Writer ${id} wants to update the database. Requesting EXCLUSIVE access... (Checking if any readers are inside)`, type: 'wait' });
    sharedState.writerStates[idx] = 'WAITING';
    syncUI();

    await rwLock.wait();
    if (isCancelled()) { rwLock.signal(); return; }

    // Writing section
    sharedState.writerStates[idx] = 'WRITING';
    sharedState.dbStatus = 'WRITING';
    syncUI();

    await waitForStep(sharedState, isCancelled);
    addLog({ thread: `Writer-${id}`, action: 'INFO', detail: `SUCCESS! Writer ${id} acquired the rwLock. All readers are blocked. Beginning write operation...`, type: 'info' });

    const oldVal = sharedState.sharedData;
    const writeVal = Math.floor(Math.random() * 10) + 1;
    sharedState.sharedData += writeVal;
    sharedState.writesCompleted[idx]++;
    syncUI();

    addLog({
      thread: `Writer-${id}`,
      action: 'SIGNAL',
      detail: `Writer ${id} wrote: ${oldVal} → ${sharedState.sharedData} (+${writeVal})`,
      type: 'signal',
    });

    await sleep(rand(4000, 7000), sharedState.isManual);
    if (isCancelled()) { rwLock.signal(); return; }

    sharedState.dbStatus = 'IDLE';
    rwLock.signal();
    sharedState.writerStates[idx] = 'IDLE';
    syncUI();

    addLog({ thread: `Writer-${id}`, action: 'SIGNAL', detail: `Writer ${id} has finished updating the database. Releasing exclusive access (rwLock).`, type: 'signal' });
  }

  sharedState.writerStates[idx] = 'DONE';
  syncUI();
  addLog({ thread: `Writer-${id}`, action: 'DONE', detail: `Writer ${id} finished all writes`, type: 'done' });
}

export function runReadersWriters(semaphores, sharedState, addLog, syncUI, isCancelled, onDone) {
  Promise.all([
    reader(1, 4, semaphores, sharedState, addLog, syncUI, isCancelled),
    reader(2, 4, semaphores, sharedState, addLog, syncUI, isCancelled),
    reader(3, 4, semaphores, sharedState, addLog, syncUI, isCancelled),
    reader(4, 4, semaphores, sharedState, addLog, syncUI, isCancelled),
    writer(1, 3, semaphores, sharedState, addLog, syncUI, isCancelled),
    writer(2, 3, semaphores, sharedState, addLog, syncUI, isCancelled),
  ]).then(() => {
    if (!isCancelled()) onDone();
  });
}
