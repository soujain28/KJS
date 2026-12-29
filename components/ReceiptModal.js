import React, { useContext } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet } from 'react-native';
import { ConfigContext } from './ConfigContext';

export default function ReceiptModal({ receipt, onClose }) {
  const { config } = useContext(ConfigContext);

  return (
    <Modal visible={!!receipt} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <Text style={styles.org}>{config.orgName}</Text>
          <Text style={styles.sub}>{config.orgAddress}</Text>
          <Text style={styles.sub}>{config.orgRegNo}</Text>
          <Text style={styles.head}>{config.labels.receiptHeader}</Text>

          {receipt && (
            <View style={styles.body}>
              <Text style={styles.line}>Receipt No: {receipt.id}</Text>
              <Text style={styles.line}>Date: {receipt.date}</Text>
              <Text style={styles.line}>
                Donor: {receipt.memberName} ({receipt.memberId})
              </Text>
              <Text style={styles.amt}>
                Amount: {config.currencySymbol}
                {receipt.amount}
              </Text>
              <Text style={styles.line}>
                Mode/Ref: {receipt.mode} ({receipt.refNo})
              </Text>
              <Text style={styles.note}>{config.labels.receiptFooterNote}</Text>
            </View>
          )}

          <TouchableOpacity style={styles.btn} onPress={onClose}>
            <Text style={styles.btnTxt}>Close Receipt</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 20 },
  modal: { backgroundColor: '#fff', borderRadius: 12, padding: 20 },
  org: { fontSize: 18, fontWeight: 'bold', textAlign: 'center', color: '#0f172a' },
  sub: { fontSize: 11, textAlign: 'center', color: '#64748b' },
  head: { textAlign: 'center', fontWeight: 'bold', color: '#4338ca', marginTop: 8, padding: 4, backgroundColor: '#eef2ff' },
  body: { marginVertical: 12 },
  line: { fontSize: 13, marginVertical: 3, color: '#1e293b' },
  amt: { fontSize: 16, fontWeight: 'bold', color: '#047857', marginVertical: 6 },
  note: { fontSize: 11, fontStyle: 'italic', color: '#475569', marginTop: 10 },
  btn: { backgroundColor: '#4f46e5', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 6 },
  btnTxt: { color: '#fff', fontWeight: 'bold' },
});
