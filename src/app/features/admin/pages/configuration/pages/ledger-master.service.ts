import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../../../../core/services/api.service';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class LedgerMasterService {
    private api = inject(ApiService);

    getAll(): Observable<any> {
        return this.api.get('MasterData/ledger-master');
    }

    getGroups(): Observable<any> {
        return this.api.get('MasterData/groupsName');
    }

    save(data: any): Observable<any> {
        return this.api.post('MasterData/save-ledger', data);
    }
}
