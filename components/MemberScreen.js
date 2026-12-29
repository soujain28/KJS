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
import ReceiptModal from './ReceiptModal';

export default function MemberScreen({ currentUser, donations, setDonations }) {
  const { config } = useContext(ConfigContext);
  const [receipt, setReceipt] = useState(null);
  const [amount, setAmount] = useState('');
  const [refNo, setRefNo] = useState('');

  // Filter donations belonging only to this logged-in member
  const myDonations = donations.filter((d) => d.memberId === currentUser.id);

  const submitOnlinePayment = () => {
    if (!amount || Number(amount) <= 0) {
      Alert.alert('Error', 'Please enter a valid donation amount.');
      return;
    }
    if (!refNo.trim()) {
      Alert.alert('Error', 'Please enter your UPI / Transaction Reference ID.');
      return;
    }

    const newEntry = {
      id: `DON-${5000 + donations.length + 1}`,
      memberId: currentUser.id,
      memberName: currentUser.name,
      amount: Number(amount),
      mode: 'Online UPI',
      refNo: refNo.trim(),
      status: 'Pending Approval',
      date: new Date().toISOString().split('T')[0],
    };

    setDonations([newEntry, ...donations]);
    setAmount('');
    setRefNo('');
    Alert.alert('Submitted', 'Your online payment has been sent to a Trustee for approval.');
  };

  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Text style={styles.title}>Welcome, {currentUser.name}</Text>
      <Text style={styles.sub}>
        Member ID: {currentUser.id} • PAN: {currentUser.pan || 'N/A'}
      </Text>

      {/* Submit Online Donation for Trustee Approval */}
      <View style={[styles.card, { marginTop: 12 }]}>
        <Text style={styles.h2}>Make Online Donation</Text>
        <TextInput
          style={styles.inp}
          placeholder={`Amount (${config.currencySymbol})`}
          keyboardType="numeric"
          value={amount}
          onChangeText={setAmount}
        />
        <TextInput
          style={styles.inp}
          placeholder="UPI / NEFT Transaction Ref ID"
          value={refNo}
          onChangeText={setRefNo}
        />
        <TouchableOpacity style={styles.btn} onPress={submitOnlinePayment}>
          <Text style={styles.btnTxt}>Submit Payment for Approval</Text>
        </TouchableOpacity>
      </View>

      {/* Member's Dues, Pending Approvals & Receipts */}
      <View style={styles.card}>
        <Text style={styles.h2}>My Donations & Pending Dues ({myDonations.length})</Text>
        {myDonations.length === 0 ? (
          <Text style={styles.sub}>No donation records found.</Text>
        ) : (
          myDonations.map((d) => (
            <View key={d.id} style={styles.item}>
              <View style={{ flex: 1 }}>
                <Text style={styles.bold}>
                  {config.currencySymbol}
                  {d.amount} • {d.mode}
                </Text>
                <Text style={styles.sub}>
                  {d.id} | Date: {d.date} | Ref: {d.refNo}
                </Text>
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '700',
                    marginTop: 2,
                    color: d.status === 'Approved' ? '#047857' : '#b45309',
                  }}
                >
                  {d.status}
                </Text>
              </View>

              {d.status === 'Approved' && (
                <TouchableOpacity style={styles.rcptBtn} onPress={() => setReceipt(d)}>
                  <Text style={styles.smTxt}>{config.labels.btnGenerateReceipt}</Text>
                </TouchableOpacity>
              )}
            </View>
          ))
        )}
      </View>

      <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 20, fontWeight: 'bold', color: '#0f172a' },
  sub: { fontSize: 12, color: '#64748b' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 14, elevation: 2 },
  h2: { fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 8 },
  inp: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  btn: { backgroundColor: '#4f46e5', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 4 },
  btnTxt: { color: '#fff', fontWeight: 'bold' },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  bold: { fontSize: 14, fontWeight: '600', color: '#0f172a' },
  rcptBtn: { backgroundColor: '#1e293b', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  smTxt: { color: '#fff', fontSize: 12, fontWeight: '600' },
});
