import { useState } from "react";
import { TInvoiceSchema } from "../schema";
import { EditInvoicePage } from "./EditInvoicePage";
import { InvoiceHistoryPage } from "./InvoiceHistoryPage";

enum PageView {
  LIST = "list",
  DRAFT_EDIT = "draftEdit",
}

type InvoiceListPageProps = {
  onCreateInvoiceClick: () => void;
};

const InvoiceListPage = ({ onCreateInvoiceClick }: InvoiceListPageProps) => {
  const [currentView, setCurrentView] = useState<PageView>(PageView.LIST);

  const [draftData, setDraftData] = useState<TInvoiceSchema["Doc"]>();

  return (
    <div>
      {currentView === PageView.LIST && (
        <InvoiceHistoryPage
          onNavigateCreate={onCreateInvoiceClick}
          onEditDraft={(data) => {
            console.log("ok");

            setDraftData(data);
            setCurrentView(PageView.DRAFT_EDIT);
          }}
        />
      )}

      {currentView === PageView.DRAFT_EDIT && draftData && (
        <EditInvoicePage
          onBackClick={() => setCurrentView(PageView.LIST)}
          invoice={draftData}
        />
      )}
    </div>
  );
};

export default InvoiceListPage;
