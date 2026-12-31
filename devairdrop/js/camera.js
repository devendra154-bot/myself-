// The optional camera. Nothing here runs, and MediaPipe is not loaded, until the person presses "Use hand gestures".
// The video goes from the camera to the hand reader on this page and nowhere else.

const READ_EVERY_MS = 66; // About 15 readings a second.

const here = (path) => new URL(path, import.meta.url).href;

/** 'denied', 'none', 'busy', 'unsupported' or 'failed' */
export function cameraProblem(error) {
  switch (error?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'denied';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'none';
    case 'NotReadableError':
    case 'AbortError':
      return 'busy';
    case 'NotSupportedError':
    case 'TypeError':
      return 'unsupported';
    default:
      return 'failed';
  }
}

let reader = null; // { hands, delegate }: kept, so turning the camera on again is quick.

async function loadHands(delegates) {
  const { FilesetResolver, HandLandmarker } = await import('../vendor/vision_bundle.mjs');
  const files = await FilesetResolver.forVisionTasks(here('../vendor/wasm'));
  let problem;
  for (const delegate of delegates) {
    try {
      const hands = await HandLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: here('../vendor/hand_landmarker.task'), delegate },
        runningMode: 'VIDEO',
        numHands: 1,
      });
      return { hands, delegate };
    } catch (error) {
      problem = error;
    }
  }
  throw problem;
}

/**
 * Starts the camera and calls onPoints(points or null, time) about 15 times a second.
 * Returns { stop, ready }. `ready` rejects with an error for cameraProblem(); onEnd says the camera went away later.
 */
export function startCamera({ video, onPoints, onEnd }) {
  let stopped = false;
  let stream = null;
  let timer = 0;
  let lastFrame = -1;

  function stop() {
    stopped = true;
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', onVisibility);
    for (const track of stream?.getTracks() ?? []) track.stop();
    video.srcObject = null;
  }

  function fail(error) {
    if (stopped) return;
    stop();
    onEnd(error);
  }

  function onVisibility() {
    clearTimeout(timer);
    if (!document.hidden && !stopped) read();
  }

  async function read() {
    if (stopped || document.hidden) return;
    const began = performance.now();
    if (video.readyState >= 2 && video.currentTime !== lastFrame) {
      lastFrame = video.currentTime;
      try {
        const { worldLandmarks } = reader.hands.detectForVideo(video, began);
        onPoints(worldLandmarks[0] ?? null, began);
      } catch (error) {
        const broken = reader;
        reader = null;
        try { broken.hands.close(); } catch { /* It is broken anyway. */ }
        if (broken.delegate === 'CPU') { fail(error); return; }
        try { reader = await loadHands(['CPU']); } catch (second) { fail(second); return; }
      }
    }
    if (stopped || document.hidden) return;
    clearTimeout(timer);
    timer = setTimeout(read, Math.max(10, READ_EVERY_MS - (performance.now() - began)));
  }

  async function begin() {
    if (!navigator.mediaDevices?.getUserMedia || typeof WebAssembly !== 'object') {
      throw new DOMException('No camera access in this browser', 'NotSupportedError');
    }
    const media = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
    });
    stream = media;
    if (stopped) { stop(); return; }
    for (const track of media.getTracks()) {
      track.addEventListener('ended', () => fail(new DOMException('The camera stopped', 'NotReadableError')));
    }
    video.srcObject = media;
    await video.play();
    try {
      reader ??= await loadHands(['GPU', 'CPU']);
    } catch (error) {
      throw new Error('The hand reader did not load', { cause: error });
    }
    if (stopped) return;
    document.addEventListener('visibilitychange', onVisibility);
    read();
  }

  const ready = begin().catch((error) => {
    if (stopped) return;
    stop();
    throw error;
  });
  return { stop, ready };
}
