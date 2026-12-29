import React, { useState, useContext } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert, StyleSheet } from 'react-native';
import { ConfigContext } from './ConfigContext';
import MembersTab from './MembersTab';
import ReceiptModal from './ReceiptModal';

export default function TrusteeScreen({ currentUser, members, setMembers, donations, setDonations }) {
  const { config } = useContext(ConfigContext);
  const [tab, setTab] = useState('donations');
  const [receipt, setReceipt] = useState(null);
  const [selectedMemberId, setSelectedMemberId] = useState(members[0]?.id || '');
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState('Pending Due');
  const [refNo, setRefNo] = useState('');

  const addDonation = () => {
    const member = members.find((m) => m.id === selectedMemberId) || members[0];
    if (!member || !amount) {
      Alert.alert('Error', 'Enter donation amount.');
      return;
    }
    const entry = {
      id: `DON-${5000 + donations.length + 1}`,
      memberId: member.id,
      memberName: member.name,
      amount: Number(amount),
      mode: status === 'Pending Due' ? 'Cash / Pledge' : 'Online UPI',
      refNo: refNo || `REF-${Date.now().toString().slice(-4)}`,
      status,
      date: new Date().toISOString().split('T')[0],
    };
    setDonations([entry, ...donations]);
    setAmount('');
    setRefNo('');
  };

  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Text style={styles.title}>{config.labels.trusteePortalTitle}</Text>
      <Text style={styles.sub}>Operator: {currentUser.name}</Text>

      <View style={[styles.row, { marginTop: 10 }]}>
        <TouchableOpacity style={[styles.tab, tab === 'donations' && styles.tabOn]} onPress={() => setTab('donations')}>
          <Text style={[styles.tabTxt, tab === 'donations' && styles.tabTxtOn]}>{config.labels.donationMenuLabel}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, tab === 'members' && styles.tabOn]} onPress={() => setTab('members')}>
          <Text style={[styles.tabTxt, tab === 'members' && styles.tabTxtOn]}>{config.labels.memberMenuLabel} ({members.length})</Text>
        </TouchableOpacity>
      </View>

      {tab === 'donations' ? (
        <View>
          <View style={styles.card}>
            <Text style={styles.h2}>{config.labels.btnRecordDue}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
              {members.map((m) => (
                <TouchableOpacity key={m.id} style={[styles.chip, selectedMemberId === m.id && styles.chipOn]} onPress={() => setSelectedMemberId(m.id)}>
                  <Text style={{ color: selectedMemberId === m.id ? '#fff' : '#334155', fontSize: 12 }}>{m.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TextInput style={styles.inp} placeholder={`Amount (${config.currencySymbol})`} keyboardType="numeric" value={amount} onChangeText={setAmount} />
            <TextInput style={styles.inp} placeholder="Reference / UPI ID" value={refNo} onChangeText={setRefNo} />

            <View style={styles.row}>
              {['Pending Due', 'Pending Approval', 'Approved'].map((st) => (
                <TouchableOpacity key={st} style={[styles.chip, status === st && styles.chipOn]} onPress={() => setStatus(st)}>
                  <Text style={{ color: status === st ? '#fff' : '#334155', fontSize: 11 }}>{st}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.btn} onPress={addDonation}>
              <Text style={styles.btnTxt}>{config.labels.btnRecordDue}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
            <Text style={styles.h2}>Ledger & Approvals</Text>
            {donations.map((d) => (
              <View key={d.id} style={styles.item}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bold}>{d.memberName} • {config.currencySymbol}{d.amount}</Text>
                  <Text style={styles.sub}>{d.id} | {d.mode} ({d.refNo})</Text>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: d.status === 'Approved' ? '#047857' : '#b45309' }}>{d.status}</Text>
                </View>
                {d.status !== 'Approved' ? (
                  <TouchableOpacity style={styles.okBtn} onPress={() => setDonations(donations.map((x) => (x.id === d.id ? { ...x, status: 'Approved' } : x)))}>
                    <Text style={styles.smTxt}>{config.labels.btnApprovePayment}</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity style={styles.rcptBtn} onPress={() => setReceipt(d)}>
                    <Text style={styles.smTxt}>{config.labels.btnGenerateReceipt}</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        </View>
      ) : (
        <MembersTab members={members} setMembers={setMembers} />
      )}

      <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 20, fontWeight: 'bold', color: '#0f172a' },
  sub: { fontSize: 12, color: '#64748b' },
  row: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 8, backgroundColor: '#e2e8f0', alignItems: 'center' },
  tabOn: { backgroundColor: '#4f46e5' },
  tabTxt: { fontSize: 12, fontWeight: '600', color: '#334155' },
  tabTxtOn: { color: '#fff' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 14, elevation: 2 },
  h2: { fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 8 },
  inp: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 10, fontSize: 14, marginBottom: 6, backgroundColor: '#fff' },
  btn: { backgroundColor: '#4f46e5', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 6 },
  btnTxt: { color: '#fff', fontWeight: 'bold' },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, backgroundColor: '#e2e8f0', marginRight: 6 },
  chipOn: { backgroundColor: '#4f46e5' },
  item: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  bold: { fontSize: 14, fontWeight: '600', color: '#0f172a' },
  okBtn: { backgroundColor: '#059669', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  rcptBtn: { backgroundColor: '#1e293b', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  smTxt: { color: '#fff', fontSize: 12, fontWeight: '600' },
});
