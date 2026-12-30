import React, { createContext, useState } from 'react';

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
  const [config, setConfig] = useState(DEFAULT_APP_CONFIG);
  return (
    <ConfigContext.Provider value={{ config, setConfig }}>
      {children}
    </ConfigContext.Provider>
  );
}
