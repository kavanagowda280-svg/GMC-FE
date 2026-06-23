import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FeeItemMasterService } from './Feeitem-master.service';
import { FeeItemMaster } from './Feeitem-master.model';
import { AuthService } from '../../../../../core/services/auth.service';

@Component({
  selector: 'app-fee-item-master',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
<div class="page-container">
    <!-- List View -->
    <div *ngIf="!showEditView">
        <div class="header-actions">
            <h2>Fee Item Master</h2>
            <div class="actions">
                <input type="text" placeholder="Search Fee Items..." (input)="onSearch($event)" class="search-box">
                <button class="btn-primary" (click)="openAddView()">+ Add New Fee Item</button>
            </div>
        </div>

        <div class="table-container">
            <table class="data-table">
                <thead>
                    <tr>
                        <th style="width: 80px;">S.No</th>
                        <th>Fee Item Name</th>
                        <th style="width: 150px;">Fee Amount (₹)</th>
                        <th style="width: 120px;">Status</th>
                        <th style="width: 100px;">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    <tr *ngFor="let item of filteredItems; let i = index">
                        <td>{{ i + 1 }}</td>
                        <td>{{ item.feeItemName }}</td>
                        <td>{{ item.feeAmount | number:'1.2-2' }}</td>
                        <td>
                            <span class="status-badge" [class.active]="item.status === 'A'">
                                {{ item.status === 'A' ? 'Active' : 'Deactive' }}
                            </span>
                        </td>
                        <td>
                            <div class="table-actions">
                                <button class="btn-primary btn-sm" (click)="openEditView(item)" title="Edit">
                                     Edit
                                </button>
                            </div>
                        </td>
                    </tr>
                    <tr *ngIf="filteredItems.length === 0">
                        <td colspan="5" class="no-data">No fee items found.</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>

    <!-- Add/Edit View -->
    <div class="edit-page-view" *ngIf="showEditView">
        <div class="header-actions">
            <h2>{{ isEditing ? 'Edit Fee Item' : 'Add New Fee Item' }}</h2>
            <button class="btn-secondary" (click)="onCancel()">Back to List</button>
        </div>

        <div class="form-container card">
            <form [formGroup]="ledgerForm" (ngSubmit)="onSubmit()">
                <div class="form-body">
                    <div class="form-grid">
                        <div class="form-group full-width">
                            <label>Fee Item Name <span class="required">*</span></label>
                            <input type="text" formControlName="feeItemName" placeholder="Enter Fee Item Name">
                        </div>

                        <div class="form-group">
                            <label>Fee Amount <span class="required">*</span></label>
                            <input type="number" formControlName="feeAmount" placeholder="Enter Amount">
                        </div>

                        <div class="form-group">
                            <label>Status <span class="required">*</span></label>
                            <select formControlName="status">
                                <option value="A">Active</option>
                                <option value="D">Deactive</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div class="form-footer">
                    <div class="action-buttons">
                        <button type="submit" class="btn-primary" [disabled]="ledgerForm.invalid">
                            {{ isEditing ? 'Update Item' : 'Save Item' }}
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
    .btn-primary:hover:not(:disabled) { filter: brightness(0.9); }
    .btn-primary.btn-sm { padding: 0.4rem 0.8rem; font-size: 0.875rem; border-radius: 0.5rem; }
    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

    .btn-secondary { background: var(--bg-color); color: var(--text-color); border: 1px solid rgba(0,0,0,0.1); padding: 0.625rem 1.5rem; border-radius: 0.5rem; font-weight: 600; cursor: pointer; transition: all 0.2s; }
    .btn-secondary:hover { background: rgba(0,0,0,0.05); }

    .card { background: var(--card-bg); border-radius: 0.75rem; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); padding: 2rem; }
    .form-container { max-width: 45rem; margin: 0 auto; }
    .form-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1.5rem; }
    .form-group { display: flex; flex-direction: column; gap: 0.5rem; }
    .form-group.full-width { grid-column: span 2; }
    .form-group label { font-weight: 600; font-size: 0.875rem; color: var(--text-color); }
    .form-group input, .form-group select { padding: 0.625rem 0.875rem; border: 1px solid rgba(0,0,0,0.1); background: var(--card-bg); color: var(--table-body-text); border-radius: 0.5rem; font-size: 0.95rem; }
    .required { color: #ef4444; }

    .form-footer { display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 2rem; padding-top: 1.5rem; border-top: 1px solid rgba(0,0,0,0.05); }
    .action-buttons { display: flex; gap: 0.75rem; }
    .no-data { text-align: center; padding: 3rem !important; color: var(--text-color); opacity: 0.6; font-style: italic; }
  `]
})
export class FeeItemMasterComponent implements OnInit {
  private fb = inject(FormBuilder);
  private ledgerService = inject(FeeItemMasterService);
  private auth = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  items: FeeItemMaster[] = [];
  filteredItems: FeeItemMaster[] = [];

  showEditView = false;
  isEditing = false;
  selectedItem: FeeItemMaster | null = null;

  ledgerForm = this.fb.group({
    feeItemName: ['', Validators.required],
    feeAmount: [0, [Validators.required, Validators.min(0)]],
    status: ['A', Validators.required]
  });

  ngOnInit() {
    this.loadItems();
  }

  loadItems() {
    this.ledgerService.getAll().subscribe({
      next: (response: any) => {
        this.items = Array.isArray(response) ? response : (response.result || response.data || []);
        this.filteredItems = [...this.items];
        this.cdr.detectChanges();
      },
      error: (err: any) => console.error('Error loading fee items', err)
    });
  }

  onSearch(event: any) {
    const query = (event.target as HTMLInputElement).value.toLowerCase();
    this.filteredItems = this.items.filter(item => 
      item.feeItemName.toLowerCase().includes(query)
    );
  }

  openAddView() {
    this.isEditing = false;
    this.selectedItem = null;
    this.ledgerForm.reset({
      feeItemName: '',
      feeAmount: 0,
      status: 'A'
    });
    this.showEditView = true;
  }

  openEditView(item: FeeItemMaster) {
    this.isEditing = true;
    this.selectedItem = item;
    this.ledgerForm.patchValue({
      feeItemName: item.feeItemName,
      feeAmount: item.feeAmount,
      status: item.status
    });
    this.showEditView = true;
  }

  onCancel() {
    this.showEditView = false;
  }

  onSubmit() {
    if (this.ledgerForm.invalid) {
      this.ledgerForm.markAllAsTouched();
      return;
    }

    const val = this.ledgerForm.value;
    const currentUser = this.auth.currentUser();
    
    // Create PascalCase payload to match the backend expectations
    const payload = {
      CouncilId: "1",
      StateId: "1",
      CountryId: "1",
      FeeItemId: this.isEditing ? this.selectedItem?.feeItemId : 0,
      FeeItemName: val.feeItemName,
      FeeAmount: val.feeAmount,
      Status: val.status,
      CreatedBy: this.isEditing ? (this.selectedItem as any)?.createdBy || "Admin" : (currentUser?.username || "Admin"),
      CreatedOn: this.isEditing ? (this.selectedItem as any)?.createdOn : new Date().toISOString(),
      UpdatedBy: currentUser?.username || "Admin",
      UpdatedOn: new Date().toISOString()
    };

    console.log('Submitting Fee Item Payload:', payload);

    this.ledgerService.save(payload).subscribe({
      next: (res) => {
        console.log('Save Success:', res);
        alert(`Fee item ${this.isEditing ? 'updated' : 'saved'} successfully!`);
        this.loadItems();
        this.showEditView = false;
      },
      error: (err: any) => {
        console.error('Save failed:', err);
        alert('Error: ' + (err.error?.message || err.message));
      }
    });
  }
}
