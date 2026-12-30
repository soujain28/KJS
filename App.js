import React, { useState, useEffect, useContext } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StyleSheet,
  Platform,
} from 'react-native';
import { Provider as PaperProvider, DefaultTheme } from 'react-native-paper';
import { ConfigProvider, ConfigContext } from './components/ConfigContext';
import MemberAuthScreen from './components/MemberAuthScreen';
import MemberScreen from './components/MemberScreen';
import WebPortalScreen from './components/WebPortalScreen';
import { supabase } from './supabaseClient';

// Global fix: Force dark text and visible placeholders on ALL TextInputs (including passwords)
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

// Fallback demo records in case Supabase is offline or still being configured
const FALLBACK_TRUSTEES = [
  { id: 'T-01', name: 'Rajesh Kulkarni', email: 'rajesh@trust.org', password: 'password123', active: true },
  { id: 'T-02', name: 'Sneha Deshmukh', email: 'sneha@trust.org', password: 'password123', active: true },
];

const FALLBACK_MEMBERS = [
  { id: 'M-101', name: 'Amitabh Joshi', email: 'amitabh@example.com', phone: '9822011223', pan: 'ABCDE1234F', password: 'member123', status: 'Approved' },
  { id: 'M-102', name: 'Priya Nair', email: 'priya@example.com', phone: '9822044556', pan: 'FGHIJ5678K', password: 'member123', status: 'Approved' },
];

const FALLBACK_DONATIONS = [
  { id: 'DON-5001', memberId: 'M-101', memberName: 'Amitabh Joshi', title: 'General Trust Donation', amount: 15000, mode: 'Online UPI', refNo: 'UPI99887766', status: 'Pending Approval', date: '2026-12-26' },
  { id: 'DON-5002', memberId: 'M-102', memberName: 'Priya Nair', title: 'Annual Samaj Contribution', amount: 5000, mode: 'Cash / Pledge', refNo: 'DUE-01', status: 'Pending Due', date: '2026-12-27' },
  { id: 'DON-5003', memberId: 'M-101', memberName: 'Amitabh Joshi', title: 'Jinalay Renovation Fund', amount: 25000, mode: 'NEFT', refNo: 'HDFC0019283', status: 'Approved', date: '2026-11-12' },
];

// Map DB snake_case <-> App camelCase for donations
const fromDbDonation = (row) => ({
  id: row.id,
  memberId: row.member_id,
  memberName: row.member_name,
  title: row.title || '',
  amount: Number(row.amount),
  mode: row.mode,
  refNo: row.ref_no || '',
  status: row.status,
  date: row.date,
});

const toDbDonation = (d) => ({
  id: d.id,
  member_id: d.memberId,
  member_name: d.memberName,
  title: d.title || '',
  amount: Number(d.amount),
  mode: d.mode,
  ref_no: d.refNo || '',
  status: d.status,
  date: d.date,
});

function MainApp() {
  const { config } = useContext(ConfigContext);
  const [trustees, setTrusteesState] = useState([]);
  const [members, setMembersState] = useState([]);
  const [donations, setDonationsState] = useState([]);
  const [loadingDb, setLoadingDb] = useState(true);

  const [memberUser, setMemberUser] = useState(null);
  const [viewMode, setViewMode] = useState(Platform.OS === 'web' ? 'web' : 'mobile');

  const fetchAllData = async () => {
    try {
      const [tRes, mRes, dRes] = await Promise.all([
        supabase.from('trustees').select('*'),
        supabase.from('members').select('*'),
        supabase.from('donations').select('*').order('date', { ascending: false }),
      ]);

      if (tRes.error || mRes.error || dRes.error) {
        const errMsg = tRes.error?.message || mRes.error?.message || dRes.error?.message;
        Alert.alert('Supabase Notice', `Loaded offline demo data. (${errMsg})`);
        setTrusteesState(FALLBACK_TRUSTEES);
        setMembersState(FALLBACK_MEMBERS);
        setDonationsState(FALLBACK_DONATIONS);
        return;
      }

      setTrusteesState(tRes.data?.length ? tRes.data : FALLBACK_TRUSTEES);
      setMembersState(mRes.data?.length ? mRes.data : FALLBACK_MEMBERS);
      setDonationsState(
        dRes.data?.length ? dRes.data.map(fromDbDonation) : FALLBACK_DONATIONS
      );
    } catch (err) {
      Alert.alert('Connection Notice', `Using offline demo data. (${err.message})`);
      setTrusteesState(FALLBACK_TRUSTEES);
      setMembersState(FALLBACK_MEMBERS);
      setDonationsState(FALLBACK_DONATIONS);
    } finally {
      setLoadingDb(false);
    }
  };

  useEffect(() => {
    fetchAllData();

    const channel = supabase
      .channel('trust-db-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'trustees' }, fetchAllData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'members' }, fetchAllData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'donations' }, fetchAllData)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Synced setter for Trustees
  const setTrustees = async (nextList) => {
    setTrusteesState(nextList);
    if (nextList.length > 0) {
      const { error } = await supabase.from('trustees').upsert(nextList);
      if (error) Alert.alert('Sync Error', error.message);
    }
  };

  // Synced setter for Members (handles adds, approvals, and rejections)
  const setMembers = async (nextList) => {
    const prevIds = new Set(members.map((m) => m.id));
    const nextIds = new Set(nextList.map((m) => m.id));
    const deletedIds = [...prevIds].filter((id) => !nextIds.has(id));

    setMembersState(nextList);

    if (deletedIds.length > 0) {
      await supabase.from('members').delete().in('id', deletedIds);
    }
    if (nextList.length > 0) {
      const { error } = await supabase.from('members').upsert(nextList);
      if (error) Alert.alert('Sync Error', error.message);
    }
  };

  // Synced setter for Donations (handles new donations, due payments, and trustee approvals)
  const setDonations = async (nextList) => {
    setDonationsState(nextList);
    if (nextList.length > 0) {
      const { error } = await supabase
        .from('donations')
        .upsert(nextList.map(toDbDonation));
      if (error) Alert.alert('Sync Error', error.message);
    }
  };

  if (loadingDb) {
    return (
      <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={{ marginTop: 10, color: '#334155', fontWeight: '600' }}>
          Connecting to Trust Database...
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Clean Top Header */}
      <View style={styles.header}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={styles.hTitle} numberOfLines={1}>{config.appName}</Text>
          <Text style={styles.hSub} numberOfLines={1}>{config.orgName}</Text>
        </View>

        <View style={styles.headerActions}>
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
              {viewMode === 'mobile' ? 'Web Portal' : 'Mobile App'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content */}
      {viewMode === 'web' ? (
        <WebPortalScreen
          trustees={trustees}
          setTrustees={setTrustees}
          members={members}
          setMembers={setMembers}
          donations={donations}
          setDonations={setDonations}
          onRefresh={fetchAllData}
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
          onRefresh={fetchAllData}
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
    paddingHorizontal: 16,
    paddingBottom: 14,
    paddingTop: 42,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  hSub: { color: '#c7d2fe', fontSize: 12, marginTop: 1 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  modeBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
  },
  modeTxt: { color: '#fff', fontSize: 12, fontWeight: '600' },
  outBtn: {
    backgroundColor: '#e11d48',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
  },
  outTxt: { color: '#fff', fontSize: 12, fontWeight: '600' },
});
