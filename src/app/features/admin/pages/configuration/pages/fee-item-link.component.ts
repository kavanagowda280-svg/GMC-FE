import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { FeeItemLinkService } from './fee-item-link.service';
import { LedgerOption, CertificateType, FeeItemOption, FeeItemLink } from './fee-item-link.model';
import { AuthService } from '../../../../../core/services/auth.service';

@Component({
  selector: 'app-fee-item-link',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  template: `
<div class="page-container">
    <!-- List View -->
    <div *ngIf="!showEditView">
        <div class="header-actions">
            <h2>Fee Item Link Master</h2>
            <div class="actions">
                <input type="text" placeholder="Search Links..." (input)="onSearch($event)" class="search-box">
                <button class="btn-primary" (click)="openAddView()">+ Add Link Item</button>
            </div>
        </div>

        <div class="table-container">
            <table class="data-table">
                <thead>
                    <tr>
                        <th style="width: 80px;">S.No</th>
                        <th>Ledger Name</th>
                        <th>Fee Item Name</th>
                        <th style="width: 120px;">Status</th>
                        <th style="width: 100px;">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <tr *ngFor="let item of filteredItems; let i = index">
                        <td>{{ i + 1 }}</td>
                        <td>{{ item.ledgerName }}</td>
                        <td>{{ item.feeItemName }}</td>
                        <td>
                            <span class="status-badge" [class.active]="item.status === 'A' || item.status === 'Y' || !item.status">
                                {{ (item.status === 'A' || item.status === 'Y' || !item.status) ? 'Active' : 'Deactive' }}
                            </span>
                        </td>
                        <td>
                            <div class="table-actions">
                                <button class="btn-primary btn-sm" (click)="onEdit(item)" title="Edit">
                                    Edit
                                </button>
                            </div>
                        </td>
                    </tr>
                    <tr *ngIf="filteredItems.length === 0">
                        <td colspan="5" class="no-data">No link items found.</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>

    <div class="edit-page-view" *ngIf="showEditView">
        <div class="header-actions">
            <h2>{{ isEditing ? 'Edit Link Item' : 'Add Link Item' }}</h2>
            <button class="btn-secondary" (click)="onCancel()">Back to List</button>
        </div>

        <div class="form-container card">
            <form [formGroup]="linkForm" (ngSubmit)="onSubmit()">
                <div class="form-body">
                    <div class="form-grid">
                        <div class="form-group full-width">
                            <label>Ledger Name <span class="required">*</span></label>
                            <select formControlName="ledgerID" class="form-select">
                                <option value="">Select Ledger</option>
                                <option *ngFor="let l of ledgers" [value]="l.ledgerID">{{ l.ledgerName }}</option>
                            </select>
                        </div>

                        <div class="form-group full-width">
                            <label>Certificate Name <span class="required">*</span></label>
                            <select formControlName="certificate_Type" class="form-select">
                                <option value="">Select Certificate</option>
                                <option *ngFor="let c of certificates" [value]="c.certificateid">{{ c.certificate_Name }}</option>
                            </select>
                        </div>

                        <div class="form-group" *ngIf="isEditing">
                            <label>Status <span class="required">*</span></label>
                            <select formControlName="status" class="form-select">
                                <option value="A">Active</option>
                                <option value="D">Deactive</option>
                            </select>
                        </div>

                        <div class="form-group full-width" *ngIf="!isEditing">
                            <label>Fee Items <span class="required">*</span></label>
                            <div class="fee-items-list">
                                <div class="fee-item-row" *ngFor="let f of feeItems">
                                    <label class="checkbox-container">
                                        <input type="checkbox" [(ngModel)]="f.selected" [ngModelOptions]="{standalone: true}">
                                        <span class="checkmark"></span>
                                        <span class="fee-name">{{ f.feeItemName }}</span>
                                        <span class="fee-amount">₹{{ f.feeAmount | number:'1.2-2' }}</span>
                                    </label>
                                </div>
                            </div>
                        </div>

                        <div class="form-group full-width" *ngIf="isEditing">
                             <label>Fee Item <span class="required">*</span></label>
                             <select formControlName="feeItemID" class="form-select">
                                <option *ngFor="let f of feeItems" [value]="f.feeItemID">{{ f.feeItemName }}</option>
                             </select>
                        </div>
                    </div>
                </div>

                <div class="form-footer">
                    <div class="action-buttons">
                        <button type="submit" class="btn-primary" [disabled]="linkForm.invalid || (!isEditing && !hasSelectedFeeItems())">
                            {{ isEditing ? 'Update Link Item' : 'Save Link Item' }}
                        </button>
                        <button type="button" class="btn-secondary" (click)="onCancel()">Cancel</button>
                    </div>
                </div>
            </form>
        </div>
    </div>
</div>
  `,
  styles: [`
    .page-container { padding: 1.5rem; background: var(--bg-color); min-height: 100%; font-family: 'Poppins', sans-serif; }
    .header-actions { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; }
    .header-actions h2 { margin: 0; font-size: 1.5rem; font-weight: 700; color: var(--text-color); }
    .actions { display: flex; gap: 0.75rem; }
    .search-box { padding: 0.625rem 1rem; border: 1px solid rgba(0,0,0,0.1); background: var(--card-bg); color: var(--text-color); border-radius: 0.5rem; width: 17.5rem; font-size: 0.9rem; transition: all 0.2s; }
    .search-box:focus { border-color: var(--primary-color); outline: none; box-shadow: 0 0 0 0.1875rem rgba(0, 119, 182, 0.1); }

    .table-container { background: var(--card-bg); border-radius: 0.75rem; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1); overflow: hidden; }
    .data-table { width: 100%; border-collapse: collapse; }
    .data-table th { background: var(--table-header-bg); padding: 1rem; text-align: left; font-size: 0.85rem; font-weight: 600; color: var(--table-header-text); text-transform: uppercase; letter-spacing: 0.025em; }
    .data-table td { padding: 1rem; border-top: 1px solid rgba(0,0,0,0.05); color: var(--table-body-text); font-size: 0.95rem; }

    .status-badge { display: inline-flex; padding: 4px 10px; border-radius: 9999px; font-size: 0.75rem; font-weight: 600; background: #fee2e2; color: #991b1b; }
    .status-badge.active { background: #dcfce7; color: #166534; }

    .btn-primary { background: var(--button-color, #0077b6); color: #ffffff; border: none; padding: 0.625rem 1.5rem; border-radius: 0.5rem; font-weight: 600; cursor: pointer; transition: all 0.2s; }
    .btn-secondary.btn-sm { padding: 0.4rem 0.8rem; font-size: 0.875rem; border-radius: 0.5rem; }
    .btn-primary:hover:not(:disabled) { filter: brightness(0.9); }
    .btn-primary.btn-sm { padding: 0.4rem 0.8rem; font-size: 0.875rem; border-radius: 0.5rem; margin-right: 0.5rem; }
    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

    .btn-secondary { background: var(--bg-color); color: var(--text-color); border: 1px solid rgba(0,0,0,0.1); padding: 0.625rem 1.5rem; border-radius: 0.5rem; font-weight: 600; cursor: pointer; transition: all 0.2s; }

    .card { background: var(--card-bg); border-radius: 0.75rem; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); padding: 2rem; }
    .form-container { max-width: 45rem; margin: 0 auto; }
    .form-grid { display: flex; flex-direction: column; gap: 1.5rem; }
    .form-group { display: flex; flex-direction: column; gap: 0.5rem; width: 100%; }
    .form-group.full-width { width: 100%; }
    .form-group label { font-weight: 600; font-size: 0.875rem; color: var(--text-color); margin-bottom: 0.25rem; }
    .form-select { padding: 0.75rem 1rem; border: 1.5px solid rgba(0,0,0,0.1); background: var(--card-bg); border-radius: 0.75rem; font-size: 0.95rem; transition: all 0.2s; cursor: pointer; }
    .form-select:focus { border-color: var(--primary-color); outline: none; box-shadow: 0 0 0 4px rgba(0, 119, 182, 0.1); }

    .fee-items-list { border: 1.5px solid rgba(0,0,0,0.05); border-radius: 1rem; max-height: 250px; overflow-y: auto; padding: 0.75rem; background: rgba(0,0,0,0.02); }
    .fee-item-row { padding: 0.75rem; border-bottom: 1px solid rgba(0,0,0,0.05); transition: background 0.2s; border-radius: 0.5rem; }
    .fee-item-row:hover { background: rgba(0,0,0,0.02); }
    .fee-item-row:last-child { border-bottom: none; }
    
    .checkbox-container { display: flex; align-items: center; cursor: pointer; position: relative; gap: 12px; margin: 0; }
    .checkbox-container input { width: 1.25rem; height: 1.25rem; accent-color: var(--primary-color); cursor: pointer; }
    .fee-name { flex: 1; font-size: 0.9rem; color: var(--text-color); }
    .fee-amount { font-weight: 700; color: #059669; font-size: 0.95rem; }

    .form-footer { display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 2rem; padding-top: 1.5rem; border-top: 1px solid rgba(0,0,0,0.05); }
    .no-data { text-align: center; padding: 3rem !important; opacity: 0.6; font-style: italic; }
    .required { color: #ef4444; }
  `]
})
export class FeeItemLinkComponent implements OnInit {
  private fb = inject(FormBuilder);
  private linkService = inject(FeeItemLinkService);
  private auth = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  items: FeeItemLink[] = [];
  filteredItems: FeeItemLink[] = [];
  ledgers: LedgerOption[] = [];
  certificates: CertificateType[] = [];
  feeItems: FeeItemOption[] = [];

  showEditView = false;
  isEditing = false;
  selectedItem: any = null;

  linkForm = this.fb.group({
    ledgerID: ['', Validators.required],
    certificate_Type: ['', Validators.required],
    status: ['A', Validators.required],
    feeItemID: [''] // Used only during edit
  });

  ngOnInit() {
    this.loadDropdowns();
    this.loadLinks();
  }

  loadDropdowns() {
    this.linkService.getLedgers().subscribe({
      next: (data: any) => {
        const raw = Array.isArray(data) ? data : (data.result || data.data || []);
        this.ledgers = raw.map((l: any) => ({
          ledgerID: l.ledgerID || l.LedgerID || l.id || l.Id || '',
          ledgerName: l.ledgerName || l.LedgerName || l.name || l.Name || ''
        }));
      }
    });

    this.linkService.getCertificateTypes().subscribe({
      next: (data: any) => {
        const raw = Array.isArray(data) ? data : (data.result || data.data || []);
        this.certificates = raw.map((c: any) => ({
          certificateid: c.certificateid || c.certificateId || c.id || c.Id || '',
          certificate_Name: c.certificate_Name || c.certificateName || c.name || c.Name || '',
          certificate_Type: c.certificate_Type || c.certificateType || c.type || ''
        }));
      }
    });

    this.linkService.getFeeItems().subscribe({
      next: (data: any) => {
        const raw = Array.isArray(data) ? data : (data.result || data.data || []);
        this.feeItems = raw.map((f: any) => ({
          feeItemID: f.feeItemId || f.feeItemID || f.id || f.Id || 0,
          feeItemName: f.feeItemName || f.Name || f.name || '',
          feeAmount: f.feeAmount || f.Amount || f.amount || 0,
          selected: false
        }));
      }
    });
  }

  loadLinks() {
    this.linkService.getAllLinks().subscribe({
      next: (response: any) => {
        const data = Array.isArray(response) ? response : (response.result || response.data || []);
        this.items = data;
        this.filteredItems = [...this.items].reverse();
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error loading links', err)
    });
  }

  onSearch(event: any) {
    const query = (event.target as HTMLInputElement).value.toLowerCase();
    this.filteredItems = this.items.filter(item => 
      item.ledgerName.toLowerCase().includes(query) ||
      item.certificate_Name.toLowerCase().includes(query) ||
      item.feeItemName.toLowerCase().includes(query)
    ).reverse();
  }

  openAddView() {
    this.isEditing = false;
    this.selectedItem = null;
    this.linkForm.reset({
      ledgerID: '',
      certificate_Type: '',
      status: 'A',
      feeItemID: ''
    });
    this.feeItems.forEach(f => f.selected = false);
    this.showEditView = true;
  }

  onEdit(item: any) {
    this.isEditing = true;
    this.selectedItem = item;
    
    this.linkForm.patchValue({
      ledgerID: item.ledgerID,
      certificate_Type: item.certificate_Type,
      status: item.status === null ? 'A' : item.status,
      feeItemID: item.feeItemID
    });
    
    this.showEditView = true;
  }

  onCancel() {
    this.showEditView = false;
    this.isEditing = false;
    this.selectedItem = null;
  }

  hasSelectedFeeItems(): boolean {
    return this.feeItems.some(f => f.selected);
  }

  onDeactivate(item: any) {
    if (confirm('Are you sure you want to deactivate this link?')) {
        const payload = {
            ...item,
            Status: 'D',
            UpdatedBy: this.auth.currentUser()?.username || 'Admin',
            UpdatedOn: new Date().toISOString()
        };
        this.linkService.saveLink(payload).subscribe({
            next: () => {
                alert('Item deactivated successfully!');
                this.loadLinks();
            }
        });
    }
  }

  onSubmit() {
    console.log('Attempting to save link item...');
    if (this.linkForm.invalid || (!this.isEditing && !this.hasSelectedFeeItems())) {
      console.warn('Form is invalid or no fee items selected', this.linkForm.value);
      return;
    }

    const val = this.linkForm.value;
    const currentUser = this.auth.currentUser();

    if (this.isEditing) {
        // Single update - Clean PascalCase payload
        const payload = {
            CouncilId: "1",
            StateId: "1",
            CountryId: "1",
            LedgerID: String(val.ledgerID),
            FeeItemID: String(val.feeItemID),
            Certificate_Type: String(val.certificate_Type),
            Status: val.status,
            UpdatedBy: currentUser?.username || 'Admin',
            UpdatedOn: new Date().toISOString()
        };

        console.log('Sending update payload:', payload);

        this.linkService.saveLink(payload).subscribe({
            next: (res) => {
                console.log('Update success:', res);
                alert('Link updated successfully!');
                this.loadLinks();
                this.showEditView = false;
            },
            error: (err) => {
                console.error('Update fail:', err);
                alert('Error updating link: ' + (err.error?.message || err.message));
            }
        });
    } else {
        // Bulk creation
        const selectedFees = this.feeItems.filter(f => f.selected);
        const payloads = selectedFees.map(f => ({
          CouncilId: "1",
          StateId: "1",
          CountryId: "1",
          LedgerID: String(val.ledgerID),
          FeeItemID: String(f.feeItemID),
          Certificate_Type: String(val.certificate_Type),
          Status: val.status,
          CreatedBy: currentUser?.username || 'Admin',
          CreatedOn: new Date().toISOString()
        }));

        let successCount = 0;
        payloads.forEach(p => {
            this.linkService.saveLink(p).subscribe({
                next: () => {
                    successCount++;
                    if (successCount === payloads.length) {
                        alert('Items linked successfully!');
                        this.loadLinks();
                        this.showEditView = false;
                    }
                },
                error: (err) => alert('Error linking item: ' + (err.error?.message || err.message))
            });
        });
    }
  }
}
