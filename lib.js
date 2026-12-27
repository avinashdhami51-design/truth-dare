import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { useEffect, useRef } from 'react';
import { Alert, Animated, AppState, Image, Pressable, Text, TextInput, View } from 'react-native';

export const db = createClient('https://tnaunbwmulseunpfikka.supabase.co',
  'sb_publishable_lmEiwYTMS7KgeunQ-rNaAg_dhtTE9co',
  { auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
AppState.addEventListener('change', (s) =>
  s === 'active' ? db.auth.startAutoRefresh() : db.auth.stopAutoRefresh());

export const C = { primary: '#795744', light: '#795744', accent: '#493329', bg: '#F8F5F0', surface: '#FFFFFF',
  high: '#EFE6DC', border: '#E7DED5', text: '#493329', sub: '#75685E', ok: '#5F8A5B', warn: '#96691C', error: '#A8473B' };
export const F = { r: 'Manrope_400Regular', s: 'Manrope_600SemiBold', b: 'Manrope_700Bold' };
export const center = { textAlign: 'center' };

export const run = async (request) => {
  const result = await request;
  if (result.error) Alert.alert(result.error.message);
  return result;
};
export const safety = (other) => Alert.alert('Safety', 'Report or block this player?', [
  { text: 'Cancel' },
  { text: 'Report', onPress: async () => {
    const { error } = await run(db.rpc('report_user', { other }));
    if (!error) Alert.alert('Report saved');
  } },
  { text: 'Block', onPress: () => run(db.rpc('block_user', { other })) },
]);
export const nameOf = (p) => p?.display_name || p?.username || 'Player';

export const T = ({ f = F.r, size = 15, color, style, ...props }) =>
  <Text style={[{ fontFamily: f, fontSize: size, color: color || (f === F.r ? C.sub : C.text) }, style]} {...props} />;

const Touch = Animated.createAnimatedComponent(Pressable);
export const Pop = ({ style, ...props }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v) => Animated.spring(scale, { toValue: v, speed: 30, bounciness: 14, useNativeDriver: true }).start();
  return <Touch {...props} onPressIn={() => to(0.93)} onPressOut={() => to(1)} style={[style, { transform: [{ scale }] }]} />;
};
export const FadeIn = ({ style, children }) => {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 320, useNativeDriver: true }).start(); }, []);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] });
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY }] }]}>{children}</Animated.View>;
};
const SHADOW = '0 3px 10px rgba(73, 51, 41, 0.10)';
export const Btn = ({ title, onPress, soft, style }) => (
  <Pop onPress={onPress} style={[{ backgroundColor: soft ? C.high : C.primary, paddingVertical: 14,
    paddingHorizontal: 18, borderRadius: 18, alignItems: 'center', boxShadow: SHADOW }, style]}>
    <T f={F.s} color={soft ? C.text : '#FFFFFF'}>{title}</T>
  </Pop>
);
export const Input = ({ style, ...props }) => <TextInput placeholderTextColor={C.sub} autoCapitalize="none"
  style={[{ backgroundColor: C.surface, borderColor: C.border, borderWidth: 1, borderRadius: 16, padding: 14,
    color: C.text, fontFamily: F.r, fontSize: 15 }, style]} {...props} />;
const FACES = [require('./avatar1.png'), require('./avatar2.png'), require('./avatar3.png'), require('./avatar4.png'),
  require('./avatar5.png'), require('./avatar6.png'), require('./avatar7.png'), require('./avatar8.png'),
  require('./avatar9.png'), require('./avatar10.png')];
// Player ids are random, so each player gets a random face that never changes
export const Avatar = ({ p, size = 48 }) => (
  <Image source={FACES[parseInt(p?.id?.slice(0, 8) || '0', 16) % 10]}
    style={{ width: size, height: size, borderRadius: size / 2 }} />
);
export const Card = ({ style, onPress, children }) => {
  const Box = onPress ? Pop : View;
  return <Box onPress={onPress} style={[{ backgroundColor: C.surface, borderRadius: 20, borderWidth: 1,
    borderColor: C.border, padding: 16, gap: 10, boxShadow: SHADOW }, style]}>{children}</Box>;
};
export const Person = ({ p, note, onPress }) => (
  <Card onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center' }}>
    <Avatar p={p} />
    <View style={{ flex: 1 }}><T f={F.s}>{nameOf(p)}</T><T size={13} color={C.sub}>{note || '@' + (p?.username || '')}</T></View>
  </Card>
);
