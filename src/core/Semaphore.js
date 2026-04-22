// src/core/Semaphore.js
// Promise-based Semaphore — the ONLY synchronization primitive used in this app.
// Simulates OS-level semaphore blocking via JavaScript Promises.

class Semaphore {
  constructor(value, name) {
    this.value = value;
    this.initialValue = value;
    this.name = name;
    this.queue = []; // Waiting resolve functions (blocked "threads")
  }

  async wait() {
    this.value--;
    if (this.value < 0) {
      // Block: caller suspends here until a signal() wakes it
      await new Promise((resolve) => this.queue.push(resolve));
    }
  }

  signal() {
    this.value++;
    if (this.queue.length > 0) {
      // Wake the first waiting "thread" (FIFO order)
      const resolve = this.queue.shift();
      resolve();
    }
  }

  getValue() {
    return this.value;
  }

  reset() {
    this.value = this.initialValue;
    // Resolve all pending waiters so they can exit cleanly
    while (this.queue.length > 0) {
      const resolve = this.queue.shift();
      resolve();
    }
  }
}

export default Semaphore;
