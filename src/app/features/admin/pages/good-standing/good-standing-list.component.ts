import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AdminService } from '../../services/admin.service';

import { PractitionerSidebarComponent } from '../../components/practitioner-sidebar/practitioner-sidebar.component';

@Component({
    selector: 'app-good-standing-list',
    standalone: true,
    imports: [CommonModule, RouterModule, FormsModule, PractitionerSidebarComponent],
    templateUrl: './good-standing-list.component.html',
    styleUrl: './good-standing-list.component.scss'
})
export class GoodStandingListComponent implements OnInit {
    private adminService = inject(AdminService);
    private cdr = inject(ChangeDetectorRef);

    applications: any[] = [];
    isLoading = false;
    selectAll = false;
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
        // Good Standing Ledger ID is LED10
        this.adminService.getApplicationDetailsByLedger('LED10').subscribe({
            next: (response: any) => {
                const data = Array.isArray(response) ? response : (response.data || []);
                this.applications = this.normalizeApplications(data);
                this.totalRecords = this.applications.length;
                this.totalPages = Math.ceil(this.totalRecords / this.pageSize);
                this.isLoading = false;
                this.cdr.detectChanges();
            },
            error: (err) => {
                console.error('Failed to load application details', err);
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

    completeIndividualGOS(app: any) {
        const appId = app.applicationId || app.ApplicationId || app.id;
        const practId = app.id || app.practitionerID || app.pid || app.practitionerId;
        
        this.isProcessing = true;
        this.adminService.completeApplication(appId, practId).subscribe({
            next: (res: any) => {
                app.IsApproved = true;
                this.cdr.detectChanges();
                const msg = res?.message || (typeof res === 'string' ? res : 'Good Standing approved successfully');
                alert(msg);
                this.isProcessing = false;
                this.loadApplications();
            },
            error: (err: any) => {
                this.isProcessing = false;
                const msg = err.error || 'Failed to complete application';
                alert(typeof msg === 'string' ? msg : 'complete document and payment verification');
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

            // Check if application is already approved/completed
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
