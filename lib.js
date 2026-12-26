import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Alert, AppState, Text, TextInput, TouchableOpacity, View } from 'react-native';

export const db = createClient('https://tnaunbwmulseunpfikka.supabase.co',
  'sb_publishable_lmEiwYTMS7KgeunQ-rNaAg_dhtTE9co',
  { auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
AppState.addEventListener('change', (s) =>
  s === 'active' ? db.auth.startAutoRefresh() : db.auth.stopAutoRefresh());

export const C = { primary: '#8B5CF6', light: '#A78BFA', accent: '#C4B5FD', bg: '#0F0F14', surface: '#1A1A1F',
  high: '#242430', border: '#343444', text: '#FFFFFF', sub: '#A1A1AA', ok: '#22C55E', warn: '#F59E0B', error: '#EF4444' };
export const F = { r: 'PlusJakartaSans_400Regular', s: 'PlusJakartaSans_600SemiBold', b: 'PlusJakartaSans_700Bold' };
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

export const T = ({ f = F.r, size = 15, color = C.text, style, ...props }) =>
  <Text style={[{ fontFamily: f, fontSize: size, color }, style]} {...props} />;
export const Btn = ({ title, onPress, soft, style }) => (
  <TouchableOpacity onPress={onPress} style={[{ backgroundColor: soft ? C.high : C.primary, paddingVertical: 13,
    paddingHorizontal: 18, borderRadius: 24, alignItems: 'center' }, style]}>
    <T f={F.s}>{title}</T>
  </TouchableOpacity>
);
export const Input = ({ style, ...props }) => <TextInput placeholderTextColor={C.sub} autoCapitalize="none"
  style={[{ backgroundColor: C.surface, borderColor: C.border, borderWidth: 1, borderRadius: 16, padding: 14,
    color: C.text, fontFamily: F.r, fontSize: 15 }, style]} {...props} />;
export const Avatar = ({ p, size = 48 }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.high, borderWidth: 2,
    borderColor: C.light, alignItems: 'center', justifyContent: 'center' }}>
    <T f={F.b} size={size * 0.4} color={C.accent}>{nameOf(p)[0].toUpperCase()}</T>
  </View>
);
export const Card = ({ style, onPress, children }) => (
  <TouchableOpacity activeOpacity={onPress ? 0.7 : 1} onPress={onPress} style={[{ backgroundColor: C.surface,
    borderRadius: 18, borderWidth: 1, borderColor: C.border, padding: 14, gap: 10 }, style]}>{children}</TouchableOpacity>
);
export const Person = ({ p, note, onPress }) => (
  <Card onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center' }}>
    <Avatar p={p} />
    <View style={{ flex: 1 }}><T f={F.s}>{nameOf(p)}</T><T size={13} color={C.sub}>{note || '@' + (p?.username || '')}</T></View>
  </Card>
);
