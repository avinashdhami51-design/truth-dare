import { useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { db, C, F, T, Btn, Input, Avatar, run, nameOf } from './lib';

export default function Chat({ me, other, back }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const list = useRef(null);
  const load = async () => {
    const { data } = await db.from('messages').select()
      .or(`and(sender.eq.${me},receiver.eq.${other.id}),and(sender.eq.${other.id},receiver.eq.${me})`)
      .order('id', { ascending: false }).limit(50);
    if (data) setMessages(data.reverse());
  };
  useEffect(() => {
    load();
    const timer = setInterval(load, 2000);
    return () => clearInterval(timer);
  }, [other.id]);
  const send = async () => {
    const body = text.trim();
    if (!body) return;
    const { error } = await run(db.from('messages').insert({ sender: me, receiver: other.id, body }));
    if (!error) { setText(''); load(); }
  };
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: 1, borderColor: C.border }}>
        <T size={28} color={C.light} onPress={back}>‹</T>
        <Avatar p={other} size={40} />
        <T f={F.s}>{nameOf(other)}</T>
      </View>
      <ScrollView ref={list} style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 8 }}
        onContentSizeChange={() => list.current?.scrollToEnd()}>
        {messages.map((m) => (
          <View key={m.id} style={{ alignSelf: m.sender === me ? 'flex-end' : 'flex-start', maxWidth: '80%',
            backgroundColor: m.sender === me ? C.primary : C.high, borderRadius: 18, padding: 12 }}>
            <T color={m.sender === me ? '#FFFFFF' : C.text}>{m.body}</T>
          </View>
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 8, padding: 12 }}>
        <Input style={{ flex: 1 }} placeholder="Type a message…" autoCapitalize="sentences" value={text} onChangeText={setText} maxLength={500} />
        <Btn title="Send" onPress={send} />
      </View>
    </View>
  );
}
