import { useEffect, useRef } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, Text, View } from 'react-native';

const { width, height } = Dimensions.get('window');
const COLORS = ['#795744', '#B5544A', '#5F8A5B', '#4F6F9F', '#D4A23A'];

// Confetti for the winner, laughing emojis for the loser
export default function Rain({ win }) {
  const bits = useRef(Array.from({ length: win ? 50 : 30 }, (_, i) => ({
    v: new Animated.Value(0), x: Math.random() * (width - 20), delay: Math.random() * 1600,
    time: 2400 + Math.random() * 2200, size: 14 + Math.random() * 10, color: COLORS[i % 5],
  }))).current;
  useEffect(() => {
    const all = bits.map((b) => Animated.loop(Animated.sequence([Animated.delay(b.delay),
      Animated.timing(b.v, { toValue: 1, duration: b.time, easing: Easing.linear, useNativeDriver: true })]),
      { iterations: win ? 2 : -1 }));
    all.forEach((a) => a.start());
    return () => all.forEach((a) => a.stop());
  }, []);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {bits.map((b, i) => (
        <Animated.View key={i} style={{ position: 'absolute', left: b.x, top: -40, transform: [
          { translateY: b.v.interpolate({ inputRange: [0, 1], outputRange: [0, height + 60] }) },
          { rotate: b.v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', win ? '540deg' : '40deg'] }) },
        ] }}>
          {win ? <View style={{ width: 8, height: 14, borderRadius: 2, backgroundColor: b.color }} />
            : <Text style={{ fontSize: b.size, opacity: 0.55 }}>😂</Text>}
        </Animated.View>
      ))}
    </View>
  );
}
