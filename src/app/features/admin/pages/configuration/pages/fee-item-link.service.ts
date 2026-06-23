import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../../../core/services/api.service';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class FeeItemLinkService {
    private api = inject(ApiService);

    getAllLinks(): Observable<any> {
        return this.api.get('MasterData/ledger-feeitem-display');
    }

    getLedgers(): Observable<any> {
        return this.api.get('MasterData/ledgers');
    }

    getCertificateTypes(): Observable<any> {
        return this.api.get('MasterData/certificate-types');
    }

    getFeeItems(): Observable<any> {
        return this.api.get('MasterData/fees-items');
    }

    saveLink(data: any): Observable<any> {
        return this.api.post('MasterData/link-ledger-feeitems', data);
    }
}
