import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminService } from '../../../../services/admin.service';

@Component({
  selector: 'app-daybook-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="ledger-report-container">
      <!-- Filter Panel -->
      <div class="section-card filter-card">
        <div class="section-header">
          <span class="section-icon">📅</span>
          <h3>Daybook Report Filters</h3>
        </div>
        <form [formGroup]="filterForm" class="filter-grid">
          <div class="form-field">
            <label>Financial Year</label>
            <select formControlName="financialYear">
              <option value="">Select Year</option>
              <option *ngFor="let yr of financialYears" [value]="yr.computedId">
                {{ yr.computedLabel }}
              </option>
            </select>
          </div>
          <div class="form-field">
            <label>Group</label>
            <select formControlName="group">
              <option value="">Select Group</option>
              <option *ngFor="let g of groups" [value]="g.computedId">
                {{ g.computedLabel }}
              </option>
            </select>
          </div>
          <div class="form-field">
            <label>Type</label>
            <select formControlName="type">
              <option value="">Select Type</option>
              <option *ngFor="let t of types" [value]="t.computedId">
                {{ t.computedLabel }}
              </option>
            </select>
          </div>
          <div class="form-field">
            <label>From Date</label>
            <input type="date" formControlName="fromDate" />
          </div>
          <div class="form-field">
            <label>To Date</label>
            <input type="date" formControlName="toDate" />
          </div>
          
          <div class="form-field">
            <label>Ledger Name</label>
            <select formControlName="ledgerName">
              <option value="">Select Ledger</option>
              <option *ngFor="let l of ledgers" [value]="l.computedId">
                {{ l.computedLabel }}
              </option>
            </select>
          </div>

          <div class="filter-actions">
            <button type="button" (click)="onDisplay()" class="btn btn-primary">
              <span>👁️</span> Display
            </button>
            <button type="button" (click)="onClear()" class="btn btn-outline">
              <span>↺</span> Clear
            </button>
            <button type="button" (click)="onGeneratePdf()" class="btn btn-print">
              <span>📄</span> Generate PDF
            </button>
          </div>
        </form>
      </div>

      <!-- Results Table -->
      <div class="section-card result-card" *ngIf="showResults">
        <div class="section-header">
          <span class="section-icon">📋</span>
          <h3>Daybook Data</h3>
          <div class="header-badge">Found {{ reportData.length }} Entries</div>
        </div>

        <div class="report-main-header" *ngIf="displayLedgerName">
          <div class="ledger-title">{{ displayLedgerName }}</div>
          <div class="ledger-subtitle">
            Financial Year: {{ displayFinancialYear }} | Period: {{ filterForm.value.fromDate | date:'dd/MM/yyyy' }} to {{ filterForm.value.toDate | date:'dd/MM/yyyy' }}
          </div>
        </div>
        
        <div class="table-wrapper">
          <table class="report-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Group Receipt Number</th>
                <th>Receipt Number</th>
                <th>Particulars</th>
                <th>Narration</th>
                <th>Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let row of reportData">
                <td>{{ row.Date || row.date | date:'dd/MM/yyyy' }}</td>
                <td>
                  {{ (row.Type || row.type)?.trim() === 'R' ? 'Receipt' : 
                     (row.Type || row.type)?.trim() === 'P' ? 'Payment' : 
                     (row.Type || row.type || '-') }}
                </td>
                <td>{{ row.GroupReceiptNumber || row.groupReceiptNumber }}</td>
                <td>{{ row.ReceiptNumber || row.receiptNumber }}</td>
                <td>{{ row.Particulars || row.particulars || row.LedgerName || row.ledgerName || '-' }}</td>
                <td>{{ row.Narration || row.narration || row.Remarks || row.remarks || row.Remark || row.remark || row.Description || row.description || '-' }}</td>
                <td class="text-right">{{ row.Amount || row.amount | number:'1.2-2' }}</td>
              </tr>
              <tr class="total-row" *ngIf="reportData.length > 0">
                <td colspan="6" class="text-right"><strong>Total Amount:</strong></td>
                <td class="text-right"><strong>{{ totalAmount | number:'1.2-2' }}</strong></td>
              </tr>
              <tr *ngIf="reportData.length === 0">
                <td colspan="7" class="text-center no-data">No records found for the selected filters.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      font-family: 'Poppins', sans-serif;
    }

    .ledger-report-container {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .section-card {
      background: #ffffff;
      border-radius: 16px;
      padding: 24px;
      box-shadow: 0 2px 16px rgba(112, 144, 176, 0.12);
      border: 1px solid #eef2fa;
    }

    .filter-card {
      background: linear-gradient(135deg, #fffcf5 0%, #fff8e6 100%);
    }

    .section-header {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 20px;
    }
    .section-header h3 {
      margin: 0;
      font-size: 1rem;
      font-weight: 700;
      color: #2b3674;
    }

    .filter-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 16px;
      align-items: end;
    }

    .form-field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .form-field label {
      font-size: 0.75rem;
      font-weight: 600;
      color: #6b7a99;
      text-transform: uppercase;
    }
    .form-field input, .form-field select {
      padding: 10px 14px;
      border: 1.5px solid #e0e8ff;
      border-radius: 10px;
      font-size: 0.9rem;
      outline: none;
    }
    .form-field input:focus, .form-field select:focus {
      border-color: #6b46c1;
    }

    .filter-actions {
      grid-column: 1 / -1;
      display: flex;
      gap: 12px;
      margin-top: 10px;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 10px 24px;
      border-radius: 12px;
      font-weight: 600;
      cursor: pointer;
      border: none;
      transition: all 0.2s;
    }

    .btn-primary {
      background: linear-gradient(135deg, #6b46c1, #4299e1);
      color: white;
    }
    .btn-primary:hover {
      transform: translateY(-2px);
    }

    .btn-outline {
      background: white;
      color: #6b46c1;
      border: 1.5px solid #6b46c1;
    }

    .btn-print {
      background: linear-gradient(135deg, #05cd99, #0077b6);
      color: white;
    }

    .table-wrapper {
      overflow-x: auto;
      border-radius: 12px;
      border: 1px solid #e0e8ff;
    }

    .report-table {
      width: 100%;
      border-collapse: collapse;
    }
    .report-table thead {
      background: #f4f7fe;
    }
    .report-table thead th {
      padding: 12px;
      text-align: left;
      color: #2b3674;
      font-weight: 700;
    }
    .report-table tbody td {
      padding: 12px;
      border-bottom: 1px solid #f0f4ff;
      color: #6c757d;
    }

    .report-main-header {
      text-align: center;
      margin: 20px 0 30px;
      padding-bottom: 15px;
      border-bottom: 2px solid #f0f4ff;
    }
    .ledger-title {
      font-size: 1.5rem;
      font-weight: 800;
      color: #2b3674;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 8px;
    }
    .ledger-subtitle {
      font-size: 0.95rem;
      color: #707eae;
      font-weight: 500;
    }

    .text-right { text-align: right; }
    .text-center { text-align: center; }
    .no-data { padding: 40px !important; color: #adb5bd; font-style: italic; }

    .header-badge {
      margin-left: auto;
      background: #6b46c1;
      color: white;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 0.8rem;
    }

    .total-row {
      background: #f4f7fe;
      font-weight: 800;
    }
    .total-row td {
      color: #2b3674 !important;
      border-top: 2px solid #e0e8ff;
      border-bottom: 2px solid #e0e8ff !important;
    }
  `]
})
export class DaybookReportComponent implements OnInit {
  private fb = inject(FormBuilder);
  private adminService = inject(AdminService);

  filterForm!: FormGroup;
  financialYears: any[] = [];
  groups: any[] = [];
  types: any[] = [];
  ledgers: any[] = [];
  reportData: any[] = [];
  showResults = false;
  displayLedgerName = '';
  displayFinancialYear = '';

  get totalAmount(): number {
    return this.reportData.reduce((sum, row) => {
      const amt = row.Amount || row.amount || 0;
      return sum + (typeof amt === 'number' ? amt : parseFloat(amt) || 0);
    }, 0);
  }

  ngOnInit() {
    this.initForm();
    this.loadMasterData();
  }

  initForm() {
    const today = new Date().toISOString().split('T')[0];
    this.filterForm = this.fb.group({
      financialYear: ['', Validators.required],
      group: [''],
      type: [''],
      fromDate: [today, Validators.required],
      toDate: [today, Validators.required],
      ledgerName: ['']
    });
  }

  loadMasterData() {
    this.adminService.getFinancialYears().subscribe((data: any) => {
      const raw = Array.isArray(data) ? data : (data?.result?.years || data?.result || data?.years || []);
      this.financialYears = raw.map((y: any) => {
        if (typeof y === 'string') return { computedId: y, computedLabel: y };
        
        const idCandidates = [y.FinYearrId, y.FinYearId, y.finYearrId, y.finYearId, y.Id, y.id];
        let id = idCandidates.find(val => val !== undefined && val !== null && val !== '');
        
        if (id === undefined || id === null || id === '' || (typeof id === 'string' && id.includes('-'))) {
          id = y.years ?? y.year ?? id ?? '';
        }

        const label = y.FinancialYear || y.financialYear || y.years || y.year || String(id) || 'Year';
        return { ...y, computedId: id, computedLabel: label };
      });
      console.log('DP Processed Years:', this.financialYears);
    });

    this.adminService.getReportGroups().subscribe({
      next: (data: any) => {
        const raw = Array.isArray(data) ? data : (data?.result || data?.data || []);
        this.groups = raw.map((g: any) => {
          if (typeof g === 'string') return { computedId: g, computedLabel: g };
          const id = g.Id ?? g.id ?? g.Account ?? g.account ?? g.Name ?? g.name ?? '';
          const label = g.Account || g.account || g.Name || g.name || g.groupName || g.GroupName || id || 'Group';
          return { ...g, computedId: id, computedLabel: label };
        });

        // Ensure there's at least one valid group
        if (this.groups.length === 0) {
          this.groups.push({ computedId: 'GMC Cash Book', computedLabel: 'GMC Cash Book' });
        }
        console.log('Daybook Processed Groups:', this.groups);
      },
      error: (err) => {
        console.error('Failed to load groups for Daybook Report', err);
        this.groups = [{ computedId: 'GMC Cash Book', computedLabel: 'GMC Cash Book' }];
      }
    });

    this.adminService.getReportTypes().subscribe({
      next: (data: any) => {
        const raw = Array.isArray(data) ? data : (data?.result || data?.data || []);
        this.types = raw.map((t: any) => {
          if (typeof t === 'string') return { computedId: t, computedLabel: t };
          const id = t.Id ?? t.id ?? t.Name ?? t.name ?? '';
          const label = t.Name || t.name || t.typeName || t.TypeName || id || 'Type';
          return { ...t, computedId: id, computedLabel: label };
        });
        console.log('Daybook Processed Types:', this.types);
      },
      error: (err) => {
        console.error('Failed to load types for Daybook Report', err);
        this.types = [
          { computedId: 1, computedLabel: 'Receipts' },
          { computedId: 2, computedLabel: 'Payments' }
        ];
      }
    });

    this.adminService.getGroupLedgerMaster().subscribe({
      next: (data: any) => {
        const raw = Array.isArray(data) ? data : (data?.result || data?.data || []);
        this.ledgers = raw.map((l: any) => {
          if (typeof l === 'string') return { computedId: l, computedLabel: l };
          const id = l.LedgerID ?? l.ledgerID ?? l.Id ?? l.id ?? l.LedgerName ?? '';
          const label = l.LedgerName || l.ledgerName || l.Name || l.name || id || 'Ledger';
          return { ...l, computedId: id, computedLabel: label };
        });
        console.log('Daybook Processed Ledgers:', this.ledgers);
      },
      error: (err) => {
        console.error('Failed to load ledger names for Daybook', err);
        this.ledgers = [];
      }
    });
  }

  onDisplay() {
    if (this.filterForm.valid) {
      // Capture display names using lenient comparison to handle string/number type mismatches from select inputs
      const selectedYear = this.financialYears.find(y => String(y.computedId) === String(this.filterForm.value.financialYear));
      const selectedLedger = this.ledgers.find(l => String(l.computedId) === String(this.filterForm.value.ledgerName));
      
      this.displayFinancialYear = selectedYear?.computedLabel || this.filterForm.value.financialYear;
      this.displayLedgerName = selectedLedger?.computedLabel || this.filterForm.value.ledgerName || 'Daybook Ledger';

      this.adminService.getDaybookReport(this.filterForm.value).subscribe({
        next: (response: any) => {
          // Robust mapping for different API response structures
          this.reportData = Array.isArray(response) ? response :
            (response?.Data || response?.data || response?.result || response?.items || []);
          this.showResults = true;
          if (this.reportData.length === 0) {
            console.log('No data returned for filters:', this.filterForm.value, 'Response:', response);
          }
        },
        error: (err) => {
          console.error('Failed to load daybook data', err);
          alert('Failed to load daybook data: ' + (err.error?.message || err.message || 'Check console for details'));
        }
      });
    } else {
      alert('Please select mandatory filters (Financial Year, Dates)');
    }
  }

  onClear() {
    this.filterForm.reset({
      fromDate: new Date().toISOString().split('T')[0],
      toDate: new Date().toISOString().split('T')[0],
      financialYear: '',
      group: '',
      type: '',
      ledgerName: ''
    });
    this.showResults = false;
    this.reportData = [];
  }

  onGeneratePdf() {
    if (this.filterForm.valid) {
      this.adminService.generateDaybookReport(this.filterForm.value).subscribe({
        next: (blob: any) => {
          if (blob.size < 500 && blob.type !== 'application/pdf') {
            const reader = new FileReader();
            reader.onload = () => {
              const text = reader.result as string;
              console.error('PDF generation error message:', text);
              alert('Server Error: ' + text.substring(0, 200));
            };
            reader.readAsText(blob);
          } else {
            const url = window.URL.createObjectURL(blob);
            window.open(url, '_blank');
          }
        },
        error: (err) => {
          console.error('Failed to generate PDF', err);
          alert('Failed to generate PDF report.');
        }
      });
    } else {
      alert('Please select mandatory filters to generate PDF');
    }
  }
}
