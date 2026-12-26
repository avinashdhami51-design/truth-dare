import { useEffect, useState } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { db, C, F, T, Btn, run, center } from './lib';

const HEX = { R: C.error, G: C.ok, B: C.primary, Y: C.warn, W: C.high };
const NAMES = { R: 'Red', G: 'Green', B: 'Purple', Y: 'Yellow', W: 'Any' };
const face = (c) => ({ S: '⊘', V: '⇄', D: '+2', W: '★', F: '+4' }[c[1]] || c[1]);
const Tile = ({ c, onPress }) => (
  <TouchableOpacity onPress={onPress} style={{ width: 62, height: 92, borderRadius: 12, backgroundColor: HEX[c[0]],
    borderWidth: 2, borderColor: C.border, alignItems: 'center', justifyContent: 'center' }}>
    <T f={F.b} size={28}>{face(c)}</T>
  </TouchableOpacity>
);
const row = { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' };

export default function Uno({ id, me }) {
  const [u, setU] = useState(null);
  const [wild, setWild] = useState(null);
  const [said, setSaid] = useState(false);
  const load = async () => {
    const { data } = await db.rpc('uno_view', { gid: id });
    if (data) setU(data);
  };
  useEffect(() => {
    load();
    const timer = setInterval(load, 1000);
    return () => clearInterval(timer);
  }, [id]);
  const move = async (action, card, pick) => {
    const { error } = await run(db.rpc('uno_move', { gid: id, action, card, pick, said }));
    if (!error && action === 'play') { setSaid(false); setWild(null); }
    load();
  };
  if (!u) return <T color={C.sub} style={center}>Dealing…</T>;
  const mine = u.turn === me;
  return (
    <View style={{ gap: 12, padding: 12, borderRadius: 24, borderWidth: 2,
      borderColor: mine ? C.primary : 'transparent', backgroundColor: mine ? `${C.primary}22` : 'transparent',
      boxShadow: mine ? `0 0 24px ${C.primary}88` : 'none' }}>
      <T f={F.b} size={24} style={center}>{mine ? 'Your turn' : "Friend's turn"}</T>
      <T color={C.sub} style={center}>Friend has {u.others} {u.others === 1 ? 'card' : 'cards'}</T>
      <View style={{ alignItems: 'center', gap: 6 }}>
        <Tile c={u.top} />
        <T>Colour: {NAMES[u.color]}</T>
      </View>
      {u.exposed === me && <Btn title="Last card!" onPress={() => move('call')} />}
      {!!u.exposed && u.exposed !== me && <Btn title="Catch! Friend draws 2" onPress={() => move('catch')} />}
      <View style={row}>
        {u.hand.map((c, i) => (
          <Tile key={i} c={c} onPress={() => mine && (c[0] === 'W' ? setWild(c) : move('play', c))} />
        ))}
      </View>
      {!!wild && mine && <>
        <T style={center}>Choose a colour</T>
        <View style={row}>
          {['R', 'G', 'B', 'Y'].map((k) => (
            <Btn key={k} title={NAMES[k]} style={{ backgroundColor: HEX[k] }} onPress={() => move('play', wild, k)} />
          ))}
        </View>
      </>}
      {mine && u.hand.length === 2 && (
        <Btn soft={!said} title={said ? '✓ Saying "Last card!"' : 'Say "Last card!"'} onPress={() => setSaid(!said)} />
      )}
      {mine && u.drawn && <T color={C.warn} style={center}>Play the card you drew (the last one) or pass</T>}
      {mine && <Btn soft title={u.drawn ? 'Pass' : 'Draw a card'} onPress={() => move(u.drawn ? 'pass' : 'draw')} />}
    </View>
  );
}
