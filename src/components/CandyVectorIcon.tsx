import React, { useEffect, useRef } from 'react';
import { drawCandyVector } from '../game/candyVectors';
import type { CandyId } from '../game/types';

interface CandyVectorIconProps {
  candyId: CandyId;
  size?: number;
  colorblind?: boolean;
  className?: string;
}

export const CandyVectorIcon: React.FC<CandyVectorIconProps> = ({
  candyId,
  size = 48,
  colorblind = false,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.max(2, Math.min(window.devicePixelRatio || 1, 3));
    const px = Math.round(size * dpr);
    if (canvas.width !== px || canvas.height !== px) {
      canvas.width = px;
      canvas.height = px;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, px, px);
    ctx.scale(dpr, dpr);
    drawCandyVector(ctx, candyId, size, colorblind);
  }, [candyId, size, colorblind]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      aria-hidden="true"
      className={className}
      style={{ width: size, height: size }}
    />
  );
};
