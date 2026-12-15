import React, { useEffect, useRef } from "react";
import { View, Animated, StyleSheet } from "react-native";
import Svg, { Path, Circle, Defs, LinearGradient, Stop } from "react-native-svg";

const AnimatedPath = Animated.createAnimatedComponent(Path);

interface LineChartGlowProps {
  data?: number[];
  color?: string;
  glowColor?: string;
}

export const LineChartGlow: React.FC<LineChartGlowProps> = ({
  data = [62, 68, 64, 72, 78, 75, 82],
  color = "#D4860B", // ACCENT.gold (C.amber)
  glowColor = "rgba(212, 134, 11, 0.4)", // ACCENT.gold with opacity
}) => {
  const w = 320;
  const h = 140;
  const pad = 12;
  const max = 100;
  const min = 50;

  // Calculate points
  const pts = data.map((v, i) => {
    const x = pad + (i * (w - pad * 2)) / (data.length - 1);
    const y = h - pad - ((v - min) / (max - min)) * (h - pad * 2);
    return [x, y] as const;
  });

  // Build curved bezier path
  const path = pts.reduce((acc, [x, y], i) => {
    if (i === 0) return `M ${x},${y}`;
    const [px, py] = pts[i - 1];
    const cx = (px + x) / 2;
    return acc + ` C ${cx},${py} ${cx},${y} ${x},${y}`;
  }, "");

  // Build closed area path for fill gradient
  const area = `${path} L ${pts[pts.length - 1][0]},${h} L ${pts[0][0]},${h} Z`;

  // Animation values
  const strokeOffset = useRef(new Animated.Value(350)).current;
  const areaOpacity = useRef(new Animated.Value(0)).current;
  const dotsOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Reset values
    strokeOffset.setValue(350);
    areaOpacity.setValue(0);
    dotsOpacity.setValue(0);

    // Sequence anim: Draw stroke, then fade in area & dots
    Animated.sequence([
      Animated.timing(strokeOffset, {
        toValue: 0,
        duration: 1200,
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.timing(areaOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(dotsOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [data]);

  return (
    <View style={styles.container}>
      <Svg viewBox={`0 0 ${w} ${h}`} style={styles.svg}>
        <Defs>
          <LinearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={color} stopOpacity={0.4} />
            <Stop offset="100%" stopColor={color} stopOpacity={0} />
          </LinearGradient>
        </Defs>

        {/* Animated Area Gradient Path */}
        <AnimatedPath
          d={area}
          fill="url(#areaGrad)"
          opacity={areaOpacity}
        />

        {/* Animated Stroke Line Path */}
        <AnimatedPath
          d={path}
          fill="none"
          stroke={color}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeDasharray={350}
          strokeDashoffset={strokeOffset}
        />

        {/* Animated Circle Dots */}
        {pts.map(([x, y], i) => (
          <AnimatedCircle
            key={i}
            cx={x}
            cy={y}
            r={3}
            fill="#FFFFFF"
            stroke={color}
            strokeWidth={1.5}
            opacity={dotsOpacity}
          />
        ))}
      </Svg>
    </View>
  );
};

// Create animated circle for native opacity rendering
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const styles = StyleSheet.create({
  container: {
    width: "100%",
    height: 140,
    alignItems: "center",
    justifyContent: "center",
  },
  svg: {
    width: "100%",
    height: "100%",
  },
});
