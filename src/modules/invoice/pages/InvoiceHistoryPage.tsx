import DatePicker from "@/components/date-picker";
import { PageHeader } from "@/components/layout/PageHeader";
import { TableFooter } from "@/components/table/TableFooter";
import { Badge } from "@/components/ui/badge";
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
import {
  AlertVariant,
  InvoiceModalMode,
  InvoiceStatus,
} from "@/constants/enums";
import { useAlert } from "@/context/AlertDialogContext";
import { usePaginationPayload } from "@/hooks/use-pagination-payload";
import {
  formatDateDisplay,
  formatDateTimeDisplay,
  formatINR,
} from "@/lib/utils";
import { useGetAllCompanies } from "@/modules/company/hooks";
import { useGetAllParties } from "@/modules/party/hooks";
import {
  Ban,
  CheckCircle2,
  Eye,
  FileText,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import React, { useState } from "react";
import { InvoiceCancelDialog } from "../components/InvoiceCancelDialog";
import { InvoiceViewModal } from "../components/InvoiceViewModal";
import {
  useCancelInvoice,
  useDeleteInvoice,
  useGetPaginatedInvoices,
  usePublishInvoice,
  InvoicePaginationPayload,
} from "../hooks";
import { TInvoiceSchema } from "../schema";
import { mapInvoiceDocToPreview } from "../utils";

interface InvoiceHistoryPageProps {
  onNavigateCreate: () => void;
  onEditDraft: (invoice: TInvoiceSchema["Doc"]) => void;
}

export const InvoiceHistoryPage: React.FC<InvoiceHistoryPageProps> = ({
  onNavigateCreate,
  onEditDraft,
}) => {
  const {
    payload,
    search,
    onSearchChange,
    onPageChange,
    onPageSizeChange,
    onPreviousPage,
    onNextPage,
    handleFilterChange,
  } = usePaginationPayload<InvoicePaginationPayload>({ page: 1, limit: 10 });

  const { data: parties = [] } = useGetAllParties();
  const { data: companies = [] } = useGetAllCompanies();
  const { data: paginationData, isLoading } = useGetPaginatedInvoices(payload);
  const cancelInvoiceMutation = useCancelInvoice();
  const publishInvoiceMutation = usePublishInvoice();
  const deleteInvoiceMutation = useDeleteInvoice();

  const invoices = paginationData?.data || [];
  const totalInvoices = paginationData?.total || 0;
  const totalPages = paginationData?.totalPages || 1;

  const [selectedInvoice, setSelectedInvoice] = useState<
    TInvoiceSchema["Preview"] | null
  >(null);

  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewModalMode, setViewModalMode] = useState<InvoiceModalMode>(
    InvoiceModalMode.PREVIEW_WITH_PRINT,
  );
  const [cancelTarget, setCancelTarget] = useState<
    TInvoiceSchema["Doc"] | null
  >(null);
  const { showAlert, showConfirm } = useAlert();

  const handlePublishDraft = (inv: TInvoiceSchema["Doc"]) => {
    showConfirm({
      title: "Publish Invoice",
      message: `Publish invoice ${inv.invoiceNo} (₹ ${formatINR(inv.totalAmount)})? This will create a debit ledger entry for ${inv.partyName} and lock the invoice from editing.`,
      confirmText: "Publish",
      variant: AlertVariant.WARNING,
      onConfirm: async () => {
        try {
          await publishInvoiceMutation.mutateAsync(inv.id);
        } catch (err: any) {
          showAlert({
            title: "Publish Failed",
            message: err?.message || String(err),
            variant: AlertVariant.DESTRUCTIVE,
          });
        }
      },
    });
  };

  const handleDeleteDraft = (inv: TInvoiceSchema["Doc"]) => {
    showConfirm({
      title: "Delete Draft Invoice",
      message: `Permanently delete draft invoice ${inv.invoiceNo}? This action cannot be undone.`,
      confirmText: "Delete",
      variant: AlertVariant.DESTRUCTIVE,
      onConfirm: async () => {
        try {
          await deleteInvoiceMutation.mutateAsync(inv.id);
        } catch (err: any) {
          showAlert({
            title: "Delete Failed",
            message: err?.message || String(err),
            variant: AlertVariant.DESTRUCTIVE,
          });
        }
      },
    });
  };

  const handleOpenView = (inv: TInvoiceSchema["Doc"]) => {
    setSelectedInvoice(mapInvoiceDocToPreview(inv));
    setViewModalMode(InvoiceModalMode.PREVIEW_WITH_PRINT);
    setIsViewModalOpen(true);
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
      console.error("Print failed:", err);
      showAlert({
        title: "Print Error",
        message: err?.message || String(err),
        variant: AlertVariant.DESTRUCTIVE,
      });
    }
  };

  const handleExportPdf = async (filename?: string) => {
    try {
      const invNo = selectedInvoice
        ? selectedInvoice.invoiceNo || (selectedInvoice as any).invoice_no
        : "Invoice";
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
      } else {
        showAlert({
          title: "Feature Unavailable",
          message: "Native PDF export is available in the desktop app.",
          variant: AlertVariant.INFO,
        });
      }
    } catch (err: any) {
      console.error("Export PDF error:", err);
      showAlert({
        title: "Export Error",
        message: err.message || String(err),
        variant: AlertVariant.DESTRUCTIVE,
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invoice History"
        icon={FileText}
        actions={
          <Button
            onClick={onNavigateCreate}
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" /> Create New Invoice
          </Button>
        }
      />

      {/* Data Table */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search invoice #, party, date..."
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
              Loading invoices...
            </div>
          ) : invoices.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-30" />
              <p className="text-muted-foreground font-medium">
                No invoices found
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {search
                  ? "No matching records found. Try clearing your search."
                  : "Click 'Create New Invoice' to generate your first bill!"}
              </p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[130px] whitespace-nowrap">
                      Invoice No.
                    </TableHead>
                    <TableHead className="min-w-[110px] whitespace-nowrap">
                      Date
                    </TableHead>
                    <TableHead className="min-w-[180px]">
                      Issuer Company
                    </TableHead>
                    <TableHead className="min-w-[180px]">
                      Buyer (Bill to)
                    </TableHead>
                    <TableHead className="min-w-[120px]">Status</TableHead>
                    <TableHead className="min-w-[155px] whitespace-nowrap">
                      Created At
                    </TableHead>
                    <TableHead className="text-right min-w-[130px] whitespace-nowrap">
                      Amount (₹)
                    </TableHead>
                    <TableHead className="text-right min-w-[110px] w-[110px]">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((inv) => {
                    const invoiceNo = inv.invoiceNo ?? "";
                    const invoiceDate = inv.invoiceDate ?? "";
                    const companyName = inv.companyName ?? "";
                    const partyName = inv.partyName ?? "";
                    const totalAmount = inv.totalAmount ?? "";

                    const isDraft = inv?.status === InvoiceStatus.DRAFT;
                    const isCanceled = inv?.status === InvoiceStatus.CANCELED;
                    const isPublished = inv?.status === InvoiceStatus.PUBLISHED;
                    const cancelReason = inv.cancelReason ?? "";

                    return (
                      <TableRow
                        key={inv.id}
                        className={isCanceled ? "opacity-70" : undefined}
                      >
                        <TableCell className="font-bold text-foreground font-mono">
                          {invoiceNo}
                        </TableCell>
                        <TableCell className="text-xs">
                          {formatDateDisplay(invoiceDate)}
                        </TableCell>
                        <TableCell
                          className="text-xs font-medium max-w-[180px] truncate"
                          title={companyName}
                        >
                          {companyName}
                        </TableCell>
                        <TableCell
                          className="text-xs font-semibold max-w-[180px] truncate"
                          title={partyName}
                        >
                          {partyName}
                        </TableCell>
                        <TableCell>
                          {isCanceled ? (
                            <div className="space-y-0.5">
                              <Badge variant="destructive">Canceled</Badge>
                              {cancelReason && (
                                <p
                                  className="text-[11px] text-muted-foreground max-w-[160px] truncate"
                                  title={cancelReason}
                                >
                                  {cancelReason}
                                </p>
                              )}
                            </div>
                          ) : isDraft ? (
                            <Badge
                              variant="outline"
                              className="border-amber-500/50 text-amber-600 bg-amber-50"
                            >
                              Draft
                            </Badge>
                          ) : (
                            <Badge variant="secondary">Published</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatDateTimeDisplay(
                            inv.createdAt ?? (inv as any).created_at,
                          )}
                        </TableCell>
                        <TableCell className="text-right font-mono font-bold text-primary">
                          ₹ {formatINR(totalAmount)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleOpenView(inv)}
                              title="View / Preview"
                            >
                              <Eye size={"17"} />
                            </Button>

                            {isDraft && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => onEditDraft(inv)}
                                  title="Edit Draft"
                                >
                                  <Pencil size={"17"} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handlePublishDraft(inv)}
                                  disabled={publishInvoiceMutation.isPending}
                                  className="text-emerald-600 hover:text-emerald-700"
                                  title="Publish Invoice"
                                >
                                  <CheckCircle2 size={"17"} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleDeleteDraft(inv)}
                                  disabled={deleteInvoiceMutation.isPending}
                                  className="text-destructive hover:text-destructive"
                                  title="Delete Draft"
                                >
                                  <Trash2 size={"17"} />
                                </Button>
                              </>
                            )}

                            {isPublished && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setCancelTarget(inv)}
                                disabled={cancelInvoiceMutation.isPending}
                                className="text-destructive hover:text-destructive"
                                title="Cancel Invoice"
                              >
                                <Ban size={"17"} />
                              </Button>
                            )}
                          </div>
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
                totalCount={totalInvoices}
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

      {/* View Modal */}
      <InvoiceViewModal
        invoice={selectedInvoice as TInvoiceSchema["Preview"]}
        isOpen={isViewModalOpen}
        type={viewModalMode}
        onClose={() => {
          setIsViewModalOpen(false);
          // setSelectedInvoice(null);
        }}
        onPrint={handlePrint}
        onExportPdf={(filename) => handleExportPdf(filename)}
      />

      {/* Cancel Modal */}
      <InvoiceCancelDialog
        isOpen={Boolean(cancelTarget)}
        invoice={cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={async ({ reason, createReversalLedger }) => {
          if (!cancelTarget) return;
          await cancelInvoiceMutation.mutateAsync({
            id: cancelTarget.id,
            reason,
            createReversalLedger,
          });
        }}
      />
    </div>
  );
};
