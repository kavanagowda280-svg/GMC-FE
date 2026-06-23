export interface FeeItemMaster {
    feeItemId: number;
    feeItemName: string;
    feeAmount: number;
    status: 'A' | 'D' | string;
}
