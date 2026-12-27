import { useEffect, useState } from 'react';
import { Alert, BackHandler, KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useFonts, Manrope_400Regular, Manrope_600SemiBold, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { db, C, F, T, Btn, Input, Avatar, Card, Person, run, safety, nameOf, center, Pop, FadeIn } from './lib';
import Game from './Game';
import Chat from './Chat';

const Page = ({ children }) => (
  <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20, gap: 12 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
);
const Title = ({ children }) => <T f={F.b} size={26}>{children}</T>;
const Head = ({ p }) => (
  <View style={{ alignItems: 'center', gap: 6 }}>
    <Avatar p={p} size={110} />
    <T f={F.b} size={24}>{nameOf(p)}</T>
    <T color={C.sub}>@{p.username}</T>
    {!!p.bio && <T style={center}>{p.bio}</T>}
  </View>
);

export default function App() {
  const [fonts, fontError] = useFonts({ Manrope_400Regular, Manrope_600SemiBold, Manrope_700Bold });
  const [session, setSession] = useState(undefined);
  useEffect(() => {
    db.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = db.auth.onAuthStateChange((_e, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);
  const ready = (fonts || fontError) && session !== undefined;
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          {!ready ? null : session ? <Main key={session.user.id} user={session.user} /> : <Login />}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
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
    <Page>
      <T size={72} style={center}>👻</T>
      <T f={F.b} size={34} style={center}>Truth or <T f={F.b} size={34} color={C.light}>Dare</T></T>
      <T color={C.sub} style={center}>Play • Chat • Challenge</T>
      <Btn title="Continue as guest" onPress={() => run(db.auth.signInAnonymously())} />
      <Input placeholder="Email" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <Input placeholder="Password (6+ characters)" secureTextEntry value={password} onChangeText={setPassword} />
      <Btn soft title="Log in" onPress={() => run(db.auth.signInWithPassword({ email: email.trim(), password }))} />
      <Btn soft title="Create account" onPress={signUp} />
    </Page>
  );
}

function EditProfile({ me, done }) {
  const [name, setName] = useState(me?.display_name || '');
  const [username, setUsername] = useState(me?.username || '');
  const [bio, setBio] = useState(me?.bio || '');
  const save = async () => {
    const { error } = await run(db.rpc('save_profile', { p_name: name, p_username: username, p_bio: bio }));
    if (!error) done();
  };
  return (
    <Page>
      <Title>Your profile</Title>
      <Input placeholder="Name" autoCapitalize="words" value={name} onChangeText={setName} maxLength={40} />
      <Input placeholder="Username" value={username} onChangeText={setUsername} maxLength={20} />
      <Input placeholder="Bio (optional)" value={bio} onChangeText={setBio} maxLength={150} multiline />
      <Btn title="Save" onPress={save} />
      {!!me?.username && <Btn soft title="Cancel" onPress={done} />}
    </Page>
  );
}

function Search({ open }) {
  const [q, setQ] = useState('');
  const [found, setFound] = useState([]);
  useEffect(() => {
    let live = true;
    db.rpc('search_players', { q }).then(({ data }) => live && setFound(data || []));
    return () => { live = false; };
  }, [q]);
  return (
    <Page>
      <Title>Search</Title>
      <Input placeholder="Search by name or username" value={q} onChangeText={setQ} />
      {found.map((p) => <Person key={p.id} p={p} onPress={() => open(p)} />)}
      {!found.length && <T color={C.sub}>{q.trim().length < 2 ? 'Type at least 2 letters.' : 'No one found.'}</T>}
    </Page>
  );
}

const TABS = [['Home', 'home'], ['Chats', 'chatbubble'], ['Profile', 'person'], ['Search', 'search']];

function Main({ user }) {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('Home');
  const [view, setView] = useState(null);
  const load = async () => {
    const [p, f, g] = await Promise.all([db.from('profiles').select(), db.from('friends').select(), db.from('games').select()]);
    if (p.data && f.data && g.data) setData({ profiles: p.data, friends: f.data, games: g.data });
  };
  useEffect(() => {
    load();
    const timer = setInterval(load, 3000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!view) return false;
      setView(null);
      return true;
    });
    return () => sub.remove();
  }, [view]);

  if (!data) return <Page><T color={C.sub}>Loading…</T></Page>;
  const me = data.profiles.find((p) => p.id === user.id);
  const close = () => { setView(null); load(); };
  if (!me?.username || view?.edit) return <EditProfile me={me} done={close} />;

  const person = (id) => data.profiles.find((p) => p.id === id);
  const link = (id) => data.friends.find((f) => f.a === id || f.b === id);
  const active = (id) => data.games.find((g) => g.phase !== 'over' && (g.p1 === id || g.p2 === id));
  const friends = data.friends.filter((f) => f.accepted).map((f) => person(f.a === me.id ? f.b : f.a)).filter(Boolean);
  const requests = data.friends.filter((f) => !f.accepted && f.b === me.id).map((f) => person(f.a)).filter(Boolean);
  const challenge = async (other) => {
    const { data: game } = await run(db.rpc('start_game', { other }));
    if (game) setView({ game, other });
  };
  const answer = async (other, ok) => { await run(db.rpc('answer_friend', { other, ok })); load(); };
  const open = (p) => setView({ person: p });

  if (view?.game) return <FadeIn key={view.game} style={{ flex: 1 }}><Game key={view.game} id={view.game} me={me.id} other={person(view.other)} back={close}
    next={(game) => setView({ game, other: view.other })} /></FadeIn>;
  if (view?.chat) return <FadeIn key='chat' style={{ flex: 1 }}><Chat me={me.id} other={view.chat} back={close} /></FadeIn>;
  if (view?.person) {
    const p = view.person;
    const l = link(p.id);
    const add = async () => {
      const { data: message, error } = await run(db.rpc('add_friend', { query: p.username }));
      if (!error) { Alert.alert(message); load(); }
    };
    return (
      <Page>
        <T color={C.light} onPress={close}>‹ Back</T>
        <Head p={p} />
        {!l ? <Btn title="Add friend" onPress={add} />
          : l.accepted ? <>
            <Btn title={active(p.id) ? 'Open game' : 'Challenge'} onPress={() => challenge(p.id)} />
            <Btn soft title="Message" onPress={() => setView({ chat: p })} />
          </>
          : l.a === me.id ? <Btn soft title="Requested" />
          : <Btn title="Accept friend" onPress={() => answer(p.id, true)} />}
        <T color={C.error} style={center} onPress={() => safety(p.id)}>Report or block</T>
      </Page>
    );
  }

  const finished = data.games.filter((g) => g.winner);
  let screen;
  if (tab === 'Search') screen = <Search open={open} />;
  else if (tab === 'Chats') screen = (
    <Page>
      <Title>Chats</Title>
      {friends.map((p) => <Person key={p.id} p={p} onPress={() => setView({ chat: p })} />)}
      {!friends.length && <T color={C.sub}>Add a friend to start chatting.</T>}
    </Page>
  );
  else if (tab === 'Profile') screen = (
    <Page>
      <Head p={me} />
      <T selectable size={13} color={C.sub} style={center}>ID: {me.code}</T>
      <Card style={{ flexDirection: 'row' }}>
        {[['Games', finished.length], ['Wins', finished.filter((g) => g.winner === me.id).length], ['Friends', friends.length]].map(([label, n]) => (
          <View key={label} style={{ flex: 1, alignItems: 'center' }}><T f={F.b} size={20}>{n}</T><T color={C.sub}>{label}</T></View>
        ))}
      </Card>
      <Btn soft title="Edit Profile" onPress={() => setView({ edit: true })} />
      <Btn soft title="Log out" onPress={() => user.is_anonymous
        ? Alert.alert('Log out?', 'Your guest ID and friends will be lost.', [{ text: 'Cancel' }, { text: 'Log out', onPress: () => db.auth.signOut() }])
        : db.auth.signOut()} />
    </Page>
  );
  else screen = (
    <Page>
      <Title>👑 Truth or <T f={F.b} size={26} color={C.light}>Dare</T></Title>
      <Card>
        <T size={48}>👻</T>
        <T f={F.b} size={22}>Play. Chat. Challenge.</T>
        <T color={C.sub}>Find your people and start a game!</T>
        <Btn title="Find Someone" onPress={() => setTab('Search')} />
      </Card>
      <T f={F.s} size={18}>Friends</T>
      <ScrollView horizontal contentContainerStyle={{ gap: 14 }}>
        {friends.map((p) => (
          <Pop key={p.id} style={{ alignItems: 'center' }} onPress={() => open(p)}>
            <Avatar p={p} size={60} /><T size={12}>{nameOf(p)}</T>
          </Pop>
        ))}
        <Btn soft title="+ Add" onPress={() => setTab('Search')} />
      </ScrollView>
      <T f={F.s} size={18}>Recent Activity</T>
      {requests.map((p) => (
        <Card key={p.id}>
          <T>{nameOf(p)} sent you a friend request</T>
          <Btn title="Accept" onPress={() => answer(p.id, true)} />
          <Btn soft title="Decline" onPress={() => answer(p.id, false)} />
        </Card>
      ))}
      {friends.filter((p) => active(p.id)).map((p) => {
        const invited = active(p.id).phase === 'invited' && active(p.id).p2 === me.id;
        return (
          <Card key={p.id}>
            <T>{invited ? `${nameOf(p)} challenged you!` : `Game with ${nameOf(p)}`}</T>
            <Btn title={invited ? 'Join' : 'Open'} onPress={() => challenge(p.id)} />
          </Card>
        );
      })}
      {!requests.length && !friends.some((p) => active(p.id)) && <T color={C.sub}>Nothing new yet.</T>}
    </Page>
  );

  return (
    <>
      <FadeIn key={tab} style={{ flex: 1 }}>{screen}</FadeIn>
      <View style={{ flexDirection: 'row', backgroundColor: C.surface, borderTopWidth: 1, borderColor: C.border }}>
        {TABS.map(([name, icon]) => (
          <Pop key={name} style={{ flex: 1, alignItems: 'center', paddingVertical: 8 }} onPress={() => setTab(name)}>
            <Ionicons name={tab === name ? icon : `${icon}-outline`} size={22} color={tab === name ? C.light : C.sub} />
            <T size={11} color={tab === name ? C.light : C.sub}>{name}</T>
          </Pop>
        ))}
      </View>
    </>
  );
}
