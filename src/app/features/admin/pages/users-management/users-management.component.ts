import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, forkJoin } from 'rxjs';
import { AdminService } from '../../services/admin.service';
import { PractitionerSidebarComponent } from '../../components/practitioner-sidebar/practitioner-sidebar.component';

@Component({
    selector: 'app-users-management',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterModule, PractitionerSidebarComponent],
    templateUrl: './users-management.component.html',
    styleUrl: './users-management.component.scss'
})
export class UsersManagementComponent implements OnInit {
    private fb = inject(FormBuilder);
    private adminService = inject(AdminService);
    private cdr = inject(ChangeDetectorRef);
    private route = inject(ActivatedRoute);
    private router = inject(Router);

    activeSection = '';
    showAddForm = false;
    isProcessingBulk = false;
    isLoading = false;
    isMetadataLoaded = false;
    isMetadataLoading = false;
    
    // Approval Modal State
    showApprovalModal = false;
    selectedUserForApproval: any = null;
    
    // Pagination State
    totalRecords = 0;
    currentPage = 1;
    pageSize = 10;
    totalPages = 0;

    // Dropdown Data
    registrationForOptions: any[] = [];
    titleOptions: any[] = [];
    genderOptions: any[] = [];
    bloodGroupOptions: any[] = [];
    nationalityOptions: any[] = [];
    eligibilityOptions: any[] = [];

    private searchSubject = new Subject<string>();
    searchQuery = '';

    practitionerForm: FormGroup = this.fb.group({
        registrationFor: ['', Validators.required],
        isAlreadyRegistered: [false],
        oldRegNo: [''],
        oldRegDate: [''],
        title: ['', Validators.required],
        name: ['', Validators.required],
        gender: ['', Validators.required],
        bloodGroup: ['', Validators.required],
        changeOfName: [''],
        fatherName: ['', Validators.required],
        birthDate: ['', Validators.required],
        birthPlace: ['', Validators.required],
        nationality: ['', Validators.required],
        eligibility: ['', Validators.required],
        email: ['', [Validators.required, Validators.email]],
        mobile: ['', [Validators.required, Validators.pattern('^[0-9]{10}$')]]
    });

    constructor() {
        this.practitionerForm.get('isAlreadyRegistered')?.valueChanges.subscribe(checked => {
            const regNoControl = this.practitionerForm.get('oldRegNo');
            const regDateControl = this.practitionerForm.get('oldRegDate');
            if (checked) {
                regNoControl?.setValidators([Validators.required]);
                regDateControl?.setValidators([Validators.required]);
            } else {
                regNoControl?.clearValidators();
                regDateControl?.clearValidators();
                regNoControl?.setValue('');
                regDateControl?.setValue('');
            }
            regNoControl?.updateValueAndValidity();
            regDateControl?.updateValueAndValidity();
        });
    }

    users: any[] = [];
    filteredUsers: any[] = [];

    setActiveSection(section: string) {
        this.activeSection = section;
        this.searchQuery = ''; // Clear search when switching sections
        this.showAddForm = false;
        this.currentPage = 1;
        this.loadPractitioners();
    }

    onSearch(event: any) {
        this.searchQuery = event.target.value;
        this.isLoading = true; // Always show feedback immediately
        this.searchSubject.next(this.searchQuery);
    }

    performSearch(query: string) {
        if (!query || query.trim() === '') {
            this.loadPractitioners();
            return;
        }

        this.isLoading = true;
        this.adminService.searchPractitioners(query).subscribe({
            next: (response: any) => {
                this.isLoading = false;
                const data = response.data || (Array.isArray(response.result) ? response.result : (Array.isArray(response) ? response : []));
                this.users = this.normalizeUsers(data);
                this.filteredUsers = [...this.users];
                this.totalRecords = this.users.length;
                this.totalPages = 1;
                this.currentPage = 1;
                this.cdr.detectChanges();
            },
            error: (err) => {
                console.error('Search failed', err);
                this.isLoading = false;
                this.users = [];
                this.filteredUsers = [];
                this.cdr.detectChanges();
            }
        });
    }

    isFieldInvalid(fieldName: string): boolean {
        const field = this.practitionerForm.get(fieldName);
        return !!(field && field.invalid && (field.dirty || field.touched));
    }

    isEditing = false;
    currentPractitionerId: any = null;
    approvingId: any = null;

    ngOnInit() {
        this.route.queryParams.subscribe(params => {
            const section = params['section'];
            if (section) {
                this.setActiveSection(section);
            } else {
                this.setActiveSection('Practitioner');
            }
        });
        
        // Ensure first load if no params
        if (!this.activeSection) {
            this.setActiveSection('Practitioner');
        }

        this.searchSubject.pipe(
            debounceTime(300)
        ).subscribe(query => {
            this.performSearch(query);
        });
    }

    loadAllMetadata(callback?: () => void) {
        if (this.isMetadataLoaded || this.isMetadataLoading) {
            if (this.isMetadataLoaded && callback) callback();
            return;
        }

        this.isMetadataLoading = true;
        forkJoin({
            regTypes: this.adminService.getRegistrationTypes(),
            titles: this.adminService.getTitles(),
            genders: this.adminService.getGenders(),
            bloodGroups: this.adminService.getBloodGroups(),
            nationalities: this.adminService.getNationalities(),
            eligibility: this.adminService.getEligibility()
        }).subscribe({
            next: (results: any) => {
                this.registrationForOptions = Array.isArray(results.regTypes) ? results.regTypes : (results.regTypes?.data || (Array.isArray(results.regTypes?.result) ? results.regTypes.result : []));
                this.titleOptions = Array.isArray(results.titles) ? results.titles : (results.titles?.data || (Array.isArray(results.titles?.result) ? results.titles.result : []));
                this.genderOptions = Array.isArray(results.genders) ? results.genders : (results.genders?.data || (Array.isArray(results.genders?.result) ? results.genders.result : []));
                this.bloodGroupOptions = Array.isArray(results.bloodGroups) ? results.bloodGroups : (results.bloodGroups?.data || (Array.isArray(results.bloodGroups?.result) ? results.bloodGroups.result : []));
                this.nationalityOptions = Array.isArray(results.nationalities) ? results.nationalities : (results.nationalities?.data || (Array.isArray(results.nationalities?.result) ? results.nationalities.result : []));
                this.eligibilityOptions = Array.isArray(results.eligibility) ? results.eligibility : (results.eligibility?.data || (Array.isArray(results.eligibility?.result) ? results.eligibility.result : []));
                
                this.isMetadataLoaded = true;
                this.isMetadataLoading = false;
                this.setDefaults();
                if (callback) callback();
                this.cdr.detectChanges();
            },
            error: (err) => {
                console.error('Failed to load metadata', err);
                this.isMetadataLoading = false;
            }
        });
    }

    loadPractitioners() {
        this.isLoading = true;
        if (this.activeSection === 'GoodStanding') {
            this.adminService.getApplicationDetails().subscribe({
                next: (response: any) => {
                    const data = Array.isArray(response) ? response : (response.data || (Array.isArray(response.result) ? response.result : []));
                    this.users = this.normalizeUsers(data);
                    this.totalRecords = this.users.length;
                    this.totalPages = 1;
                    this.filteredUsers = [...this.users];
                    this.isLoading = false;
                    this.cdr.detectChanges();
                },
                error: (err) => {
                    console.error('Failed to load Good Standing applications', err);
                    this.isLoading = false;
                    this.cdr.detectChanges();
                }
            });
            return;
        }

        // Explicit Mapping: Practitioner (Permanent)=1, PRC=2, FMG=3
        let regFor: string | undefined = undefined;
        if (this.activeSection === 'Practitioner') regFor = '1';
        else if (this.activeSection === 'PRC') regFor = '2';
        else if (this.activeSection === 'FMG') regFor = '3';

        this.adminService.getPractitioners(regFor, this.currentPage, this.pageSize).subscribe({
            next: (response: any) => {
                this.isLoading = false;

                // Robust data extraction — handles all common API wrapper patterns
                let data: any[] = [];
                if (Array.isArray(response)) {
                    data = response;
                } else if (response) {
                    // Try every common wrapper key
                    data = response.data
                        || response.Data
                        || response.result
                        || response.Result
                        || response.items
                        || response.Items
                        || response.records
                        || response.Records
                        || response.list
                        || response.List
                        || response.practitioners
                        || response.Practitioners
                        || response.practitionerList
                        || [];
                }

                this.users = this.normalizeUsers(data);
                this.filteredUsers = [...this.users];

                // Robust pagination info
                this.totalRecords = response?.totalRecords
                    || response?.TotalRecords
                    || response?.totalCount
                    || response?.TotalCount
                    || this.users.length;

                this.totalPages = response?.totalPages
                    || response?.TotalPages
                    || (this.totalRecords > 0 ? Math.ceil(this.totalRecords / this.pageSize) : 1);

                this.cdr.detectChanges();
            },
            error: (err) => {
                console.error('Failed to load practitioners', err);
                this.isLoading = false;
                this.cdr.detectChanges();
            }
        });
    }


    onPageChange(page: number) {
        if (page >= 1 && page <= this.totalPages) {
            this.currentPage = page;
            this.loadPractitioners();
        }
    }

    mathMin(a: number, b: number): number {
        return Math.min(a, b);
    }

    getPages(): number[] {
        const pages = [];
        const start = Math.max(1, this.currentPage - 2);
        const end = Math.min(this.totalPages, start + 4);
        const actualStart = Math.max(1, end - 4);
        
        for (let i = actualStart; i <= end; i++) {
            pages.push(i);
        }
        return pages;
    }

    loadNationalities() {
        this.adminService.getNationalities().subscribe({
            next: (data: any) => {
                this.nationalityOptions = Array.isArray(data) ? data : (data?.data || (Array.isArray(data?.result) ? data.result : []));
                this.setDefaults();
            },
            error: (err) => console.error('Failed to load nationalities', err)
        });
    }

    loadEligibility() {
        this.adminService.getEligibility().subscribe((data: any) => {
            this.eligibilityOptions = Array.isArray(data) ? data : (data?.data || (Array.isArray(data?.result) ? data.result : []));
            this.setDefaults();
        });
    }
    loadBloodGroups() {
        this.adminService.getBloodGroups().subscribe((data: any) => this.bloodGroupOptions = Array.isArray(data) ? data : (data?.result || []));
    }
    loadGenders() {
        this.adminService.getGenders().subscribe((data: any) => this.genderOptions = Array.isArray(data) ? data : (data?.result || []));
    }
    loadTitles() {
        this.adminService.getTitles().subscribe((data: any) => this.titleOptions = Array.isArray(data) ? data : (data?.result || []));
    }
    loadRegistrationTypes() {
        this.adminService.getRegistrationTypes().subscribe((data: any) => this.registrationForOptions = Array.isArray(data) ? data : (data?.data || (Array.isArray(data?.result) ? data.result : [])));
    }

    private findOptionId(options: any[], idKey: string, labelKey: string, value: any): any {
        if (value === null || value === undefined || value === '') {
            return '';
        }
        const found = options.find(o => o[idKey] == value || o[labelKey] == value);
        return found ? found[idKey] : '';
    }

    onEdit(user: any) {
        this.loadAllMetadata(() => {
            this.isEditing = true;
            this.currentPractitionerId = user.practitionerID || user.id || user.practitionerId;
            this.showAddForm = true;

            this.practitionerForm.patchValue({
                registrationFor: this.findOptionId(this.registrationForOptions, 'regid', 'registrationfor', user.registrationType || user.registrationFor),
                title: this.findOptionId(this.titleOptions, 'titleId', 'titleName', user.title || user.titleName),
                name: user.name,
                gender: this.findOptionId(this.genderOptions, 'genderId', 'genderName', user.gender || user.genderName),
                bloodGroup: this.findOptionId(this.bloodGroupOptions, 'bloodGroupCode', 'bloodGroupDescription', user.bloodGroup),
                changeOfName: user.changeOfName || '',
                fatherName: user.spouseName || '', 
                birthDate: user.birthDate ? user.birthDate.split('T')[0] : '',
                birthPlace: user.birthPlace || '',
                nationality: this.findOptionId(this.nationalityOptions, 'nationalityId', 'nationality', user.nationality),
                eligibility: this.findOptionId(this.eligibilityOptions, 'eligibiltyId', 'eligibilty', user.vote || user.eligibility),
                email: user.emailID || '',
                mobile: user.mobileNumber || '',
                isAlreadyRegistered: !!user.registrationNo && user.registrationNo !== '',
                oldRegNo: user.registrationNo || '',
                oldRegDate: user.registrationDate ? user.registrationDate.split('T')[0] : ''
            });
            this.cdr.detectChanges();
        });
    }

    onApprove(user: any) {
        this.selectedUserForApproval = user;
        this.showApprovalModal = true;
    }

    cancelApproval() {
        this.showApprovalModal = false;
        this.selectedUserForApproval = null;
    }

    confirmApproval() {
        if (!this.selectedUserForApproval) return;
        const user = this.selectedUserForApproval;
        const id = user.practitionerID || user.id || user.practitionerId;
        this.approvingId = id;
        this.showApprovalModal = false;

        this.adminService.approvePractitioner(id).subscribe({
            next: () => {
                alert(`${user.name} is now permanent!`);
                this.approvingId = null;
                this.selectedUserForApproval = null;
                this.loadPractitioners();
            },
            error: (err) => {
                console.error('Operation failed:', err);
                let errorMessage = 'Failed to make permanent.';
                if (err.error) {
                    errorMessage = typeof err.error === 'string' ? err.error : (err.error.message || JSON.stringify(err.error));
                }
                alert(errorMessage);
                this.approvingId = null;
            }
        });
    }

    onSubmit() {
        if (this.practitionerForm.valid) {
            const formValue = this.practitionerForm.value;
            const payload = {
                practitionerID: this.isEditing ? String(this.currentPractitionerId) : "0",
                countryId: "1", stateId: "1", councilId: "1",
                registrationNo: formValue.isAlreadyRegistered ? formValue.oldRegNo : "",
                registrationType: String(formValue.registrationFor || ""),
                title: String(this.titleOptions.find(t => t.titleId == formValue.title)?.titleName || formValue.title || ""),
                name: formValue.name,
                changeOfName: formValue.changeOfName || "",
                spouseName: formValue.fatherName,
                birthDate: new Date(formValue.birthDate).toISOString(),
                birthPlace: formValue.birthPlace,
                gender: String(formValue.gender || ""),
                nationality: String(formValue.nationality || ""),
                vote: String(formValue.eligibility || ""),
                emailID: formValue.email,
                mobileNumber: formValue.mobile,
                bloodGroup: String(formValue.bloodGroup || ""),
                createdBy: "Admin",
                registrationDate: formValue.isAlreadyRegistered ? new Date(formValue.oldRegDate).toISOString() : null,
                registrationFor: String(formValue.registrationFor || ""),
                status: "1"
            };

            const request$ = this.isEditing
                ? this.adminService.updatePractitioner(String(this.currentPractitionerId), payload)
                : this.adminService.createPractitioner(payload);

            request$.subscribe({
                next: () => {
                    alert(`Practitioner ${this.isEditing ? 'Updated' : 'Registered'} Successfully!`);
                    this.toggleAddForm();
                    this.loadPractitioners();
                },
                error: (err) => {
                    console.error('Save failed:', err);
                    let errorMessage = 'Failed to save practitioner.';
                    if (err.error) {
                        errorMessage = typeof err.error === 'string' ? err.error : (err.error.message || JSON.stringify(err.error));
                    } else if (err.message) {
                        errorMessage = err.message;
                    }
                    alert(errorMessage);
                }
            });
        } else {
            this.practitionerForm.markAllAsTouched();
        }
    }

    toggleAddForm() {
        this.showAddForm = !this.showAddForm;
        if (!this.showAddForm) {
            this.isEditing = false;
            this.currentPractitionerId = null;
            this.practitionerForm.reset({
                title: '', registrationFor: '',
                bloodGroup: '', nationality: '', eligibility: '',
                isAlreadyRegistered: false
            });
            this.filteredUsers = [...this.users];
        } else {
            if (!this.isEditing) {
                this.loadAllMetadata(() => {
                    this.setDefaults();
                });
            }
        }
    }

    setDefaults() {
        if (this.isEditing) return;

        // Explicit Mapping: Practitioner (Permanent)=1, PRC=2, FMG=3
        if (this.activeSection === 'Practitioner') {
            this.practitionerForm.patchValue({ registrationFor: '1' });
        } else if (this.activeSection === 'PRC') {
            this.practitionerForm.patchValue({ registrationFor: '2' });
        } else if (this.activeSection === 'FMG') {
            this.practitionerForm.patchValue({ registrationFor: '3' });
        }

        const indian = this.nationalityOptions.find(n => n.nationality?.toLowerCase() === 'indian');
        if (indian) this.practitionerForm.patchValue({ nationality: indian.nationalityId });

        const eligible = this.eligibilityOptions.find(e => e.eligibilty?.toLowerCase().includes('eligible'));
        if (eligible) this.practitionerForm.patchValue({ eligibility: eligible.eligibiltyId });
    }
    completeIndividualGOS(user: any) {
        const appId = user.applicationId || user.ApplicationId || user.id;
        const practId = user.id || user.practitionerID || user.pid || user.practitionerId;
        
        this.isProcessingBulk = true;
        this.adminService.completeApplication(appId, practId).subscribe({
            next: (res: any) => {
                alert(res || 'Application completed successfully');
                this.isProcessingBulk = false;
                this.loadPractitioners();
            },
            error: (err: any) => {
                this.isProcessingBulk = false;
                const msg = err.error || 'Failed to complete application';
                alert(typeof msg === 'string' ? msg : 'complete document and payment verification');
                this.loadPractitioners();
            }
        });
    }

    private normalizeUsers(data: any[]): any[] {
        return data.map(user => {
            // Map Document Status from API (handles "Approved", "A", etc.)
            const docRaw = (user.documentStatus || user.DocumentStatus || 'Pending').toString();
            const mappedDoc = (docRaw === 'A' || docRaw === 'Approved') ? 'Approved' :
                              (docRaw === 'R' || docRaw === 'Rejected') ? 'Rejected' : 'Pending';

            // Map Payment Status from API (handles "pending", "P", "N", etc.)
            const payRaw = (user.paymentStatus || user.PaymentStatus || 'Pending').toString();
            const mappedPay = (payRaw === 'A' || payRaw === 'Approved') ? 'Approved' :
                              (payRaw === 'R' || payRaw === 'Rejected') ? 'Rejected' :
                              (payRaw === 'pendinng' || payRaw === 'pending' || payRaw === 'P' || payRaw === 'N') ? 'Pending' : 'Pending';

            // Check if application is already approved/completed
            const appStatus = (user.status || user.Status || user.applicationStatus || '').toString().toUpperCase();
            const isApproved = appStatus === 'A' || appStatus === 'APPROVED' || appStatus === '1';

            return {
                ...user,
                id: user.id || user.practitionerID || user.PractitionerID || user.practitionerId || user.pid,
                name: user.name || user.Name || user.practitionerName,
                registrationNo: user.registrationNo || user.RegistrationNo,
                mobileNumber: user.mobileNumber || user.MobileNumber || user.mobile,
                emailID: user.emailID || user.EmailID || user.email,
                DocumentStatus: mappedDoc,
                PaymentStatus: mappedPay,
                IsApproved: isApproved,
                selected: false
            };
        });
    }

    trackByUserId(index: number, user: any): any {
        return user.practitionerID || user.id || index;
    }
}
