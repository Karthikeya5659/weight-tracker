import { View, Text, Pressable, StyleSheet } from 'react-native';

type Props = {
  weightKg: string;
  date: string;
  onDelete: () => void;
};

export function WeightRow({ weightKg, date, onDelete }: Props) {
  return (
    <View style={styles.row}>
      <View>
        <Text style={styles.weight}>{weightKg} kg</Text>
        <Text style={styles.date}>{date}</Text>
      </View>
      <Pressable onPress={onDelete}>
        <Text style={styles.delete}>Delete</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  weight: { fontSize: 18, fontWeight: '600', color: '#000' },
  date: { fontSize: 14, color: '#666' },
  delete: { color: '#d00', fontSize: 14, fontWeight: '600' },
});
