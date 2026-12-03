import React, { useState } from "react";
import { AppLayout, NavTab } from "./components/layout/AppLayout";
import { AlertDialogProvider } from "./context/AlertDialogContext";
import { CompanyListPage } from "./modules/company/pages/CompanyListPage";
import { CreateInvoicePage } from "./modules/invoice/pages/CreateInvoicePage";
import { InvoiceHistoryPage } from "./modules/invoice/pages/InvoiceHistoryPage";
import { TInvoiceSchema } from "./modules/invoice/schema";
import { TransactionLedgerPage } from "./modules/ledger/pages/TransactionLedgerPage";
import { PartyListPage } from "./modules/party/pages/PartyListPage";
import { ProductListPage } from "./modules/product/pages/ProductListPage";

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTab>(NavTab.CREATE_INVOICE);
  const [editingDraft, setEditingDraft] = useState<
    TInvoiceSchema["Doc"] | null
  >(null);

  const handleTabChange = (tab: NavTab) => {
    if (tab !== NavTab.CREATE_INVOICE) {
      setEditingDraft(null);
    }
    setActiveTab(tab);
  };

  return (
    <AlertDialogProvider>
      <AppLayout activeTab={activeTab} onTabChange={handleTabChange}>
        {activeTab === NavTab.CREATE_INVOICE && (
          <CreateInvoicePage
            draftInvoice={editingDraft}
            onDraftSaved={(saved) => setEditingDraft(saved)}
            onExitEdit={() => {
              setEditingDraft(null);
              setActiveTab(NavTab.INVOICE_HISTORY);
            }}
          />
        )}
        {activeTab === NavTab.INVOICE_HISTORY && (
          <InvoiceHistoryPage
            onNavigateCreate={() => {
              setEditingDraft(null);
              setActiveTab(NavTab.CREATE_INVOICE);
            }}
            onEditDraft={(invoice) => {
              setEditingDraft(invoice);
              setActiveTab(NavTab.CREATE_INVOICE);
            }}
          />
        )}
        {activeTab === NavTab.TRANSACTION_LEDGER && <TransactionLedgerPage />}
        {activeTab === NavTab.COMPANIES && <CompanyListPage />}
        {activeTab === NavTab.PARTIES && <PartyListPage />}
        {activeTab === NavTab.PRODUCTS && <ProductListPage />}
      </AppLayout>
    </AlertDialogProvider>
  );
};

export default App;
