import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { C, Fonts } from "../../theme/tokens";

/**
 * Clean progress ring gauge for coverage & habit completion metrics.
 */
export function MetricRing({
  value,
  max = 100,
  size = 84,
  strokeWidth = 8,
  label,
  sublabel,
  color = C.emerald,
}: {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  label: string;
  sublabel?: string;
  color?: string;
}) {
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct);

  return (
    <View style={styles.ringWrap}>
      <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
        <Svg width={size} height={size}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={C.tint}
            strokeWidth={strokeWidth}
            fill="none"
          />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={`${circumference}`}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            rotation="-90"
            origin={`${size / 2}, ${size / 2}`}
          />
        </Svg>
        <View style={styles.ringCenter}>
          <Text style={styles.ringVal}>{label}</Text>
        </View>
      </View>
      {sublabel ? <Text style={styles.ringSub}>{sublabel}</Text> : null}
    </View>
  );
}

/**
 * Crisp SVG trend line chart that skips null values cleanly without interpolating missing days.
 */
export function TrendLineChart({
  values,
  labels,
  maxValue = 10,
  height = 140,
  color = C.emerald,
}: {
  values: Array<number | null>;
  labels?: string[];
  maxValue?: number;
  height?: number;
  color?: string;
}) {
  const width = 340;
  const padX = 14;
  const padY = 14;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const points = values.map((v, idx) => {
    const x = values.length <= 1 ? padX + innerW / 2 : padX + (idx * innerW) / (values.length - 1);
    const y =
      v === null ? null : padY + innerH - (Math.max(0, Math.min(maxValue, v)) / maxValue) * innerH;
    return { x, y, v };
  });

  // Build path segments skipping null gaps
  let pathD = "";
  let inSegment = false;
  for (const pt of points) {
    if (pt.y === null) {
      inSegment = false;
      continue;
    }
    pathD += `${inSegment ? "L" : "M"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)} `;
    inSegment = true;
  }

  const hasData = points.some((p) => p.y !== null);

  return (
    <View style={styles.chartBox}>
      {!hasData ? (
        <View style={[styles.emptyChart, { height }]}>
          <Text style={styles.emptyChartText}>No recorded values in this window yet</Text>
        </View>
      ) : (
        <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
          <Defs>
            <LinearGradient id="emeraldGrad" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor={color} stopOpacity="1" />
              <Stop offset="100%" stopColor={C.emeraldLight} stopOpacity="1" />
            </LinearGradient>
          </Defs>
          {[0.25, 0.5, 0.75].map((ratio) => (
            <Path
              key={ratio}
              d={`M ${padX} ${(padY + innerH * ratio).toFixed(1)} L ${(width - padX).toFixed(1)} ${(padY + innerH * ratio).toFixed(1)}`}
              stroke={C.border}
              strokeWidth={1}
              strokeDasharray="4 4"
            />
          ))}
          {pathD ? (
            <Path
              d={pathD.trim()}
              stroke="url(#emeraldGrad)"
              strokeWidth={2.5}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}
          {points.map((pt, i) =>
            pt.y !== null ? (
              <Circle key={i} cx={pt.x} cy={pt.y} r={3.5} fill="#FFFFFF" stroke={color} strokeWidth={2} />
            ) : null
          )}
        </Svg>
      )}
      {labels && labels.length > 0 ? (
        <View style={styles.labelRow}>
          <Text style={styles.axisLabel}>{labels[0]}</Text>
          <Text style={styles.axisLabel}>{labels[Math.floor(labels.length / 2)]}</Text>
          <Text style={styles.axisLabel}>{labels[labels.length - 1]}</Text>
        </View>
      ) : null}
    </View>
  );
}

/**
 * Horizontal indicator bar for Gap Analyzer & Overview metrics.
 */
export function HorizontalBar({
  label,
  valueText,
  ratio,
  color = C.emerald,
}: {
  label: string;
  valueText: string;
  ratio: number;
  color?: string;
}) {
  const clamped = Math.max(0, Math.min(1, ratio));
  return (
    <View style={styles.barWrap}>
      <View style={styles.barHead}>
        <Text style={styles.barLabel}>{label}</Text>
        <Text style={styles.barVal}>{valueText}</Text>
      </View>
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${Math.round(clamped * 100)}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

/**
 * Subtle skeleton loader block for async operations.
 */
export function SkeletonBlock({ height = 18, width = "100%" }: { height?: number; width?: number | string }) {
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.9, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 700, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [opacity]);

  return <Animated.View style={[styles.skeleton, { height, width: width as any, opacity }]} />;
}

const styles = StyleSheet.create({
  ringWrap: {
    alignItems: "center",
    gap: 6,
  },
  ringCenter: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  ringVal: {
    fontSize: 16,
    fontWeight: "700",
    color: C.dark,
    fontFamily: Fonts.display,
  },
  ringSub: {
    fontSize: 12,
    fontWeight: "600",
    color: C.muted,
    textAlign: "center",
  },
  chartBox: {
    width: "100%",
  },
  emptyChart: {
    borderRadius: 12,
    backgroundColor: C.tint,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
  },
  emptyChartText: {
    fontSize: 13,
    color: C.muted,
    fontWeight: "500",
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
    paddingHorizontal: 4,
  },
  axisLabel: {
    fontSize: 11,
    color: C.muted,
  },
  barWrap: {
    marginBottom: 12,
  },
  barHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  barLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: C.dark,
  },
  barVal: {
    fontSize: 13,
    fontWeight: "600",
    color: C.muted,
  },
  barTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: C.tint,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    borderRadius: 999,
  },
  skeleton: {
    borderRadius: 8,
    backgroundColor: C.tint,
  },
});
