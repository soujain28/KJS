import React, { useState, useEffect, useContext } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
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

  // Load initial data from Supabase & subscribe to real-time updates
  const fetchAllData = async () => {
    try {
      const [tRes, mRes, dRes] = await Promise.all([
        supabase.from('trustees').select('*'),
        supabase.from('members').select('*'),
        supabase.from('donations').select('*').order('date', { ascending: false }),
      ]);

      if (tRes.data) setTrusteesState(tRes.data);
      if (mRes.data) setMembersState(mRes.data);
      if (dRes.data) setDonationsState(dRes.data.map(fromDbDonation));
    } catch (err) {
      console.error('Supabase fetch error:', err);
    } finally {
      setLoadingDb(false);
    }
  };

  useEffect(() => {
    fetchAllData();

    // Real-time sync when another device (Member APK or Trustee Web) updates data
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
      await supabase.from('trustees').upsert(nextList);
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
      await supabase.from('members').upsert(nextList);
    }
  };

  // Synced setter for Donations (handles new donations, due payments, and trustee approvals)
  const setDonations = async (nextList) => {
    setDonationsState(nextList);
    if (nextList.length > 0) {
      await supabase.from('donations').upsert(nextList.map(toDbDonation));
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
      {/* Top Bar */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.hTitle}>{config.appName}</Text>
          <Text style={styles.hSub}>{config.orgName}</Text>
        </View>

        <View style={{ flexDirection: 'row', gap: 6 }}>
          <TouchableOpacity style={styles.refreshBtn} onPress={fetchAllData}>
            <Text style={styles.modeTxt}>Sync</Text>
          </TouchableOpacity>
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

      {/* Main Content */}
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
  refreshBtn: { backgroundColor: '#059669', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  modeBtn: { backgroundColor: '#4f46e5', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  modeTxt: { color: '#fff', fontSize: 11, fontWeight: '600' },
  outBtn: { backgroundColor: '#e11d48', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  outTxt: { color: '#fff', fontSize: 11, fontWeight: '600' },
});
