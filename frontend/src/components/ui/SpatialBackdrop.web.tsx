import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

interface NodePt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

/**
 * Lightweight Web molecular network + cursor-responsive radial mint spotlight.
 * Respects prefers-reduced-motion and cleans up all listeners on unmount.
 */
export function SpatialBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cursor, setCursor] = useState({ x: 50, y: 20 });
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    setReducedMotion(Boolean(mq?.matches));

    const onMove = (e: PointerEvent) => {
      if (mq?.matches) return;
      const x = Math.round((e.clientX / Math.max(1, window.innerWidth)) * 100);
      const y = Math.round((e.clientY / Math.max(1, window.innerHeight)) * 100);
      setCursor({ x, y });
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useEffect(() => {
    if (reducedMotion || typeof window === "undefined") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const nodes: NodePt[] = Array.from({ length: 20 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      r: 1.5 + Math.random() * 1.5,
    }));

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        a.x += a.vx;
        a.y += a.vy;
        if (a.x < 0 || a.x > canvas.width) a.vx *= -1;
        if (a.y < 0 || a.y > canvas.height) a.vy *= -1;

        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(165, 243, 209, 0.26)";
        ctx.fill();

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 150) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(84, 220, 192, ${(1 - dist / 150) * 0.12})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [reducedMotion]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Cursor-responsive soft mint spotlight */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(520px circle at ${cursor.x}% ${cursor.y}%, rgba(84, 220, 192, 0.11), transparent 65%)`,
          transition: reducedMotion ? "none" : "background 120ms ease-out",
        }}
      />
      {/* Gentle pulsing ambient orbs */}
      <div
        className="glow-orb-pulse"
        style={{
          position: "absolute",
          top: -90,
          right: "10%",
          width: 340,
          height: 340,
          borderRadius: "50%",
          background: "rgba(165, 243, 209, 0.08)",
          filter: "blur(70px)",
        }}
      />
      <div
        className="glow-orb-pulse"
        style={{
          position: "absolute",
          bottom: -100,
          left: "12%",
          width: 300,
          height: 300,
          borderRadius: "50%",
          background: "rgba(215, 245, 165, 0.06)",
          filter: "blur(80px)",
        }}
      />
      {!reducedMotion ? (
        <canvas
          ref={canvasRef}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
        />
      ) : null}
    </View>
  );
}
