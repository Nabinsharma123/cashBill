import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LedgerQueryKeysEnum } from "@/modules/ledger/keys";
import { PartyQueryKeysEnum } from "@/modules/party/keys";
import { InvoiceQueryKeysEnum } from "./keys";
import { TInvoiceSchema } from "./schema";

export interface InvoicePaginationPayload {
  page: number;
  limit: number;
  search?: string;
  partyId?: number;
  companyId?: number;
  fromDate?: string;
  toDate?: string;
}

export interface PaginatedInvoicesResponse {
  data: TInvoiceSchema["Doc"][];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const useGetPaginatedInvoices = (payload: InvoicePaginationPayload) => {
  return useQuery({
    queryKey: [InvoiceQueryKeysEnum.getAllInvoices, payload],
    queryFn: async (): Promise<PaginatedInvoicesResponse> => {
      if (window.electronAPI) {
        const res = await window.electronAPI.getInvoices(payload);
        return (
          res || {
            data: [],
            total: 0,
            page: payload.page,
            limit: payload.limit,
            totalPages: 1,
          }
        );
      }
      return {
        data: [],
        total: 0,
        page: payload.page,
        limit: payload.limit,
        totalPages: 1,
      };
    },
  });
};

export const useGetAllInvoices = () => {
  return useQuery({
    queryKey: [InvoiceQueryKeysEnum.getAllInvoices],
    queryFn: async (): Promise<TInvoiceSchema["Doc"][]> => {
      if (window.electronAPI) {
        const res = await window.electronAPI.getInvoices({
          page: 1,
          limit: 10000,
        });
        if (Array.isArray(res)) return res;
        return res?.data || [];
      }
      return [];
    },
  });
};

export const useGetInvoice = (id: number) => {
  return useQuery({
    queryKey: [InvoiceQueryKeysEnum.getInvoice, id],
    queryFn: async (): Promise<TInvoiceSchema["Doc"] | null> => {
      if (!window.electronAPI) return null;
      return await window.electronAPI.getInvoiceById(id);
    },
    enabled: !!id,
  });
};

export const useCreateInvoice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [InvoiceQueryKeysEnum.createInvoice],
    mutationFn: async (
      payload: TInvoiceSchema["CreatePayload"],
    ): Promise<TInvoiceSchema["Doc"]> => {
      if (!window.electronAPI) throw new Error("Electron API not available");
      const res = await window.electronAPI.createInvoice(payload);
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [InvoiceQueryKeysEnum.getAllInvoices],
      });
      queryClient.invalidateQueries({
        queryKey: [PartyQueryKeysEnum.getAllParties],
      });
      queryClient.invalidateQueries({
        queryKey: [LedgerQueryKeysEnum.getAllLedgers],
      });
    },
  });
};

export const useDeleteInvoice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [InvoiceQueryKeysEnum.deleteInvoice],
    mutationFn: async (id: number): Promise<{ success: boolean }> => {
      if (!window.electronAPI) throw new Error("Electron API not available");
      return await window.electronAPI.deleteInvoice(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [InvoiceQueryKeysEnum.getAllInvoices],
      });
    },
  });
};

export const useCancelInvoice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [InvoiceQueryKeysEnum.cancelInvoice],
    mutationFn: async ({
      id,
      reason,
      createReversalLedger,
    }: {
      id: number;
      reason: string;
      createReversalLedger: boolean;
    }): Promise<TInvoiceSchema["Doc"]> => {
      if (!window.electronAPI) throw new Error("Electron API not available");
      return await window.electronAPI.cancelInvoice(id, {
        reason,
        createReversalLedger,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [InvoiceQueryKeysEnum.getAllInvoices],
      });
      queryClient.invalidateQueries({
        queryKey: [PartyQueryKeysEnum.getAllParties],
      });
      queryClient.invalidateQueries({
        queryKey: [LedgerQueryKeysEnum.getAllLedgers],
      });
    },
  });
};

export const useUpdateInvoice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [InvoiceQueryKeysEnum.updateInvoice],
    mutationFn: async ({
      id,
      payload,
    }: {
      id: number;
      payload: TInvoiceSchema["CreatePayload"];
    }): Promise<TInvoiceSchema["Doc"]> => {
      if (!window.electronAPI) throw new Error("Electron API not available");
      return await window.electronAPI.updateInvoice(id, payload);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: [InvoiceQueryKeysEnum.getAllInvoices],
      });
      queryClient.invalidateQueries({
        queryKey: [InvoiceQueryKeysEnum.getInvoice, variables.id],
      });
    },
  });
};

export const usePublishInvoice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [InvoiceQueryKeysEnum.publishInvoice],
    mutationFn: async (id: number): Promise<TInvoiceSchema["Doc"]> => {
      if (!window.electronAPI) throw new Error("Electron API not available");
      return await window.electronAPI.publishInvoice(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [InvoiceQueryKeysEnum.getAllInvoices],
      });
      queryClient.invalidateQueries({
        queryKey: [PartyQueryKeysEnum.getAllParties],
      });
      queryClient.invalidateQueries({
        queryKey: [LedgerQueryKeysEnum.getAllLedgers],
      });
    },
  });
};
