export interface Detection {
  frameId: number;
  name: string;
  confidence: number;
  xmin: number;
  ymin: number;
  xmax: number;
  ymax: number;
}

export interface Stats {
  detections: Detection[];
  totalDetections: number;
  totalFrames: number;
  classCounts: Record<string, number>;
  classConfidences: Record<string, number[]>;
  frameDetectionCounts: Record<number, number>;
  confidenceBuckets: Record<string, number>;
}

export async function parseResultXml(): Promise<Stats> {
  const res = await fetch('/result.xml');
  const text = await res.text();

  const parser = new DOMParser();
  const doc = parser.parseFromString(text, 'application/xml');

  const images = doc.querySelectorAll('image');
  const detections: Detection[] = [];
  const frames = new Set<number>();
  const classCounts: Record<string, number> = {};
  const classConfidences: Record<string, number[]> = {};
  const frameDetectionCounts: Record<number, number> = {};
  const confidenceBuckets: Record<string, number> = {
    '0.4-0.5': 0,
    '0.5-0.6': 0,
    '0.6-0.7': 0,
    '0.7-0.8': 0,
    '0.8-0.9': 0,
    '0.9-1.0': 0,
  };

  images.forEach((img) => {
    const frameId = parseInt(img.getAttribute('id') ?? '0', 10);
    frames.add(frameId);

    const objects = img.querySelectorAll('object');
    objects.forEach((obj) => {
      const name = obj.querySelector('name')?.textContent ?? 'unknown';
      const confidence = parseFloat(obj.querySelector('confidence')?.textContent ?? '0');
      const xmin = parseInt(obj.querySelector('xmin')?.textContent ?? '0', 10);
      const ymin = parseInt(obj.querySelector('ymin')?.textContent ?? '0', 10);
      const xmax = parseInt(obj.querySelector('xmax')?.textContent ?? '0', 10);
      const ymax = parseInt(obj.querySelector('ymax')?.textContent ?? '0', 10);

      detections.push({ frameId, name, confidence, xmin, ymin, xmax, ymax });

      classCounts[name] = (classCounts[name] ?? 0) + 1;
      if (!classConfidences[name]) classConfidences[name] = [];
      classConfidences[name].push(confidence);

      frameDetectionCounts[frameId] = (frameDetectionCounts[frameId] ?? 0) + 1;

      const bucket =
        confidence < 0.5 ? '0.4-0.5' :
        confidence < 0.6 ? '0.5-0.6' :
        confidence < 0.7 ? '0.6-0.7' :
        confidence < 0.8 ? '0.7-0.8' :
        confidence < 0.9 ? '0.8-0.9' : '0.9-1.0';
      confidenceBuckets[bucket]++;
    });
  });

  return {
    detections,
    totalDetections: detections.length,
    totalFrames: frames.size,
    classCounts,
    classConfidences,
    frameDetectionCounts,
    confidenceBuckets,
  };
}
