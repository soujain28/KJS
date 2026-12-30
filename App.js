import React, { useState, useContext } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import { Provider as PaperProvider, DefaultTheme } from 'react-native-paper';
import { ConfigProvider, ConfigContext } from './components/ConfigContext';
import MemberAuthScreen from './components/MemberAuthScreen';
import MemberScreen from './components/MemberScreen';
import WebPortalScreen from './components/WebPortalScreen';

// Force dark text and visible placeholders on ALL TextInputs (including passwords)
TextInput.defaultProps = TextInput.defaultProps || {};
TextInput.defaultProps.style = [{ color: '#0f172a' }, TextInput.defaultProps.style];
TextInput.defaultProps.placeholderTextColor = '#64748b';

const forcedLightTheme = {
  ...DefaultTheme,
  dark: false,
  colors: {
    ...DefaultTheme.colors,
    text: '#0f172a',
    placeholder: '#64748b',
    background: '#ffffff',
    surface: '#ffffff',
  },
};

const INITIAL_TRUSTEES = [
  { id: 'T-01', name: 'Rajesh Kulkarni', email: 'rajesh@trust.org', password: 'password123', active: true },
  { id: 'T-02', name: 'Sneha Deshmukh', email: 'sneha@trust.org', password: 'password123', active: true },
];

const INITIAL_MEMBERS = [
  { id: 'M-101', name: 'Amitabh Joshi', email: 'amitabh@example.com', phone: '9822011223', pan: 'ABCDE1234F', password: 'member123', status: 'Approved' },
  { id: 'M-102', name: 'Priya Nair', email: 'priya@example.com', phone: '9822044556', pan: 'FGHIJ5678K', password: 'member123', status: 'Approved' },
];

const INITIAL_DONATIONS = [
  { id: 'DON-5001', memberId: 'M-101', memberName: 'Amitabh Joshi', amount: 15000, mode: 'Online UPI', refNo: 'UPI99887766', status: 'Pending Approval', date: '2026-12-26' },
  { id: 'DON-5002', memberId: 'M-102', memberName: 'Priya Nair', amount: 5000, mode: 'Cash / Pledge', refNo: 'DUE-01', status: 'Pending Due', date: '2026-12-27' },
  { id: 'DON-5003', memberId: 'M-101', memberName: 'Amitabh Joshi', amount: 25000, mode: 'NEFT', refNo: 'HDFC0019283', status: 'Approved', date: '2026-11-12' },
];

function MainApp() {
  const { config } = useContext(ConfigContext);
  const [trustees, setTrustees] = useState(INITIAL_TRUSTEES);
  const [members, setMembers] = useState(INITIAL_MEMBERS);
  const [donations, setDonations] = useState(INITIAL_DONATIONS);
  const [memberUser, setMemberUser] = useState(null);
  const [viewMode, setViewMode] = useState(Platform.OS === 'web' ? 'web' : 'mobile');

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.hTitle}>{config.appName}</Text>
          <Text style={styles.hSub}>{config.orgName}</Text>
        </View>

        <View style={{ flexDirection: 'row', gap: 6 }}>
          {viewMode === 'mobile' && memberUser && (
            <TouchableOpacity style={styles.outBtn} onPress={() => setMemberUser(null)}>
              <Text style={styles.outTxt}>Logout</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.modeBtn}
            onPress={() => setViewMode(viewMode === 'mobile' ? 'web' : 'mobile')}
          >
            <Text style={styles.modeTxt}>
              {viewMode === 'mobile' ? 'Open Web Portal' : 'Open Mobile App'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {viewMode === 'web' ? (
        <WebPortalScreen
          trustees={trustees}
          setTrustees={setTrustees}
          members={members}
          setMembers={setMembers}
          donations={donations}
          setDonations={setDonations}
        />
      ) : !memberUser ? (
        <MemberAuthScreen
          members={members}
          setMembers={setMembers}
          onLogin={setMemberUser}
        />
      ) : (
        <MemberScreen
          currentUser={memberUser}
          donations={donations}
          setDonations={setDonations}
        />
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <PaperProvider theme={forcedLightTheme}>
      <ConfigProvider>
        <MainApp />
      </ConfigProvider>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  header: {
    backgroundColor: '#1e1b4b',
    padding: 16,
    paddingTop: 40,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  hSub: { color: '#c7d2fe', fontSize: 12 },
  modeBtn: { backgroundColor: '#4f46e5', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  modeTxt: { color: '#fff', fontSize: 11, fontWeight: '600' },
  outBtn: { backgroundColor: '#e11d48', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  outTxt: { color: '#fff', fontSize: 11, fontWeight: '600' },
});
