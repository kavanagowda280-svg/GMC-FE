import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AdminService } from '../../services/admin.service';
import { PractitionerSidebarComponent } from '../../components/practitioner-sidebar/practitioner-sidebar.component';

@Component({
    selector: 'app-renewal-registration-list',
    standalone: true,
    imports: [CommonModule, RouterModule, FormsModule, PractitionerSidebarComponent],
    templateUrl: './renewal-registration-list.component.html',
    styleUrl: './renewal-registration-list.component.scss'
})
export class RenewalRegistrationListComponent implements OnInit {
    private adminService = inject(AdminService);
    private cdr = inject(ChangeDetectorRef);

    applications: any[] = [];
    isLoading = false;
    isProcessing = false;

    // Pagination State
    totalRecords = 0;
    currentPage = 1;
    pageSize = 50;
    totalPages = 0;

    ngOnInit() {
        this.loadApplications();
    }

    loadApplications() {
        this.isLoading = true;
        // Combining LED34 (Renewal Registration) and LED4 (Registration Renewal or similar)
        forkJoin({
            led34: this.adminService.getApplicationDetailsByLedger('LED34'),
            led4: this.adminService.getApplicationDetailsByLedger('LED4')
        }).subscribe({
            next: (results: any) => {
                const data34 = Array.isArray(results.led34) ? results.led34 : (results.led34.data || []);
                const data4 = Array.isArray(results.led4) ? results.led4 : (results.led4.data || []);
                
                const combinedData = [...data34, ...data4];
                this.applications = this.normalizeApplications(combinedData);
                this.totalRecords = this.applications.length;
                this.totalPages = Math.ceil(this.totalRecords / this.pageSize);
                this.isLoading = false;
                this.cdr.detectChanges();
            },
            error: (err) => {
                console.error('Failed to load renewal application details', err);
                this.isLoading = false;
                this.cdr.detectChanges();
            }
        });
    }

    getPaginatedApplications() {
        const start = (this.currentPage - 1) * this.pageSize;
        return this.applications.slice(start, start + this.pageSize);
    }

    onPageChange(page: number) {
        if (page >= 1 && page <= this.totalPages) {
            this.currentPage = page;
            this.cdr.detectChanges();
        }
    }

    getPages(): number[] {
        const pages = [];
        for (let i = 1; i <= this.totalPages; i++) {
            pages.push(i);
        }
        return pages;
    }

    completeApplication(app: any) {
        const appId = app.applicationId || app.ApplicationId || app.id;
        const practId = app.id || app.practitionerID || app.pid || app.practitionerId;
        
        this.isProcessing = true;
        this.adminService.completeApplication(appId, practId).subscribe({
            next: (res: any) => {
                app.IsApproved = true;
                this.cdr.detectChanges();
                const msg = res?.message || (typeof res === 'string' ? res : 'Renewal Registration approved successfully');
                alert(msg);
                this.isProcessing = false;
                this.loadApplications();
            },
            error: (err: any) => {
                this.isProcessing = false;
                const msg = err.error || 'Failed to complete application';
                alert(typeof msg === 'string' ? msg : 'Please ensure document and payment verification is complete');
                this.loadApplications();
            }
        });
    }

    private normalizeApplications(data: any[]): any[] {
        return data.map(app => {
            const docRaw = (app.documentStatus || app.DocumentStatus || 'Pending').toString();
            const mappedDoc = (docRaw === 'A' || docRaw === 'Approved') ? 'Approved' :
                              (docRaw === 'R' || docRaw === 'Rejected') ? 'Rejected' : 'Pending';

            const payRaw = (app.paymentStatus || app.PaymentStatus || 'Pending').toString();
            const mappedPay = (payRaw === 'A' || payRaw === 'Approved') ? 'Approved' :
                              (payRaw === 'R' || payRaw === 'Rejected') ? 'Rejected' : 'Pending';

            const appStatus = (app.status || app.Status || app.applicationStatus || '').toString().toUpperCase();
            const isApproved = appStatus === 'A' || appStatus === 'APPROVED' || appStatus === '1';

            return {
                ...app,
                DocumentStatus: mappedDoc,
                PaymentStatus: mappedPay,
                IsApproved: isApproved,
                selected: false
            };
        });
    }
}
