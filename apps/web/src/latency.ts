export interface LatencySummary {
  count: number;
  median: number;
  p95: number;
  max: number;
}

const EVENTS = ['keydown', 'compositionupdate'] as const;

/**
 * 입력 이벤트가 생긴 때부터 그 결과를 그린 다음 프레임까지의 시간을 잰다.
 * 글자의 내용은 남기지 않고 시간만 모은다.
 */
export function measureLatency(element: HTMLElement, onChange: () => void) {
  let samples: number[] = [];
  let startedAt: number | null = null;

  const record = (event: Event) => {
    if (startedAt !== null) return;
    startedAt = event.timeStamp;

    // 그리기 직전에 실행되는 콜백에서 메시지를 보내면 그린 뒤에 받는다.
    requestAnimationFrame(() => {
      const channel = new MessageChannel();
      channel.port1.onmessage = () => {
        if (startedAt !== null) samples.push(performance.now() - startedAt);
        startedAt = null;
        channel.port1.close();
        onChange();
      };
      channel.port2.postMessage(null);
    });
  };

  for (const name of EVENTS) element.addEventListener(name, record, { capture: true });

  return {
    summarize(): LatencySummary {
      const sorted = [...samples].sort((a, b) => a - b);
      const at = (ratio: number) => sorted[Math.max(0, Math.ceil(sorted.length * ratio) - 1)] ?? 0;
      return { count: sorted.length, median: at(0.5), p95: at(0.95), max: at(1) };
    },
    reset() {
      samples = [];
      onChange();
    },
    stop() {
      for (const name of EVENTS) element.removeEventListener(name, record, { capture: true });
    },
  };
}

export type LatencyMeter = ReturnType<typeof measureLatency>;
