import DatePicker from "@/components/date-picker";
import { PageHeader } from "@/components/layout/PageHeader";
import { TableFooter } from "@/components/table/TableFooter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Combobox } from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AlertVariant, InvoiceModalMode } from "@/constants/enums";
import { useAlert } from "@/context/AlertDialogContext";
import { usePaginationPayload } from "@/hooks/use-pagination-payload";
import {
  formatDateDisplay,
  formatDateTimeDisplay,
  formatINR,
} from "@/lib/utils";
import { useGetAllCompanies } from "@/modules/company/hooks";
import { InvoiceViewModal } from "@/modules/invoice/components/InvoiceViewModal";
import { TInvoiceSchema } from "@/modules/invoice/schema";
import { mapInvoiceDocToPreview } from "@/modules/invoice/utils";
import { useGetAllParties } from "@/modules/party/hooks";
import { BookOpen, FileText, Plus, Search } from "lucide-react";
import React, { useState } from "react";
import { LedgerFormDialog } from "../components/LedgerFormDialog";
import {
  LedgerPaginationPayload,
  useCreateLedger,
  useGetPaginatedLedgers,
} from "../hooks";

export const TransactionLedgerPage: React.FC = () => {
  const {
    payload,
    search,
    onSearchChange,
    onPageChange,
    onPageSizeChange,
    onPreviousPage,
    onNextPage,
    handleFilterChange,
  } = usePaginationPayload<LedgerPaginationPayload>({ page: 1, limit: 10 });

  const { data: parties = [] } = useGetAllParties();
  const { data: companies = [] } = useGetAllCompanies();
  const { data: paginationData, isLoading } = useGetPaginatedLedgers(payload);
  const createLedgerMutation = useCreateLedger();
  const { showAlert } = useAlert();

  const ledgers = paginationData?.data || [];
  const totalLedgers = paginationData?.total || 0;
  const totalPages = paginationData?.totalPages || 1;

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<
    TInvoiceSchema["Preview"] | null
  >(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);

  const handleOpenInvoice = async (invoiceId: number) => {
    try {
      const inv = await window.electronAPI?.getInvoiceById(invoiceId);
      if (!inv) {
        showAlert({
          title: "Invoice Not Found",
          message: "The referenced invoice could not be found.",
          variant: AlertVariant.WARNING,
        });
        return;
      }
      setSelectedInvoice(mapInvoiceDocToPreview(inv));
      setIsViewModalOpen(true);
    } catch (err: any) {
      showAlert({
        title: "Failed to Load Invoice",
        message: err?.message || String(err),
        variant: AlertVariant.DESTRUCTIVE,
      });
    }
  };

  const handlePrint = async () => {
    try {
      if (window.electronAPI?.printInvoice) {
        const res = await window.electronAPI.printInvoice();
        if (!res.success && !res.canceled) {
          showAlert({
            title: res.noPrinters ? "No Printer Found" : "Print Failed",
            message: res.error || "No printer found on this system",
            variant: res.noPrinters
              ? AlertVariant.WARNING
              : AlertVariant.DESTRUCTIVE,
          });
        }
      } else {
        window.print();
      }
    } catch (err: any) {
      showAlert({
        title: "Print Error",
        message: err?.message || String(err),
        variant: AlertVariant.DESTRUCTIVE,
      });
    }
  };

  const handleExportPdf = async (filename?: string) => {
    try {
      const invNo = selectedInvoice?.invoiceNo || "Invoice";
      const defaultName =
        filename ||
        `Invoice_${String(invNo).replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`;
      if (window.electronAPI?.exportPdf) {
        const res = await window.electronAPI.exportPdf(defaultName);
        if (res.success) {
          showAlert({
            title: "PDF Exported",
            message: `Invoice PDF successfully exported to:\n${res.filePath}`,
            variant: AlertVariant.SUCCESS,
          });
        } else if (!res.canceled) {
          showAlert({
            title: "Export Failed",
            message:
              res.error || "Unknown error occurred while generating PDF.",
            variant: AlertVariant.DESTRUCTIVE,
          });
        }
      }
    } catch (err: any) {
      showAlert({
        title: "Export Error",
        message: err?.message || String(err),
        variant: AlertVariant.DESTRUCTIVE,
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transaction Ledger"
        icon={BookOpen}
        actions={
          <Button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" /> Create Entry
          </Button>
        }
      />

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search party, invoice #, description..."
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="w-full sm:w-52">
              <Combobox
                value={payload.partyId ?? null}
                onChange={(val) =>
                  handleFilterChange(
                    "partyId",
                    val ? Number(val) || undefined : undefined,
                  )
                }
                options={parties.map((p) => ({
                  value: p.id,
                  label: p.name,
                  description: p.gstin || p.stateName,
                }))}
                placeholder="All Parties"
                searchPlaceholder="Filter by party..."
                emptyText="No party found."
                allowClear
              />
            </div>

            <div className="w-full sm:w-52">
              <Combobox
                value={payload.companyId ?? null}
                onChange={(val) =>
                  handleFilterChange(
                    "companyId",
                    val ? Number(val) || undefined : undefined,
                  )
                }
                options={companies.map((c) => ({
                  value: c.id,
                  label: c.name,
                  description: c.gstin || c.stateName,
                }))}
                placeholder="All Companies"
                searchPlaceholder="Filter by company..."
                emptyText="No company found."
                allowClear
              />
            </div>

            <DatePicker
              value={payload.fromDate}
              onChange={(date) => handleFilterChange("fromDate", date)}
              placeholder="From Date"
              className="w-full sm:w-[170px]"
              allowClear
            />

            <DatePicker
              value={payload.toDate}
              onChange={(date) => handleFilterChange("toDate", date)}
              placeholder="To Date"
              className="w-full sm:w-[170px]"
              allowClear
            />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoading ? (
            <div className="text-center py-12 text-muted-foreground">
              Loading ledger entries...
            </div>
          ) : ledgers.length === 0 ? (
            <div className="text-center py-12">
              <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-30" />
              <p className="text-muted-foreground font-medium">
                No ledger entries found
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {search
                  ? "No matching records found. Try clearing your search."
                  : "Entries are logged automatically on invoice creation, or click 'Create Entry' to add one."}
              </p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[60px] w-[60px]">No.</TableHead>
                    <TableHead className="min-w-[110px] whitespace-nowrap">
                      Date
                    </TableHead>
                    <TableHead className="min-w-[180px]">Party</TableHead>
                    <TableHead className="min-w-[220px]">Description</TableHead>
                    <TableHead className="min-w-[130px] whitespace-nowrap">
                      Invoice
                    </TableHead>
                    <TableHead className="min-w-[155px] whitespace-nowrap">
                      Created At
                    </TableHead>
                    <TableHead className="text-right min-w-[130px] whitespace-nowrap">
                      Debit (₹)
                    </TableHead>
                    <TableHead className="text-right min-w-[130px] whitespace-nowrap">
                      Credit (₹)
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ledgers.map((entry, index) => {
                    const rowNumber =
                      (payload.page - 1) * payload.limit + index + 1;
                    const debit = Number(entry.debit) || 0;
                    const credit = Number(entry.credit) || 0;

                    return (
                      <TableRow key={entry.id}>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {rowNumber}
                        </TableCell>
                        <TableCell className="text-xs whitespace-nowrap">
                          {formatDateDisplay(entry.entryDate)}
                        </TableCell>
                        <TableCell>
                          <div className="font-semibold text-foreground text-xs">
                            {entry.partyName}
                          </div>
                          {entry.partyGstin && (
                            <div className="font-mono text-[11px] text-muted-foreground">
                              {entry.partyGstin}
                            </div>
                          )}
                        </TableCell>
                        <TableCell
                          className="text-xs text-muted-foreground max-w-[240px] truncate"
                          title={entry.description}
                        >
                          {entry.description || "—"}
                        </TableCell>
                        <TableCell>
                          {entry.invoiceId && entry.invoiceNo ? (
                            <Button
                              variant="link"
                              size="sm"
                              className="h-auto p-0 font-mono text-xs gap-1"
                              onClick={() =>
                                handleOpenInvoice(entry.invoiceId!)
                              }
                            >
                              <FileText className="h-3.5 w-3.5" />
                              {entry.invoiceNo}
                            </Button>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              —
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatDateTimeDisplay(
                            entry.createdAt ?? (entry as any).created_at,
                          )}
                        </TableCell>
                        <TableCell className="text-right font-mono font-semibold text-destructive">
                          {debit > 0 ? `₹ ${formatINR(debit)}` : "—"}
                        </TableCell>
                        <TableCell className="text-right font-mono font-semibold text-emerald-600">
                          {credit > 0 ? `₹ ${formatINR(credit)}` : "—"}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              <TableFooter
                currentPage={payload.page}
                pageSize={payload.limit}
                totalPage={totalPages}
                totalCount={totalLedgers}
                onPageChange={onPageChange}
                onPageSizeChange={onPageSizeChange}
                onPreviousPage={onPreviousPage}
                onNextPage={onNextPage}
                previousPageEnable={payload.page > 1}
                nextPageEnable={payload.page < totalPages}
              />
            </>
          )}
        </CardContent>
      </Card>

      <LedgerFormDialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={async (data) => {
          await createLedgerMutation.mutateAsync(data);
        }}
      />

      <InvoiceViewModal
        invoice={selectedInvoice as TInvoiceSchema["Preview"]}
        isOpen={isViewModalOpen}
        type={InvoiceModalMode.PREVIEW_WITH_PRINT}
        onClose={() => {
          setIsViewModalOpen(false);
          setSelectedInvoice(null);
        }}
        onPrint={handlePrint}
        onExportPdf={(filename) => handleExportPdf(filename)}
      />
    </div>
  );
};
