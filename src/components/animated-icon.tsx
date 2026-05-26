import { useEffect, useState } from 'react';
import { Dimensions, StyleSheet } from 'react-native';

const INITIAL_SCALE_FACTOR = Dimensions.get('screen').height / 90;
const DURATION = 600;

// Reanimated's native module may fail to initialize on some Android devices.
// Using require() in a try-catch prevents that crash from cascading up into _layout.tsx.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let Animated: any = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let splashKeyframe: any = null;

try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const R = require('react-native-reanimated');
  Animated = R.default;
  splashKeyframe = new R.Keyframe({
    0: { transform: [{ scale: INITIAL_SCALE_FACTOR }], opacity: 1 },
    20: { opacity: 1 },
    70: { opacity: 0, easing: R.Easing.elastic(0.7) },
    100: { opacity: 0, transform: [{ scale: 1 }], easing: R.Easing.elastic(0.7) },
  });
} catch {
  // Reanimated native module unavailable — splash overlay is skipped
}

export function AnimatedSplashOverlay() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setVisible(false), DURATION);
    return () => clearTimeout(t);
  }, []);

  if (!visible || !Animated || !splashKeyframe) return null;

  const AV = Animated.View;
  return <AV entering={splashKeyframe.duration(DURATION)} style={styles.backgroundSolidColor} />;
}

const styles = StyleSheet.create({
  backgroundSolidColor: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#208AEF',
    zIndex: 1000,
  },
});