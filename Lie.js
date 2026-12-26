import { useState } from 'react';
import { Alert, View } from 'react-native';
import { db, C, F, T, Btn, Input, Card, run, center } from './lib';

export default function Lie({ g, me, reload }) {
  const [items, setItems] = useState(['', '', '', '']);
  const [lie, setLie] = useState(0);
  const writer = g.turn === me;
  const move = async (action, pick) => {
    const { error } = await run(db.rpc('lie_move', { gid: g.id, action, pick, items: action === 'write' ? items : null }));
    if (!error) { setItems(['', '', '', '']); setLie(0); }
    reload();
  };
  const guess = (n) => Alert.alert('Is this the lie?', g.q.split('\n')[n - 1],
    [{ text: 'Cancel' }, { text: 'Yes', onPress: () => move('guess', n) }]);
  const say = (words) => <T f={F.b} size={22} style={center}>{words}</T>;
  const wait = (words) => <T color={C.sub} style={center}>{words}</T>;
  const list = (onPress) => g.q.split('\n').map((s, i) => (
    <Card key={i} onPress={onPress && (() => onPress(i + 1))}><T>{s}</T></Card>
  ));
  let view;
  if (writer && !g.q) view = <>
    {say('Write 3 truths and 1 lie')}
    {items.map((value, i) => (
      <View key={i} style={{ gap: 6 }}>
        <Input placeholder={`Statement ${i + 1}`} autoCapitalize="sentences" value={value} maxLength={100}
          onChangeText={(t) => setItems((old) => old.map((x, j) => (j === i ? t : x)))} />
        <Btn soft={lie !== i + 1} title={lie === i + 1 ? '✓ This is the lie' : 'Mark as lie'} onPress={() => setLie(i + 1)} />
      </View>
    ))}
    <Btn title="Send to friend" onPress={() => move('write', lie)} />
  </>;
  else if (writer) view = <>{wait('Waiting for your friend to find the lie…')}{list()}</>;
  else if (!g.q) view = wait('Your friend is writing four statements…');
  else view = <>{say('Tap the lie')}{list(guess)}</>;
  return (
    <View style={{ gap: 12 }}>
      <T color={C.light} style={center}>Three Truths and One Lie</T>
      {!!g.note && <T color={C.accent} style={center}>{g.note}</T>}
      {view}
    </View>
  );
}
