import { Injectable, inject } from '@angular/core';
import { of, Observable } from 'rxjs';
import { delay } from 'rxjs/operators';
import { ApiService } from '../../../core/services/api.service';
import { HttpHeaders } from '@angular/common/http';

@Injectable({
    providedIn: 'root'
})
export class AdminService {
    private api = inject(ApiService);

    private formatDate(dateStr: string) {
        if (!dateStr || !dateStr.includes('-')) return dateStr;
        const parts = dateStr.split('-');
        if (parts[0].length === 4) { // YYYY-MM-DD to DD-MM-YYYY
            return `${parts[2]}-${parts[1]}-${parts[0]}`;
        }
        return dateStr;
    }

    getDashboardStats() {
        // Simulate API call
        return of({
            totalPractitioners: 2458
        }).pipe(delay(500));
    }

    createCaseWorker(data: any) {
        return this.api.post('CaseWorkers/create', data);
    }

    getCaseWorkers() {
        return this.api.get('CaseWorkers/list');
    }

    // User Management
    getUsers() {
        return this.api.get('CaseWorkers/list');
    }

    createUser(data: any) {
        return this.api.post('CaseWorkers/create', data);
    }

    getRoles() {
        return this.api.get('RoleMasters/roles');
    }

    getRegistrationTypes() {
        return this.api.get('MasterData/registrationfor');
    }

    getTitles() {
        return this.api.get('MasterData/titlesmaster');
    }

    getGenders() {
        return this.api.get('MasterData/gendermaster');
    }

    getBloodGroups() {
        return this.api.get('MasterData/blodgroupmaster');
    }

    getNationalities() {
        return this.api.get('MasterData/nationalitymaster');
    }

    getEligibility() {
        return this.api.get('MasterData/eligiblity');
    }

    getCountries() {
        return this.api.get('MasterData/countrymaster');
    }

    getStates(countryId?: string) {
        const url = countryId ? `MasterData/statemaster?countryId=${countryId}` : 'MasterData/statemaster';
        return this.api.get(url);
    }

    getDistricts(stateId?: string) {
        const url = stateId ? `MasterData/districtmaster?stateId=${stateId}` : 'MasterData/districtmaster';
        return this.api.get(url);
    }

    getCourses() {
        return this.api.get('MasterData/coursemastersget');
    }

    getUniversities() {
        return this.api.get('MasterData/universitymastersget');
    }

    getUniversitiesDropdown() {
        return this.api.get('Education/get-universities');
    }

    getColleges(universityId: string) {
        return this.api.get(`MasterData/colleges?universityId=${universityId}`);
    }

    getRuralUrbanTypes() {
        // Assuming a master data endpoint exists, or we can hardcode if not.
        return this.api.get('MasterData/ruralurbanmaster');
    }

    getPaymentLedgers() {
        return this.api.get('MasterData/ledger-feeitem-display');
    }

    getCourseDropdown() {
        return this.api.get('Education/course-dropdown');
    }

    createOrder(amount: number, pid: string, paymentfor: string, councilId?: string | null, applicationId?: string | null) {
        let url = `Payment/CreateOrder?amount=${amount}&pid=${pid}&paymentfor=${paymentfor}`;
        const cId = councilId || '1';
        url += `&councilid=${cId}`;
        if (applicationId) url += `&applicationId=${applicationId}`;
        return this.api.post(url, {});
    }

    getFinancialYears() {
        return this.api.get('MasterData/financialyear');
    }

    getGroups() {
        return this.api.get('MasterData/cbgroups');
    }

    getAccounts() {
        return this.api.get('MasterData/accounts');
    }

    getReportTypes() {
        return this.api.get('Certificates/types');
    }

    getReportGroups() {
        return this.api.get('MasterData/cbgroups');
    }

    getGroupLedgerMaster() {
        return this.api.get('MasterData/ledger-names');
    }

    getPractitionerMaster(): Observable<any> {
        return this.api.get('MasterData/PractitionerMaster');
    }

    getSiteSettings(userId: string) {
        return this.api.get(`WebsiteConfig/${userId}`);
    }

    updateSiteSettings(data: any) {
        return this.api.post('WebsiteConfig', data);
    }

    createPractitioner(data: any) {
        return this.api.post('Practitioners/create', data);
    }

    updatePractitioner(id: string, data: any) {
        return this.api.put(`Practitioners/update/${id}`, data);
    }

    approvePractitioner(id: string) {
        return this.api.post(`Practitioners/makeperment?practitionerId=${id}`, {});
    }

    uploadPractitionerImage(practitionerId: string, type: string, file: File) {
        const formData = new FormData();
        formData.append('file', file);
        // type: 'photo' | 'sign' | 'thumb'
        return this.api.post(`Practitioners/upload?pid=${practitionerId}&type=${type}`, formData);
    }

    saveAddress(data: any) {
        return this.api.post('Address/save', data);
    }

    generateBarcode(practitionerId: string) {
        return this.api.get(`Practitioners/generatebarcode?pid=${practitionerId}`);
    }

    getAddress(clientId: string, addressType: string) {
        return this.api.get(`Address/getaddress?clientId=${clientId}&addressType=${addressType}`);
    }

    getPractitioners(registrationFor?: string, pageNumber: number = 1, pageSize: number = 10) {
        let url = `Practitioners/list?pageNumber=${pageNumber}&pageSize=${pageSize}`;
        if (registrationFor !== undefined && registrationFor !== null) {
            url += `&registartionfor=${registrationFor}`; // Matching backend typo: registartionfor
        }
        return this.api.get(url);
    }

    getPractitionerById(id: string) {
        return this.api.get(`Practitioners/practitioner/${id}`);
    }

    searchPractitioners(searchText: string) {
        return this.api.get(`Practitioners/search?searchText=${searchText}`);
    }

    getEducation(practitionerId: string) {
        return this.api.get(`Education/get/${practitionerId}`);
    }

    getGOSDetails(ledgerId: string, applicationId: string, practitionerId: string) {
        return this.api.get(`Practitioners/get-gos-details/${ledgerId}?ApplicationId=${applicationId}&PractitionerId=${practitionerId}`);
    }

    saveEducation(data: any) {
        return this.api.post('Education/save', data);
    }

    deleteEducation(id: string) {
        return this.api.post(`Education/deleteeducation?educationid=${id}&UpdatedBy=Admin`, {});
    }

    createRenewal(data: any, headers?: HttpHeaders) {
        return this.api.post('Payment/CreateRenewal', data, headers);
    }

    hitPaymentWebhook(data: any) {
        return this.api.post('Payment/Webhook', data);
    }

    getPaymentDetails(practitionerId: string, applicationId?: string) {
        let url = `Payment/paymentdetails?pid=${practitionerId}`;
        if (applicationId) {
            url += `&applicationId=${applicationId}`;
        }
        return this.api.get(url);
    }

    approvePayment(applicationId: string, approvedBy: string) {
        return this.api.post(`Payment/approve-payment?applicationId=${applicationId}&approvedBy=${encodeURIComponent(approvedBy)}`, {});
    }

    generateReceipt(receiptNo: string) {
        return this.api.get(`Certificates/GenerateReceipt/${receiptNo}`, undefined, undefined, 'blob');
    }

    generateCashbookReceipt(receiptNo: string) {
        return this.api.get(`Certificates/receiptcashbook?ReceiptNumber=${receiptNo}`, undefined, undefined, 'blob');
    }

    printCertificate(rid: string, pid: string) {
        return this.api.get(`Certificates/printcertificate?rid=${rid}&pid=${pid}`, undefined, undefined, 'blob');
    }


    getLedgerReport(filters: any) {
        const queryParams: any = {
            financialYearId: filters.financialYear,
            groupId: filters.group,
            typeId: filters.type,
            ledgerId: filters.ledgerName,
            fromDate: filters.fromDate,
            toDate: filters.toDate
        };
        const params = Object.entries(queryParams)
            .filter(([_, value]) => value !== null && value !== undefined && value !== '')
            .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
            .join('&');

        const url = `Certificates/ledger-report${params ? '?' + params : ''}`;
        console.log('Fetching Ledger Report from URL:', url);
        return this.api.get(url);
    }

    generateLedgerReport(filters: any) {
        const queryParams: any = {
            financialYearId: filters.financialYear,
            ledgerId: filters.ledgerName,
            fromDate: this.formatDate(filters.fromDate),
            toDate: this.formatDate(filters.toDate)
        };
        const params = Object.entries(queryParams)
            .filter(([_, value]) => value !== null && value !== undefined && value !== '')
            .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
            .join('&');

        const url = `Certificates/GenerateLedgerReport${params ? '?' + params : ''}`;
        console.log('Generating Ledger PDF from URL:', url);
        return this.api.get(url, undefined, undefined, 'blob');
    }

    generateDaybookReport(filters: any) {
        const queryParams: any = {
            financialYearId: filters.financialYear,
            groupId: filters.group,
            typeId: filters.type,
            ledgerId: filters.ledgerName,
            fromDate: this.formatDate(filters.fromDate),
            toDate: this.formatDate(filters.toDate)
        };
        const params = Object.entries(queryParams)
            .filter(([_, value]) => value !== null && value !== undefined && value !== '')
            .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
            .join('&');

        const url = `Certificates/GenerateDaybookReport${params ? '?' + params : ''}`;
        console.log('Generating Daybook PDF from URL:', url);
        return this.api.get(url, undefined, undefined, 'blob');
    }

    getDaybookReport(filters: any) {
        const queryParams: any = {
            financialYearId: filters.financialYear,
            groupId: filters.group,
            typeId: filters.type,
            ledgerId: filters.ledgerName,
            fromDate: filters.fromDate,
            toDate: filters.toDate
        };
        const params = Object.entries(queryParams)
            .filter(([_, value]) => value !== null && value !== undefined && value !== '')
            .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
            .join('&');

        const url = `Certificates/daybook-report${params ? '?' + params : ''}`;
        console.log('Fetching Daybook Report from URL:', url);
        return this.api.get(url);
    }

    getRenewalReport(filters: any) {
        const queryParams: any = {
            financialYearId: filters.financialYear,
            groupId: filters.group,
            typeId: filters.type,
            ledgerId: filters.ledgerName,
            fromDate: filters.fromDate,
            toDate: filters.toDate
        };
        const params = Object.entries(queryParams)
            .filter(([_, value]) => value !== null && value !== undefined && value !== '')
            .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
            .join('&');

        const url = `Certificates/renewal-report${params ? '?' + params : ''}`;
        console.log('Fetching Renewal Report from URL:', url);
        return this.api.get(url);
    }

    generateRenewalReport(filters: any) {
        const queryParams: any = {
            financialYearId: filters.financialYear,
            ledgerId: filters.ledgerName,
            fromDate: this.formatDate(filters.fromDate),
            toDate: this.formatDate(filters.toDate)
        };
        const params = Object.entries(queryParams)
            .filter(([_, value]) => value !== null && value !== undefined && value !== '')
            .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
            .join('&');

        const url = `Certificates/GeneraterenewalReport${params ? '?' + params : ''}`;
        console.log('Generating Renewal PDF from URL:', url);
        return this.api.get(url, undefined, undefined, 'blob');
    }

    // Mock Payment Data
    getPayments(practitionerId: string) {
        // Simulating API response based on the image provided
        const mockPayments = [
            {
                paymentId: 'PAY001',
                type: 'Smart Card',
                mode: 'Online',
                receiptNo: '202534508',
                receiptDate: '2026-02-16T00:00:00',
                transactionNo: 'pay_SGn3zsZZneb0sH',
                transactionDate: '2026-02-16T00:00:00',
                bank: '-',
                amount: 236.00,
                certificateIssued: 'No',
                certificateNotIssuedReason: '-',
                certificateNo: '-',
                councilRegistrationDate: '-'
            },
            {
                paymentId: 'PAY002',
                type: 'Registration',
                mode: 'Online',
                receiptNo: '202534506',
                receiptDate: '2026-02-16T00:00:00',
                transactionNo: 'pay_SGmywpznIDTmtZ',
                transactionDate: '2026-02-16T00:00:00',
                bank: '-',
                amount: 500.00,
                certificateIssued: 'Yes',
                certificateNotIssuedReason: '-',
                certificateNo: 'CERT123456',
                councilRegistrationDate: '2026-02-16T00:00:00'
            }
        ];
        return of(mockPayments).pipe(delay(300));
    }

    getPractitionerDocuments(pid: string, applicationId?: string) {
        let url = `Practitioners/getdocuments?pid=${pid}`;
        if (applicationId) {
            url += `&applicationId=${applicationId}`;
        }
        return this.api.get(url);
    }

    uploadPractitionerDocument(applicationId: string, pid: string, type: string, file: File, docName?: string) {
        const formData = new FormData();
        formData.append('file', file);

        if (applicationId && applicationId.trim() !== "" && applicationId !== "0") {
            // User Portal Wizard / Application-linked upload
            const url = `Practitioners/uploaddocument?pid=${pid}&documentType=${type}${docName ? `&documentName=${encodeURIComponent(docName)}` : ''}&applicationId=${applicationId}`;
            return this.api.post(url, formData);
        } else {
            // Admin Portal / General Practitioner upload (no applicationId)
            const url = `Practitioners/uploaddocument?pid=${pid}&documentType=${type}${docName ? `&documentName=${encodeURIComponent(docName)}` : ''}`;
            return this.api.post(url, formData);
        }
    }

    deletePractitionerDocument(docId: string) {
        return this.api.delete(`Practitioners/deletedocument?docId=${docId}`);
    }

    getAllCertificates() {
        return this.api.get('MasterData/GetAllCertificates');
    }

    getDocumentsForServices(certificateType: string) {
        return this.api.get(`MasterData/Getdocumentsforservices?certificatetype=${certificateType}`);
    }

    getLedgerNames() {
        return this.api.get('MasterData/ledger-names');
    }

    applyForService(practitionerId: string, ledgerId: string) {
        return this.api.post(`Practitioners/apply?practitionerId=${practitionerId}&ledgerId=${ledgerId}`, {});
    }

    getApplications(practitionerId: string) {
        return this.api.get(`Practitioners/application-details?pid=${practitionerId}`);
    }

    getApplicationDetails() {
        return this.api.get('Practitioners/application-details');
    }

    getApplicationDetailsByLedger(ledgerId: string) {
        return this.api.get(`Practitioners/application-details?ledgerId=${ledgerId}`);
    }

    saveGOSDetails(applicationId: string, pid: string, ledgerId: string, reason: string, address: string) {
        const url = `Practitioners/save-reason-address?applicationId=${applicationId}&practitionerId=${pid}&ledgerId=${ledgerId}&reason=${encodeURIComponent(reason)}&address=${encodeURIComponent(address)}`;
        return this.api.post(url, {});
    }

    saveAdditionalDegree(applicationId: string, pid: string, ledgerId: string, courseId: string, universityId?: string, month?: string, year?: string) {
        let url = `Education/save-additional-degree?applicationId=${applicationId}&practitionerId=${pid}&ledgerId=${ledgerId}&courseId=${courseId}&additionalDegree=YES`;
        if (universityId) url += `&universityId=${universityId}`;
        if (month) url += `&monthOfPassing=${month}`;
        if (year) url += `&yearOfPassing=${year}`;
        return this.api.post(url, {});
    }

    getAdditionalDegree(courseId: string, applicationId: string, practitionerId: string) {
        return this.api.get(`MasterData/get-additional-degree/${courseId}?applicationId=${applicationId}&practitionerId=${practitionerId}`);
    }

    getAdditionalDegreeDetailsByLedger(ledgerId: string, applicationId: string, practitionerId: string) {
        return this.api.get(`Education/get-additioaldegree-details/${ledgerId}?applicationId=${applicationId}&practitionerId=${practitionerId}`);
    }

    approve(applicationId: string, status: string) {
        return this.api.post(`Practitioners/approve?applicationId=${applicationId}&status=${status}`, {});
    }

    approveDocument(applicationId: string, documentId: string, approvedBy: string) {
        const url = `Practitioners/approve-document?applicationId=${applicationId}&documentId=${documentId}&approvedBy=${encodeURIComponent(approvedBy)}`;
        return this.api.post(url, {});
    }

    checkServiceStatus(practitionerId: string, ledgerId: string) {
        return this.api.get(`Practitioners/check-status?practitionerId=${practitionerId}&ledgerId=${ledgerId}`);
    }

    approveReject(applicationId: string, action: string, stage: string, reason?: string) {
        let url = `Practitioners/approve-reject?applicationId=${applicationId}&action=${action}&stage=${stage}`;
        if (reason) {
            url += `&reason=${encodeURIComponent(reason)}`;
        }
        return this.api.post(url, {});
    }

    completeApplication(applicationId: string, practitionerId: string) {
        return this.api.post(`Practitioners/complete-application`, {
            ApplicationId: applicationId,
            PractitionerId: practitionerId
        });
    }

    getAllCouncils() {
        return this.api.get('MasterData/get-all-councils');
    }

    getLateFeeDetails(pid: string, applicationId: string) {
        return this.api.get(`Payment/LateFeeDetails?pid=${pid}&applicationId=${applicationId}`);
    }

}
