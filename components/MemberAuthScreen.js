import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  StyleSheet,
} from 'react-native';
import { ConfigContext } from './ConfigContext';

export default function MemberAuthScreen({ members, setMembers, onLogin }) {
  const { config } = useContext(ConfigContext);
  const [mode, setMode] = useState('login'); // 'login' | 'register'

  // Login State
  const [email, setEmail] = useState('amitabh@example.com');
  const [password, setPassword] = useState('member123');

  // New Registration State
  const [regForm, setRegForm] = useState({
    name: '',
    email: '',
    phone: '',
    pan: '',
    password: '',
  });

  const handleMemberLogin = () => {
    const found = members.find(
      (m) => m.email.toLowerCase() === email.trim().toLowerCase() && m.password === password
    );
    if (!found) {
      Alert.alert('Login Failed', 'Invalid email or password. (Demo: amitabh@example.com / member123)');
      return;
    }
    if (found.status !== 'Approved') {
      Alert.alert(
        'Verification Pending',
        'Your membership registration is awaiting Trustee verification. Please check back once approved.'
      );
      return;
    }
    onLogin(found);
  };

  const handleNewRegistration = () => {
    if (!regForm.name.trim() || !regForm.email.trim() || !regForm.password.trim()) {
      Alert.alert('Missing Details', 'Full Name, Email, and Password are required.');
      return;
    }
    if (regForm.password.length < config.security.minPasswordLength) {
      Alert.alert(
        'Security Policy',
        `Password must be at least ${config.security.minPasswordLength} characters.`
      );
      return;
    }
    const exists = members.some(
      (m) => m.email.toLowerCase() === regForm.email.trim().toLowerCase()
    );
    if (exists) {
      Alert.alert('Already Registered', 'An account with this email already exists. Please sign in.');
      return;
    }

    const newMember = {
      id: `M-${100 + members.length + 1}`,
      name: regForm.name.trim(),
      email: regForm.email.trim(),
      phone: regForm.phone.trim(),
      pan: regForm.pan.trim().toUpperCase(),
      password: regForm.password,
      status: 'Pending Verification',
    };

    setMembers([newMember, ...members]);
    setEmail(newMember.email);
    setPassword('');
    setRegForm({ name: '', email: '', phone: '', pan: '', password: '' });
    setMode('login');

    Alert.alert(
      'Registration Submitted',
      `Your application (${newMember.id}) has been sent to a Trustee for verification. You can sign in once approved.`
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <View style={styles.card}>
        <Text style={styles.title}>{config.appName}</Text>
        <Text style={styles.sub}>Member Portal — Sign In or Register</Text>

        {/* Toggle Tabs */}
        <View style={styles.row}>
          <TouchableOpacity
            style={[styles.tab, mode === 'login' && styles.tabOn]}
            onPress={() => setMode('login')}
          >
            <Text style={[styles.tabTxt, mode === 'login' && styles.tabTxtOn]}>
              Member Sign In
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, mode === 'register' && styles.tabOn]}
            onPress={() => setMode('register')}
          >
            <Text style={[styles.tabTxt, mode === 'register' && styles.tabTxtOn]}>
              New Registration
            </Text>
          </TouchableOpacity>
        </View>

        {mode === 'login' ? (
          <View>
            <Text style={styles.lbl}>Email Address</Text>
            <TextInput
              style={styles.inp}
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />

            <Text style={styles.lbl}>Password</Text>
            <TextInput
              style={styles.inp}
              placeholder="Enter password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <TouchableOpacity style={styles.btn} onPress={handleMemberLogin}>
              <Text style={styles.btnTxt}>Sign In</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View>
            <Text style={styles.lbl}>Full Name *</Text>
            <TextInput
              style={styles.inp}
              placeholder="e.g., Siddharth Joshi"
              value={regForm.name}
              onChangeText={(v) => setRegForm({ ...regForm, name: v })}
            />

            <Text style={styles.lbl}>Email Address *</Text>
            <TextInput
              style={styles.inp}
              placeholder="siddharth@example.com"
              autoCapitalize="none"
              keyboardType="email-address"
              value={regForm.email}
              onChangeText={(v) => setRegForm({ ...regForm, email: v })}
            />

            <Text style={styles.lbl}>Mobile Number</Text>
            <TextInput
              style={styles.inp}
              placeholder="98XXXXXXXX"
              keyboardType="phone-pad"
              value={regForm.phone}
              onChangeText={(v) => setRegForm({ ...regForm, phone: v })}
            />

            <Text style={styles.lbl}>PAN / Tax ID (For 80G Receipt)</Text>
            <TextInput
              style={styles.inp}
              placeholder="ABCDE1234F"
              autoCapitalize="characters"
              value={regForm.pan}
              onChangeText={(v) => setRegForm({ ...regForm, pan: v })}
            />

            <Text style={styles.lbl}>
              Create Password * (Min {config.security.minPasswordLength} chars)
            </Text>
            <TextInput
              style={styles.inp}
              placeholder="Enter password"
              secureTextEntry
              value={regForm.password}
              onChangeText={(v) => setRegForm({ ...regForm, password: v })}
            />

            <TouchableOpacity
              style={[styles.btn, { backgroundColor: '#059669' }]}
              onPress={handleNewRegistration}
            >
              <Text style={styles.btnTxt}>Submit for Trustee Verification</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16, paddingBottom: 40 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 18, elevation: 2 },
  title: { fontSize: 20, fontWeight: 'bold', color: '#0f172a', textAlign: 'center' },
  sub: { fontSize: 12, color: '#64748b', textAlign: 'center', marginBottom: 14 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  tab: { flex: 1, paddingVertical: 9, borderRadius: 8, backgroundColor: '#e2e8f0', alignItems: 'center' },
  tabOn: { backgroundColor: '#4f46e5' },
  tabTxt: { fontSize: 12, fontWeight: '600', color: '#334155' },
  tabTxtOn: { color: '#fff' },
  lbl: { fontSize: 12, fontWeight: '600', color: '#475569', marginTop: 6, marginBottom: 3 },
  inp: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 10, fontSize: 14, marginBottom: 6, backgroundColor: '#fff' },
  btn: { backgroundColor: '#4f46e5', padding: 13, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  btnTxt: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
});
