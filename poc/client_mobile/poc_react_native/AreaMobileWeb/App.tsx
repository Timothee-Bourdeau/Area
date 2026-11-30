import React, {useMemo, useState} from 'react';
import {FlatList, SafeAreaView, Switch, Text, TextInput, View} from 'react-native';

type Workflow = {id: number; name: string; enabled: boolean};
const workflows: Workflow[] = Array.from({length: 100}, (_, id) => ({
  id: id + 1, name: `Workflow ${id + 1}`, enabled: id % 2 === 0,
}));

export default function App() {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState(workflows);
  const [language, setLanguage] = useState<'fr' | 'en'>('fr');
  const [failed, setFailed] = useState(false);
  const visible = useMemo(() => items.filter(x => x.name.toLowerCase().includes(query.toLowerCase())), [items, query]);
  const text = language === 'fr' ? {title: 'AREA — Workflows', search: 'Rechercher', count: 'résultats', error: 'Erreur de chargement'} : {title: 'AREA — Workflows', search: 'Search', count: 'results', error: 'Loading error'};
  return <SafeAreaView><Text>{text.title}</Text><Text onPress={() => setLanguage(language === 'fr' ? 'en' : 'fr')}>FR / EN</Text><Text onPress={() => setFailed(!failed)}>Simulate network</Text>{failed ? <Text accessibilityRole="alert">{text.error}</Text> : <><Text>{visible.length} {text.count}</Text><TextInput accessibilityLabel={text.search} placeholder={text.search} value={query} onChangeText={setQuery}/><FlatList data={visible} keyExtractor={x => String(x.id)} renderItem={({item}) => <View><Text>{item.name}</Text><Switch accessibilityLabel={item.name} value={item.enabled} onValueChange={enabled => setItems(xs => xs.map(x => x.id === item.id ? {...x, enabled} : x))}/></View>}/></>}</SafeAreaView>;
}
