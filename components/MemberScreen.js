import React, { useState, useContext } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ConfigContext } from './ConfigContext';
import ReceiptModal from './ReceiptModal';

export default function MemberScreen({
  currentUser,
  donations,
  setDonations,
  onRefresh,
}) {
  const { config } = useContext(ConfigContext);

  const [refreshing, setRefreshing] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [paymentModalItem, setPaymentModalItem] = useState(null);
  const [customTitle, setCustomTitle] = useState('Aahar Daan / General Donation');
  const [customAmount, setCustomAmount] = useState('1100');
  const [paymentMethod, setPaymentMethod] = useState('UPI (GPay / PhonePe / Paytm)');
  const [txnRef, setTxnRef] = useState('');
  const [isPaying, setIsPaying] = useState(false);

  // Pull-to-refresh handler for syncing latest Supabase data
  const handleRefresh = async () => {
    if (!onRefresh) return;
    setRefreshing(true);
    await onRefresh();
    setRefreshing(false);
  };

  // Filter donations belonging to logged-in member
  const myDonations = donations.filter((d) => d.memberId === currentUser.id);
  const pendingDues = myDonations.filter((d) => d.status === 'Pending Due');
  const paidOrSubmitted = myDonations.filter((d) => d.status !== 'Pending Due');

  const totalPaid = myDonations
    .filter((d) => d.status === 'Approved')
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const totalDue = pendingDues.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  // Open payment modal for either a custom donation or a specific pending due
  const openPaymentModal = (item) => {
    setPaymentModalItem(item);
    setPaymentMethod('UPI (GPay / PhonePe / Paytm)');
    setTxnRef(`TXN${Date.now().toString().slice(-8)}`);
  };

  // Complete online payment & send to Trustee for approval
  const handleCompletePayment = () => {
    if (!currentUser || !paymentModalItem) return;

    const isCustom = Boolean(paymentModalItem.isCustom);
    const amountNum = isCustom
      ? Number(customAmount.replace(/[^0-9]/g, ''))
      : Number(paymentModalItem.amount);

    if (!amountNum || amountNum <= 0) {
      Alert.alert(
        'Invalid Amount',
        `Please enter a valid donation amount in ${config.currencySymbol}.`
      );
      return;
    }

    const finalRef = txnRef.trim() || `TXN${Date.now().toString().slice(-8)}`;
    const today = new Date().toISOString().split('T')[0];

    setIsPaying(true);
    setTimeout(() => {
      if (isCustom) {
        const newEntry = {
          id: `DON-${5000 + donations.length + 1}`,
          memberId: currentUser.id,
          memberName: currentUser.name,
          title: customTitle.trim() || 'General Trust Donation',
          amount: amountNum,
          mode: paymentMethod,
          refNo: finalRef.toUpperCase(),
          status: 'Pending Approval',
          date: today,
        };
        setDonations([newEntry, ...donations]);
      } else {
        setDonations(
          donations.map((d) =>
            d.id === paymentModalItem.id
              ? {
                  ...d,
                  mode: paymentMethod,
                  refNo: finalRef.toUpperCase(),
                  status: 'Pending Approval',
                  date: today,
                }
              : d
          )
        );
      }

      setIsPaying(false);
      setPaymentModalItem(null);
      Alert.alert(
        'Payment Submitted',
        `Your online payment of ${config.currencySymbol}${amountNum.toLocaleString('en-IN')} has been sent to a Trustee for approval.`
      );
    }, 450);
  };

  return (
    <ScrollView
      style={styles.safeArea}
      contentContainerStyle={styles.dashboardScroll}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      {/* User Profile Card */}
      <View style={styles.profileCard}>
        <View style={styles.profileRow}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarInitials}>
              {currentUser.name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <View style={styles.nameBadgeRow}>
              <Text style={styles.memberName}>{currentUser.name}</Text>
              <View style={styles.idBadge}>
                <Text style={styles.idBadgeText}>{currentUser.id}</Text>
              </View>
            </View>
            <Text style={styles.memberMeta}>
              PAN: {currentUser.pan || 'N/A'}
            </Text>
            <Text style={styles.memberMeta}>
              {currentUser.phone ? `+91 ${currentUser.phone} • ` : ''}
              {currentUser.email}
            </Text>
          </View>
        </View>
      </View>

      {/* Donation Paid vs Pending Due Summary */}
      <View style={styles.summaryRow}>
        <View style={[styles.summaryBox, styles.paidBox]}>
          <Ionicons name="checkmark-circle" size={22} color="#15803D" />
          <Text style={styles.summaryLabel}>Donation Paid</Text>
          <Text style={styles.paidAmount}>
            {config.currencySymbol}
            {totalPaid.toLocaleString('en-IN')}
          </Text>
        </View>

        <View style={[styles.summaryBox, styles.dueBox]}>
          <Ionicons name="time" size={22} color="#1D4ED8" />
          <Text style={styles.summaryLabel}>Pending Due</Text>
          <Text style={styles.dueAmount}>
            {config.currencySymbol}
            {totalDue.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      {/* Online Payment Quick CTA */}
      <TouchableOpacity
        style={styles.donateBannerBtn}
        onPress={() => openPaymentModal({ isCustom: true })}
        activeOpacity={0.85}
      >
        <Ionicons name="card-outline" size={22} color="#FFFFFF" />
        <Text style={styles.donateBannerText}>
          Make Online Donation (UPI / Card / NetBanking)
        </Text>
      </TouchableOpacity>

      {/* Pending Dues Section */}
      <Text style={styles.sectionHeading}>
        Pending Dues ({pendingDues.length})
      </Text>
      {pendingDues.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            No pending dues. Thank you for your timely contribution!
          </Text>
        </View>
      ) : (
        pendingDues.map((due) => (
          <View key={due.id} style={styles.itemCard}>
            <View style={styles.itemLeft}>
              <Text style={styles.receiptIdTag}>{due.id}</Text>
              <Text style={styles.itemTitle}>
                {due.title || 'Pending Samaj / Trust Contribution'}
              </Text>
              <Text style={styles.itemSub}>
                Date: {due.date} • Ref: {due.refNo}
              </Text>
              <Text style={styles.dueItemPrice}>
                {config.currencySymbol}
                {Number(due.amount).toLocaleString('en-IN')}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.payNowBtn}
              onPress={() => openPaymentModal(due)}
            >
              <Text style={styles.payNowText}>Pay Online</Text>
            </TouchableOpacity>
          </View>
        ))
      )}

      {/* Paid Donations & Pending Approvals Section */}
      <Text style={styles.sectionHeading}>
        Donation Paid & Receipts ({paidOrSubmitted.length})
      </Text>
      {paidOrSubmitted.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            No paid donations yet. Tap "Make Online Donation" above to make
            your first contribution.
          </Text>
        </View>
      ) : (
        paidOrSubmitted.map((rec) => {
          const isApproved = rec.status === 'Approved';
          return (
            <View key={rec.id} style={styles.itemCard}>
              <View style={styles.itemLeft}>
                <Text style={styles.receiptIdTag}>{rec.id}</Text>
                <Text style={styles.itemTitle}>
                  {rec.title || `${rec.mode} Contribution`}
                </Text>
                <Text style={styles.itemSub}>
                  {rec.date} • {rec.mode} • Ref: {rec.refNo}
                </Text>
                <View style={styles.priceStatusRow}>
                  <Text style={styles.paidItemPrice}>
                    {config.currencySymbol}
                    {Number(rec.amount).toLocaleString('en-IN')}
                  </Text>
                  <View
                    style={[
                      styles.statusPill,
                      {
                        backgroundColor: isApproved ? '#DCFCE7' : '#FEF3C7',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusPillText,
                        { color: isApproved ? '#15803D' : '#B45309' },
                      ]}
                    >
                      {rec.status}
                    </Text>
                  </View>
                </View>
              </View>

              {isApproved && (
                <TouchableOpacity
                  style={styles.receiptBtn}
                  onPress={() => setSelectedReceipt(rec)}
                >
                  <Ionicons name="print-outline" size={16} color="#1D4ED8" />
                  <Text style={styles.receiptBtnText}>
                    {config.labels.btnGenerateReceipt}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })
      )}

      {/* ONLINE PAYMENT MODAL */}
      <Modal
        visible={Boolean(paymentModalItem)}
        transparent
        animationType="slide"
        onRequestClose={() => setPaymentModalItem(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Online Trust Payment</Text>
            <Text style={styles.modalSub}>{config.orgName}</Text>

            {config.upiId ? (
              <View style={styles.upiBanner}>
                <Ionicons name="qr-code-outline" size={16} color="#1D4ED8" />
                <Text style={styles.upiBannerText}>
                  Trust UPI ID: <Text style={{ fontWeight: '800' }}>{config.upiId}</Text>
                </Text>
              </View>
            ) : null}

            {paymentModalItem?.isCustom ? (
              <>
                <Text style={styles.fieldLabel}>Donation Purpose</Text>
                <TextInput
                  style={styles.modalInput}
                  value={customTitle}
                  onChangeText={setCustomTitle}
                  placeholder="e.g., Aahar Daan, Jinalay Fund"
                  placeholderTextColor="#94A3B8"
                />
                <Text style={styles.fieldLabel}>
                  Amount ({config.currencySymbol})
                </Text>
                <TextInput
                  style={styles.modalInput}
                  value={customAmount}
                  onChangeText={setCustomAmount}
                  keyboardType="numeric"
                  placeholder="Enter amount in INR"
                  placeholderTextColor="#94A3B8"
                />
              </>
            ) : (
              <View style={styles.duePreviewBox}>
                <Text style={styles.duePreviewTitle}>
                  {paymentModalItem?.title || `Due ID: ${paymentModalItem?.id}`}
                </Text>
                <Text style={styles.duePreviewAmount}>
                  {config.currencySymbol}
                  {Number(paymentModalItem?.amount || 0).toLocaleString('en-IN')}
                </Text>
              </View>
            )}

            <Text style={styles.fieldLabel}>Select Payment Mode</Text>
            {[
              'UPI (GPay / PhonePe / Paytm)',
              'Debit / Credit Card',
              'NetBanking',
            ].map((mode) => (
              <TouchableOpacity
                key={mode}
                style={[
                  styles.modeOption,
                  paymentMethod === mode && styles.modeOptionSelected,
                ]}
                onPress={() => setPaymentMethod(mode)}
              >
                <Ionicons
                  name={
                    paymentMethod === mode
                      ? 'radio-button-on'
                      : 'radio-button-off'
                  }
                  size={18}
                  color="#2563EB"
                />
                <Text style={styles.modeOptionText}>{mode}</Text>
              </TouchableOpacity>
            ))}

            <Text style={styles.fieldLabel}>Transaction Reference ID</Text>
            <TextInput
              style={styles.modalInput}
              value={txnRef}
              onChangeText={setTxnRef}
              placeholder="Enter UPI / Transaction Ref ID"
              placeholderTextColor="#94A3B8"
              autoCapitalize="characters"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setPaymentModalItem(null)}
                disabled={isPaying}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmPayBtn}
                onPress={handleCompletePayment}
                disabled={isPaying}
              >
                {isPaying ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.confirmPayText}>Confirm & Pay</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <ReceiptModal
        receipt={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  dashboardScroll: { padding: 16, paddingBottom: 36 },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  profileRow: { flexDirection: 'row', alignItems: 'center' },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  avatarInitials: { fontSize: 22, fontWeight: '800', color: '#2563EB' },
  profileInfo: { flex: 1 },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  memberName: { fontSize: 17, fontWeight: '700', color: '#0F172A' },
  idBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  idBadgeText: { fontSize: 11, fontWeight: '700', color: '#1D4ED8' },
  memberMeta: { fontSize: 13, color: '#64748B', marginTop: 3 },

  summaryRow: { flexDirection: 'row', gap: 12, marginTop: 14 },
  summaryBox: {
    flex: 1,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
  },
  paidBox: { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' },
  dueBox: { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' },
  summaryLabel: { fontSize: 13, color: '#475569', marginTop: 6 },
  paidAmount: { fontSize: 22, fontWeight: '800', color: '#15803D', marginTop: 2 },
  dueAmount: { fontSize: 22, fontWeight: '800', color: '#1D4ED8', marginTop: 2 },

  donateBannerBtn: {
    marginTop: 14,
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  donateBannerText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },

  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 22,
    marginBottom: 10,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyText: { fontSize: 13, color: '#64748B' },
  itemCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemLeft: { flex: 1, paddingRight: 10 },
  receiptIdTag: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563EB',
    marginBottom: 2,
  },
  itemTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  itemSub: { fontSize: 12, color: '#64748B', marginTop: 3 },
  dueItemPrice: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1D4ED8',
    marginTop: 6,
  },
  priceStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  paidItemPrice: {
    fontSize: 16,
    fontWeight: '800',
    color: '#15803D',
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  payNowBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  payNowText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  receiptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    gap: 5,
  },
  receiptBtnText: { color: '#1D4ED8', fontWeight: '700', fontSize: 13 },

  // Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
  },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
  modalSub: { fontSize: 13, color: '#64748B', marginBottom: 10 },
  upiBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 10,
    gap: 6,
  },
  upiBannerText: { fontSize: 12, color: '#1E3A8A' },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginTop: 10,
    marginBottom: 6,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 46,
    fontSize: 15,
    backgroundColor: '#F8FAFC',
    color: '#0F172A',
  },
  duePreviewBox: {
    backgroundColor: '#EFF6FF',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  duePreviewTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  duePreviewAmount: {
    fontSize: 20,
    fontWeight: '800',
    color: '#2563EB',
    marginTop: 4,
  },
  modeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 8,
    gap: 8,
  },
  modeOptionSelected: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  modeOptionText: { fontSize: 14, color: '#0F172A', fontWeight: '600' },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 16,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  cancelBtnText: { color: '#475569', fontWeight: '700' },
  confirmPayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#2563EB',
  },
  confirmPayText: { color: '#FFFFFF', fontWeight: '700' },
});
