export interface LedgerOption {
    ledgerID: string;
    ledgerName: string;
}

export interface CertificateType {
    certificateid: string;
    certificate_Type: string;
    certificate_Name: string;
}

export interface FeeItemOption {
    feeItemID: string;
    feeItemName: string;
    feeAmount: number;
    selected?: boolean;
}

export interface FeeItemLink {
    linkID: string;
    ledgerID: string;
    ledgerName: string;
    certificate_Type: string;
    certificate_Name: string;
    feeItemID: string;
    feeItemName: string;
    feeAmount: number;
    status: string;
}
