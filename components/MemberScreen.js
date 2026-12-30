import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
  Linking,
  StyleSheet,
} from 'react-native';
import { ConfigContext } from './ConfigContext';
import ReceiptModal from './ReceiptModal';

export default function MemberScreen({ currentUser, donations, setDonations }) {
  const { config } = useContext(ConfigContext);
  const [receipt, setReceipt] = useState(null);

  // New Voluntary Donation State
  const [amount, setAmount] = useState('');
  const [refNo, setRefNo] = useState('');

  // Pay Online for Specific Pending Due State
  const [payingDue, setPayingDue] = useState(null);
  const [dueMode, setDueMode] = useState('Online UPI'); // 'Online UPI' | 'NEFT'
  const [dueRefNo, setDueRefNo] = useState('');

  // Filter donations belonging only to this logged-in member
  const myDonations = donations.filter((d) => d.memberId === currentUser.id);

  // Launch installed UPI apps (GPay, PhonePe, Paytm, BHIM)
  const launchUpiApp = async (payAmount, noteText) => {
    const numericAmount = Number(payAmount);
    if (!numericAmount || numericAmount <= 0) {
      Alert.alert('Invalid Amount', `Please enter a valid amount in ${config.currencySymbol}.`);
      return;
    }

    const upiId = config.upiId || 'gajanantrust@upi';
    const payeeName = encodeURIComponent(config.orgName);
    const note = encodeURIComponent(noteText);
    const upiUrl = `upi://pay?pa=${upiId}&pn=${payeeName}&am=${numericAmount.toFixed(2)}&cu=INR&tn=${note}`;

    try {
      const supported = await Linking.canOpenURL(upiUrl);
      if (supported) {
        await Linking.openURL(upiUrl);
      } else {
        Alert.alert(
          'UPI App Not Detected',
          `Please send ${config.currencySymbol}${numericAmount} to UPI ID: ${upiId} and enter the Transaction Ref ID below.`
        );
      }
    } catch (e) {
      Alert.alert(
        'Manual UPI Payment',
        `Pay ${config.currencySymbol}${numericAmount} to ${upiId} in your UPI app, then enter the Ref ID below.`
      );
    }
  };

  // Submit new voluntary online donation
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
      mode: 'Online UPI',
      refNo: refNo.trim().toUpperCase(),
      status: 'Pending Approval',
      date: new Date().toISOString().split('T')[0],
    };

    setDonations([newEntry, ...donations]);
    setAmount('');
    setRefNo('');
    Alert.alert('Submitted', 'Your online payment has been sent to a Trustee for approval.');
  };

  // Confirm online payment for a specific Pending Due item & update status to 'Pending Approval'
  const confirmDueOnlinePayment = () => {
    if (!dueRefNo.trim()) {
      Alert.alert('Missing Reference ID', 'Please enter your UPI / NEFT Transaction Ref ID.');
      return;
    }

    const today = new Date().toISOString().split('T')[0];

    setDonations(
      donations.map((d) =>
        d.id === payingDue.id
          ? {
              ...d,
              mode: dueMode,
              refNo: dueRefNo.trim().toUpperCase(),
              status: 'Pending Approval',
              date: today,
            }
          : d
      )
    );

    setPayingDue(null);
    setDueRefNo('');
    Alert.alert(
      'Sent for Trustee Approval',
      `Payment for ${payingDue.id} (${config.currencySymbol}${payingDue.amount}) has been submitted. Status updated to Pending Approval.`
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Text style={styles.title}>Welcome, {currentUser.name}</Text>
      <Text style={styles.sub}>
        Member ID: {currentUser.id} • PAN: {currentUser.pan || 'N/A'}
      </Text>

      {/* Make New Online Donation Card */}
      <View style={[styles.card, { marginTop: 12 }]}>
        <Text style={styles.h2}>Make Online Donation</Text>
        <TextInput
          style={styles.inp}
          placeholder={`Amount (${config.currencySymbol})`}
          placeholderTextColor="#64748b"
          keyboardType="numeric"
          value={amount}
          onChangeText={setAmount}
        />

        <TouchableOpacity
          style={styles.upiBtn}
          onPress={() => launchUpiApp(amount, `Donation - ${currentUser.id}`)}
        >
          <Text style={styles.btnTxt}>
            Pay {config.currencySymbol}{amount || '0'} via UPI App
          </Text>
        </TouchableOpacity>

        <TextInput
          style={[styles.inp, { marginTop: 8 }]}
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
          myDonations.map((d) => {
            const isApproved = d.status === 'Approved';
            const isPendingDue = d.status === 'Pending Due';

            return (
              <View key={d.id} style={styles.item}>
                <View style={{ flex: 1, paddingRight: 8 }}>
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
                      color: isApproved
                        ? '#047857'
                        : isPendingDue
                        ? '#dc2626'
                        : '#b45309',
                    }}
                  >
                    {d.status}
                  </Text>
                </View>

                {/* Pay Online button for each Pending Due item */}
                {isPendingDue && (
                  <TouchableOpacity
                    style={styles.payDueBtn}
                    onPress={() => {
                      setPayingDue(d);
                      setDueMode('Online UPI');
                      setDueRefNo('');
                    }}
                  >
                    <Text style={styles.smTxt}>Pay Online</Text>
                  </TouchableOpacity>
                )}

                {/* Receipt button once Approved by Trustee */}
                {isApproved && (
                  <TouchableOpacity style={styles.rcptBtn} onPress={() => setReceipt(d)}>
                    <Text style={styles.smTxt}>{config.labels.btnGenerateReceipt}</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })
        )}
      </View>

      {/* Modal to Pay a Specific Pending Due Online */}
      <Modal visible={!!payingDue} transparent animationType="slide">
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.h2}>Pay Pending Due Online</Text>

            {payingDue && (
              <View style={styles.dueSummary}>
                <Text style={styles.bold}>
                  Due ID: {payingDue.id} • Amount: {config.currencySymbol}
                  {payingDue.amount}
                </Text>
                <Text style={styles.sub}>
                  Due Date: {payingDue.date} | Ref: {payingDue.refNo}
                </Text>
              </View>
            )}

            {/* Mode Toggle */}
            <View style={styles.row}>
              {['Online UPI', 'NEFT'].map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[styles.tab, dueMode === m && styles.tabOn]}
                  onPress={() => setDueMode(m)}
                >
                  <Text style={[styles.tabTxt, dueMode === m && styles.tabTxtOn]}>{m}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Direct UPI App Launcher for the Due Amount */}
            {dueMode === 'Online UPI' && payingDue && (
              <View style={styles.upiBox}>
                <Text style={styles.upiTxt}>
                  Trust UPI ID:{' '}
                  <Text style={{ fontWeight: 'bold' }}>
                    {config.upiId || 'gajanantrust@upi'}
                  </Text>
                </Text>
                <TouchableOpacity
                  style={styles.upiBtn}
                  onPress={() =>
                    launchUpiApp(payingDue.amount, `Due ${payingDue.id} - ${currentUser.id}`)
                  }
                >
                  <Text style={styles.btnTxt}>
                    Open UPI App & Pay {config.currencySymbol}
                    {payingDue.amount}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            <Text style={styles.lbl}>UPI / NEFT Transaction Ref ID *</Text>
            <TextInput
              style={styles.inp}
              placeholder="Enter 12-digit UTR / Ref ID"
              placeholderTextColor="#64748b"
              autoCapitalize="characters"
              value={dueRefNo}
              onChangeText={setDueRefNo}
            />

            <View style={styles.row}>
              <TouchableOpacity
                style={[styles.btn, { flex: 1, backgroundColor: '#64748b' }]}
                onPress={() => {
                  setPayingDue(null);
                  setDueRefNo('');
                }}
              >
                <Text style={styles.btnTxt}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.btn, { flex: 2 }]}
                onPress={confirmDueOnlinePayment}
              >
                <Text style={styles.btnTxt}>Submit for Approval</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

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
  lbl: { fontSize: 12, fontWeight: '600', color: '#475569', marginTop: 4, marginBottom: 4 },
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
  btn: { backgroundColor: '#4f46e5', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 4 },
  upiBtn: { backgroundColor: '#059669', padding: 11, borderRadius: 8, alignItems: 'center' },
  btnTxt: { color: '#fff', fontWeight: 'bold', fontSize: 13 },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  bold: { fontSize: 14, fontWeight: '600', color: '#0f172a' },
  payDueBtn: { backgroundColor: '#059669', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 6 },
  rcptBtn: { backgroundColor: '#1e293b', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 6 },
  smTxt: { color: '#fff', fontSize: 12, fontWeight: '600' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 18 },
  modal: { backgroundColor: '#fff', borderRadius: 12, padding: 18 },
  dueSummary: {
    backgroundColor: '#f8fafc',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 10,
  },
  row: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 8, backgroundColor: '#e2e8f0', alignItems: 'center' },
  tabOn: { backgroundColor: '#4f46e5' },
  tabTxt: { fontSize: 12, fontWeight: '600', color: '#334155' },
  tabTxtOn: { color: '#fff' },
  upiBox: {
    backgroundColor: '#eef2ff',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#c7d2fe',
    marginBottom: 8,
  },
  upiTxt: { fontSize: 12, color: '#1e1b4b', marginBottom: 6 },
});
