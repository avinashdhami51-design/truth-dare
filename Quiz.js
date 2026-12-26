import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { db, C, F, T, Btn, Input, run, center } from './lib';

export default function Quiz({ g, me, reload }) {
  const [text, setText] = useState('');
  const [answer, setAnswer] = useState('');
  const [saved, setSaved] = useState('');
  const asker = g.turn === me;
  useEffect(() => {
    if (asker && g.guess) db.from('secrets').select().eq('game_id', g.id).maybeSingle()
      .then(({ data }) => setSaved(data?.answer || ''));
  }, [g.guess]);
  const move = async (action, txt, ans) => {
    const { error } = await run(db.rpc('quiz_move', { gid: g.id, action, txt, ans }));
    if (!error) { setText(''); setAnswer(''); }
    reload();
  };
  const say = (words) => <T f={F.b} size={22} style={center}>{words}</T>;
  const wait = (words) => <T color={C.sub} style={center}>{words}</T>;
  let view;
  if (asker && !g.q) view = <>
    {say('Your turn to ask')}
    <Input placeholder="A question about you" autoCapitalize="sentences" value={text} onChangeText={setText} maxLength={200} />
    <Input placeholder="Secret answer (one word)" value={answer} onChangeText={setAnswer} maxLength={30} />
    <Btn title="Ask" onPress={() => move('ask', text, answer)} />
  </>;
  else if (asker && !g.guess) view = <>{say(g.q)}{wait('Waiting for your friend to answer…')}</>;
  else if (asker) view = <>
    {say(g.q)}
    <T style={center}>Friend answered: {g.guess}</T>
    <T color={C.sub} style={center}>Your answer: {saved}</T>
    <Btn title="Accept, it is right" onPress={() => move('accept')} />
    <Btn soft title="Wrong answer" onPress={() => move('reject')} />
  </>;
  else if (!g.q) view = wait('Your friend is writing a question…');
  else if (!g.guess) view = <>
    {say(g.q)}
    <Input placeholder="Your answer (one word)" value={text} onChangeText={setText} maxLength={30} />
    <Btn title="Answer" onPress={() => move('answer', text)} />
  </>;
  else view = wait('Your friend is checking your answer…');
  return (
    <View style={{ gap: 12 }}>
      <T color={C.light} style={center}>Who Knows Whom Better?</T>
      {!!g.note && <T color={C.accent} style={center}>{g.note}</T>}
      {view}
    </View>
  );
}
