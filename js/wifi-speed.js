(function () {
  "use strict";

  const MEASUREMENT_HOSTS = [
    "https://speed.cloudflare.com",
    "https://t0.speed.cloudflare.com",
    "https://t1.speed.cloudflare.com",
    "https://t2.speed.cloudflare.com",
    "https://t3.speed.cloudflare.com"
  ];
  const LATENCY_PROBE_BYTES = 1000;
  const PHASE_DURATION_MS = 12_000;
  const PARALLEL_STREAMS = 6;
  const DOWNLOAD_CHUNK_BYTES = 25_000_000;
  const UPLOAD_CHUNK_BYTES = 8_000_000;
  const THROUGHPUT_WARMUP_MS = 1_500;

  function measurementHost(streamIndex) {
    return MEASUREMENT_HOSTS[streamIndex % MEASUREMENT_HOSTS.length];
  }

  function downloadUrl(streamIndex) {
    const host = measurementHost(streamIndex);
    return `${host}/__down?bytes=${DOWNLOAD_CHUNK_BYTES}&r=${Math.random()}`;
  }

  function uploadUrl(streamIndex) {
    const host = measurementHost(streamIndex);
    return `${host}/__up?bytes=${UPLOAD_CHUNK_BYTES}&r=${Math.random()}`;
  }
  const LABEL_MEASURING_DOWNLOAD = "Measuring download...";
  const LABEL_MEASURING_UPLOAD = "Measuring upload...";

  function canRunNetworkTest() {
    const p = location.protocol;
    return p === "http:" || p === "https:";
  }

  const WIFI_SPEED_IDLE_DOWNLOAD = "0 Mbps";
  const WIFI_SPEED_IDLE_UPLOAD = "0 Mbps";
  const WIFI_SPEED_IDLE_LATENCY = "0 ms";

  function formatMbps(bitsPerSecond) {
    if (!Number.isFinite(bitsPerSecond) || bitsPerSecond <= 0) return WIFI_SPEED_IDLE_DOWNLOAD;
    const mbps = bitsPerSecond / 1e6;
    if (mbps >= 100) return `${Math.round(mbps)} Mbps`;
    if (mbps >= 10) return `${mbps.toFixed(1)} Mbps`;
    return `${mbps.toFixed(2)} Mbps`;
  }

  function formatLatency(ms) {
    if (!Number.isFinite(ms) || ms <= 0) return WIFI_SPEED_IDLE_LATENCY;
    return `${Math.round(ms)} ms`;
  }

  function sleep(ms, signal) {
    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(new DOMException("Aborted", "AbortError"));
        return;
      }
      const t = setTimeout(resolve, ms);
      signal?.addEventListener(
        "abort",
        () => {
          clearTimeout(t);
          reject(new DOMException("Aborted", "AbortError"));
        },
        { once: true }
      );
    });
  }

  function linkAbortWithTimeout(parentSignal, timeoutMs) {
    const ctrl = new AbortController();
    const ms = Math.max(0, timeoutMs);
    let timeoutId = setTimeout(() => ctrl.abort(), ms);
    const forwardAbort = () => {
      clearTimeout(timeoutId);
      ctrl.abort();
    };
    parentSignal?.addEventListener("abort", forwardAbort, { once: true });
    return {
      signal: ctrl.signal,
      cancel() {
        clearTimeout(timeoutId);
        parentSignal?.removeEventListener("abort", forwardAbort);
      }
    };
  }

  async function readResponseBytes(response, onChunk, shouldContinue) {
    if (!response.body || typeof response.body.getReader !== "function") {
      const buf = await response.arrayBuffer();
      onChunk?.(buf.byteLength);
      return buf.byteLength;
    }
    const reader = response.body.getReader();
    let total = 0;
    for (;;) {
      if (shouldContinue && !shouldContinue()) {
        try {
          await reader.cancel();
        } catch {
        }
        break;
      }
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      onChunk?.(value.byteLength);
    }
    return total;
  }

  async function measureLatency(signal) {
    const samples = [];
    for (let i = 0; i < 4; i += 1) {
      const start = performance.now();
      const res = await fetch(
        `${measurementHost(0)}/__down?bytes=${LATENCY_PROBE_BYTES}&r=${Math.random()}`,
        {
          method: "GET",
          cache: "no-store",
          signal
        }
      );
      if (!res.ok) throw new Error("Latency check failed");
      await res.arrayBuffer();
      samples.push(performance.now() - start);
      if (i < 3) await sleep(120, signal);
    }
    samples.sort((a, b) => a - b);
    const mid = Math.floor(samples.length / 2);
    return samples.length % 2 ? samples[mid] : (samples[mid - 1] + samples[mid]) / 2;
  }

  const THROUGHPUT_SAMPLE_INTERVAL_MS = 1_000;

  function createThroughputTracker(onLiveBps) {
    const started = performance.now();
    let totalBytes = 0;
    let intervalBytes = 0;
    let intervalStart = performance.now();
    const intervalBpsSamples = [];
    let closed = false;

    const emitIntervalRate = (now) => {
      if (closed) return;
      const dtMs = now - intervalStart;
      const seconds = Math.max(dtMs / 1000, 0.001);
      const intervalBps = intervalBytes > 0 ? (intervalBytes * 8) / seconds : 0;
      if (intervalBps > 0 && now - started >= THROUGHPUT_WARMUP_MS) {
        intervalBpsSamples.push(intervalBps);
      }
      const elapsedSec = Math.max((now - started) / 1000, 0.001);
      const cumulativeBps = totalBytes > 0 ? (totalBytes * 8) / elapsedSec : 0;
      const bps = Math.max(intervalBps, cumulativeBps);
      onLiveBps?.(bps);
      intervalBytes = 0;
      intervalStart = now;
    };

    const intervalId = setInterval(() => {
      emitIntervalRate(performance.now());
    }, THROUGHPUT_SAMPLE_INTERVAL_MS);

    const stop = () => {
      if (closed) return;
      closed = true;
      clearInterval(intervalId);
    };

    const addBytes = (byteCount) => {
      if (byteCount <= 0 || closed) return;
      totalBytes += byteCount;
      intervalBytes += byteCount;
    };

    const finalize = () => {
      stop();
      const now = performance.now();
      const elapsedSec = Math.max((now - started) / 1000, 0.001);
      const aggregateBps = (totalBytes * 8) / elapsedSec;
      if (intervalBpsSamples.length === 0) return aggregateBps;
      const sorted = [...intervalBpsSamples].sort((a, b) => b - a);
      const topCount = Math.max(1, Math.ceil(sorted.length * 0.5));
      let topSum = 0;
      for (let i = 0; i < topCount; i += 1) topSum += sorted[i];
      const sustainedPeakBps = topSum / topCount;
      return Math.max(aggregateBps, sustainedPeakBps);
    };

    return { addBytes, finalize, stop };
  }

  async function downloadWorker(streamIndex, signal, deadline, tracker) {
    const stillMeasuring = () => performance.now() < deadline && !signal.aborted;
    while (stillMeasuring()) {
      const remaining = deadline - performance.now();
      if (remaining < 80) break;
      const linked = linkAbortWithTimeout(signal, remaining);
      try {
        const res = await fetch(downloadUrl(streamIndex), {
          method: "GET",
          cache: "no-store",
          signal: linked.signal
        });
        if (!res.ok) throw new Error("Download failed");
        await readResponseBytes(res, tracker.addBytes, stillMeasuring);
      } catch (err) {
        if (signal.aborted) throw err;
        if (stillMeasuring() && err?.name !== "AbortError") throw err;
        break;
      } finally {
        linked.cancel();
      }
    }
  }

  async function measureDownload(signal, durationMs, onLiveBps) {
    const deadline = performance.now() + durationMs;
    const tracker = createThroughputTracker(onLiveBps);
    let phaseBps = 0;

    try {
      if (signal.aborted) throw new DOMException("Aborted", "AbortError");
      const workers = Array.from({ length: PARALLEL_STREAMS }, (_, streamIndex) =>
        downloadWorker(streamIndex, signal, deadline, tracker)
      );
      await Promise.all(workers);
    } finally {
      phaseBps = tracker.finalize();
    }
    return phaseBps;
  }

  function postUploadWithProgress(url, body, signal, onByteDelta) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", url);
      xhr.setRequestHeader("Content-Type", "application/octet-stream");
      xhr.responseType = "arraybuffer";

      let lastLoaded = 0;
      const onUploadProgress = (event) => {
        const loaded = event.loaded;
        if (loaded <= lastLoaded) return;
        const delta = loaded - lastLoaded;
        lastLoaded = loaded;
        onByteDelta?.(delta);
      };
      xhr.upload.addEventListener("progress", onUploadProgress);

      const forwardAbort = () => {
        xhr.abort();
      };
      signal?.addEventListener("abort", forwardAbort, { once: true });

      const cleanup = () => {
        signal?.removeEventListener("abort", forwardAbort);
        xhr.upload.removeEventListener("progress", onUploadProgress);
      };

      xhr.onload = () => {
        cleanup();
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve();
          return;
        }
        reject(new Error("Upload failed"));
      };
      xhr.onerror = () => {
        cleanup();
        reject(new Error("Upload failed"));
      };
      xhr.onabort = () => {
        cleanup();
        reject(new DOMException("Aborted", "AbortError"));
      };
      xhr.send(body);
    });
  }

  async function uploadWorker(streamIndex, signal, deadline, tracker, payload) {
    const stillMeasuring = () => performance.now() < deadline && !signal.aborted;
    while (stillMeasuring()) {
      const remaining = deadline - performance.now();
      if (remaining < 80) break;
      const linked = linkAbortWithTimeout(signal, remaining);
      try {
        await postUploadWithProgress(
          uploadUrl(streamIndex),
          payload,
          linked.signal,
          (delta) => tracker.addBytes(delta)
        );
      } catch (err) {
        if (signal.aborted) throw err;
        if (stillMeasuring() && err?.name !== "AbortError") throw err;
        break;
      } finally {
        linked.cancel();
      }
    }
  }

  async function measureUpload(signal, durationMs, onLiveBps) {
    const payload = new Uint8Array(UPLOAD_CHUNK_BYTES);
    const deadline = performance.now() + durationMs;
    const tracker = createThroughputTracker(onLiveBps);
    let phaseBps = 0;

    try {
      if (signal.aborted) throw new DOMException("Aborted", "AbortError");
      const workers = Array.from({ length: PARALLEL_STREAMS }, (_, streamIndex) =>
        uploadWorker(streamIndex, signal, deadline, tracker, payload)
      );
      await Promise.all(workers);
    } finally {
      phaseBps = tracker.finalize();
    }
    return phaseBps;
  }

  function setArenaState(arena, state) {
    arena.classList.remove(
      "cps-tester-arena--idle",
      "cps-tester-arena--active",
      "cps-tester-arena--result",
      "wifi-speed-arena--download",
      "wifi-speed-arena--upload"
    );
    if (state === "idle") arena.classList.add("cps-tester-arena--idle");
    else if (state === "running") arena.classList.add("cps-tester-arena--active");
    else if (state === "done") arena.classList.add("cps-tester-arena--result");
  }

  function initWifiSpeedPage() {
    if (window.__wifiSpeedMounted) return;

    const arena = document.getElementById("wifi-speed-arena");
    const primary = document.getElementById("wifi-speed-primary");
    const secondary = document.getElementById("wifi-speed-secondary");
    const live = document.getElementById("wifi-speed-live");
    const progressWrap = document.getElementById("wifi-speed-progress");
    const progressBar = document.getElementById("wifi-speed-progress-bar");
    const downloadEl = document.getElementById("wifi-speed-download");
    const uploadEl = document.getElementById("wifi-speed-upload");
    const latencyEl = document.getElementById("wifi-speed-latency");

    if (!arena || !primary || !downloadEl || !uploadEl || !latencyEl) return;

    window.__wifiSpeedMountAbort?.abort();
    window.__wifiSpeedMountAbort = new AbortController();
    const mountSignal = window.__wifiSpeedMountAbort.signal;

    let activeTestAbortController = null;
    let isTestRunning = false;
    let phaseProgressTimer = null;

    const resetWifiSpeedStatsToIdle = () => {
      downloadEl.textContent = WIFI_SPEED_IDLE_DOWNLOAD;
      uploadEl.textContent = WIFI_SPEED_IDLE_UPLOAD;
      latencyEl.textContent = WIFI_SPEED_IDLE_LATENCY;
    };

    const resetProgressBarFill = () => {
      if (!progressBar) return;
      progressBar.style.transition = "none";
      progressBar.style.transform = "scaleX(0)";
    };

    const clearPhaseProgressTimer = () => {
      if (phaseProgressTimer == null) return;
      clearTimeout(phaseProgressTimer);
      phaseProgressTimer = null;
    };

    const startSmoothPhaseProgress = (durationMs) => {
      if (!progressBar) return;
      clearPhaseProgressTimer();
      resetProgressBarFill();
      const reducedMotion =
        typeof isReducedMotionEnabled === "function" && isReducedMotionEnabled();
      const ms = reducedMotion ? 0 : durationMs;
      if (ms <= 0) {
        progressBar.style.transform = "scaleX(1)";
        return;
      }
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          progressBar.style.transition = `transform ${ms}ms linear`;
          progressBar.style.transform = "scaleX(1)";
        });
      });
      phaseProgressTimer = setTimeout(() => {
        phaseProgressTimer = null;
      }, ms);
    };

    const hideLiveSpeed = () => {
      if (!live) return;
      live.classList.add("hidden");
      live.classList.remove("cps-tester-primary--score");
      live.hidden = true;
      live.setAttribute("aria-hidden", "true");
    };

    const showLiveSpeed = (text, phaseLabel) => {
      if (!live) return;
      live.classList.remove("hidden");
      live.classList.add("cps-tester-primary--score");
      live.hidden = false;
      live.setAttribute("aria-hidden", "false");
      if (text != null) live.textContent = text;
      primary.classList.add("hidden");
      primary.hidden = true;
      if (secondary) {
        secondary.hidden = !phaseLabel;
        secondary.textContent = phaseLabel || "";
      }
    };

    const resetUiForRun = () => {
      downloadEl.textContent = "…";
      uploadEl.textContent = "…";
      latencyEl.textContent = "…";
      progressWrap.hidden = false;
      progressWrap.setAttribute("aria-hidden", "false");
      resetProgressBarFill();
      setArenaState(arena, "running");
    };

    const returnArenaToIdle = (errorSubtext) => {
      setArenaState(arena, "idle");
      clearPhaseProgressTimer();
      progressWrap.hidden = true;
      progressWrap.setAttribute("aria-hidden", "true");
      resetProgressBarFill();
      hideLiveSpeed();
      primary.hidden = false;
      primary.classList.remove("hidden");
      primary.textContent = "Click to start";
      if (secondary) {
        secondary.hidden = !errorSubtext;
        secondary.textContent = errorSubtext || "";
      }
    };

    const runTest = async () => {
      if (isTestRunning) return;
      if (!canRunNetworkTest()) {
        primary.textContent = "Open this site over HTTP(S) to run a speed test";
        secondary.hidden = false;
        secondary.textContent = "File:// and offline previews cannot reach the test servers.";
        return;
      }

      activeTestAbortController?.abort();
      activeTestAbortController = new AbortController();
      const testAbortSignal = activeTestAbortController.signal;

      isTestRunning = true;
      resetUiForRun();

      try {
        arena.classList.add("wifi-speed-arena--download");
        showLiveSpeed(WIFI_SPEED_IDLE_DOWNLOAD, LABEL_MEASURING_DOWNLOAD);
        startSmoothPhaseProgress(PHASE_DURATION_MS);
        const downloadBps = await measureDownload(testAbortSignal, PHASE_DURATION_MS, (bps) => {
          const label = formatMbps(bps);
          showLiveSpeed(label, LABEL_MEASURING_DOWNLOAD);
          downloadEl.textContent = label;
        });
        downloadEl.textContent = formatMbps(downloadBps);

        arena.classList.remove("wifi-speed-arena--download");
        arena.classList.add("wifi-speed-arena--upload");
        showLiveSpeed(WIFI_SPEED_IDLE_UPLOAD, LABEL_MEASURING_UPLOAD);
        startSmoothPhaseProgress(PHASE_DURATION_MS);
        const uploadBps = await measureUpload(testAbortSignal, PHASE_DURATION_MS, (bps) => {
          const label = formatMbps(bps);
          showLiveSpeed(label, LABEL_MEASURING_UPLOAD);
          uploadEl.textContent = label;
        });
        uploadEl.textContent = formatMbps(uploadBps);

        returnArenaToIdle();

        try {
          const latency = await measureLatency(testAbortSignal);
          latencyEl.textContent = formatLatency(latency);
        } catch (latencyErr) {
          if (latencyErr?.name === "AbortError") throw latencyErr;
          latencyEl.textContent = WIFI_SPEED_IDLE_LATENCY;
        }
      } catch (err) {
        if (err?.name === "AbortError") {
          resetWifiSpeedStatsToIdle();
          returnArenaToIdle();
          return;
        }
        const errorSubtext =
          err?.message === "Failed to fetch" || err?.message?.includes("fetch")
            ? "Network blocked or unreachable. Check connection, VPN, or ad blockers."
            : "Something went wrong during the test.";
        resetWifiSpeedStatsToIdle();
        returnArenaToIdle(errorSubtext);
      } finally {
        isTestRunning = false;
        arena.classList.remove("wifi-speed-arena--download", "wifi-speed-arena--upload");
      }
    };

    const onArenaClick = () => {
      if (isTestRunning) return;
      void runTest();
    };

    arena.addEventListener("click", onArenaClick, { signal: mountSignal });

    const teardown = () => {
      clearPhaseProgressTimer();
      activeTestAbortController?.abort();
      activeTestAbortController = null;
      window.__wifiSpeedMountAbort?.abort();
      window.__wifiSpeedMountAbort = undefined;
      window.__wifiSpeedMounted = false;
      window.teardownWifiSpeedPage = undefined;
    };

    window.teardownWifiSpeedPage = teardown;
    window.__wifiSpeedMounted = true;
  }

  window.initWifiSpeedPage = initWifiSpeedPage;
})();