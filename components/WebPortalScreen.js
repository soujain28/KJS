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
import AdminScreen from './AdminScreen';
import TrusteeScreen from './TrusteeScreen';

export default function WebPortalScreen({
  trustees,
  setTrustees,
  members,
  setMembers,
  donations,
  setDonations,
}) {
  const { config } = useContext(ConfigContext);
  const [staffUser, setStaffUser] = useState(null); // { role: 'admin' | 'trustee', user }
  const [loginType, setLoginType] = useState('trustee');
  const [email, setEmail] = useState('rajesh@trust.org');
  const [password, setPassword] = useState('password123');

  const handleStaffLogin = () => {
    if (loginType === 'admin') {
      if (email === 'admin@trust.org' && password === 'admin123') {
        setStaffUser({ role: 'admin', user: { name: 'Super Admin', email } });
      } else {
        Alert.alert('Login Failed', 'Demo Admin: admin@trust.org / admin123');
      }
    } else {
      const found = trustees.find(
        (t) => t.email.toLowerCase() === email.trim().toLowerCase() && t.password === password
      );
      if (!found) {
        Alert.alert('Login Failed', 'Invalid Trustee credentials.');
        return;
      }
      if (!found.active) {
        Alert.alert('Access Denied', 'Account suspended by Admin.');
        return;
      }
      setStaffUser({ role: 'trustee', user: found });
    }
  };

  if (staffUser) {
    return (
      <View style={{ flex: 1 }}>
        <View style={styles.subBar}>
          <Text style={styles.subBarTxt}>
            Web Portal • {staffUser.user.name} ({staffUser.role.toUpperCase()})
          </Text>
          <TouchableOpacity style={styles.signOutBtn} onPress={() => setStaffUser(null)}>
            <Text style={styles.signOutTxt}>Sign Out</Text>
          </TouchableOpacity>
        </View>

        {staffUser.role === 'admin' ? (
          <AdminScreen trustees={trustees} setTrustees={setTrustees} />
        ) : (
          <TrusteeScreen
            currentUser={staffUser.user}
            members={members}
            setMembers={setMembers}
            donations={donations}
            setDonations={setDonations}
          />
        )}
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <View style={styles.card}>
        <Text style={styles.title}>{config.appName} — Staff Web Portal</Text>
        <Text style={styles.sub}>Authorized Access for Trustees & Administrators</Text>

        <View style={styles.row}>
          <TouchableOpacity
            style={[styles.tab, loginType === 'trustee' && styles.tabOn]}
            onPress={() => {
              setLoginType('trustee');
              setEmail(trustees[0]?.email || '');
              setPassword(trustees[0]?.password || '');
            }}
          >
            <Text style={[styles.tabTxt, loginType === 'trustee' && styles.tabTxtOn]}>
              Trustee Login
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, loginType === 'admin' && styles.tabOn]}
            onPress={() => {
              setLoginType('admin');
              setEmail('admin@trust.org');
              setPassword('admin123');
            }}
          >
            <Text style={[styles.tabTxt, loginType === 'admin' && styles.tabTxtOn]}>
              Admin Setup Login
            </Text>
          </TouchableOpacity>
        </View>

        <TextInput
          style={styles.inp}
          placeholder="Staff Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
        />
        <TextInput
          style={styles.inp}
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
        <TouchableOpacity style={styles.btn} onPress={handleStaffLogin}>
          <Text style={styles.btnTxt}>
            Sign In to {loginType === 'admin' ? 'Admin' : 'Trustee'} Portal
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16, maxWidth: 520, width: '100%', alignSelf: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 18, elevation: 2 },
  title: { fontSize: 19, fontWeight: 'bold', color: '#0f172a', textAlign: 'center' },
  sub: { fontSize: 12, color: '#64748b', textAlign: 'center', marginBottom: 14 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 8, backgroundColor: '#e2e8f0', alignItems: 'center' },
  tabOn: { backgroundColor: '#4f46e5' },
  tabTxt: { fontSize: 12, fontWeight: '600', color: '#334155' },
  tabTxtOn: { color: '#fff' },
  inp: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 10, fontSize: 14, marginBottom: 8 },
  btn: { backgroundColor: '#4f46e5', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 4 },
  btnTxt: { color: '#fff', fontWeight: 'bold' },
  subBar: { backgroundColor: '#e0e7ff', paddingHorizontal: 16, paddingVertical: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  subBarTxt: { fontSize: 12, fontWeight: '700', color: '#1e1b4b' },
  signOutBtn: { backgroundColor: '#4338ca', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 5 },
  signOutTxt: { color: '#fff', fontSize: 11, fontWeight: '600' },
});
