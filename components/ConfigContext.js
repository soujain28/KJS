import React, { createContext, useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

export const DEFAULT_APP_CONFIG = {
  appName: 'SevaTrust Mobile',
  orgName: 'Shri Gajanan Charitable Trust',
  orgRegNo: 'E-12345/Pune | 80G: AAATS1234F',
  orgAddress: '104, MG Road, Camp, Pune - 411001',
  upiId: 'gajanantrust@upi',
  currencySymbol: '₹',
  labels: {
    adminPortalTitle: 'Admin & Security Setup',
    trusteePortalTitle: 'Trustee Operations',
    memberMenuLabel: 'Members',
    donationMenuLabel: 'Donations',
    receiptHeader: 'OFFICIAL DONATION RECEIPT',
    receiptFooterNote: 'Thank you for your contribution. Eligible under Section 80G.',
    btnAddMember: 'Register Member',
    btnBulkUpload: 'Mass Register (CSV)',
    btnRecordDue: 'Record Donation / Due',
    btnApprovePayment: 'Approve',
    btnGenerateReceipt: 'Receipt',
  },
  security: {
    minPasswordLength: 8,
    require2FA: false,
    allowBulkImport: true,
  },
};

export const ConfigContext = createContext();

export function ConfigProvider({ children }) {
  const [config, setConfigState] = useState(DEFAULT_APP_CONFIG);

  const loadConfig = async () => {
    try {
      const { data } = await supabase
        .from('app_config')
        .select('data')
        .eq('id', 'main')
        .single();

      if (data?.data) {
        setConfigState({
          ...DEFAULT_APP_CONFIG,
          ...data.data,
          labels: { ...DEFAULT_APP_CONFIG.labels, ...(data.data.labels || {}) },
          security: { ...DEFAULT_APP_CONFIG.security, ...(data.data.security || {}) },
        });
      }
    } catch (err) {
      console.error('Config load error:', err);
    }
  };

  useEffect(() => {
    loadConfig();

    const channel = supabase
      .channel('app-config-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'app_config' },
        loadConfig
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const setConfig = async (nextConfig) => {
    setConfigState(nextConfig);
    try {
      await supabase
        .from('app_config')
        .upsert({ id: 'main', data: nextConfig });
    } catch (err) {
      console.error('Config save error:', err);
    }
  };

  return (
    <ConfigContext.Provider value={{ config, setConfig }}>
      {children}
    </ConfigContext.Provider>
  );
}
