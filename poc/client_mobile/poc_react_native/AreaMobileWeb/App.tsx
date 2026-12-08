import React, {useState} from 'react';
import {Button, SafeAreaView, StyleSheet, Text, View} from 'react-native';

export default function App() {
  const [clicks, setClicks] = useState(0);

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>AREA — POC React Native</Text>
      <Text>Interaction minimale : cliquez sur le bouton.</Text>
      <Button title="Cliquer" onPress={() => setClicks(value => value + 1)} />
      <Text accessibilityLiveRegion="polite">Clics : {clicks}</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16},
  title: {fontSize: 22, fontWeight: '700'},
});
