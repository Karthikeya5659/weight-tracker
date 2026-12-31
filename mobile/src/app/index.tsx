import { WeightRow } from '@/components/WeightRow'; //imported teh weightrow form components folder 
import { useState, useEffect } from 'react';  //imported useState and useEffect hooks from react
import { API_URL } from '@/config';       //imported the API_URL from config file
import {                                  //imported the components from react-native
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';


//it assigns the type 
type WeightEntry = {
  id: number;
  recorded_date: string;
  weight_kg: string;
  note: string | null;
  created_at: string;
};
//this are the functions that is involved in the home screen of the app
export default function HomeScreen() {
  const [entries, setEntries] = useState<WeightEntry[]>([]);
  const [weight, setWeight] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
// check the requests from the backend and if it is valid it fetches the data or else it throws an error 
  const fetchEntries = async () => {
    try {
      setError(null);
      const res = await fetch(`${API_URL}/weights`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setEntries(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  };
//it checks effect happened after the use state
  useEffect(() => {
    fetchEntries();
  }, []);
  const addEntry = async () => {
  if (!weight.trim()) return;
  try {
    setError(null);
    const today = new Date().toISOString().split('T')[0];

    const res = await fetch(`${API_URL}/weights`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recorded_date: today,
        weight_kg: weight.trim(),
        note: null,
      }),
    });

    if (res.status === 409) {
      // Today already exists → PATCH the existing entry
      const existing = entries.find((e) => e.recorded_date === today);
      if (!existing) {
        throw new Error('Conflict, but no existing entry found in state');
      }

      const patchRes = await fetch(`${API_URL}/weights/${existing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ weight_kg: weight.trim() }),
      });

      if (!patchRes.ok) {
        const body = await patchRes.json().catch(() => null);
        throw new Error(body?.detail || `HTTP ${patchRes.status}`);
      }
    } else if (!res.ok) {
      const body = await res.json().catch(() => null);
      throw new Error(body?.detail || `HTTP ${res.status}`);
    }

    setWeight('');
    await fetchEntries();
  } catch (e) {
    setError(e instanceof Error ? e.message : 'Failed to save');
  }
};
// it used to delete the entry which is fetched from the backend and if it is not valid it throws an error
  const deleteEntry = async (id: number) => {
    try {
      setError(null);
      const res = await fetch(`${API_URL}/weights/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await fetchEntries();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to delete');
    }
  };
// while loading.... this is shown 
  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }
// after loading it shows the dataorContent of the home screen
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Weight Tracker</Text>

      {error && <Text style={styles.error}>{error}</Text>}

      <TextInput
        style={styles.input}
        placeholder="Enter weight (kg)"
        keyboardType="decimal-pad"
        value={weight}
        onChangeText={setWeight}
      />

      <Pressable style={styles.button} onPress={addEntry}>
        <Text style={styles.buttonText}>Add</Text>
      </Pressable>

      <FlatList
        data={entries}
        keyExtractor={(item) => String(item.id)}
        style={styles.list}
        renderItem={({ item }) => (
          <WeightRow
           weightKg={item.weight_kg}
           date={item.recorded_date}
           onDelete={() => deleteEntry(item.id)}
         />
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>No entries yet. Add your first weight.</Text>
        }
      />
    </View>
  );
}
// this is the styling corner of the home screen and its components .
const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 60, paddingHorizontal: 20, backgroundColor: '#fff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#000', marginBottom: 20 },
  error: { color: '#d00', marginBottom: 12, fontSize: 14 },
  input: {
    borderWidth: 1, borderColor: '#ccc', borderRadius: 8,
    padding: 12, fontSize: 16, marginBottom: 12,
  },
  button: {
    backgroundColor: '#007AFF', padding: 14, borderRadius: 8,
    alignItems: 'center', marginBottom: 20,
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  list: { flex: 1 },
  

});