import { PartyQueryKeysEnum } from "@/modules/party/keys";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LedgerQueryKeysEnum } from "./keys";
import { TLedgerSchema } from "./schema";

export interface LedgerPaginationPayload {
  page: number;
  limit: number;
  search?: string;
  partyId?: number;
  companyId?: number;
  fromDate?: string;
  toDate?: string;
}

export interface PaginatedLedgersResponse {
  data: TLedgerSchema["Doc"][];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const useGetPaginatedLedgers = (payload: LedgerPaginationPayload) => {
  return useQuery({
    queryKey: [LedgerQueryKeysEnum.getAllLedgers, payload],
    queryFn: async (): Promise<PaginatedLedgersResponse> => {
      if (window.electronAPI) {
        const res = await window.electronAPI.getLedgers(payload);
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

export const useCreateLedger = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: [LedgerQueryKeysEnum.createLedger],
    mutationFn: async (
      payload: TLedgerSchema["CreatePayload"],
    ): Promise<TLedgerSchema["Doc"]> => {
      if (!window.electronAPI) throw new Error("Electron API not available");
      return await window.electronAPI.createLedger(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [LedgerQueryKeysEnum.getAllLedgers],
      });
      queryClient.invalidateQueries({
        queryKey: [PartyQueryKeysEnum.getAllParties],
      });
    },
  });
};
