export type TPartySchema = {
  Doc: {
    id: number;
    name: string;
    address: string;
    gstin?: string;
    stateName: string;
    amount: number;
    createdAt?: string;
  };

  CreatePayload: {
    name: string;
    address: string;
    gstin?: string;
    stateName: string;
  };

  UpdatePayload: {
    name: string;
    address: string;
    gstin?: string;
    stateName: string;
  };
};
