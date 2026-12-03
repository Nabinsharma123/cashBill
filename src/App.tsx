import React, { useState } from "react";
import { AppLayout, NavTab } from "./components/layout/AppLayout";
import { MigrationDialog } from "./components/MigrationDialog";
import { AlertDialogProvider } from "./context/AlertDialogContext";
import { CompanyListPage } from "./modules/company/pages/CompanyListPage";
import { CreateInvoicePage } from "./modules/invoice/pages/CreateInvoicePage";
import InvoiceListPage from "./modules/invoice/pages/InvoiceListPage";
import { TransactionLedgerPage } from "./modules/ledger/pages/TransactionLedgerPage";
import { PartyListPage } from "./modules/party/pages/PartyListPage";
import { ProductListPage } from "./modules/product/pages/ProductListPage";

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTab>(NavTab.CREATE_INVOICE);
  const [isDbReady, setIsDbReady] = useState(false);

  const handleTabChange = (tab: NavTab) => {
    setActiveTab(tab);
  };

  return (
    <AlertDialogProvider>
      <MigrationDialog onReady={() => setIsDbReady(true)} />
      {isDbReady && (
        <AppLayout activeTab={activeTab} onTabChange={handleTabChange}>
        {activeTab === NavTab.CREATE_INVOICE && <CreateInvoicePage />}
        {activeTab === NavTab.INVOICE_HISTORY && (
          <InvoiceListPage
            onCreateInvoiceClick={() => {
              setActiveTab(NavTab.CREATE_INVOICE);
            }}
          />
        )}
        {activeTab === NavTab.TRANSACTION_LEDGER && <TransactionLedgerPage />}
        {activeTab === NavTab.COMPANIES && <CompanyListPage />}
        {activeTab === NavTab.PARTIES && <PartyListPage />}
        {activeTab === NavTab.PRODUCTS && <ProductListPage />}
        </AppLayout>
      )}
    </AlertDialogProvider>
  );
};

export default App;
