import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Linking,
  StyleSheet,
} from 'react-native';
import { ConfigContext } from './ConfigContext';
import ReceiptModal from './ReceiptModal';

export default function MemberScreen({ currentUser, donations, setDonations }) {
  const { config } = useContext(ConfigContext);
  const [receipt, setReceipt] = useState(null);
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('Online UPI'); // 'Online UPI' | 'NEFT'
  const [refNo, setRefNo] = useState('');

  const myDonations = donations.filter((d) => d.memberId === currentUser.id);

  // Opens installed UPI apps (GPay, PhonePe, Paytm, BHIM)
  const launchUpiPayment = async () => {
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      Alert.alert('Enter Amount', `Please enter a valid amount in ${config.currencySymbol} first.`);
      return;
    }

    const upiId = config.upiId || 'gajanantrust@upi';
    const payeeName = encodeURIComponent(config.orgName);
    const note = encodeURIComponent(`Donation - ${currentUser.id}`);
    const upiUrl = `upi://pay?pa=${upiId}&pn=${payeeName}&am=${numericAmount.toFixed(2)}&cu=INR&tn=${note}`;

    try {
      const supported = await Linking.canOpenURL(upiUrl);
      if (supported) {
        await Linking.openURL(upiUrl);
      } else {
        Alert.alert(
          'UPI App Not Detected',
          `Please send ${config.currencySymbol}${numericAmount} to UPI ID: ${upiId} and paste the Transaction Ref ID below.`
        );
      }
    } catch (e) {
      Alert.alert(
        'Manual UPI Payment',
        `Pay ${config.currencySymbol}${numericAmount} to ${upiId} in your UPI app, then enter the Ref ID below.`
      );
    }
  };

  const submitOnlinePayment = () => {
    if (!amount || Number(amount) <= 0) {
      Alert.alert('Error', 'Please enter a valid donation amount.');
      return;
    }
    if (!refNo.trim()) {
      Alert.alert('Error', 'Please enter your UPI / NEFT Transaction Reference ID.');
      return;
    }

    const newEntry = {
      id: `DON-${5000 + donations.length + 1}`,
      memberId: currentUser.id,
      memberName: currentUser.name,
      amount: Number(amount),
      mode: paymentMode,
      refNo: refNo.trim().toUpperCase(),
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

      {/* Make Online Donation Card */}
      <View style={[styles.card, { marginTop: 12 }]}>
        <Text style={styles.h2}>Make Online Donation</Text>

        {/* Payment Mode Toggle */}
        <View style={styles.row}>
          {['Online UPI', 'NEFT'].map((m) => (
            <TouchableOpacity
              key={m}
              style={[styles.tab, paymentMode === m && styles.tabOn]}
              onPress={() => setPaymentMode(m)}
            >
              <Text style={[styles.tabTxt, paymentMode === m && styles.tabTxtOn]}>{m}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.lbl}>Amount ({config.currencySymbol})</Text>
        <TextInput
          style={styles.inp}
          placeholder={`Amount (${config.currencySymbol})`}
          placeholderTextColor="#64748b"
          keyboardType="numeric"
          value={amount}
          onChangeText={setAmount}
        />

        {/* Instant UPI Payment Launcher */}
        {paymentMode === 'Online UPI' && (
          <View style={styles.upiBox}>
            <Text style={styles.upiTxt}>
              Trust UPI ID: <Text style={{ fontWeight: 'bold' }}>{config.upiId || 'gajanantrust@upi'}</Text>
            </Text>
            <TouchableOpacity style={styles.upiBtn} onPress={launchUpiPayment}>
              <Text style={styles.btnTxt}>
                Pay {config.currencySymbol}{amount || '0'} Now via UPI App
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <Text style={styles.lbl}>UPI / NEFT Transaction Ref ID</Text>
        <TextInput
          style={styles.inp}
          placeholder="UPI / NEFT Transaction Ref ID"
          placeholderTextColor="#64748b"
          autoCapitalize="characters"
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
  row: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 8, backgroundColor: '#e2e8f0', alignItems: 'center' },
  tabOn: { backgroundColor: '#4f46e5' },
  tabTxt: { fontSize: 12, fontWeight: '600', color: '#334155' },
  tabTxtOn: { color: '#fff' },
  lbl: { fontSize: 12, fontWeight: '600', color: '#475569', marginTop: 4, marginBottom: 3 },
  inp: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    marginBottom: 8,
    backgroundColor: '#fff',
    color: '#0f172a',
  },
  upiBox: {
    backgroundColor: '#eef2ff',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#c7d2fe',
    marginBottom: 8,
  },
  upiTxt: { fontSize: 12, color: '#1e1b4b', marginBottom: 6 },
  upiBtn: { backgroundColor: '#059669', padding: 10, borderRadius: 8, alignItems: 'center' },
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
