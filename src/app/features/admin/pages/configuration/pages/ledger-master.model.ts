export interface LedgerMaster {
    ledgerID: string;
    LedgerName: string;
    LedgerDescription: string;
    Type: 'R' | 'P' | string;
    groupID: string;
    groupName?: string;
    ledgerCount: number;
    certificate_Type: string;
    ledgerStatus: string;
    status: string;
    councilId: string;
    stateId: string;
    countryId: string;
    createdBy: string;
    createdOn: string;
    updatedBy?: string | null;
    updatedOn?: string | null;
    
    // Compatibility fields for camelCase responses
    ledgerName?: string;
    ledgerDescription?: string;
    type?: string;
}

export interface LedgerGroup {
    groupID: string;
    groupName: string;
}
