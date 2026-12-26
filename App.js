import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { Alert, AppState, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Chat from './Chat';

// Paste your own values here (Supabase > Project Settings > API Keys)
const SUPABASE_URL = 'https://tnaunbwmulseunpfikka.supabase.co';
const KEY = 'sb_publishable_lmEiwYTMS7KgeunQ-rNaAg_dhtTE9co';

const db = createClient(SUPABASE_URL, KEY, { auth: {
  storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false,
} });
AppState.addEventListener('change', (state) =>
  state === 'active' ? db.auth.startAutoRefresh() : db.auth.stopAutoRefresh());

const run = async (request) => {
  const result = await request;
  if (result.error) Alert.alert(result.error.message);
  return result;
};
const ms = (time) => Date.parse(time.replace(/(\.\d{3})\d+/, '$1'));

const safety = (other) => Alert.alert('Safety', 'Report or block this player?', [
  { text: 'Cancel' },
  { text: 'Report', onPress: async () => {
    const { error } = await run(db.rpc('report_user', { other }));
    if (!error) Alert.alert('Report saved');
  } },
  { text: 'Block', onPress: () => run(db.rpc('block_user', { other })) },
]);

const Btn = ({ title, onPress, color = '#6d28d9' }) => (
  <TouchableOpacity style={[s.btn, { backgroundColor: color }]} onPress={onPress}>
    <Text style={s.btnText}>{title}</Text>
  </TouchableOpacity>
);
const Input = (props) => <TextInput style={s.input} placeholderTextColor="#777" autoCapitalize="none" {...props} />;

export default function App() {
  const [session, setSession] = useState(undefined);
  const [gameId, setGameId] = useState(null);
  const [chatWith, setChatWith] = useState(null);
  useEffect(() => {
    db.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = db.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  let screen = <Text style={s.text}>Loading…</Text>;
  if (session === null) screen = <Login />;
  else if (session && chatWith && !gameId) screen = <Chat db={db} me={session.user.id} other={chatWith} back={() => setChatWith(null)} />;
  else if (session) screen = gameId
    ? <Game id={gameId} me={session.user.id} back={() => setGameId(null)} />
    : <Home user={session.user} open={setGameId} chat={setChatWith} />;

  return (
    <ScrollView style={s.page} contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
      {screen}
    </ScrollView>
  );
}

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const signUp = async () => {
    const { data, error } = await run(db.auth.signUp({ email: email.trim(), password }));
    if (!error && !data.session) Alert.alert('Check your email to confirm, then log in');
  };
  return (
    <>
      <Text style={s.title}>Truth or Dare</Text>
      <Btn title="Play as guest" onPress={() => run(db.auth.signInAnonymously())} />
      <Input placeholder="Email" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <Input placeholder="Password (6+ characters)" secureTextEntry value={password} onChangeText={setPassword} />
      <Btn title="Log in" onPress={() => run(db.auth.signInWithPassword({ email: email.trim(), password }))} />
      <Btn title="Create account" onPress={signUp} />
    </>
  );
}

function Home({ user, open, chat }) {
  const [profiles, setProfiles] = useState([]);
  const [friends, setFriends] = useState([]);
  const [games, setGames] = useState([]);
  const [query, setQuery] = useState('');
  const [name, setName] = useState('');

  const load = async () => {
    const [p, f, g] = await Promise.all([
      db.from('profiles').select(),
      db.from('friends').select(),
      db.from('games').select().neq('phase', 'over'),
    ]);
    if (p.data) setProfiles(p.data);
    if (f.data) setFriends(f.data);
    if (g.data) setGames(g.data);
  };
  useEffect(() => {
    load();
    const timer = setInterval(load, 3000);
    return () => clearInterval(timer);
  }, []);

  const mine = profiles.find((p) => p.id === user.id);
  const label = (id) => {
    const p = profiles.find((x) => x.id === id);
    return p ? p.username || p.code : '…';
  };
  const add = async () => {
    const { data, error } = await run(db.rpc('add_friend', { query }));
    if (!error) { Alert.alert(data); setQuery(''); load(); }
  };
  const challenge = async (other) => {
    const { data } = await run(db.rpc('challenge', { other }));
    if (data) open(data);
  };
  const answer = async (other, ok) => { await run(db.rpc('answer_friend', { other, ok })); load(); };
  const saveName = async () => {
    const { error } = await run(db.rpc('set_username', { name }));
    if (!error) { setName(''); load(); }
  };
  const logout = () => user.is_anonymous
    ? Alert.alert('Log out?', 'Your guest ID and friends will be lost.', [
      { text: 'Cancel' }, { text: 'Log out', onPress: () => db.auth.signOut() }])
    : db.auth.signOut();

  return (
    <>
      <Text style={s.title}>{mine?.username || 'Player'}</Text>
      <Text selectable style={s.text}>Your ID: {mine?.code}</Text>
      <Input placeholder="Choose a username" value={name} onChangeText={setName} />
      <Btn title="Save username" onPress={saveName} />
      <Input placeholder="Friend's username or ID" value={query} onChangeText={setQuery} />
      <Btn title="Add friend" onPress={add} />

      {friends.map((f) => {
        const other = f.a === user.id ? f.b : f.a;
        const game = games.find((g) => g.p1 === other || g.p2 === other);
        let actions = <Text style={s.text}>Request sent</Text>;
        if (f.accepted) {
          const title = !game ? 'Challenge'
            : game.phase === 'invited' && game.p2 === user.id ? 'You are challenged! Open' : 'Open game';
          actions = (
            <>
              <Btn title={title} onPress={() => challenge(other)} />
              <Btn title="Chat" color="#0f766e" onPress={() => chat(other)} />
            </>
          );
        } else if (f.b === user.id) {
          actions = (
            <>
              <Btn title="Accept friend" onPress={() => answer(other, true)} />
              <Btn title="Decline" color="#555" onPress={() => answer(other, false)} />
            </>
          );
        }
        return (
          <View key={other} style={s.card}>
            <Text style={s.head}>{label(other)}</Text>
            {actions}
            <Text style={s.link} onPress={() => safety(other)}>Report or block</Text>
          </View>
        );
      })}
      <Btn title="Log out" color="#555" onPress={logout} />
    </>
  );
}

function Game({ id, me, back }) {
  const [g, setG] = useState(null);
  const [text, setText] = useState('');
  const [now, setNow] = useState(Date.now());
  const [offset, setOffset] = useState(0); // server clock minus phone clock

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

  const act = async (action, arg) => {
    await run(db.rpc('act', { gid: id, action, arg }));
    load();
  };

  if (!g) return <><Text style={s.text}>Loading…</Text><Btn title="Back" onPress={back} /></>;

  const other = g.p1 === me ? g.p2 : g.p1;
  const won = g.winner === me;
  const say = (words) => <Text style={s.head}>{words}</Text>;
  let view;

  if (g.phase === 'invited') {
    view = g.p2 === me
      ? <>{say('You are challenged!')}<Btn title="Accept challenge" onPress={() => act('accept')} /></>
      : say('Waiting for your friend to accept…');
  } else if (g.phase === 'play') {
    view = (
      <>
        {!!g.note && say(g.note)}
        {say(`${g.turn === me ? 'Your turn' : "Friend's turn"}. You are ${g.p1 === me ? 'X' : 'O'}`)}
        <View style={s.board}>
          {[...g.board].map((mark, i) => (
            <TouchableOpacity key={i} style={s.cell}
              onPress={() => g.turn === me && mark === '-' && act('move', String(i))}>
              <Text style={s.mark}>{mark === '-' ? '' : mark}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </>
    );
  } else if (g.phase === 'choose') {
    const canPick = won ? secs === 0 : secs > 0;
    view = (
      <>
        {say(won
          ? (secs ? `You won! Friend has ${secs}s to pick` : 'Time is up. You pick for them')
          : (secs ? `You lost! Pick in ${secs}s` : 'Time is up. The winner picks'))}
        {canPick && <Btn title="Truth" color="#0f766e" onPress={() => act('choose', 'truth')} />}
        {canPick && <Btn title="Dare" color="#be123c" onPress={() => act('choose', 'dare')} />}
      </>
    );
  } else if (g.phase === 'write') {
    view = won ? (
      <>
        {say(`It is ${g.choice}. Send it in ${secs}s`)}
        <Input placeholder={`Type the ${g.choice}`} value={text} onChangeText={setText} multiline maxLength={300} />
        <Btn title="Send" onPress={() => act('send', text)} />
      </>
    ) : say(`${g.choice.toUpperCase()}: waiting for the winner (${secs}s)`);
  } else if (g.phase === 'doing') {
    view = (
      <>
        {say(`${g.choice.toUpperCase()}: ${g.prompt}`)}
        {won
          ? <Btn title="Done. Free them" onPress={() => act('free')} />
          : <Text style={s.text}>Complete it and the winner will free you. You can quit anytime.</Text>}
      </>
    );
  } else {
    view = say(g.note || 'Game over');
  }

  return (
    <>
      {view}
      {g.phase !== 'over' && <Btn title="Quit game" color="#b91c1c" onPress={() => act('quit')} />}
      <Btn title="Back" color="#555" onPress={back} />
      <Text style={s.link} onPress={() => safety(other)}>Report or block</Text>
    </>
  );
}

const s = {
  page: { flex: 1, backgroundColor: '#faf5ff' },
  body: { padding: 20, paddingTop: 60, paddingBottom: 60, gap: 12 },
  title: { fontSize: 30, fontWeight: 'bold', color: '#3b0764' },
  head: { fontSize: 20, fontWeight: 'bold', color: '#1f1f1f' },
  text: { fontSize: 16, color: '#1f1f1f' },
  link: { color: '#b91c1c', padding: 8, textAlign: 'center' },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 8, padding: 12, color: '#000', backgroundColor: '#fff' },
  btn: { padding: 14, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  card: { borderWidth: 1, borderColor: '#d8b4fe', borderRadius: 12, padding: 12, gap: 8 },
  board: { width: 300, flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'center' },
  cell: { width: 100, height: 100, borderWidth: 1, borderColor: '#6d28d9', alignItems: 'center', justifyContent: 'center' },
  mark: { fontSize: 48, color: '#3b0764' },
};
