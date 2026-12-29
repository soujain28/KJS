import React, { useState, useContext } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { ConfigContext } from './ConfigContext';

export default function MembersTab({ members, setMembers }) {
  const { config } = useContext(ConfigContext);
  const [single, setSingle] = useState({ name: '', email: '', phone: '', pan: '', password: '' });
  const [bulk, setBulk] = useState(
    'Rohan Kulkarni, rohan@example.com, 9811122233, ABCPR1234A, member123\nMeera Iyer, meera@example.com, 9844455566, XYZPI5678B, member123'
  );

  const pendingMembers = members.filter((m) => m.status === 'Pending Verification');
  const approvedMembers = members.filter((m) => m.status !== 'Pending Verification');

  const verifyMember = (id) => {
    setMembers(members.map((m) => (m.id === id ? { ...m, status: 'Approved' } : m)));
    Alert.alert('Verified', 'Member account is now active and can log in.');
  };

  const rejectMember = (id) => {
    setMembers(members.filter((m) => m.id !== id));
    Alert.alert('Rejected', 'Registration request removed.');
  };

  const registerSingle = () => {
    if (!single.name || !single.email) {
      Alert.alert('Error', 'Member name and email are required.');
      return;
    }
    setMembers([
      {
        id: `M-${100 + members.length + 1}`,
        ...single,
        password: single.password || 'member123',
        status: 'Approved', // Directly added by Trustee = pre-approved
      },
      ...members,
    ]);
    setSingle({ name: '', email: '', phone: '', pan: '', password: '' });
    Alert.alert('Registered', 'Member added and approved.');
  };

  const registerBulk = () => {
    const rows = bulk.split('\n').map((r) => r.trim()).filter(Boolean);
    const imported = rows.map((row, i) => {
      const [name, email, phone, pan, password] = row.split(',').map((s) => s?.trim() || '');
      return {
        id: `M-${100 + members.length + i + 1}`,
        name: name || `Member ${i + 1}`,
        email,
        phone,
        pan,
        password: password || 'member123',
        status: 'Approved',
      };
    });
    setMembers([...imported, ...members]);
    setBulk('');
    Alert.alert('Success', `${imported.length} members imported and approved.`);
  };

  return (
    <View>
      {/* Pending Self-Registrations Queue */}
      {pendingMembers.length > 0 && (
        <View style={[styles.card, { borderLeftWidth: 4, borderLeftColor: '#f59e0b' }]}>
          <Text style={styles.h2}>
            Pending Member Verifications ({pendingMembers.length})
          </Text>
          {pendingMembers.map((m) => (
            <View key={m.id} style={styles.itemRow}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.bold}>{m.name} ({m.id})</Text>
                <Text style={styles.sub}>{m.email} • {m.phone || 'No Phone'}</Text>
                <Text style={styles.sub}>PAN: {m.pan || 'N/A'}</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <TouchableOpacity style={styles.okBtn} onPress={() => verifyMember(m.id)}>
                  <Text style={styles.smTxt}>Approve</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.rejBtn} onPress={() => rejectMember(m.id)}>
                  <Text style={styles.smTxt}>Reject</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Single Registration by Trustee */}
      <View style={styles.card}>
        <Text style={styles.h2}>Single Member Registration</Text>
        <TextInput style={styles.inp} placeholder="Full Name" value={single.name} onChangeText={(v) => setSingle({ ...single, name: v })} />
        <TextInput style={styles.inp} placeholder="Phone" value={single.phone} onChangeText={(v) => setSingle({ ...single, phone: v })} />
        <TextInput style={styles.inp} placeholder="Email (Login ID)" autoCapitalize="none" value={single.email} onChangeText={(v) => setSingle({ ...single, email: v })} />
        <TextInput style={styles.inp} placeholder="PAN / Tax ID" autoCapitalize="characters" value={single.pan} onChangeText={(v) => setSingle({ ...single, pan: v })} />
        <TextInput style={styles.inp} placeholder="Login Password (default: member123)" value={single.password} onChangeText={(v) => setSingle({ ...single, password: v })} />
        <TouchableOpacity style={styles.btn} onPress={registerSingle}>
          <Text style={styles.btnTxt}>{config.labels.btnAddMember}</Text>
        </TouchableOpacity>
      </View>

      {/* Mass Registration by Trustee */}
      {config.security.allowBulkImport && (
        <View style={styles.card}>
          <Text style={styles.h2}>{config.labels.btnBulkUpload}</Text>
          <Text style={styles.sub}>Format: Name, Email, Phone, PAN, Password (one per line)</Text>
          <TextInput style={[styles.inp, styles.area]} multiline value={bulk} onChangeText={setBulk} />
          <TouchableOpacity style={[styles.btn, { backgroundColor: '#059669' }]} onPress={registerBulk}>
            <Text style={styles.btnTxt}>Import Batch</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Approved Members List */}
      <View style={styles.card}>
        <Text style={styles.h2}>Verified Members ({approvedMembers.length})</Text>
        {approvedMembers.map((m) => (
          <View key={m.id} style={styles.item}>
            <Text style={styles.bold}>{m.name} ({m.id})</Text>
            <Text style={styles.sub}>{m.email} • PAN: {m.pan || 'N/A'}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 14, elevation: 2 },
  h2: { fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 8 },
  sub: { fontSize: 12, color: '#64748b' },
  inp: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 10, fontSize: 14, marginBottom: 6, backgroundColor: '#fff' },
  area: { height: 75, textAlignVertical: 'top', marginTop: 6 },
  btn: { backgroundColor: '#4f46e5', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 6 },
  btnTxt: { color: '#fff', fontWeight: 'bold' },
  item: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  bold: { fontSize: 14, fontWeight: '600', color: '#0f172a' },
  okBtn: { backgroundColor: '#059669', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  rejBtn: { backgroundColor: '#e11d48', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  smTxt: { color: '#fff', fontSize: 12, fontWeight: '600' },
});
