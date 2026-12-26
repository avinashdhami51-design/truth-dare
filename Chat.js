import { useEffect, useState } from 'react';
import { Alert, Text, TextInput, TouchableOpacity } from 'react-native';

export default function Chat({ db, me, other, back }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const load = async () => {
    const { data } = await db.from('messages').select()
      .or(`and(sender.eq.${me},receiver.eq.${other}),and(sender.eq.${other},receiver.eq.${me})`)
      .order('id', { ascending: false }).limit(50);
    if (data) setMessages(data.reverse());
  };
  useEffect(() => {
    load();
    const timer = setInterval(load, 2000);
    return () => clearInterval(timer);
  }, [other]);
  const send = async () => {
    const body = text.trim();
    if (!body) return;
    const { error } = await db.from('messages').insert({ sender: me, receiver: other, body });
    if (error) return Alert.alert(error.message);
    setText('');
    load();
  };
  const box = { padding: 12, borderRadius: 8, fontSize: 16, color: '#111' };
  return (
    <>
      <Text style={box} onPress={back}>‹ Back</Text>
      {messages.map((m) => (
        <Text key={m.id} style={[box, m.sender === me
          ? { alignSelf: 'flex-end', backgroundColor: '#ddd6fe' }
          : { alignSelf: 'flex-start', backgroundColor: '#fff' }]}>{m.body}</Text>
      ))}
      <TextInput style={[box, { borderWidth: 1, borderColor: '#999', backgroundColor: '#fff' }]}
        value={text} onChangeText={setText} placeholder="Message" placeholderTextColor="#777" maxLength={500} />
      <TouchableOpacity style={[box, { backgroundColor: '#6d28d9' }]} onPress={send}>
        <Text style={{ color: '#fff', textAlign: 'center', fontWeight: 'bold' }}>Send</Text>
      </TouchableOpacity>
    </>
  );
}
