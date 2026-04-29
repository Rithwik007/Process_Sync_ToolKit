# Process Synchronization Toolkit

> A **visual real-time simulator** of classic Operating Systems synchronization problems, built with React and using a custom Promise-based Semaphore implementation in JavaScript.

---

## 🚀 Run Locally

```bash
cd ProcessSyncToolkit
npm install
npm start
```

Then open `http://localhost:3000` in your browser.

## 🏗 Production Build

```bash
npm run build
```

## 🌐 Deploy to Vercel

Deploy to Vercel by connecting your GitHub repository at [vercel.com](https://vercel.com). Vercel auto-detects the React Scripts setup — no configuration file needed.

---

## 📁 File Structure

| File | Purpose |
|------|---------|
| `src/core/Semaphore.js` | Promise-based Semaphore class — the **only** synchronization primitive |
| `src/problems/ProducerConsumer.js` | Producer-Consumer logic (async thread functions) |
| `src/problems/DiningPhilosophers.js` | Dining Philosophers logic with asymmetric deadlock prevention |
| `src/problems/ReadersWriters.js` | Readers-Writers logic (readers-preferred variant) |
| `src/components/Navbar.jsx` | Fixed top navigation bar with tab switching |
| `src/components/ProducerConsumerUI.jsx` | Full visual dashboard for Producer-Consumer |
| `src/components/DiningPhilosophersUI.jsx` | SVG circular table visualization for Dining Philosophers |
| `src/components/ReadersWritersUI.jsx` | Database-style visualization for Readers-Writers |
| `src/App.jsx` | Root app — tab state + hero section |
| `src/styles.css` | Complete design system (tokens, animations, components) |

---

## 🔧 How JavaScript Promises Simulate Semaphore Blocking

In a real OS, a semaphore `wait()` that finds the value ≤ 0 blocks the calling thread by putting it in a waiting queue. The thread does not run again until another thread calls `signal()`.

In JavaScript (which is single-threaded), we simulate this with **Promises**:

```js
async wait() {
  this.value--;
  if (this.value < 0) {
    // The caller SUSPENDS here — it's not scheduled again until signal() calls resolve()
    await new Promise(resolve => this.queue.push(resolve));
  }
}

signal() {
  this.value++;
  if (this.queue.length > 0) {
    const resolve = this.queue.shift();
    resolve(); // WAKES the first suspended caller
  }
}
```

Each simulated "thread" is an `async` function. When it `await`s the semaphore, it yields control back to the JavaScript event loop. Another async function can then run. When `signal()` is called, it calls `resolve()` on the stored Promise, which re-queues the waiting async function to run in the next microtask tick. This gives true cooperative concurrency — all threads appear to run in parallel.

---

## 📐 Problem Implementations

### Producer-Consumer

**Semaphores:** `mutex` (initial=1), `empty` (initial=5), `full` (initial=0)

Two producers and two consumers share a circular buffer of size 5. The `empty` semaphore tracks available slots (producers wait on it), and `full` tracks filled slots (consumers wait on it). `mutex` provides mutual exclusion for buffer pointer updates. Each producer produces 6 items; each consumer consumes 6 items (12 items total on each side), ensuring the simulation terminates cleanly.

### Dining Philosophers

**Semaphores:** 5 fork semaphores, one per fork (each initial=1)

Five philosophers sit at a round table. Each philosopher alternates between thinking, becoming hungry, picking up both adjacent forks, eating, and putting the forks down. 

**Asymmetric Deadlock Prevention:** Philosophers 0–3 pick up their *left* fork first, then their *right* fork. Philosopher 4 reverses this order — right fork first, then left. This breaks the circular wait condition that causes deadlock: since the last philosopher reaches for the same fork as philosopher 0 but in opposite order, at least one philosopher can always proceed.

### Readers-Writers (Readers-Preferred)

**Semaphores:** `mutex` (mutual exclusion for `readCount`), `rwLock` (writer/reader mutual exclusion)

Multiple readers can access the shared resource simultaneously. Writers require exclusive access. The first reader to arrive locks out writers by acquiring `rwLock`; the last reader departing releases it. This is the **readers-preferred** (readers-favored) variant — while any reader is active, new readers can keep arriving and writers are indefinitely deferred, which can cause **writer starvation** in high-read-traffic systems. In practice, a fairness variant (e.g., FIFO queue on `rwLock`) is used to prevent starvation.

---

## ⚠️ Design Notes

- **No `setInterval`** — all timing uses `async/await` with `setTimeout`-based Promises
- **Cancellation** — each thread loop checks an `isCancelled` ref on every iteration; Reset signals all semaphore queues to flush, preventing memory leaks
- **Tab isolation** — each problem component manages its own state entirely; switching tabs mid-simulation safely isolates simulators
- **Log cap** — capped at 200 entries to prevent unbounded memory growth
