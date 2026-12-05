// Açılış animasyonu: sistem açılış ekranıyla aynı yerde aynı simgeyle başlar (geçiş görünmez),
// simge hafifçe zıplayıp büyür, sonra ekran solup kaybolur.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';

export default function LaunchSplash() {
  const pop = useRef(new Animated.Value(0)).current;
  const out = useRef(new Animated.Value(0)).current;
  const [done, setDone] = useState(false);
  useEffect(() => {
    Animated.sequence([
      Animated.timing(pop, { toValue: -1, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.spring(pop, { toValue: 1, friction: 4, tension: 90, useNativeDriver: true }),
      Animated.delay(350),
      Animated.timing(out, { toValue: 1, duration: 320, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start(() => setDone(true));
  }, [pop, out]);
  if (done) return null;
  return (
    <Animated.View style={[styles.fill, { opacity: out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]}>
      <Animated.Image
        source={require('../../assets/splash-icon.png')}
        style={{ width: 220, height: 220, transform: [{ scale: pop.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.88, 1, 1.15] }) }] }}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: 999, elevation: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: '#DFF3FF' },
});
