// Tiny tween helper used for camera flights (and any eased animation).
// createTween({ duration, easing, onUpdate, onComplete }) returns an object
// you step forward with update(dt) until it reports finished.

export function linear(k) {
  return k;
}

export function easeOutCubic(k) {
  return 1 - Math.pow(1 - k, 3);
}

export function easeInOutCubic(k) {
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
}

export function createTween({ duration = 1, easing = easeInOutCubic, onUpdate, onComplete } = {}) {
  let elapsed = 0;
  let finished = false;
  return {
    get finished() {
      return finished;
    },
    update(dt) {
      if (finished) return true;
      elapsed += dt;
      const k = duration > 0 ? Math.min(elapsed / duration, 1) : 1;
      if (onUpdate) onUpdate(easing(k), k);
      if (k >= 1) {
        finished = true;
        if (onComplete) onComplete();
      }
      return finished;
    },
    cancel() {
      finished = true;
    },
  };
}
