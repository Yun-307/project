import React, { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  Animated,
  StyleSheet,
  View,
} from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  Stop,
  ClipPath,
  Path,
  Circle,
  Ellipse,
  G,
} from 'react-native-svg';

export type EggBadgeButtonProps = {
  size?: number;
  /** 外部控制是否掀開蛋殼（不傳則由點擊自行切換） */
  isOpen?: boolean;
  /** 是否為未解鎖／挑戰中狀態（會降低彩度與亮度） */
  dim?: boolean;
  /** 外框或底色主題色（選填） */
  accentColor?: string;
  onPress?: (isOpen: boolean) => void;
};

export default function EggBadgeButton({
  size = 110,
  isOpen: controlledOpen,
  dim = false,
  accentColor = '#FFFDF8',
  onPress,
}: EggBadgeButtonProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const openAnim = useRef(new Animated.Value(isOpen ? 1 : 0)).current;
  const glowAnim = useRef(new Animated.Value(isOpen ? 1 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(openAnim, {
        toValue: isOpen ? 1 : 0,
        friction: 5,
        tension: 45,
        useNativeDriver: true,
      }),
      Animated.timing(glowAnim, {
        toValue: isOpen ? 1 : 0,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, [isOpen, openAnim, glowAnim]);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.94,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();
  };

  const handlePress = () => {
    const nextState = !isOpen;
    if (controlledOpen === undefined) {
      setInternalOpen(nextState);
    }
    if (onPress) onPress(nextState);
  };

  const topTranslateY = openAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -18],
  });
  const topRotate = openAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '-14deg'],
  });
  const sparkTranslateY = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -14],
  });

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={!onPress && controlledOpen !== undefined}
      style={[styles.wrapper, dim && { opacity: 0.45 }]}
    >
      <Animated.View
        style={[
          styles.buttonContainer,
          { width: size, height: size, transform: [{ scale: scaleAnim }] },
        ]}
      >
        {/* 圖層 1：徽章外框 + 下半部蛋殼 */}
        <Svg width={size} height={size} viewBox="0 0 200 200" style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="eggGradBottom" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FFFBF5" />
              <Stop offset="100%" stopColor="#F3E6D3" />
            </LinearGradient>
            <LinearGradient id="cloudGradBottom" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <Stop offset="100%" stopColor="#E4D2BA" stopOpacity="0.85" />
            </LinearGradient>
            <ClipPath id="bottomEggClip">
              <Path d="M 50 112 L 85 102 L 98 111 L 110 105 L 124 112 L 150 104 C 150 144, 128 168, 100 168 C 72 168, 50 144, 50 112 Z" />
            </ClipPath>
          </Defs>

          {/* 手繪風不規則圓形徽章外框 */}
          <Path
            d="M 102 10 C 154 9, 191 49, 190 101 C 189 152, 150 191, 99 190 C 48 189, 10 151, 11 98 C 12 47, 50 11, 102 10 Z"
            fill={accentColor}
            stroke="#8B6F4E"
            strokeWidth="3.5"
            strokeLinecap="round"
          />

          {/* 下半部蛋殼 */}
          <G>
            <Path
              d="M 50 112 L 85 102 L 98 111 L 110 105 L 124 112 L 150 104 C 150 144, 128 168, 100 168 C 72 168, 50 144, 50 112 Z"
              fill="url(#eggGradBottom)"
            />
            <G clipPath="url(#bottomEggClip)">
              <Path
                d="M 46 138 C 46 126, 58 120, 68 124 C 72 114, 88 114, 93 125 C 102 123, 110 130, 109 138 Z"
                fill="url(#cloudGradBottom)"
                stroke="#C5AE91"
                strokeWidth="1.5"
              />
              <Circle cx="76" cy="148" r="3.5" fill="#B59876" opacity="0.8" />
              <Circle cx="94" cy="155" r="2" fill="#B59876" opacity="0.7" />
              <Ellipse
                cx="126"
                cy="144"
                rx="6"
                ry="4.5"
                transform="rotate(-35 126 144)"
                fill="#B59876"
                opacity="0.85"
              />
              <Circle cx="116" cy="122" r="2.2" fill="#B59876" opacity="0.75" />
            </G>
            <Path
              d="M 50 112 L 85 102 L 98 111 L 110 105 L 124 112 L 150 104 C 150 144, 128 168, 100 168 C 72 168, 50 144, 50 112 Z"
              fill="none"
              stroke="#6E5239"
              strokeWidth="3.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </G>
        </Svg>

        {/* 圖層 2：打開時從裂縫冒出的微光點 */}
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: glowAnim,
              transform: [{ translateY: sparkTranslateY }],
            },
          ]}
        >
          <Svg width={size} height={size} viewBox="0 0 200 200">
            <Circle cx="82" cy="96" r="3" fill="#E8B87D" />
            <Circle cx="105" cy="90" r="4.5" fill="#F4D092" />
            <Circle cx="122" cy="98" r="2.5" fill="#D9A066" />
          </Svg>
        </Animated.View>

        {/* 圖層 3：上半部蛋殼（帶掀開與旋轉動畫） */}
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              transform: [
                { translateY: topTranslateY },
                { rotate: topRotate },
              ],
            },
          ]}
        >
          <Svg width={size} height={size} viewBox="0 0 200 200">
            <Defs>
              <LinearGradient id="eggGradTop" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#FFFBF5" />
                <Stop offset="100%" stopColor="#F3E6D3" />
              </LinearGradient>
              <LinearGradient id="cloudGradTop" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
                <Stop offset="100%" stopColor="#E4D2BA" stopOpacity="0.85" />
              </LinearGradient>
              <ClipPath id="topEggClip">
                <Path d="M 100 32 C 128 32, 146 68, 150 96 L 123 105 L 108 98 L 97 104 L 84 94 L 50 104 C 54 68, 72 32, 100 32 Z" />
              </ClipPath>
            </Defs>

            <G>
              <Path
                d="M 100 32 C 128 32, 146 68, 150 96 L 123 105 L 108 98 L 97 104 L 84 94 L 50 104 C 54 68, 72 32, 100 32 Z"
                fill="url(#eggGradTop)"
              />
              <G clipPath="url(#topEggClip)">
                <Path
                  d="M 101 82 C 101 74, 110 71, 116 74 C 120 65, 134 65, 139 74 C 146 73, 154 77, 153 84 Z"
                  fill="url(#cloudGradTop)"
                  stroke="#C5AE91"
                  strokeWidth="1.5"
                />
                <Ellipse
                  cx="82"
                  cy="58"
                  rx="4"
                  ry="3"
                  transform="rotate(-25 82 58)"
                  fill="#B59876"
                  opacity="0.85"
                />
                <Circle cx="67" cy="82" r="2.8" fill="#B59876" opacity="0.75" />
                <Circle cx="92" cy="80" r="2" fill="#B59876" opacity="0.7" />
                <Circle cx="118" cy="92" r="2.5" fill="#B59876" opacity="0.75" />
                <Circle cx="98" cy="48" r="2" fill="#B59876" opacity="0.65" />
              </G>
              <Path
                d="M 100 32 C 128 32, 146 68, 150 96 L 123 105 L 108 98 L 97 104 L 84 94 L 50 104 C 54 68, 72 32, 100 32 Z"
                fill="none"
                stroke="#6E5239"
                strokeWidth="3.5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </G>
          </Svg>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#8B6F4E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
});