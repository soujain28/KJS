import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
  StyleSheet,
} from 'react-native';
import { ConfigContext } from './ConfigContext';

export default function AdminScreen({ trustees, setTrustees }) {
  const { config, setConfig } = useContext(ConfigContext);
  const [tab, setTab] = useState('labels');
  const [newTrustee, setNewTrustee] = useState({ name: '', email: '', password: '' });

  const createTrustee = () => {
    if (!newTrustee.name || !newTrustee.email) {
      Alert.alert('Error', 'Please fill all fields.');
      return;
    }
    if (newTrustee.password.length < config.security.minPasswordLength) {
      Alert.alert(
        'Security Policy',
        `Password must be at least ${config.security.minPasswordLength} characters.`
      );
      return;
    }
    setTrustees([
      ...trustees,
      { id: `T-0${trustees.length + 1}`, ...newTrustee, active: true },
    ]);
    setNewTrustee({ name: '', email: '', password: '' });
    Alert.alert('Success', 'Trustee login provisioned.');
  };

  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Text style={styles.title}>{config.labels.adminPortalTitle}</Text>

      <View style={styles.row}>
        {['labels', 'trustees', 'security'].map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.tab, tab === t && styles.tabOn]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabTxt, tab === t && styles.tabTxtOn]}>
              {t.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'labels' && (
        <View style={styles.card}>
          <Text style={styles.h2}>Organization & App Texts</Text>

          <Text style={styles.lbl}>App Name</Text>
          <TextInput
            style={styles.inp}
            value={config.appName}
            onChangeText={(v) => setConfig({ ...config, appName: v })}
          />

          <Text style={styles.lbl}>Organization Name</Text>
          <TextInput
            style={styles.inp}
            value={config.orgName}
            onChangeText={(v) => setConfig({ ...config, orgName: v })}
          />
<Text style={styles.lbl}>Trust UPI ID (For Online Payments)</Text>
<TextInput
  style={styles.inp}
  value={config.upiId}
  autoCapitalize="none"
  onChangeText={(v) => setConfig({ ...config, upiId: v })}
/>

<Text style={styles.lbl}>Trust Registration / 80G No</Text>
<TextInput
  style={styles.inp}
  value={config.orgRegNo}
  onChangeText={(v) => setConfig({ ...config, orgRegNo: v })}
/>

<Text style={styles.lbl}>Trust Address</Text>
<TextInput
  style={styles.inp}
  value={config.orgAddress}
  onChangeText={(v) => setConfig({ ...config, orgAddress: v })}
/>
          <Text style={styles.lbl}>Currency Symbol</Text>
          <TextInput
            style={styles.inp}
            value={config.currencySymbol}
            onChangeText={(v) => setConfig({ ...config, currencySymbol: v })}
          />

          <Text style={[styles.h2, { marginTop: 12 }]}>
            Dynamic UI & Button Labels
          </Text>
          {Object.entries(config.labels).map(([key, val]) => (
            <View key={key}>
              <Text style={styles.lbl}>{key}</Text>
              <TextInput
                style={styles.inp}
                value={val}
                onChangeText={(v) =>
                  setConfig({
                    ...config,
                    labels: { ...config.labels, [key]: v },
                  })
                }
              />
            </View>
          ))}
        </View>
      )}

      {tab === 'trustees' && (
        <View>
          <View style={styles.card}>
            <Text style={styles.h2}>Create Trustee Login</Text>
            <TextInput
              style={styles.inp}
              placeholder="Full Name"
              value={newTrustee.name}
              onChangeText={(v) => setNewTrustee({ ...newTrustee, name: v })}
            />
            <TextInput
              style={styles.inp}
              placeholder="Email"
              autoCapitalize="none"
              value={newTrustee.email}
              onChangeText={(v) => setNewTrustee({ ...newTrustee, email: v })}
            />
            <TextInput
              style={styles.inp}
              placeholder={`Password (min ${config.security.minPasswordLength})`}
              value={newTrustee.password}
              onChangeText={(v) =>
                setNewTrustee({ ...newTrustee, password: v })
              }
            />
            <TouchableOpacity style={styles.btn} onPress={createTrustee}>
              <Text style={styles.btnTxt}>Create Trustee Account</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
            <Text style={styles.h2}>
              Provisioned Trustees ({trustees.length})
            </Text>
            {trustees.map((t) => (
              <View key={t.id} style={styles.item}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bold}>
                    {t.name} ({t.id})
                  </Text>
                  <Text style={styles.sub}>
                    {t.email} • Pass: {t.password}
                  </Text>
                </View>
                <Switch
                  value={t.active}
                  onValueChange={() =>
                    setTrustees(
                      trustees.map((x) =>
                        x.id === t.id ? { ...x, active: !x.active } : x
                      )
                    )
                  }
                />
              </View>
            ))}
          </View>
        </View>
      )}

      {tab === 'security' && (
        <View style={styles.card}>
          <Text style={styles.h2}>Security Policies</Text>
          <Text style={styles.lbl}>Min Password Length</Text>
          <TextInput
            style={styles.inp}
            keyboardType="numeric"
            value={String(config.security.minPasswordLength)}
            onChangeText={(v) =>
              setConfig({
                ...config,
                security: {
                  ...config.security,
                  minPasswordLength: Number(v) || 6,
                },
              })
            }
          />
          <View style={styles.item}>
            <Text style={styles.bold}>Allow Mass Member CSV Import</Text>
            <Switch
              value={config.security.allowBulkImport}
              onValueChange={(v) =>
                setConfig({
                  ...config,
                  security: { ...config.security, allowBulkImport: v },
                })
              }
            />
          </View>
          <View style={styles.item}>
            <Text style={styles.bold}>Require 2FA on Approvals</Text>
            <Switch
              value={config.security.require2FA}
              onValueChange={(v) =>
                setConfig({
                  ...config,
                  security: { ...config.security, require2FA: v },
                })
              }
            />
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 20, fontWeight: 'bold', color: '#0f172a', marginBottom: 10 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 8, backgroundColor: '#e2e8f0', alignItems: 'center' },
  tabOn: { backgroundColor: '#4f46e5' },
  tabTxt: { fontSize: 12, fontWeight: '600', color: '#334155' },
  tabTxtOn: { color: '#fff' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 14, elevation: 2 },
  h2: { fontSize: 16, fontWeight: '700', color: '#1e293b', marginBottom: 8 },
  lbl: { fontSize: 12, fontWeight: '600', color: '#475569', marginTop: 6, marginBottom: 3 },
  inp: { borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 10, fontSize: 14, marginBottom: 6, backgroundColor: '#fff' },
  btn: { backgroundColor: '#4f46e5', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 6 },
  btnTxt: { color: '#fff', fontWeight: 'bold' },
  item: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  bold: { fontSize: 14, fontWeight: '600', color: '#0f172a' },
  sub: { fontSize: 12, color: '#64748b' },
});
