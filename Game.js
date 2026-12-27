import { useEffect, useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { db, C, F, T, Btn, Input, run, safety, nameOf, center, Pop, FadeIn, Avatar } from './lib';
import Uno from './Uno';
import Quiz from './Quiz';
import Lie from './Lie';
import Rain from './fx';

const ms = (time) => Date.parse(time.replace(/(\.\d{3})\d+/, '$1'));

export default function Game({ id, me, other, back, next }) {
  const [g, setG] = useState(null);
  const [text, setText] = useState('');
  const [now, setNow] = useState(Date.now());
  const [offset, setOffset] = useState(0);
  const load = async () => {
    setNow(Date.now());
    const { data } = await db.from('games').select().eq('id', id).single();
    if (data) setG(data);
  };
  useEffect(() => {
    db.rpc('server_time').then(({ data }) => data && setOffset(ms(data) - Date.now()));
    load();
    const timer = setInterval(load, 1000);
    return () => clearInterval(timer);
  }, [id]);
  const secs = g?.deadline ? Math.max(0, Math.ceil((ms(g.deadline) - now - offset) / 1000)) : 0;
  useEffect(() => {
    if (g?.phase === 'write' && secs === 0) db.rpc('act', { gid: id, action: 'expire' }).then(load);
  }, [now]);
  useEffect(() => { if (g?.next_id) next(g.next_id); }, [g?.next_id]);
  const call = async (fn, args) => { await run(db.rpc(fn, args)); load(); };
  const giveUp = () => Alert.alert('Accept defeat? 😈', 'You will pick Truth or Dare.',
    [{ text: 'Cancel' }, { text: 'Yes', onPress: () => call('give_up', { gid: id }) }]);
  const act = async (action, arg) => { await run(db.rpc('act', { gid: id, action, arg })); load(); };

  if (!g) return <View style={{ padding: 20, gap: 12 }}><T>Loading…</T><Btn soft title="Back" onPress={back} /></View>;

  const won = g.winner === me;
  const result = g.phase === 'choose' || g.phase === 'write';
  const say = (words) => <T f={F.b} size={24} style={center}>{words}</T>;
  const note = (words) => <T color={C.sub} style={center}>{words}</T>;
  const clock = secs > 0 && (
    <View style={{ alignSelf: 'center', width: 140, height: 140, borderRadius: 70, borderWidth: 8, borderColor: C.light,
      alignItems: 'center', justifyContent: 'center' }}>
      <T f={F.b} size={30}>{`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`}</T>
    </View>
  );
  const choice = (value, icon, label, color) => (
    <Pop onPress={() => act('choose', value)} style={{ flex: 1, backgroundColor: color, borderRadius: 20,
      padding: 24, alignItems: 'center', gap: 8 }}>
      <T size={36}>{icon}</T><T f={F.b} size={20} color={color === C.primary ? '#FFF' : C.text}>{label}</T>
    </Pop>
  );
  let view;
  if (g.phase === 'invited') {
    view = g.p2 === me ? <>{say('You are challenged!')}<Btn title="Accept challenge" onPress={() => act('accept')} /></>
      : say('Waiting for your friend to accept…');
  } else if (g.phase === 'play' && g.kind === 'uno') {
    view = <Uno id={id} me={me} />;
  } else if (g.phase === 'play' && g.kind === 'quiz') {
    view = <Quiz g={g} me={me} reload={load} />;
  } else if (g.phase === 'play' && g.kind === 'lie') {
    view = <Lie g={g} me={me} reload={load} />;
  } else if (g.phase === 'play') {
    view = (
      <>
        {!!g.note && note(g.note)}
        {say(g.turn === me ? 'Your turn' : "Friend's turn")}
        {note(`You are ${g.p1 === me ? 'X' : 'O'}`)}
        <View style={{ width: 312, flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'center' }}>
          {[...g.board].map((mark, i) => (
            <Pop key={i} onPress={() => g.turn === me && mark === '-' && act('move', String(i))}
              style={{ width: 96, height: 96, margin: 4, borderRadius: 16, backgroundColor: C.surface, borderWidth: 1,
                borderColor: C.border, alignItems: 'center', justifyContent: 'center' }}>
              <T f={F.b} size={44} color={mark === 'X' ? C.primary : C.warn}>{mark === '-' ? '' : mark}</T>
            </Pop>
          ))}
        </View>
      </>
    );
  } else if (g.phase === 'choose') {
    const canPick = won ? secs === 0 : secs > 0;
    view = (
      <>
        <T size={56} style={center}>{won ? '🎉' : '👑'}</T>
        {say(won ? 'You won!' : 'You lost!')}
        {g.kind === 'lie' && !!g.note?.startsWith('The lie') && note(g.note)}
        {note(won ? (secs ? 'Your friend is choosing' : 'Time is up. You decide for them')
          : (secs ? 'Choose between Truth or Dare' : 'Time is up. The winner decides'))}
        {clock}
        {canPick && <View style={{ flexDirection: 'row', gap: 12 }}>
          {choice('truth', '❓', 'Truth', C.primary)}{choice('dare', '⚡', 'Dare', C.high)}
        </View>}
        {!won && secs > 0 && <T color={C.warn} style={center}>No choice? Winner will decide</T>}
      </>
    );
  } else if (g.phase === 'write') {
    view = (
      <>
        {say(won ? `They got ${g.choice}` : `You got ${g.choice}`)}
        {clock}
        {won ? <>
          <Input placeholder={`Type the ${g.choice}`} value={text} onChangeText={setText} multiline maxLength={300} />
          <Btn title="Send" onPress={() => act('send', text)} />
        </> : note('Waiting for the winner to send it')}
      </>
    );
  } else if (g.phase === 'doing') {
    view = (
      <>
        {say(g.choice.toUpperCase())}
        <T size={20} style={center}>{g.prompt}</T>
        {!!g.reply && <T color={C.accent} style={center}>Reply: {g.reply}</T>}
        {won ? <Btn title="Done. Free them" onPress={() => act('free')} /> : <>
          <Input placeholder="Type your reply" autoCapitalize="sentences" value={text} onChangeText={setText} multiline maxLength={300} />
          <Btn title="Send reply" onPress={() => call('send_reply', { gid: id, txt: text })} />
          {note('The winner reads it and frees you. You can quit anytime.')}
        </>}
      </>
    );
  } else {
    const asked = g.p1 === me ? g.again1 : g.again2;
    view = (
      <>
        {say(g.note || 'Game over')}
        {!!g.winner && <Btn soft={asked} title={asked ? 'Waiting for your friend…' : 'Play again'}
          onPress={() => call('play_again', { gid: id })} />}
      </>
    );
  }

  return (
    <View style={{ flex: 1 }}>
    {result && !won && <Rain />}
    <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
      <T color={C.light} onPress={back}>‹ Back</T>
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 16 }}>
        <Avatar p={{ id: me }} size={56} /><T f={F.b}>VS</T><Avatar p={other} size={56} />
      </View>
      <T f={F.s} style={center}>You VS {nameOf(other)}</T>
      {view}
      {g.phase === 'play' && <Btn soft title="😈 I accept defeat" onPress={giveUp} />}
      {g.phase !== 'over' && <T color={C.error} style={center} onPress={() => act('quit')}>Quit game</T>}
      <T color={C.sub} style={center} onPress={() => safety(g.p1 === me ? g.p2 : g.p1)}>Report or block</T>
    </ScrollView>
    {result && won && <Rain win />}
    </View>
  );
}
