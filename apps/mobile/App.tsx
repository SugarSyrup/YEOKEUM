import { countCharacters } from '@yeokeum/core';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

const sample = '흩어진 글을 엮다.';

export function App() {
  const count = countCharacters(sample);

  return (
    <View style={styles.container}>
      <Text>{sample}</Text>
      <Text>
        공백 포함 {count.withSpaces}자, 공백 제외 {count.withoutSpaces}자
      </Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
