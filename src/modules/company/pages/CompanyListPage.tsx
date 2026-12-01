import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AlertVariant } from "@/constants/enums";
import { useAlert } from "@/context/AlertDialogContext";
import { Building2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import React, { useState } from "react";
import { CompanyFormDialog } from "../components/CompanyFormDialog";
import {
  useCreateCompany,
  useDeleteCompany,
  useGetAllCompanies,
  useUpdateCompany,
} from "../hooks";
import { TCompanySchema } from "../schema";

export const CompanyListPage: React.FC = () => {
  const { data: companies = [], isLoading } = useGetAllCompanies();
  const createMutation = useCreateCompany();
  const updateMutation = useUpdateCompany();
  const deleteMutation = useDeleteCompany();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCompany, setSelectedCompany] = useState<
    TCompanySchema["Doc"] | null
  >(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { showConfirm, showAlert } = useAlert();

  const filteredCompanies = companies.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.gstin || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.stateName.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const handleDelete = (id: number) => {
    showConfirm({
      title: "Delete Company",
      message:
        "Are you sure you want to delete this company? This action cannot be undone.",
      confirmText: "Delete",
      variant: AlertVariant.DESTRUCTIVE,
      onConfirm: async () => {
        try {
          await deleteMutation.mutateAsync(id);
        } catch (err: any) {
          showAlert({
            title: "Delete Failed",
            message: err.message || String(err),
            variant: AlertVariant.DESTRUCTIVE,
          });
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Companies"
        icon={Building2}
        actions={
          <Button
            onClick={() => {
              setSelectedCompany(null);
              setIsDialogOpen(true);
            }}
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" /> Add Company
          </Button>
        }
      />

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, GSTIN..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-12 text-muted-foreground">
              Loading companies...
            </div>
          ) : filteredCompanies.length === 0 ? (
            <div className="text-center py-12">
              <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-30" />
              <p className="text-muted-foreground font-medium">
                No companies found
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {searchTerm
                  ? "Try adjusting your search criteria"
                  : "Click 'Add Company' to create your first company"}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-[60px] w-[60px]">No.</TableHead>
                  <TableHead className="min-w-[180px]">Company Name</TableHead>
                  <TableHead className="min-w-[150px]">GSTIN / UIN</TableHead>
                  <TableHead className="min-w-[150px]">State</TableHead>
                  <TableHead className="min-w-[220px]">Address</TableHead>
                  <TableHead className="text-right min-w-[110px] w-[110px]">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCompanies.map((c, index) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {index + 1}
                    </TableCell>
                    <TableCell className="font-semibold text-foreground">
                      {c.name}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {c.gstin || "—"}
                    </TableCell>
                    <TableCell>{c.stateName}</TableCell>
                    <TableCell
                      className="text-muted-foreground text-xs max-w-xs truncate"
                      title={c.address}
                    >
                      {c.address}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setSelectedCompany(c);
                            setIsDialogOpen(true);
                          }}
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(c.id)}
                          className="text-destructive hover:text-destructive"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <CompanyFormDialog
        isOpen={isDialogOpen}
        onClose={() => {
          setIsDialogOpen(false);
          setSelectedCompany(null);
        }}
        initialData={selectedCompany}
        onSubmit={async (data) => {
          if (selectedCompany) {
            return await updateMutation.mutateAsync({
              id: selectedCompany.id,
              payload: data,
            });
          } else {
            return await createMutation.mutateAsync(data);
          }
        }}
      />
    </div>
  );
};
