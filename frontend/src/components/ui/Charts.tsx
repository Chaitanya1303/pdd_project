import React, { useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { useTheme, useThemedStyles } from "../../context/ThemeContext";
import { Fonts, type ThemePalette } from "../../theme/tokens";

/**
 * Smooth count-up animation for real numeric indicators.
 */
export function AnimatedNumber({
  value,
  suffix = "",
  style,
}: {
  value: number;
  suffix?: string;
  style?: any;
}) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    let frame = 0;
    const startVal = display;
    const diff = value - startVal;
    if (diff === 0) return;
    const steps = 16;
    let step = 0;

    const tick = () => {
      step++;
      const progress = Math.min(1, step / steps);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round((startVal + diff * eased) * 10) / 10);
      if (step < steps) {
        frame = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const formatted = Number.isInteger(value) ? Math.round(display) : display.toFixed(1);
  return (
    <Text style={style}>
      {formatted}
      {suffix}
    </Text>
  );
}

/**
 * Spatial glass progress ring gauge using the signature lime -> mint -> teal gradient.
 */
export function MetricRing({
  value,
  max = 100,
  size = 86,
  strokeWidth = 8,
  label,
  sublabel,
}: {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  label: string;
  sublabel?: string;
}) {
  const { palette: C } = useTheme();
  const styles = useThemedStyles(createStyles);
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct);

  return (
    <View style={styles.ringWrap}>
      <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
        <Svg width={size} height={size}>
          <Defs>
            <LinearGradient id="ringBioGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor={C.lime} />
              <Stop offset="50%" stopColor="#8EF0D6" />
              <Stop offset="100%" stopColor="#45CBB5" />
            </LinearGradient>
          </Defs>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="rgba(255,255,255,0.10)"
            strokeWidth={strokeWidth}
            fill="none"
          />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="url(#ringBioGrad)"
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
 * Interactive SVG trend line chart with point tooltips and uninterpolated null gaps.
 */
export function TrendLineChart({
  values,
  labels,
  maxValue = 10,
  height = 140,
  unit = "",
}: {
  values: Array<number | null>;
  labels?: string[];
  maxValue?: number;
  height?: number;
  unit?: string;
}) {
  const { palette: C } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const width = 340;
  const padX = 14;
  const padY = 14;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const points = values.map((v, idx) => {
    const x = values.length <= 1 ? padX + innerW / 2 : padX + (idx * innerW) / (values.length - 1);
    const y =
      v === null ? null : padY + innerH - (Math.max(0, Math.min(maxValue, v)) / maxValue) * innerH;
    return { x, y, v, label: labels?.[idx] || `Day ${idx + 1}` };
  });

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
  const activePoint = selectedIdx !== null ? points[selectedIdx] : null;

  return (
    <View style={styles.chartBox}>
      {activePoint && activePoint.v !== null ? (
        <View style={styles.tooltipBanner}>
          <Text style={styles.tooltipText}>
            {activePoint.label}: {activePoint.v}
            {unit}
          </Text>
        </View>
      ) : null}

      {!hasData ? (
        <View style={[styles.emptyChart, { height }]}>
          <Text style={styles.emptyChartText}>No recorded values in this window yet</Text>
        </View>
      ) : (
        <View>
          <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
            <Defs>
              <LinearGradient id="bioLineGrad" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0%" stopColor={C.lime} stopOpacity="1" />
                <Stop offset="50%" stopColor="#8EF0D6" stopOpacity="1" />
                <Stop offset="100%" stopColor="#45CBB5" stopOpacity="1" />
              </LinearGradient>
            </Defs>
            {[0.25, 0.5, 0.75].map((ratio) => (
              <Path
                key={ratio}
                d={`M ${padX} ${(padY + innerH * ratio).toFixed(1)} L ${(width - padX).toFixed(1)} ${(padY + innerH * ratio).toFixed(1)}`}
                stroke="rgba(255,255,255,0.09)"
                strokeWidth={1}
                strokeDasharray="4 4"
              />
            ))}
            {pathD ? (
              <Path
                d={pathD.trim()}
                stroke="url(#bioLineGrad)"
                strokeWidth={2.5}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null}
            {points.map((pt, i) =>
              pt.y !== null ? (
                <Circle
                  key={i}
                  cx={pt.x}
                  cy={pt.y}
                  r={selectedIdx === i ? 5 : 3.5}
                  fill={selectedIdx === i ? C.lime : C.bg}
                  stroke={C.mint}
                  strokeWidth={2}
                />
              ) : null
            )}
          </Svg>
          {/* Interactive tap/hover columns for tooltips */}
          <View style={styles.hitOverlay}>
            {points.map((pt, i) => (
              <Pressable
                key={i}
                style={{ flex: 1, height: "100%" }}
                onPress={() => setSelectedIdx(pt.v !== null ? i : null)}
                // @ts-ignore web hover
                onMouseEnter={() => {
                  if (pt.v !== null) setSelectedIdx(i);
                }}
              />
            ))}
          </View>
        </View>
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
 * Horizontal indicator bar for Gap Analyzer & Biomarker ranges.
 */
export function HorizontalBar({
  label,
  valueText,
  ratio,
  color,
}: {
  label: string;
  valueText: string;
  ratio: number;
  color?: string;
}) {
  const { palette: C } = useTheme();
  const styles = useThemedStyles(createStyles);
  const barColor = color || C.mint;
  const clamped = Math.max(0, Math.min(1, ratio));
  return (
    <View style={styles.barWrap}>
      <View style={styles.barHead}>
        <Text style={styles.barLabel}>{label}</Text>
        <Text style={styles.barVal}>{valueText}</Text>
      </View>
      <View style={styles.barTrack}>
        <View
          style={[styles.barFill, { width: `${Math.round(clamped * 100)}%`, backgroundColor: barColor }]}
        />
      </View>
    </View>
  );
}

export function SkeletonBlock({
  height = 18,
  width = "100%",
}: {
  height?: number;
  width?: number | string;
}) {
  const styles = useThemedStyles(createStyles);
  const opacity = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.75, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.35, duration: 700, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [opacity]);

  return <Animated.View style={[styles.skeleton, { height, width: width as any, opacity }]} />;
}

const createStyles = (C: ThemePalette, isLight: boolean) =>
  StyleSheet.create({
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
  tooltipBanner: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(165, 243, 209, 0.16)",
    borderWidth: 1,
    borderColor: C.borderMint,
    marginBottom: 6,
  },
  tooltipText: {
    fontSize: 12,
    fontWeight: "700",
    color: C.mint,
  },
  hitOverlay: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: "row",
  },
  emptyChart: {
    borderRadius: 12,
    backgroundColor: isLight ? "rgba(16, 61, 53, 0.04)" : "rgba(255,255,255,0.04)",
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
    backgroundColor: isLight ? "rgba(16, 61, 53, 0.12)" : "rgba(255,255,255,0.10)",
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    borderRadius: 999,
  },
  skeleton: {
    borderRadius: 10,
    backgroundColor: isLight ? "rgba(16, 61, 53, 0.12)" : "rgba(255,255,255,0.10)",
  },
  });
