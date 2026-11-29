import { PerspectiveCamera, Vector3 } from 'three';
import { EARTH_RADIUS_KM } from './geo';

export interface ScreenPoint {
  x: number;
  y: number;
  depth: number;
}

const projected = new Vector3();

/** Projects a world point to CSS pixels; null when off-screen or hidden by the Earth. */
export function projectVisible(point: Vector3, camera: PerspectiveCamera, width: number, height: number, margin = 0): ScreenPoint | null {
  const c = camera.position;
  const dx = point.x - c.x;
  const dy = point.y - c.y;
  const dz = point.z - c.z;
  const distance = Math.hypot(dx, dy, dz);
  const b = (c.x * dx + c.y * dy + c.z * dz) / distance;
  const cc = c.lengthSq() - EARTH_RADIUS_KM * EARTH_RADIUS_KM;
  const disc = b * b - cc;
  if (disc > 0) {
    const t = -b - Math.sqrt(disc);
    if (t > 0 && t < distance - 0.05) return null;
  }
  projected.copy(point).project(camera);
  if (projected.z > 1 || projected.z < -1) return null;
  const x = (projected.x + 1) * 0.5 * width;
  const y = (1 - projected.y) * 0.5 * height;
  if (x < -margin || y < -margin || x > width + margin || y > height + margin) return null;
  return { x, y, depth: distance };
}

export interface LabelRequest {
  text: string;
  sub?: string;
  x: number;
  y: number;
  priority: number;
  color: string;
  kind: 'airport' | 'aircraft' | 'satellite' | 'station';
}

export interface Highlight {
  x: number;
  y: number;
  title: string;
  subtitle: string;
  color: string;
  pulse: boolean;
}

export class LabelOverlay {
  readonly canvas = document.createElement('canvas');
  private context: CanvasRenderingContext2D;
  private width = 1;
  private height = 1;
  private ratio = 1;

  constructor(parent: HTMLElement) {
    this.canvas.className = 'globe-overlay';
    this.canvas.setAttribute('aria-hidden', 'true');
    parent.appendChild(this.canvas);
    this.context = this.canvas.getContext('2d')!;
  }

  resize(width: number, height: number, ratio: number) {
    this.width = width;
    this.height = height;
    this.ratio = Math.min(2, ratio);
    this.canvas.width = Math.round(width * this.ratio);
    this.canvas.height = Math.round(height * this.ratio);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
  }

  draw(labels: LabelRequest[], highlights: Highlight[], hover: { x: number; y: number } | null, time: number) {
    const ctx = this.context;
    ctx.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.textBaseline = 'middle';

    const cell = 18;
    const columns = Math.ceil(this.width / cell) + 1;
    const occupied = new Uint8Array(columns * (Math.ceil(this.height / cell) + 1));
    const reserve = (x: number, y: number, w: number, h: number) => {
      const x0 = Math.max(0, Math.floor(x / cell));
      const x1 = Math.floor((x + w) / cell);
      const y0 = Math.max(0, Math.floor(y / cell));
      const y1 = Math.floor((y + h) / cell);
      for (let gy = y0; gy <= y1; gy++) {
        for (let gx = x0; gx <= x1; gx++) {
          if (occupied[gy * columns + gx]) return false;
        }
      }
      for (let gy = y0; gy <= y1; gy++) {
        for (let gx = x0; gx <= x1; gx++) occupied[gy * columns + gx] = 1;
      }
      return true;
    };

    for (const highlight of highlights) reserve(highlight.x + 14, highlight.y - 22, 160, 40);

    labels.sort((a, b) => b.priority - a.priority);
    for (const label of labels) {
      const font = label.kind === 'airport' ? '500 10.5px "DM Sans", -apple-system, sans-serif' : '500 11px "DM Sans", -apple-system, sans-serif';
      ctx.font = font;
      const width = ctx.measureText(label.text).width;
      const x = label.x + (label.kind === 'airport' ? 8 : 10);
      const y = label.y - (label.kind === 'airport' ? 0 : 8);
      if (!reserve(x - 2, y - 7, width + 4, 14)) continue;
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(10, 11, 13, 0.88)';
      ctx.strokeText(label.text, x, y);
      ctx.fillStyle = label.color;
      ctx.fillText(label.text, x, y);
    }

    if (hover) {
      ctx.beginPath();
      ctx.arc(hover.x, hover.y, 10, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(116, 206, 255, 0.65)';
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }

    for (const highlight of highlights) {
      const pulse = highlight.pulse ? (Math.sin(time * 3.6) + 1) / 2 : 0;
      const halo = ctx.createRadialGradient(highlight.x, highlight.y, 2, highlight.x, highlight.y, 22 + pulse * 8);
      halo.addColorStop(0, 'rgba(116, 206, 255, 0.36)');
      halo.addColorStop(0.5, 'rgba(82, 178, 255, 0.14)');
      halo.addColorStop(1, 'rgba(60, 147, 255, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(highlight.x, highlight.y, 22 + pulse * 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(highlight.x, highlight.y, 12 + pulse * 4, 0, Math.PI * 2);
      ctx.strokeStyle = highlight.color;
      ctx.globalAlpha = 0.9 - pulse * 0.45;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.globalAlpha = 1;

      const boxX = highlight.x + 22;
      const boxY = highlight.y - 22;
      ctx.font = '500 12px "DM Sans", -apple-system, sans-serif';
      const titleWidth = ctx.measureText(highlight.title).width;
      ctx.font = '400 10.5px "DM Sans", -apple-system, sans-serif';
      const subWidth = ctx.measureText(highlight.subtitle).width;
      const boxWidth = Math.max(titleWidth, subWidth) + 24;
      const boxHeight = 42;
      ctx.fillStyle = 'rgba(14, 16, 20, 0.9)';
      ctx.strokeStyle = 'rgba(116, 206, 255, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxWidth, boxHeight, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#eef1f6';
      ctx.font = '500 12px "DM Sans", -apple-system, sans-serif';
      ctx.fillText(highlight.title, boxX + 12, boxY + 15);
      ctx.fillStyle = '#8e95a2';
      ctx.font = '400 10.5px "DM Sans", -apple-system, sans-serif';
      ctx.fillText(highlight.subtitle, boxX + 12, boxY + 30);
    }
  }

  dispose() {
    this.canvas.remove();
  }
}
