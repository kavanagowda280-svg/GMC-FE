import { Component, inject, OnInit, signal, computed, effect } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { CommonModule } from '@angular/common';
import { AdminService } from '../../../admin/services/admin.service';
import { CouncilMasterService } from '../../../admin/pages/configuration/pages/council-master.service';
import { HttpHeaders } from '@angular/common/http';
import { Observable, forkJoin, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-user-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  template: `
    <div class="dashboard-container">
      <header class="dashboard-header">
        <div class="logo-area">
          <div class="logo-circle"></div>
          <div class="logo-text">
            <h2>GMC PORTAL</h2>
            <span>Practitioner Dashboard</span>
          </div>
        </div>

        <div class="tab-nav">
          <button 
            *ngFor="let tab of tabs" 
            (click)="setActiveTab(tab.id)"
            [class.active]="activeTab() === tab.id"
            class="tab-btn"
          >
            <span class="icon">{{ tab.icon }}</span>
            <span class="label">{{ tab.label }}</span>
          </button>
        </div>
      </header>

      <main class="dashboard-content">
        <!-- Welcome Tab -->
        <div *ngIf="activeTab() === 'welcome'">
          <div class="welcome-banner">
            <div class="text">
                <h1>Hello, {{ auth.currentUser()?.username }}!</h1>
                <p>Welcome back to your GMC Portal. Here's a quick overview of your status.</p>
                <button class="cta-btn" (click)="setActiveTab('profile')">View My Profile</button>
            </div>
            <div class="illustration">
                <img *ngIf="practitionerData()?.photo" [src]="practitionerData().photo" alt="Profile" class="profile-img">
                <span *ngIf="!practitionerData()?.photo">🚀</span>
            </div>
          </div>

          <div class="content-grid">
             <div class="card nav-card" (click)="setActiveTab('profile')">
                <div class="icon">👤</div>
                <h3>My Profile</h3>
                <p>View and update your professional details</p>
             </div>
             <div class="card nav-card" (click)="setActiveTab('receipts')">
                <div class="icon">🧾</div>
                <h3>My Receipts</h3>
                <p>View and download your payment receipts</p>
             </div>
          </div>
        </div>

        <!-- My Profile Tab -->
        <div *ngIf="activeTab() === 'profile'">
          <div *ngIf="isLoading()" class="loading-state">
             Loading profile data...
          </div>
          <div *ngIf="error()" class="error-msg">
             {{ error() }}
          </div>

          <div class="profile-layout" *ngIf="practitionerData()">
             <div class="profile-nav">
               <button 
                 *ngFor="let pTab of profileTabs" 
                 (click)="setProfileSubTab(pTab.id)"
                 [class.active]="activeProfileSubTab() === pTab.id"
                 class="p-tab-btn"
               >
                 {{ pTab.label }}
               </button>
             </div>

             <div class="profile-card">
                <!-- Personal Info Sub-Tab -->
                <div *ngIf="activeProfileSubTab() === 'personal'">
                  <div class="card-header">
                    <h3>Personal Information</h3>
                  </div>

                  <div class="details-grid">
                    <div class="detail-item" *ngFor="let item of getFilteredPersonalData()">
                       <span class="label">{{ item.label }}:</span>
                       <span class="value" [class.status-badge]="item.label === 'Vote' || item.label === 'Status'" [class.active]="(item.label === 'Vote' || item.label === 'Status') && (item.value === 'Active' || item.value === '1')">
                         {{ item.value }}
                       </span>
                    </div>
                  </div>

                </div>


                <!-- Contact Info Sub-Tab -->
                <div *ngIf="activeProfileSubTab() === 'contact'">
                  <div class="card-header">
                    <h3>Contact Information</h3>
                  </div>
                  
                  <div>
                    <div class="address-section" *ngIf="resAddress()">
                      <h4 class="section-title">Residential Address</h4>
                      <div class="details-grid">
                        <div class="detail-item" *ngFor="let item of getFilteredAddressData('R')">
                          <span class="label">{{ item.label }}:</span>
                          <span class="value">{{ item.value }}</span>
                        </div>
                      </div>
                    </div>

                    <div class="address-section" *ngIf="profAddress()" style="margin-top: $spacing-xl;">
                      <h4 class="section-title">Professional Address</h4>
                      <div class="details-grid">
                        <div class="detail-item" *ngFor="let item of getFilteredAddressData('P')">
                          <span class="label">{{ item.label }}:</span>
                          <span class="value">{{ item.value }}</span>
                        </div>
                      </div>
                    </div>
                  </div>


                  <div *ngIf="!resAddress() && !profAddress()" class="loading-state">
                    Loading contact information...
                  </div>
                </div>


                <div *ngIf="activeProfileSubTab() === 'educational'">
                  <div class="card-header">
                    <h3>Educational Information</h3>
                  </div>

                  <div class="records-container" *ngIf="educationalInfo().length > 0">
                    <div class="education-grid-item" *ngFor="let edu of educationalInfo()">
                      <div class="content-header">
                        <i class="fas fa-graduation-cap"></i>
                        <h4>{{ edu.educationName || 'Educational Record' }}</h4>
                      </div>
                      
                      <div class="details-grid">
                        <div class="detail-item">
                           <span class="label">Degree:</span>
                           <span class="value">{{ edu.educationName || '-' }}</span>
                        </div>
                        <div class="detail-item">
                           <span class="label">Course Name:</span>
                           <span class="value">{{ edu.courseName || '-' }}</span>
                        </div>
                        <div class="detail-item">
                           <span class="label">Passing:</span>
                           <span class="value">{{ edu.convertedDate }}</span>
                        </div>
                        <div class="detail-item">
                           <span class="label">University:</span>
                           <span class="value">{{ edu.universityName || '-' }}</span>
                        </div>
                        <div class="detail-item">
                           <span class="label">College:</span>
                           <span class="value">{{ edu.colName || '-' }}</span>
                        </div>
                        <div class="detail-item">
                           <span class="label">Certificate No:</span>
                           <span class="value">{{ edu.certificateNo || '-' }}</span>
                        </div>
                        <div class="detail-item">
                           <span class="label">Certificate Issued Date:</span>
                           <span class="value">{{ edu.certificateDate | date:'dd MMM yyyy' }}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div *ngIf="educationalInfo().length === 0" class="no-records-card">
                    <i class="fas fa-graduation-cap"></i>
                    <p>No educational records found.</p>
                  </div>
                </div>
                
                <!-- Documents Sub-Tab -->
                <div *ngIf="activeProfileSubTab() === 'documents'">
                  <div class="card-header">
                    <h3>My Documents</h3>
                    <p style="font-size: 0.85rem; color: #666; margin-top: 5px;">View all documents uploaded across your applications</p>
                  </div>

                  <div class="records-container" *ngIf="documentList().length > 0">
                    <div class="document-group-card" *ngFor="let group of documentList()" style="margin-bottom: 30px; background: white; border: 1px solid rgba(0,0,0,0.06); border-radius: 16px; overflow: hidden;">
                      <div class="group-header" style="padding: 15px 20px; background: rgba(0, 119, 182, 0.03); border-bottom: 1px solid rgba(0,0,0,0.05); display: flex; align-items: center; gap: 12px;">
                        <i class="fas fa-folder-open" style="color: #0077B6;"></i>
                        <h4 style="margin: 0; font-size: 1rem; font-weight: 700; color: #333; line-height: 1.4;">{{ group.documentName }}</h4>
                      </div>
                      
                      <div class="group-content" style="padding: 20px;">
                        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 15px;">
                          <div class="doc-item-card" *ngFor="let doc of group.documents" style="padding: 15px; border: 1px solid rgba(0,0,0,0.05); border-radius: 12px; display: flex; align-items: center; justify-content: space-between; background: #fff; transition: transform 0.2s;">
                            <div class="doc-info" style="display: flex; align-items: center; gap: 12px; overflow: hidden;">
                               <div class="file-icon" style="width: 40px; height: 40px; background: rgba(0,0,0,0.03); border-radius: 8px; display: flex; align-items: center; justify-content: center; color: #666;">
                                  <i class="fas fa-file-pdf" *ngIf="doc.fileExtn?.toLowerCase() === '.pdf'" style="color: #e74c3c;"></i>
                                  <i class="fas fa-file-image" *ngIf="doc.fileExtn?.toLowerCase() !== '.pdf'" style="color: #3498db;"></i>
                               </div>
                               <div style="overflow: hidden;">
                                  <div style="font-weight: 600; color: #333; font-size: 0.9rem; white-space: nowrap; text-overflow: ellipsis; overflow: hidden;">{{ doc.documentType }}</div>
                                  <div style="font-size: 0.75rem; color: #888; margin-top: 2px;">Uploaded: {{ doc.createdOn | date:'dd MMM yyyy' }}</div>
                               </div>
                            </div>
                            <a [href]="doc.documentUrl" target="_blank" class="view-btn" style="padding: 8px 12px; background: rgba(0, 119, 182, 0.08); color: #0077B6; border-radius: 8px; font-size: 0.8rem; font-weight: 700; text-decoration: none; display: flex; align-items: center; gap: 5px;">
                               <i class="fas fa-eye"></i> View
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div *ngIf="documentList().length === 0" class="no-records-card">
                    <i class="fas fa-file-alt"></i>
                    <p>No documents found.</p>
                  </div>
                </div>





                <!-- Add Document Modal -->
                <div class="modal-overlay" *ngIf="isAddingDocument()">
                  <div class="modal-content" [class.scrollable-modal]="dynamicDocuments().length > 3">
                    <div class="modal-header">
                      <h3>Add Document</h3>
                      <button class="close-btn" (click)="toggleAddDocument()">&times;</button>
                    </div>
                    <div class="modal-body">
                      <form [formGroup]="documentForm" class="modern-form">
                        <div class="form-group">
                          <label>Certificate Type <span class="required">*</span></label>
                          <select formControlName="certificateId" class="form-control">
                            <option value="">Select Certificate</option>
                            <option *ngFor="let cert of certificatesData()" [value]="cert.id">{{ cert.name }}</option>
                          </select>
                        </div>

                        <!-- Dynamic Requirements List -->
                        <div class="dynamic-requirements" *ngIf="dynamicDocuments().length > 0" style="margin-top: 20px;">
                          <h4 style="font-size: 0.9rem; color: #666; margin-bottom: 12px; font-weight: 700; text-transform: uppercase;">Required Documents</h4>
                          
                          <div class="requirement-item" *ngFor="let doc of dynamicDocuments()" style="padding: 15px; background: rgba(0,0,0,0.02); border: 1px solid rgba(0,0,0,0.05); border-radius: 12px; margin-bottom: 12px;">
                            <div style="margin-bottom: 8px; font-weight: 600; color: #333;">{{ doc.docdetailes }}</div>
                            <input type="file" (change)="onDynamicFileSelected($event, doc.id)" style="width: 100%; font-size: 0.85rem;">
                            <div *ngIf="selectedDynamicFiles()[doc.id]" style="margin-top: 5px; color: #0077B6; font-size: 0.8rem; font-weight: 600;">
                               Selected: {{ selectedDynamicFiles()[doc.id].name }}
                            </div>
                          </div>
                        </div>

                        <!-- Default File Input (Only if no dynamic documents) -->
                        <div class="form-group" *ngIf="dynamicDocuments().length === 0" style="margin-top: 15px;">
                          <label>File <span class="required">*</span></label>
                          <input type="file" (change)="onDocumentFileSelected($event)" class="form-control">
                          <div class="file-preview" *ngIf="selectedDocFile">
                             Selected: {{ selectedDocFile.name }}
                          </div>
                        </div>
                        <!-- Success Message -->
                        <div *ngIf="isUploaded()" class="success-alert" style="margin-top: 20px; padding: 15px; background: rgba(46, 204, 113, 0.1); border: 1px solid rgba(46, 204, 113, 0.2); border-radius: 12px; color: #27ae60; text-align: center;">
                           <i class="fas fa-check-circle" style="font-size: 2rem; margin-bottom: 10px; display: block;"></i>
                           <strong style="display: block; margin-bottom: 5px;">Upload Complete!</strong>
                           <p style="margin: 0; font-size: 0.9rem;">Your documents have been successfully uploaded. Click Save to continue.</p>
                        </div>
                      </form>
                    </div>
                    <div class="modal-footer">
                      <button class="btn-secondary" (click)="toggleAddDocument()" *ngIf="!isUploaded()">Cancel</button>
                      <button class="btn-primary" [disabled]="documentForm.get('certificateId')?.invalid || isUploading()" (click)="saveDocument()" *ngIf="!isUploaded()">
                        {{ isUploading() ? 'Uploading...' : 'Upload Documents' }}
                      </button>
                      <button class="btn-primary" (click)="toggleAddDocument()" *ngIf="isUploaded()">Save</button>
                    </div>
                  </div>
                </div>

                <!-- Other Sub-Tabs Placeholders -->
             </div>
          </div>
        </div>


        <!-- Receipts Tab -->
        <div *ngIf="activeTab() === 'receipts'">
          <div *ngIf="paymentStatus()" class="payment-alert success" style="margin-bottom: 20px; padding: 15px; background: rgba(46, 204, 113, 0.1); border: 1px solid rgba(46, 204, 113, 0.2); border-radius: 12px; color: #27ae60; text-align: center;">
             <i class="fas fa-check-circle" style="font-size: 1.5rem; vertical-align: middle; margin-right: 10px;"></i>
             <strong style="vertical-align: middle;">{{ paymentStatus()?.message }}</strong>
          </div>

          <div *ngIf="receiptsList().length > 0" class="receipts-list">
            <div class="receipt-card" *ngFor="let receipt of receiptsList()">
              <div class="receipt-header">
                <div class="type-badge">
                  <div class="type-main">
                    <span class="type">{{ (receipt.ledgerDescription || receipt.feeItemname || receipt.type) | uppercase }}</span>
                    <span class="mode">({{ (receipt.ledgerDescription ? receipt.type : receipt.mode) || 'Online' }})</span>
                  </div>
                  <div class="sub-actions">
                    <button class="text-action-btn" (click)="generateReceipt(receipt.receiptNo || receipt.receiptNumber)">Receipt</button>
                    <button *ngIf="hasCertificate(receipt.ledgerDescription || receipt.feeItemname || receipt.type)" class="text-action-btn" (click)="printCertificate(receipt)">{{ receipt.displayName }}</button>
                  </div>
                </div>
                <div class="action-links">
                </div>
              </div>

              <div class="receipt-body">
                <div class="details-column">
                  <div class="detail-group">
                    <span class="label">RECEIPT NO</span>
                    <span class="value highlight-orange">{{ receipt.receiptNo || receipt.receiptNumber }}</span>
                  </div>
                  <div class="detail-group">
                    <span class="label">TRANSACTION NO</span>
                    <span class="value">{{ receipt.transactionNo || '-' }}</span>
                  </div>
                  <div class="detail-group">
                    <span class="label">CERTIFICATE NO</span>
                    <span class="value">{{ receipt.certificateNo || '-' }}</span>
                  </div>
                </div>

                <div class="details-column">
                  <div class="detail-group">
                    <span class="label">RECEIPT DATE</span>
                    <span class="value">{{ receipt.receiptDate | date:'dd MMM yyyy' }}</span>
                  </div>
                  <div class="detail-group">
                    <span class="label">TRANSACTION DATE</span>
                    <span class="value">{{ (receipt.transactionDate || receipt.receiptDate) | date:'dd MMM yyyy' }}</span>
                  </div>
                  <div class="detail-group">
                    <span class="label">CERTIFICATE ISSUED</span>
                    <span class="value">{{ receipt.certificateIssued || '-' }}</span>
                  </div>
                </div>

                <div class="details-column amount-col">
                  <div class="detail-group amount-group">
                    <span class="label">AMOUNT</span>
                    <span class="value amount">₹{{ receipt.amount | number:'1.2-2' }}</span>
                  </div>
                  <div class="detail-group">
                    <span class="label">BANK</span>
                    <span class="value uppercase">{{ receipt.bank || '-' }}</span>
                  </div>
                  <div class="detail-group">
                    <span class="label">REGISTRATION DATE</span>
                    <span class="value">{{ receipt.councilRegistrationDate || '-' }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div *ngIf="receiptsList().length === 0" class="placeholder-content">
            <div class="card">
              <div class="icon-large">🧾</div>
              <h2>No Receipts Found</h2>
              <p>You haven't made any payments yet. Your transaction receipts will appear here.</p>
            </div>
          </div>
        </div>
        <!-- Apply Services Tab -->
        <div *ngIf="activeTab() === 'apply-services'">
          
          <!-- Horizontal Stepper (Only visible when a service is selected) -->
          <div class="wizard-stepper" *ngIf="activeWizardService()">
            <div class="stepper-item" [class.active]="currentWizardStep() === 1" [class.completed]="currentWizardStep() > 1 || getApplicationForLedger(getLedgerId(activeWizardService()))">
              <div class="step-counter">{{ (currentWizardStep() > 1 || getApplicationForLedger(getLedgerId(activeWizardService()))) ? '✓' : '1' }}</div>
              <div class="step-name">Service</div>
            </div>
            <div class="stepper-line" [class.completed]="currentWizardStep() > 1"></div>
            
            <div class="stepper-item" [class.active]="currentWizardStep() === 2" [class.completed]="currentWizardStep() > 2" *ngIf="!isDirectPayment()">
              <div class="step-counter">{{ currentWizardStep() > 2 ? '✓' : '2' }}</div>
              <div class="step-name">Upload Docs</div>
            </div>
            <div class="stepper-line" [class.completed]="currentWizardStep() > 2" *ngIf="!isDirectPayment()"></div>
            
            <div class="stepper-item" [class.active]="currentWizardStep() === 3" [class.completed]="currentWizardStep() > 3 || getApplicationForLedger(getLedgerId(activeWizardService()))?.documentStatus === 'A'" *ngIf="!isDirectPayment()">
              <div class="step-counter">{{ (currentWizardStep() > 3 || getApplicationForLedger(getLedgerId(activeWizardService()))?.documentStatus === 'A') ? '✓' : '3' }}</div>
              <div class="step-name">Verification</div>
            </div>
            <div class="stepper-line" [class.completed]="currentWizardStep() > 3" *ngIf="!isDirectPayment()"></div>
            
            <div class="stepper-item" [class.active]="currentWizardStep() === 4" [class.completed]="currentWizardStep() > 4 || getApplicationForLedger(getLedgerId(activeWizardService()))?.paymentStatus === 'A'">
              <div class="step-counter">{{ (currentWizardStep() > 4 || getApplicationForLedger(getLedgerId(activeWizardService()))?.paymentStatus === 'A') ? '✓' : '4' }}</div>
              <div class="step-name">Payment</div>
            </div>
            <div class="stepper-line" [class.completed]="currentWizardStep() > 4"></div>
            
            <div class="stepper-item" [class.active]="currentWizardStep() === 5" [class.completed]="getApplicationForLedger(getLedgerId(activeWizardService()))?.applicationStatus === 'A' || getApplicationForLedger(getLedgerId(activeWizardService()))?.applicationStatus === 'C'">
              <div class="step-counter">{{ (getApplicationForLedger(getLedgerId(activeWizardService()))?.applicationStatus === 'A' || getApplicationForLedger(getLedgerId(activeWizardService()))?.applicationStatus === 'C') ? '✓' : '5' }}</div>
              <div class="step-name">Certificate</div>
            </div>
          </div>

          <!-- Service Selection Page (Step 1 or Default) -->
          <div *ngIf="!activeWizardService()">
            <div class="grid-header">
               <h2>Choose a Service</h2>
               <p>Select a service below to begin your application process</p>
            </div>
            <div class="services-grid">
              <div class="service-card" *ngFor="let service of serviceLedgers()">
                <div class="service-info">
                  <div class="service-meta">
                    <h3>{{ service.ledgerName }}</h3>
                    <div class="service-fee" *ngIf="service.feeAmount || findFeeForLedger(service.ledgerID || service.feeItemId) as fee" style="font-weight: 700; color: #0077B6; margin-top: 5px;">
                      Fee: ₹{{ fee }}
                    </div>
                  </div>
                  <p class="service-desc">
                    {{ (service.ledgerName || '').toLowerCase().startsWith('for') ? 'Application' : 'Application for' }} {{ service.ledgerName }}. Follow the 5-step process to complete.
                  </p>
                </div>
                
                <div class="card-footer">
                  <div class="status-badge-inline" 
                    *ngIf="getServiceProgressStatus(service) && getServiceProgressStatus(service) !== 'Not Applied' && getServiceProgressStatus(service) !== 'Completed'" 
                    [class]="getServiceProgressStatus(service).toLowerCase().replace(' ', '-').replace('✓', '').trim()">
                    {{ getServiceProgressStatus(service) }}
                  </div>
                  <button class="apply-btn-wizard" 
                    (click)="onServiceActionClick(service)">
                    {{ getServiceProgressStatus(service) === 'Not Applied' ? 'Apply' : 
                       (getServiceProgressStatus(service) === 'Completed' ? 'Apply' : 'View Progress') }}
                  </button>
                </div>
              </div>
            </div>
            
            <div *ngIf="serviceLedgers().length === 0 && !isLoading()" class="no-records-card">
              <i class="fas fa-concierge-bell"></i>
              <p>No services available at the moment.</p>
            </div>
          </div>

          <!-- Wizard Implementation for Selected Service -->
          <div *ngIf="activeWizardService()" class="wizard-container">
            <div class="wizard-header">
              <button class="back-link" (click)="resetWizard()"><i class="fas fa-arrow-left"></i> Back to Services</button>
              <div class="title-row">
                <h2>{{ activeWizardService()?.ledgerName }}</h2>
              </div>
            </div>

            <!-- Wizard Step Views -->
            <div [ngSwitch]="currentWizardStep()">
              
              <!-- Step 1: Apply (Initial Action) -->
              <div *ngSwitchCase="1" class="step-view text-center">
                <div class="step-card">
                   <div class="icon-circle">✅</div>
                   <h3>Ready to Apply?</h3>
                   <p>You are about to start the application for {{ activeWizardService()?.ledgerName }}. This will guide you through document upload, verification, and payment.</p>
                   <button class="btn-primary-wizard" (click)="applyForService(activeWizardService())" [disabled]="isApplying()">
                     {{ isApplying() ? 'Processing...' : 'Apply Now' }}
                   </button>
                </div>
              </div>

              <!-- Step 2: Upload Documents -->
              <div *ngSwitchCase="2" class="step-view">
                <div class="step-card">
                  <div class="card-header-wizard">
                    <h3>Review & Upload Documents</h3>
                    <p>Please ensure all required documents are provided. You can replace files until they are verified by the administration.</p>
                  </div>

                  <!-- GOS Additional Details -->
                  <div class="gos-details-form" *ngIf="isGOSSelected()">
                    <div class="form-group">
                      <label>Reason for requiring Certificate <span class="required">*</span></label>
                      <input type="text" class="form-control" [value]="gosReason()" (input)="gosReason.set($any($event.target).value)" placeholder="Enter reason for Good Standing Certificate">
                    </div>
                    <div class="form-group">
                      <label>Address to which certificate to be sent <span class="required">*</span></label>
                      <textarea class="form-control" [value]="gosAddress()" (input)="gosAddress.set($any($event.target).value)" placeholder="Enter complete mailing address"></textarea>
                    </div>

                    <div class="gos-form-actions">
                      <button class="btn-save-gos" (click)="saveGOSAdditionalDetails()" [disabled]="isSavingGOSDetails() || isGOSDetailsSaved()">
                        {{ isSavingGOSDetails() ? 'Saving...' : (isGOSDetailsSaved() ? 'Details Saved ✓' : 'Save Details') }}
                      </button>
                    </div>
                  </div>

                  <!-- Additional Qualification Degree Selection -->
                  <div class="gos-details-form" *ngIf="isAdditionalQualSelected()">
                    <div class="form-group">
                      <label>Select Additional Degree <span class="required">*</span></label>
                      <select class="form-control" [value]="selectedAdditionalDegree()" (change)="selectedAdditionalDegree.set($any($event.target).value)">
                        <option value="">-- Select Degree --</option>
                        <option *ngFor="let course of courseDropdown()" [value]="course.value">{{ course.label }}</option>
                      </select>
                    </div>

                    <div class="form-group">
                      <label>University Name <span class="required">*</span></label>
                      <select class="form-control" [value]="selectedUniversity()" (change)="selectedUniversity.set($any($event.target).value)">
                        <option value="">-- Select University --</option>
                        <option *ngFor="let uni of universityDropdown()" [value]="uni.universityId">{{ uni.universityName }}</option>
                      </select>
                    </div>

                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                      <div class="form-group">
                        <label>Month of Passing <span class="required">*</span></label>
                        <select class="form-control" [value]="selectedMonth()" (change)="selectedMonth.set($any($event.target).value)">
                          <option value="">-- Month --</option>
                          <option *ngFor="let m of months" [value]="m.value">{{ m.name }}</option>
                        </select>
                      </div>

                      <div class="form-group">
                        <label>Year of Passing <span class="required">*</span></label>
                        <select class="form-control" [value]="selectedYear()" (change)="selectedYear.set($any($event.target).value)">
                          <option value="">-- Year --</option>
                          <option *ngFor="let y of years" [value]="y">{{ y }}</option>
                        </select>
                      </div>
                    </div>

                    <div class="gos-form-actions">
                      <button class="btn-save-gos" (click)="saveAdditionalDegreeDetails()" [disabled]="isSavingAdditionalDegree() || isAdditionalDegreeSaved() || !selectedAdditionalDegree() || !selectedUniversity() || !selectedMonth() || !selectedYear()">
                        {{ isSavingAdditionalDegree() ? 'Saving...' : (isAdditionalDegreeSaved() ? 'Degree Saved ✓' : 'Save Degree') }}
                      </button>
                    </div>

                    <!-- View Saved Degree Info -->
                    <div class="saved-info-display" *ngIf="isAdditionalDegreeSaved() && savedAdditionalDegree()" style="margin-top: 15px; padding: 12px; background: #e8f5e9; border: 1px solid #c8e6c9; border-radius: 8px;">
                      <div style="font-weight: 700; color: #2e7d32; font-size: 0.85rem; margin-bottom: 5px;">SAVED QUALIFICATION</div>
                      <div style="font-size: 1rem; font-weight: 600; color: #333;">{{ savedAdditionalDegree().courseName }}</div>
                      <div style="font-size: 0.85rem; color: #666; margin-top: 4px;">
                        University: {{ savedAdditionalDegree().universityName || savedAdditionalDegree().universityId }}<br>
                        Passed: {{ getMonthName(savedAdditionalDegree().monthOfPassing) }} {{ savedAdditionalDegree().yearOfPassing }}
                      </div>
                    </div>
                  </div>
                  
                  <div class="doc-rows-list">
                    <div class="doc-row" *ngFor="let req of requiredDocumentsForCurrentService()" [class.already-uploaded]="findUploadedDocForRequirement(req)">
                      <div class="doc-meta">
                        <span class="doc-title">{{ req.label }}</span>
                        <div class="doc-description" *ngIf="req.description">{{ req.description }}</div>
                        <div class="doc-status-badge" *ngIf="findUploadedDocForRequirement(req) as uploaded" style="font-size: 0.7rem; margin-top: 4px;">
                            <div style="color: #28a745; font-weight: 700; margin-bottom: 2px;">✓ Submitted</div>
                            <div style="color: #666; font-family: monospace; font-size: 0.75rem; background: #f5f5f5; padding: 4px 8px; border-radius: 4px; display: inline-block; max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" [title]="getFileNameFromUrl(uploaded.documentUrl)">
                                {{ getFileNameFromUrl(uploaded.documentUrl) }}
                            </div>
                        </div>
                      </div>
                      
                      <div class="doc-actions">
                        <div class="file-status" *ngIf="selectedAppServiceFiles()[req.id]">
                           <span class="selected-badge">✓ New File Selected</span>
                           <span class="file-name">{{ selectedAppServiceFiles()[req.id].name }}</span>
                        </div>
                        
                        <input type="file" (change)="onAppServiceFileSelected($event, req.id)" [id]="'file-' + req.id" class="hidden-input" [disabled]="isDocumentLocked()">
                        <label [for]="'file-' + req.id" class="upload-btn-wizard" [class.disabled]="isDocumentLocked()">
                          {{ findUploadedDocForRequirement(req) || selectedAppServiceFiles()[req.id] ? 'Replace' : 'Upload' }}
                        </label>
                        <a *ngIf="findUploadedDocForRequirement(req) as uploaded" [href]="uploaded.documentUrl" target="_blank" class="view-doc-link" 
                           style="display: block; margin-top: 10px; font-size: 0.8rem; color: #1e88e5; text-decoration: none; font-weight: 600; text-align: center;">
                           <i class="fas fa-eye"></i> View Uploaded
                        </a>
                      </div>
                    </div>
                  </div>

                  <div class="form-actions-wizard" *ngIf="requiredDocumentsForCurrentService().length > 0">
                    <!-- Submit button for new uploads -->
                    <button class="btn-submit-wizard" (click)="hasNewFilesToUpload() ? saveAppServiceDocuments() : goToNextStep()" 
                      [disabled]="isSavingAppDocs() || 
                                 (!hasAllRequiredInputs() && !canProceedVerification()) || 
                                 (!hasNewFilesToUpload() && !canProceedVerification()) ||
                                 isDocumentLocked()">
                       {{ isSavingAppDocs() ? 'Uploading...' : 'Submit Documents' }}
                    </button>
                    
                    <p style="font-size: 0.75rem; color: #d32f2f; margin-top: 10px;" *ngIf="isDocumentLocked()">
                      * Document submission is locked because the application has been verified.
                    </p>
                  </div>

                  <div *ngIf="requiredDocumentsForCurrentService().length === 0" class="no-docs-needed">
                     <p>No documents are required for this service. You can proceed directly.</p>
                     <button class="btn-primary-wizard" (click)="goToNextStep()">Continue to Verification</button>
                  </div>
                </div>
              </div>

              <!-- Step 3: Verification -->
              <div *ngSwitchCase="3" class="step-view text-center">
                <ng-container *ngIf="findAppForWizard() as app; else loadingApp">
                  <!-- Shown when approved -->
                  <div class="status-card success" *ngIf="isVerified(app)">
                     <div class="status-icon success-icon">✅</div>
                     <h3 style="color: #28a745;">Documents Verified Successfully</h3>
                     <p>Your submitted documents for your <strong>{{ activeWizardService()?.ledgerName }}</strong> application (ID: <strong>{{ app.applicationId || app.applicationID || app.id }}</strong>) have been successfully verified by our GMC administrative team. All required information and supporting documents have been reviewed and approved.</p>
                     <p>You may now proceed to the next step of the application process.</p>
                     
                     <div class="approval-info-wizard" style="margin: 15px 0; font-size: 0.9rem; color: #1b5e20;">
                        <div *ngIf="app.approvedBy || app.ApprovedBy"><strong>Approved By:</strong> {{ app.approvedBy || app.ApprovedBy }}</div>
                        <div *ngIf="app.approvedDate || app.ApprovedDate"><strong>Approve Date:</strong> {{ (app.approvedDate || app.ApprovedDate) | date:'dd MMM yyyy h:mm a' }}</div>
                     </div>

                     <div class="timeline-status" style="background: #e8f5e9; color: #28a745; border: 1px solid #c8e6c9; font-weight: 700;">Verified ✓</div>

                     <div style="margin-top: 30px;">
                        <button class="btn-primary-wizard" (click)="goToNextStep()" style="padding: 12px 40px; font-size: 1.1rem;">
                           Proceed to Payment <i class="fas fa-arrow-right" style="margin-left: 8px;"></i>
                        </button>
                     </div>
                  </div>
                  
                  <!-- Shown when pending -->
                  <div class="status-card pending" *ngIf="isPending(app)">
                     <div class="status-icon">🟡</div>
                     <h3>Documents Under Review</h3>
                     <p>Your submitted documents are currently being reviewed by our administrative team for your <strong>{{ activeWizardService()?.ledgerName }}</strong> application (ID: <strong>{{ app.applicationId || app.applicationID || app.id }}</strong>). This process is required to verify that all submitted information is correct.</p>
                     <div class="timeline-status" style="font-weight: 700;">Verification in Progress</div>
                  </div>
                </ng-container>

                <ng-template #loadingApp>
                   <div class="status-card pending">
                     <div class="status-icon">🟡</div>
                     <h3>Documents Under Review</h3>
                     <p>Your submitted documents are currently being reviewed by our administrative team for your <strong>{{ activeWizardService()?.ledgerName }}</strong> application. This process is required to verify that all submitted information is correct.</p>
                     <div class="timeline-status" style="font-weight: 700;">Updating Status...</div>
                   </div>
                </ng-template>
              </div>

              <!-- Step 4: Payment -->
              <div *ngSwitchCase="4" class="step-view text-center">
                <ng-container *ngIf="findAppForWizard() as app">
                  <!-- Case 1: Payment Verified Successfully -->
                  <div class="status-card success" *ngIf="isPaid(app)">
                     <div class="status-icon success-icon">✅</div>
                     <h3 style="color: #28a745;">Payment Verified Successfully</h3>
                     <p>Your payment for the <strong>{{ activeWizardService()?.ledgerName }}</strong> application (ID: <strong>{{ app.applicationId || app.applicationID || app.id }}</strong>) has been successfully verified.</p>
                     <p>Your records have been updated, and you may now proceed to view your certificate and official receipt.</p>
                     
                     <div class="timeline-status" style="background: #e8f5e9; color: #28a745; border: 1px solid #c8e6c9; font-weight: 700; margin: 15px auto; max-width: 200px;">Paid ✓</div>

                     <div style="margin-top: 30px;">
                        <button class="btn-primary-wizard" (click)="goToNextStep()" style="padding: 12px 40px; font-size: 1.1rem;">
                           View Certificate <i class="fas fa-arrow-right" style="margin-left: 8px;"></i>
                        </button>
                     </div>
                  </div>

                  <!-- Case 2: Payment Pending Form -->
                  <div class="step-card" *ngIf="!isPaid(app)">
                     <div class="card-header-wizard">
                         <h3 style="color: #0077B6;">Payment Information</h3>
                         <p>Your documents have been verified. Please proceed with payment using the details below.</p>
                     </div>

                     <div class="payment-form" style="margin: 20px auto; max-width: 450px;">
                        <div class="form-group">
                           <label for="pay_for_wiz">Payment For</label>
                           <input type="text" id="pay_for_wiz" class="form-control" 
                             [value]="activeWizardService()?.ledgerName" 
                             readonly 
                             style="background: rgba(0, 119, 182, 0.05); font-weight: 600; color: #333; cursor: default;">
                        </div>
                        
                        <div class="form-group">
                           <label for="pay_amt_wiz">Amount (INR)</label>
                           <input type="number" id="pay_amt_wiz" class="form-control"
                             [value]="paymentAmount()" 
                             (input)="onAmountInput($event)"
                             [readonly]="isAmountPredefined() || (isRenewalSelected() && lateFeeDetails())"
                             style="font-size: 1.2rem; font-weight: 700; border: 2px solid #0077B6;">
                        </div>

                        <!-- Late Fee Breakdown for Renewal -->
                        <div class="late-fee-breakdown" *ngIf="isRenewalSelected() && lateFeeDetails()" 
                             style="margin: 15px 0; padding: 15px; background: #fffcf0; border: 1px solid #ffeeba; border-radius: 12px; animation: fadeIn 0.3s ease-out;">
                          <h4 style="margin: 0 0 10px; color: #856404; font-size: 0.95rem; font-weight: 700; border-bottom: 1px solid rgba(133, 100, 4, 0.1); padding-bottom: 5px;">
                            <i class="fas fa-info-circle"></i> Renewal Fee Calculation
                          </h4>
                          <div class="fee-row" style="display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 0.9rem;">
                            <span style="color: #666;">Renewal Fee:</span>
                            <span style="font-weight: 600;">₹{{ lateFeeDetails().renewalFee }}</span>
                          </div>
                          <div class="fee-total" style="display: flex; justify-content: space-between; padding-top: 8px; border-top: 2px dashed #ffeeba; font-weight: 800; color: #0077B6; font-size: 1.05rem;">
                            <span>Total Payable:</span>
                            <span>₹{{ lateFeeDetails().totalAmount }}</span>
                          </div>
                        </div>

                        <!-- NOC Council Selection -->
                        <div class="form-group" *ngIf="isNocSelected()" style="margin: 20px 0;">
                          <label style="display: block; margin-bottom: 8px; font-weight: 700; color: #333;">Select Recipient Council <span style="color: #e63946;">*</span></label>
                          <select class="form-control" 
                                  style="height: 45px; border-radius: 8px; font-weight: 600;"
                                  [value]="selectedNocCouncilId() || ''" 
                                  (change)="selectedNocCouncilId.set($any($event.target).value)">
                            <option value="">-- Select Recipient Council --</option>
                            <option *ngFor="let council of councilsList()" [value]="council.councilId || council.id || council.CouncilId">
                              {{ council.councilName || council.name || council.CouncilName }}
                            </option>
                          </select>
                          
                          <div *ngIf="councilsList().length === 0" style="font-size: 0.8rem; color: #666; margin-top: 5px;">
                            <i class="fas fa-spinner fa-spin"></i> Loading councils...
                          </div>
                          
                          <!-- Dynamic Address Display -->
                          <div class="form-group" *ngIf="selectedNocCouncilId() && selectedNocCouncilId() !== 'null'" style="margin-top: 15px;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #666; font-size: 0.85rem;">
                              Council Delivery Address
                            </label>
                            <textarea class="form-control" 
                                      style="background: #f0f7ff; color: #333; font-weight: 600; border: 1px solid #dee2e6; border-radius: 8px; height: 80px; resize: none; padding: 12px; font-size: 0.9rem; line-height: 1.5;"
                                      [value]="selectedCouncilAddress()" 
                                      readonly></textarea>
                          </div>

                          <div *ngIf="(!selectedNocCouncilId() || selectedNocCouncilId() === 'null') && councilsList().length > 0" 
                             style="margin-top: 10px; font-size: 0.8rem; color: #e63946; font-weight: 600;">
                            <i class="fas fa-info-circle"></i> Please select a council to enable "Proceed to Pay".
                          </div>
                        </div>

                        <div class="form-actions" style="margin-top: 25px;">
                          <button class="pay-btn" 
                            [disabled]="isProcessingPayment() || !canProceedPayment() || paymentAmount() <= 0 || (isNocSelected() && (!selectedNocCouncilId() || selectedNocCouncilId() === 'null'))"
                            (click)="initiateRazorpayPayment()">
                            <span *ngIf="!isProcessingPayment()">Proceed to Pay</span>
                            <span *ngIf="isProcessingPayment()">Processing...</span>
                          </button>
                        </div>
                        
                        <div *ngIf="paymentStatus()" class="payment-alert" [class.success]="paymentStatus()?.success" [class.error]="!paymentStatus()?.success" style="margin-top: 20px;">
                           {{ paymentStatus()?.message }}
                        </div>
                     </div>
                  </div>
                </ng-container>
              </div>

              <div *ngSwitchCase="5" class="step-view">
                 <div class="status-card success text-center" style="margin-bottom: 30px;">
                    <div class="status-icon success-icon">✅</div>
                    <h3 style="color: #28a745;">{{ isPaid(findAppForWizard()) ? 'Payment Verified Successfully' : 'Application Approved Successfully' }}</h3>
                    <p *ngIf="hasCertificate(activeWizardService()?.ledgerName)">Your application for <strong>{{ activeWizardService()?.ledgerName }}</strong> has been successfully processed and approved.</p>
                    <p *ngIf="!hasCertificate(activeWizardService()?.ledgerName)">Your application has been approved and your name has been successfully updated in our records.</p>
                    <p style="color: #666; font-size: 0.95rem; margin-top: 10px;">
                      You can now download your <strong>official receipt</strong><span *ngIf="hasCertificate(activeWizardService()?.ledgerName)"> and <strong>certificate</strong></span> directly from this page below. 
                      <span *ngIf="!activeWizardReceipt()" style="display: block; margin-top: 5px; color: #0077B6; font-weight: 600;">
                        <i class="fas fa-check-circle"></i> Verification complete! Your documents are being prepared.
                      </span>
                    </p>
                 </div>

                 <!-- Receipt UI for this application (Always visible, populates data as it arrives) -->
                 <div class="wizard-receipt-section" *ngIf="{ receipt: activeWizardReceipt() } as data">
                    <h4 style="margin: 20px 0 15px; color: #333; font-weight: 700;">{{ hasCertificate(activeWizardService()?.ledgerName) ? 'Certificate & ' : '' }}Receipt Information</h4>
                    <div class="receipt-card" [style.opacity]="data.receipt ? 1 : 0.85">
                      <div class="receipt-header">
                        <div class="type-badge">
                           <div class="type-main">
                             <span class="type">{{ (activeWizardService()?.ledgerName || data.receipt?.ledgerDescription || data.receipt?.feeItemname || data.receipt?.type) | uppercase }}</span>
                             <span class="mode">({{ (data.receipt?.ledgerDescription ? data.receipt?.type : data.receipt?.mode) || 'Online' }})</span>
                           </div>
                            <div class="sub-actions">
                              <button class="text-action-btn" 
                                [disabled]="!data.receipt" 
                                (click)="generateReceipt(data.receipt?.receiptNo || data.receipt?.receiptNumber)">
                                Receipt
                              </button>
                              <button *ngIf="hasCertificate(activeWizardService()?.ledgerName)" class="text-action-btn" 
                                [disabled]="!data.receipt && !canViewCertificate()" 
                                (click)="printCertificate(data.receipt || findAppForWizard())">
                                {{ data.receipt?.displayName || activeWizardService()?.ledgerName + ' Certificate' }}
                              </button>
                            </div>
                        </div>
                      </div>

                      <div class="receipt-body">
                        <div class="details-column">
                          <div class="detail-group">
                            <span class="label">RECEIPT NO</span>
                            <span class="value highlight-orange">{{ data.receipt?.receiptNo || data.receipt?.receiptNumber || '-' }}</span>
                          </div>
                          <div class="detail-group">
                            <span class="label">TRANSACTION NO</span>
                            <span class="value">{{ data.receipt?.transactionNo || '-' }}</span>
                          </div>
                          <div class="detail-group">
                            <span class="label">CERTIFICATE NO</span>
                            <span class="value">{{ data.receipt?.certificateNo || '-' }}</span>
                          </div>
                        </div>

                        <div class="details-column">
                          <div class="detail-group">
                            <span class="label">RECEIPT DATE</span>
                            <span class="value">{{ (data.receipt?.receiptDate || today) | date:'dd MMM yyyy' }}</span>
                          </div>
                          <div class="detail-group">
                            <span class="label">TRANSACTION DATE</span>
                            <span class="value">{{ (data.receipt?.transactionDate || data.receipt?.receiptDate || today) | date:'dd MMM yyyy' }}</span>
                          </div>
                          <div class="detail-group">
                            <span class="label">CERTIFICATE ISSUED</span>
                            <span class="value">{{ data.receipt?.certificateIssued || '-' }}</span>
                          </div>
                        </div>

                        <div class="details-column amount-col">
                          <div class="detail-group amount-group">
                            <span class="label">AMOUNT</span>
                            <span class="value amount">₹{{ data.receipt?.amount | number:'1.2-2' }}</span>
                          </div>
                          <div class="detail-group">
                            <span class="label">BANK</span>
                            <span class="value uppercase">{{ data.receipt?.bank || '-' }}</span>
                          </div>
                          <div class="detail-group">
                            <span class="label">REGISTRATION DATE</span>
                            <span class="value">{{ data.receipt?.councilRegistrationDate || '-' }}</span>
                          </div>
                        </div>
                      </div>
                  </div>
                </div>

              </div>

            </div>

            <!-- Wizard Footer Navigation -->
            <div class="wizard-footer-actions">
              <button class="btn-back-wizard" (click)="goToPreviousStep()" *ngIf="currentWizardStep() > 1">
                <i class="fas fa-arrow-left"></i> Back
              </button>
              <div class="spacer"></div>
              <button class="btn-next-wizard" (click)="goToNextStep()" *ngIf="currentWizardStep() < 5" [disabled]="!canGoToNextStep()">
                <span *ngIf="currentWizardStep() === 1">Continue to Upload</span>
                <span *ngIf="currentWizardStep() === 2">Proceed to Verification</span>
                <span *ngIf="currentWizardStep() === 3">Proceed to Payment</span>
                <span *ngIf="currentWizardStep() === 4">View Completion</span>
                <i class="fas fa-arrow-right" style="margin-left: 8px;"></i>
              </button>
            </div>
          </div>
        </div>

      </main>
    </div>
  `,
  styles: [`
    @import '../../../../../styles/variables';
    @import '../../../../../styles/mixins';
    
    .dashboard-container {
        max-width: 1200px;
        margin: 0 auto;
        padding: $spacing-md;
    }

    .gos-details-form {
      margin-bottom: 25px;
      padding-bottom: 20px;
      border-bottom: 1px dashed rgba(0,0,0,0.1);
      
      .form-group {
        margin-bottom: 15px;
        label {
          display: block;
          margin-bottom: 8px;
          font-weight: 600;
          font-size: 0.9rem;
          color: #333;
        }
        .form-control {
          width: 100%;
          padding: 12px;
          border: 1px solid #ddd;
          border-radius: 8px;
          font-size: 0.9rem;
          &:focus { border-color: #0077B6; outline: none; box-shadow: 0 0 0 3px rgba(0, 119, 182, 0.1); }
        }
        textarea.form-control {
          resize: vertical;
          min-height: 80px;
        }
      }

      .gos-form-actions {
        display: flex;
        justify-content: flex-end;
        margin-top: 10px;
      }

      .btn-save-gos {
        padding: 8px 24px;
        background: #0077B6;
        color: white;
        border: none;
        border-radius: 6px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s ease;
        &:disabled { background: #28a745; opacity: 0.8; cursor: default; }
        &:hover:not(:disabled) { background: darken(#0077B6, 10%); transform: translateY(-1px); }
      }
    }

    .selection-group {
      margin-top: 15px;
      cursor: pointer;
      
      label {
        display: flex;
        justify-content: space-between;
        align-items: center;
        width: 100%;
        
        .edit-link {
          font-size: 0.85em;
          color: #0077B6;
          text-decoration: underline;
          opacity: 0.8;
          &:hover { opacity: 1; }
        }
      }
    }

    .selection-card {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px;
      background: rgba(0, 119, 182, 0.05);
      border: 1px dashed #0077B6;
      border-radius: 8px;
      transition: all 0.2s ease;
      
      &:hover {
        background: rgba(0, 119, 182, 0.1);
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(0,0,0,0.05);
      }
      
      .selection-icon {
        font-size: 1.5em;
      }
      
      .selection-details {
        flex: 1;
        display: flex;
        flex-direction: column;
        
        .selection-name {
          font-weight: 600;
          color: #333;
        }
        
        .selection-address {
          font-size: 0.85em;
          color: #666;
          overflow: hidden;
          text-overflow: ellipsis;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
        }
      }
      
      .selection-edit {
        color: #0077B6;
        opacity: 0.6;
      }
    }

    .dashboard-header {
        background: white;
        border-radius: 16px;
        padding: $spacing-xs;
        margin-bottom: $spacing-lg;
        box-shadow: $shadow-sm;
        border: 1px solid rgba(0,0,0,0.05);

        .tab-nav {
            display: flex;
            gap: $spacing-xs;
            overflow-x: auto;
            scrollbar-width: none;
            &::-webkit-scrollbar { display: none; }

            .tab-btn {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: $spacing-sm $spacing-lg;
                border: none;
                background: transparent;
                color: $text-secondary;
                font-weight: 600;
                cursor: pointer;
                border-radius: 12px;
                transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                white-space: nowrap;

                .icon { font-size: 1.2rem; }

                &:hover {
                    background: rgba(0, 119, 182, 0.05);
                    color: $primary-color;
                }

                &.active {
                    background: linear-gradient(135deg, $primary-color, $primary-dark);
                    color: white;
                    box-shadow: 0 4px 15px rgba(0, 119, 182, 0.3);
                }
            }
        }
    }

    .welcome-banner {
        background: linear-gradient(135deg, $primary-color, $primary-dark);
        border-radius: 24px;
        padding: $spacing-xl;
        color: white;
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: $spacing-lg;
        box-shadow: $shadow-md;
        position: relative;
        overflow: hidden;
        
        .text {
            z-index: 1;
            h1 { color: white; margin-bottom: $spacing-xs; font-size: 2.5rem; }
            p { opacity: 0.9; margin-bottom: $spacing-md; font-size: 1.1rem; max-width: 600px; }
            
            .cta-btn {
                padding: $spacing-sm $spacing-lg;
                background: white;
                color: $primary-color;
                border: none;
                border-radius: 12px;
                font-weight: 600;
                cursor: pointer;
                transition: transform 0.2s;
                
                &:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
            }
        }
        
        .illustration {
            font-size: 8rem;
            animation: float 3s ease-in-out infinite;
            z-index: 1;
            display: flex;
            align-items: center;
            justify-content: center;

            .profile-img {
                width: 140px;
                height: 140px;
                border-radius: 50%;
                object-fit: cover;
                border: 6px solid rgba(255, 255, 255, 0.2);
                box-shadow: $shadow-lg;
            }
        }
        
        &::before {
            content: '';
            position: absolute;
            top: -50%;
            right: -10%;
            width: 400px;
            height: 400px;
            background: rgba(255,255,255,0.1);
            border-radius: 50%;
        }
    }
    
    @keyframes float {
        0% { transform: translateY(0px); }
        50% { transform: translateY(-10px); }
        100% { transform: translateY(0px); }
    }

    .profile-layout {
        display: grid;
        grid-template-columns: 250px 1fr;
        gap: $spacing-lg;
        align-items: start;

        @media (max-width: 992px) {
            grid-template-columns: 1fr;
        }

        .profile-nav {
            background: white;
            border-radius: 16px;
            padding: $spacing-sm;
            display: flex;
            flex-direction: column;
            gap: $spacing-xs;
            box-shadow: $shadow-sm;
            border: 1px solid rgba(0,0,0,0.05);

            .p-tab-btn {
                text-align: left;
                padding: $spacing-sm $spacing-md;
                border: none;
                background: transparent;
                color: $text-secondary;
                font-weight: 600;
                cursor: pointer;
                border-radius: 10px;
                transition: all 0.2s;
                font-size: 0.95rem;

                &:hover {
                    background: rgba(0, 119, 182, 0.05);
                    color: $primary-color;
                }

                &.active {
                    background: rgba(0, 119, 182, 0.1);
                    color: $primary-color;
                    box-shadow: inset 4px 0 0 $primary-color;
                }
            }
        }
    }

    .profile-card {
        @include card-base;
        padding: $spacing-xl;

        .card-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: $spacing-lg;
            border-bottom: 2px solid $bg-color;
            padding-bottom: $spacing-sm;

            h3 { color: $primary-color; margin: 0; font-size: 1.6rem; }

            .edit-btn {
                background: rgba(0, 119, 182, 0.1);
                color: $primary-color;
                border: none;
                padding: 6px 16px;
                border-radius: 8px;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.2s;
                &:hover { background: $primary-color; color: white; }
            }
        }

        .details-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
            gap: $spacing-lg;

            .detail-item {
                display: flex;
                flex-direction: column;
                gap: 6px;

                .label {
                    font-size: 0.8rem;
                    color: $text-secondary;
                    font-weight: 700;
                    text-transform: uppercase;
                    letter-spacing: 0.8px;
                }

                .value {
                    font-size: 1.1rem;
                    color: $text-color;
                    font-weight: 500;
                    
                    &.status-badge {
                        display: inline-block;
                        padding: 4px 12px;
                        border-radius: 20px;
                        background: rgba($error-color, 0.1);
                        color: $error-color;
                        font-size: 0.9rem;
                        font-weight: 600;
                        width: fit-content;
                        
                        &.active {
                            background: rgba($success-color, 0.1);
                            color: $success-color;
                        }
                    }
                }
            }
        }
    }

    .address-section {
        .section-title {
            color: $primary-color;
            font-size: 1.1rem;
            margin: $spacing-md 0 $spacing-sm 0;
            padding-bottom: 4px;
            border-bottom: 1px solid rgba(0, 119, 182, 0.1);
            font-weight: 600;
        }
    }

    .education-list {
        display: flex;
        flex-direction: column;
        gap: $spacing-lg;
        margin-top: $spacing-md;

        .education-record {
            padding: $spacing-md;
            border: 1px solid rgba(0, 119, 182, 0.1);
            border-radius: 12px;
            background: rgba(0, 119, 182, 0.02);

            .record-title {
                color: $primary-color;
                margin-bottom: $spacing-sm;
                font-weight: 600;
                font-size: 1.1rem;
                display: flex;
                align-items: center;
                gap: 8px;

                &::before {
                    content: '\\1f393';
                    font-size: 1.2rem;
                }
            }
        }
    }

    .no-data {
        text-align: center;
        padding: $spacing-xl;
        color: $text-secondary;
        font-style: italic;
    }

    .edit-form-container {
        animation: fadeIn 0.3s ease-out;
    }

    .edit-form-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
        gap: $spacing-lg;
        margin-bottom: $spacing-xl;

        .form-group {
            display: flex;
            flex-direction: column;
            gap: 6px;

            label {
                font-size: 0.85rem;
                font-weight: 600;
                color: $text-secondary;
            }

            .form-control {
                padding: 10px 14px;
                border: 1px solid #ddd;
                border-radius: 8px;
                font-size: 1rem;
                transition: all 0.2s;

                &:focus {
                    border-color: $primary-color;
                    box-shadow: 0 0 0 3px rgba(0, 119, 182, 0.1);
                    outline: none;
                }
            }
        }
    }

    .form-actions-row {
        display: flex;
        justify-content: flex-end;
        gap: $spacing-md;
        padding-top: $spacing-lg;
        border-top: 1px solid $border-color;

        button {
            padding: 10px 24px;
            border-radius: 8px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
        }

        .cancel-btn {
            background: #eee;
            color: $text-secondary;
            border: none;
            &:hover { background: #ddd; }
        }

        .save-btn {
            background: $primary-color;
            color: white;
            border: none;
            box-shadow: 0 4px 12px rgba(0, 119, 182, 0.2);
            
            &:hover:not(:disabled) {
                background: $primary-dark;
                transform: translateY(-1px);
            }

            &:disabled {
                opacity: 0.6;
                cursor: not-allowed;
            }
        }
    }

    @keyframes fadeIn {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
    }

    .address-edit-group {
        .section-header-flex {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: $spacing-sm;

            .section-title { margin: 0; }
        }

        .checkbox-label {
            display: flex;
            align-items: center;
            gap: 8px;
            font-weight: 600;
            color: $primary-color;
            cursor: pointer;
            font-size: 0.9rem;

            input { width: 18px; height: 18px; }
        }
    }

    .payment-form {
        max-width: 500px;
        margin: $spacing-md 0;
        display: flex;
        flex-direction: column;
        gap: $spacing-md;

        .form-group {
            display: flex;
            flex-direction: column;
            gap: $spacing-xs;

            label {
                font-weight: 600;
                color: $text-color;
                font-size: 0.95rem;
            }

            .form-control {
                padding: 12px;
                border: 1px solid $border-color;
                border-radius: 8px;
                font-size: 1rem;
                color: $text-color;
                background: $white;
                transition: border-color 0.2s;

                &:focus {
                    outline: none;
                    border-color: $primary-color;
                    box-shadow: 0 0 0 3px rgba(0, 119, 182, 0.1);
                }

                &:read-only {
                    background: rgba($bg-color, 0.5);
                    cursor: not-allowed;
                }
            }
        }

        .form-actions {
            margin-top: $spacing-sm;

            .pay-btn {
                width: 100%;
                padding: 14px;
                background: $primary-color;
                color: $white;
                border: none;
                border-radius: 8px;
                font-weight: 600;
                font-size: 1.1rem;
                cursor: pointer;
                transition: background 0.2s, transform 0.1s;

                &:hover:not(:disabled) {
                    background: $primary-dark;
                    transform: translateY(-2px);
                }

                &:active:not(:disabled) {
                    transform: translateY(0);
                }

                &:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }
            }
        }
    }

    .payment-alert {
        margin-top: $spacing-md;
        padding: $spacing-sm;
        border-radius: 8px;
        font-weight: 500;
        text-align: center;

        &.success {
            background: rgba($success-color, 0.1);
            color: darken($success-color, 10%);
            border: 1px solid rgba($success-color, 0.2);
        }

        &.error {
            background: rgba($error-color, 0.1);
            color: $error-color;
            border: 1px solid rgba($error-color, 0.2);
        }
    }

    .payment-history-divider {
        display: flex;
        align-items: center;
        margin: $spacing-lg 0;
        color: $text-secondary;
        font-size: 0.9rem;

        &::before, &::after {
            content: '';
            flex: 1;
            height: 1px;
            background: $border-color;
        }

        span {
            padding: 0 $spacing-md;
        }
    }

    .sub-placeholder {
        text-align: center;
        padding: $spacing-xl;
        
        .placeholder-icon { font-size: 3rem; margin-bottom: $spacing-md; opacity: 0.5; }
        h4 { color: $primary-color; margin-bottom: $spacing-xs; font-size: 1.4rem; }
        p { color: $text-secondary; }
    }

    .receipts-list {
        display: flex;
        flex-direction: column;
        gap: $spacing-lg;
        margin-top: $spacing-md;
    }

    .receipt-card {
        @include card-base;
        padding: 0;
        overflow: hidden;
        border: 1px solid rgba(0,0,0,0.05);

        .receipt-header {
            padding: $spacing-md $spacing-lg;
            background: rgba($bg-color, 0.3);
            border-bottom: 1px solid rgba(0,0,0,0.05);
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: $spacing-md;

            .type-badge {
                display: flex;
                flex-direction: column;
                gap: 4px;

                .type-main {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    
                    .type {
                        font-size: 1.1rem;
                        font-weight: 700;
                        color: #d35400;
                        text-transform: uppercase;
                    }
                    .mode {
                        color: $text-secondary;
                        font-size: 0.9rem;
                    }
                }

                .sub-actions {
                    display: flex;
                    gap: $spacing-md;
                    margin-top: 4px;

                    .text-action-btn {
                        background: none;
                        border: none;
                        padding: 0;
                        color: $primary-color;
                        font-weight: 600;
                        font-size: 0.85rem;
                        cursor: pointer;
                        text-decoration: underline;
                        
                        &:hover {
                            color: $primary-dark;
                        }
                    }
                }
            }

            .action-links {
                display: flex;
                gap: $spacing-md;
                flex-wrap: wrap;

                .action-link {
                    font-size: 0.85rem;
                    font-weight: 600;
                    color: $primary-color;
                    cursor: pointer;
                    transition: opacity 0.2s;
                    &:hover { text-decoration: underline; opacity: 0.8; }
                    &.highlight { color: #e67e22; }
                }
            }
        }

        .receipt-body {
            padding: $spacing-lg;
            display: grid;
            grid-template-columns: 1fr 1fr 1.2fr;
            gap: $spacing-xl;

            @media (max-width: 768px) {
                grid-template-columns: 1fr;
                gap: $spacing-md;
            }

            .details-column {
                display: flex;
                flex-direction: column;
                gap: $spacing-md;
            }

            .detail-group {
                display: flex;
                flex-direction: column;
                gap: 4px;

                .label {
                    font-size: 0.75rem;
                    color: $text-secondary;
                    font-weight: 700;
                    letter-spacing: 0.5px;
                }

                .value {
                    font-size: 1rem;
                    color: $text-color;
                    font-weight: 600;

                    &.highlight-orange { color: #e67e22; }
                    &.amount {
                        font-size: 1.8rem;
                        color: #e67e22;
                        font-weight: 700;
                    }
                    &.uppercase { text-transform: uppercase; }
                }

                &.amount-group {
                    gap: 0;
                }
            }

            .amount-col {
                text-align: right;
                @media (max-width: 768px) {
                    text-align: left;
                }
            }
        }
    }



    .placeholder-content {
        .card {
            @include card-base;
            padding: $spacing-xl;
            text-align: center;
            background: white;

            .icon-large { font-size: 5rem; margin-bottom: $spacing-md; }
            h2 { color: $primary-color; margin-bottom: $spacing-sm; }
            p { color: $text-secondary; font-size: 1.1rem; }
        }
    }

    .loading-state {
        text-align: center;
        padding: $spacing-xl;
        color: $text-secondary;
        font-weight: 500;
        font-size: 1.2rem;
    }

    .error-msg {
        background: rgba($error-color, 0.1);
        color: $error-color;
        padding: $spacing-lg;
        border-radius: 12px;
        text-align: center;
        margin-bottom: $spacing-lg;
        font-weight: 600;
    }
    
    .content-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
        gap: $spacing-lg;
        
        .nav-card {
            @include card-base;
            @include card-hover;
            padding: $spacing-xl;
            text-align: center;
            cursor: pointer;
            border: 1px solid rgba(0,0,0,0.02);
            
            .icon { font-size: 3.5rem; margin-bottom: $spacing-sm; }
            h3 { font-size: 1.3rem; margin-bottom: $spacing-xs; color: $primary-color; }
            p { color: $text-secondary; font-size: 0.95rem; line-height: 1.4; }
        }
    }
    .education-edit-container {
        @include card-base;
        padding: $spacing-xl;
        background: rgba(0, 119, 182, 0.02);
        border: 1px solid rgba(0, 119, 182, 0.1);
        margin-top: $spacing-md;
        border-radius: 16px;
    }

    .education-records-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
        gap: $spacing-lg;
        margin-top: $spacing-lg;

        @media (max-width: 768px) {
            grid-template-columns: 1fr;
        }
    }

    .education-card-item {
        @include card-base;
        background: white;
        border: 1px solid rgba(0,0,0,0.05);
        display: flex;
        flex-direction: column;
        transition: transform 0.2s, box-shadow 0.2s;
        border-radius: 16px;
        overflow: hidden;

        &:hover {
            transform: translateY(-4px);
            box-shadow: $shadow-md;
        }

        .edu-header {
            padding: $spacing-md $spacing-lg;
            border-bottom: 1px solid rgba(0,0,0,0.05);
            background: rgba(0, 119, 182, 0.02);
            display: flex;
            justify-content: space-between;
            align-items: flex-start;

            .edu-title {
                h4 {
                    color: $primary-color;
                    margin: 0;
                    font-size: 1.1rem;
                    line-height: 1.3;
                    font-weight: 700;
                }
                .edu-year {
                    font-size: 0.85rem;
                    color: $text-secondary;
                    font-weight: 600;
                }
            }

            .edu-actions {
                display: flex;
                gap: 8px;

                .icon-btn {
                    background: white;
                    border: 1px solid rgba(0,0,0,0.1);
                    cursor: pointer;
                    font-size: 1.1rem;
                    padding: 6px;
                    border-radius: 8px;
                    transition: all 0.2s;
                    display: flex;
                    align-items: center;
                    justify-content: center;

                    &:hover {
                        background: rgba(0, 119, 182, 0.05);
                        border-color: $primary-color;
                    }
                    &.delete:hover {
                        background: rgba($error-color, 0.1);
                        border-color: $error-color;
                    }
                }
            }
        }

        .edu-content {
            padding: $spacing-lg;
            display: flex;
            flex-direction: column;
            gap: $spacing-sm;

            .info-row {
                display: flex;
                gap: 12px;
                font-size: 0.95rem;

                .label {
                    color: $text-secondary;
                    font-weight: 700;
                    min-width: 100px;
                    font-size: 0.8rem;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }
                .value {
                    color: $text-color;
                    font-weight: 600;
                }
            }
        }
    }

    .no-data-state {
        text-align: center;
        padding: $spacing-xl * 3;
        background: rgba($bg-color, 0.5);
        border-radius: 24px;
        margin-top: $spacing-lg;
        border: 2px dashed rgba($border-color, 0.5);
        
        .icon { font-size: 5rem; margin-bottom: $spacing-md; opacity: 0.3; }
        p { color: $text-secondary; font-size: 1.2rem; font-weight: 600; }
    }

    .required { color: $error-color; margin-left: 2px; }

    // Beautified Education Section
    .education-form-card {
        background: #fff;
        border-radius: 24px;
        box-shadow: 0 10px 30px rgba(0,0,0,0.05);
        border: 1px solid rgba(0, 119, 182, 0.1);
        padding: $spacing-xl;
        margin-bottom: $spacing-xl;
        animation: slideInUp 0.4s ease-out;

        .form-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: $spacing-xl;
            padding-bottom: $spacing-md;
            border-bottom: 2px solid rgba($bg-color, 0.5);

            .header-content {
                display: flex;
                align-items: center;
                gap: 12px;
                i {
                    font-size: 1.5rem;
                    color: $primary-color;
                    background: rgba(0, 119, 182, 0.1);
                    padding: 10px;
                    border-radius: 12px;
                }
                h2 { margin: 0; font-size: 1.3rem; font-weight: 700; color: $text-color; }
            }

            .close-btn {
                background: rgba($error-color, 0.1);
                border: none;
                color: $error-color;
                width: 36px;
                height: 36px;
                border-radius: 50%;
                cursor: pointer;
                transition: all 0.2s;
                &:hover { background: $error-color; color: #fff; transform: rotate(90deg); }
            }
        }

        .modern-form {
            .form-grid {
                display: grid;
                grid-template-columns: repeat(2, 1fr);
                gap: $spacing-lg;

                .span-2 { grid-column: span 2; }

                .form-group {
                    label {
                        display: block;
                        margin-bottom: 8px;
                        font-weight: 600;
                        color: $text-secondary;
                        font-size: 0.85rem;
                        text-transform: uppercase;
                        letter-spacing: 0.5px;
                    }

                    input, select {
                        width: 100%;
                        padding: 12px 16px;
                        border: 2px solid rgba($border-color, 0.3);
                        border-radius: 12px;
                        font-size: 1rem;
                        transition: all 0.3s;
                        background: rgba($bg-color, 0.3);

                        &:focus {
                            border-color: $primary-color;
                            background: #fff;
                            box-shadow: 0 0 0 4px rgba(0, 119, 182, 0.1);
                            outline: none;
                        }
                    }

                    .select-wrapper {
                        position: relative;
                        &::after {
                            content: '\\f107';
                            font-family: 'Font Awesome 5 Free';
                            font-weight: 900;
                            position: absolute;
                            right: 16px;
                            top: 50%;
                            transform: translateY(-50%);
                            pointer-events: none;
                            color: $text-secondary;
                        }
                        select { appearance: none; }
                    }
                }

                .form-divider {
                    grid-column: span 2;
                    height: 1px;
                    background: rgba($border-color, 0.5);
                    margin: $spacing-sm 0;
                }
            }

            .form-actions {
                margin-top: $spacing-xl;
                display: flex;
                justify-content: flex-end;
                gap: $spacing-md;
                padding-top: $spacing-lg;
                border-top: 1px solid rgba($border-color, 0.5);

                button {
                    padding: 12px 30px;
                    border-radius: 12px;
                    font-weight: 700;
                    cursor: pointer;
                    transition: all 0.3s;
                    display: flex;
                    align-items: center;
                    gap: 8px;

                    &.btn-secondary {
                        background: #fff;
                        border: 2px solid rgba($border-color, 0.5);
                        color: $text-secondary;
                        &:hover { background: rgba($bg-color, 0.5); border-color: $text-secondary; }
                    }

                    &.btn-primary {
                        background: $primary-color;
                        border: none;
                        color: #fff;
                        box-shadow: 0 4px 15px rgba(0, 119, 182, 0.3);
                        &:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(0, 119, 182, 0.4); }
                        &:disabled { opacity: 0.5; transform: none; box-shadow: none; cursor: not-allowed; }
                    }
                }
            }
        }
    }

    .education-list-view {
        .list-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: $spacing-xl;

            h3 { margin: 0; font-size: 1.5rem; font-weight: 800; color: $text-color; letter-spacing: -0.5px; }

            .add-btn-premium {
                background: linear-gradient(135deg, $primary-color, $primary-dark);
                color: #fff;
                border: none;
                padding: 12px 24px;
                border-radius: 14px;
                font-weight: 700;
                display: flex;
                align-items: center;
                gap: 10px;
                cursor: pointer;
                transition: all 0.3s;
                box-shadow: 0 4px 15px rgba(0, 119, 182, 0.2);

                &:hover { transform: scale(1.05); box-shadow: 0 6px 20px rgba(0, 119, 182, 0.3); }
                i { font-size: 1.2rem; }
            }
        }

        .records-container {
            display: grid;
            gap: $spacing-lg;

            .no-records-card {
                text-align: center;
                padding: $spacing-xl * 3;
                background: rgba(#fff, 0.5);
                border: 2px dashed rgba($border-color, 0.5);
                border-radius: 24px;
                
                i { font-size: 4rem; color: $primary-color; opacity: 0.2; margin-bottom: $spacing-md; display: block; }
                p { color: $text-secondary; font-weight: 600; font-size: 1.1rem; }
            }

            .education-premium-card {
                background: #fff;
                border-radius: 20px;
                border: 1px solid rgba($border-color, 0.5);
                padding: $spacing-xl;
                transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
                position: relative;
                overflow: hidden;

                &::before {
                    content: '';
                    position: absolute;
                    top: 0;
                    left: 0;
                    width: 6px;
                    height: 100%;
                    background: $primary-color;
                    opacity: 0.8;
                }

                &:hover {
                    transform: translateY(-5px);
                    box-shadow: 0 15px 35px rgba(0,0,0,0.08);
                    border-color: rgba(0, 119, 182, 0.3);
                }

                .card-top {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    margin-bottom: $spacing-xl;

                    .record-icon {
                        background: rgba(0, 119, 182, 0.08);
                        color: $primary-color;
                        width: 50px;
                        height: 50px;
                        border-radius: 14px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        font-size: 1.4rem;
                    }

                    .record-main-info {
                        flex: 1;
                        h4 { margin: 0 0 4px; font-size: 1.15rem; font-weight: 700; color: $text-color; }
                        .passing-date {
                            font-size: 0.85rem;
                            color: $text-secondary;
                            display: flex;
                            align-items: center;
                            gap: 6px;
                            font-weight: 600;
                            i { color: $primary-color; }
                        }
                    }

                    .card-actions {
                        display: flex;
                        gap: 10px;

                        .action-btn {
                            width: 38px;
                            height: 38px;
                            border-radius: 10px;
                            border: none;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            cursor: pointer;
                            transition: all 0.2s;
                            font-size: 1rem;

                            &.edit { background: rgba(0, 119, 182, 0.1); color: $primary-color; &:hover { background: $primary-color; color: #fff; } }
                            &.delete { background: rgba($error-color, 0.1); color: $error-color; &:hover { background: $error-color; color: #fff; } }
                        }
                    }
                }

                .card-details {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: $spacing-lg;
                    padding-top: $spacing-md;
                    border-top: 1px solid rgba($border-color, 0.3);

                    .detail-item {
                        .label {
                            display: block;
                            font-size: 0.75rem;
                            color: $text-secondary;
                            text-transform: uppercase;
                            letter-spacing: 0.5px;
                            font-weight: 700;
                            margin-bottom: 4px;
                        }
                        .value {
                            color: $text-color;
                            font-weight: 600;
                            font-size: 0.95rem;
                        }
                    }
                }
            }
        }
    }

    @keyframes slideInUp {
        from { transform: translateY(20px); opacity: 0; }
        to { transform: translateY(0); opacity: 1; }
    }

    .required { color: $error-color; margin-left: 2px; }

    // Council Modal Styles
    .council-modal {
        max-width: 500px !important;
        
        .modal-body {
            p { margin-bottom: $spacing-md; color: $text-secondary; font-size: 0.95rem; line-height: 1.5; }
        }
        
        .form-group {
            margin-bottom: $spacing-sm;
            label { display: block; margin-bottom: 8px; font-weight: 600; font-size: 0.85rem; }
            .form-control {
                width: 100%;
                padding: 12px;
                border: 2px solid rgba($border-color, 0.5);
                border-radius: 10px;
                &:focus { border-color: $primary-color; outline: none; }
            }
        }
    }

    .modal-overlay {
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0,0,0,0.5); backdrop-filter: blur(4px);
        display: flex; align-items: center; justify-content: center; z-index: 1000;
        animation: fadeIn 0.2s ease-out;
    }

    .modal-content {
        background: white; border-radius: 20px; width: 90%; max-width: 600px;
        box-shadow: 0 20px 50px rgba(0,0,0,0.2); animation: slideInUp 0.3s ease-out;
        
        .modal-header {
            padding: $spacing-lg $spacing-xl; border-bottom: 1px solid rgba(0,0,0,0.05);
            display: flex; justify-content: space-between; align-items: center;
            h3 { color: $primary-color; margin: 0; }
            .close-btn { background: none; border: none; font-size: 1.8rem; cursor: pointer; color: $text-secondary; }
        }

        .modal-body { padding: $spacing-xl; }

        .modal-footer {
            padding: $spacing-lg $spacing-xl; border-top: 1px solid rgba(0,0,0,0.05);
            display: flex; justify-content: flex-end; gap: $spacing-md;
            
            button {
                padding: 10px 24px; border-radius: 10px; font-weight: 600; cursor: pointer; transition: all 0.2s;
                &.btn-secondary { background: #eee; border: none; color: $text-secondary; &:hover { background: #ddd; } }
                &.btn-primary { background: $primary-color; border: none; color: white; &:hover { background: $primary-dark; } &:disabled { opacity: 0.5; } }
            }
        }

        .add-btn {
          display: flex; align-items: center; gap: 8px;
          padding: 8px 20px; background: linear-gradient(135deg, $primary-color, $primary-dark);
          color: white; border: none; border-radius: 10px; font-weight: 600; cursor: pointer;
          transition: all 0.2s; box-shadow: 0 4px 12px rgba(0, 119, 182, 0.2);
          &:hover { transform: translateY(-2px); box-shadow: 0 6px 15px rgba(0, 119, 182, 0.3); }
          .icon { font-size: 1.2rem; }
        }

        .documents-list {
          margin-top: $spacing-md;
          .data-table {
            width: 100%; border-collapse: separate; border-spacing: 0;
            th { text-align: left; padding: 12px; border-bottom: 2px solid rgba(0,0,0,0.05); color: $text-secondary; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.5px; }
            td { padding: 14px 12px; border-bottom: 1px solid rgba(0,0,0,0.03); vertical-align: middle; color: $text-color; font-weight: 500; }
            .badge { background: rgba(0, 119, 182, 0.1); color: $primary-color; padding: 4px 12px; border-radius: 20px; font-size: 0.85rem; font-weight: 700; }
            .action-btns { display: flex; gap: 12px; justify-content: flex-end; align-items: center; }
            .view-btn-sm { text-decoration: none; color: $primary-color; font-weight: 700; font-size: 0.9rem; display: flex; align-items: center; gap: 6px; 
              &:hover { color: $primary-dark; text-decoration: underline; }
            }
            .delete-btn-sm { background: none; border: none; color: $error-color; cursor: pointer; padding: 6px; border-radius: 8px; 
              transition: all 0.2s; &:hover { background: rgba($error-color, 0.1); transform: scale(1.1); }
            }
          }
        }

        .scrollable-modal {
          max-height: 90vh;
          overflow-y: auto;
          scrollbar-width: thin;
          &::-webkit-scrollbar { width: 6px; }
          &::-webkit-scrollbar-track { background: transparent; }
          &::-webkit-scrollbar-thumb { background: rgba(0, 119, 182, 0.2); border-radius: 10px; }
        }
    }

    .no-records-card {
        text-align: center;
        padding: $spacing-xl * 2;
        background: rgba(0,0,0,0.02);
        border-radius: 16px;
        color: $text-secondary;
        i { font-size: 3rem; margin-bottom: 10px; opacity: 0.3; display: block; }
    }

    .requirements-container {
        animation: fadeIn 0.4s ease-out;
        max-width: 800px;
        margin: 0 auto;
        background: white;
        border-radius: 24px;
        padding: $spacing-xl;
        box-shadow: $shadow-md;
        border: 1px solid rgba(0,0,0,0.05);

        .requirements-header {
            margin-bottom: $spacing-xl;
            text-align: center;
            position: relative;

            .back-btn {
                position: absolute;
                left: 0;
                top: 0;
                background: none;
                border: none;
                color: $primary-color;
                font-weight: 600;
                cursor: pointer;
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 8px;
                border-radius: 8px;
                transition: all 0.2s;
                &:hover { background: rgba(0, 119, 182, 0.05); }
            }

            h2 { font-size: 2rem; color: $primary-color; margin-bottom: 8px; margin-top: 40px; }
            .subtitle { color: $text-secondary; font-size: 1.1rem; }
        }

        .requirement-card {
            background: rgba($bg-color, 0.3);
            border-radius: 16px;
            padding: $spacing-lg;
            margin-bottom: $spacing-md;
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: $spacing-md;
            border: 1px solid rgba(0,0,0,0.03);
            transition: all 0.2s;

            &:hover { border-color: rgba(0, 119, 182, 0.2); }

            .req-info {
                display: flex;
                flex-direction: column;
                gap: 4px;

                .req-label { font-weight: 700; color: $text-color; font-size: 1rem; }
                .req-status { 
                    font-size: 0.8rem; font-weight: 600; color: $text-secondary; 
                    &.success { color: $success-color; }
                }
            }

            .file-input-wrapper {
                .hidden-input { display: none; }
                .custom-file-btn {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 10px 20px;
                    background: white;
                    border: 2px dashed rgba(0, 119, 182, 0.3);
                    border-radius: 12px;
                    color: $primary-color;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s;
                    font-size: 0.9rem;
                    max-width: 250px;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;

                    &:hover { background: rgba(0, 119, 182, 0.05); border-color: $primary-color; }
                }
            }
        }

        .form-actions {
            margin-top: $spacing-xl;
            display: flex;
            justify-content: center;

            .save-docs-btn {
                padding: 14px 40px;
                background: linear-gradient(135deg, $success-color, darken($success-color, 10%));
                color: white;
                border: none;
                border-radius: 12px;
                font-weight: 700;
                font-size: 1.1rem;
                cursor: pointer;
                display: flex;
                align-items: center;
                gap: 12px;
                transition: all 0.3s;
                box-shadow: 0 4px 15px rgba($success-color, 0.3);

                &:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 6px 20px rgba($success-color, 0.4); }
                &:disabled { opacity: 0.6; cursor: not-allowed; transform: none; box-shadow: none; }
            }
        }

        .upload-success-state {
            text-align: center;
            padding: $spacing-xl 0;
            animation: scaleIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);

            .success-icon { font-size: 5rem; margin-bottom: $spacing-md; }
            h3 { font-size: 1.8rem; color: $success-color; margin-bottom: $spacing-sm; }
            p { color: $text-secondary; font-size: 1.1rem; margin-bottom: $spacing-xl; max-width: 500px; margin-left: auto; margin-right: auto; }
            .btn-primary { padding: 12px 40px; border-radius: 12px; font-weight: 700; }
        }
    }


    @keyframes slideUp {
        from { transform: translateY(20px); opacity: 0; }
        to { transform: translateY(0); opacity: 1; }
    }

    @keyframes scaleIn {
        from { transform: scale(0.8); opacity: 0; }
        to { transform: scale(1); opacity: 1; }
    }

    .grid-header {
      margin-bottom: 25px;
      h2 { color: $primary-dark; margin-bottom: 5px; }
      p { color: $text-secondary; font-size: 0.95rem; }
    }

    .services-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
        gap: 25px;
        margin-top: 20px;

        .service-card {
            background: white;
            border-radius: 20px;
            padding: 25px;
            display: flex;
            flex-direction: column;
            gap: 15px;
            border: 1px solid rgba(0,0,0,0.05);
            transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            position: relative;
            overflow: hidden;

            &:hover {
                transform: translateY(-8px);
                box-shadow: 0 12px 30px rgba(0,0,0,0.08);
                border-color: rgba($primary-color, 0.2);
            }

            .service-icon {
              font-size: 2.5rem;
              margin-bottom: 5px;
            }

            .service-info {
                h3 { 
                  font-size: 1.2rem; 
                  color: $text-color; 
                  margin: 0;
                  font-weight: 700;
                  min-height: 2.8rem;
                  display: -webkit-box;
                  -webkit-line-clamp: 2;
                  -webkit-box-orient: vertical;
                  overflow: hidden;
                }
                .service-desc {
                  font-size: 0.85rem;
                  color: $text-secondary;
                  margin-top: 8px;
                  line-height: 1.4;
                }
            }

            .card-footer {
              margin-top: auto;
              padding-top: 15px;
              display: flex;
              justify-content: space-between;
              align-items: center;
              border-top: 1px solid rgba(0,0,0,0.03);

              .status-badge-inline {
                font-size: 0.75rem;
                font-weight: 700;
                padding: 4px 10px;
                border-radius: 20px;
                text-transform: uppercase;
                
                &.not-applied { background: #f1f3f4; color: #5f6368; }
                &.in-progress { background: #fff3e0; color: #e65100; }
                &.verified { background: #e8f5e9; color: #2e7d32; }
                &.rejected { background: #ffebee; color: #c62828; }
                &.completed { background: #e8f5e9; color: #2e7d32; }
              }

              .apply-btn-wizard {
                background: linear-gradient(135deg, $primary-color, $primary-dark);
                color: white;
                border: none;
                padding: 8px 20px;
                border-radius: 10px;
                font-weight: 700;
                font-size: 0.9rem;
                cursor: pointer;
                transition: transform 0.2s;
                &:hover { transform: scale(1.05); }
              }
            }
        }
    }

    .wizard-stepper {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 40px;
      padding: 0 20px;

      .stepper-item {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        z-index: 1;

        .step-counter {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: #e0e0e0;
          color: #757575;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 0.9rem;
          transition: all 0.3s;
        }
        .step-name {
          font-size: 0.75rem;
          font-weight: 700;
          color: #9e9e9e;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        &.active {
          .step-counter { background: $primary-color; color: white; transform: scale(1.15); box-shadow: 0 4px 10px rgba($primary-color, 0.3); }
          .step-name { color: $primary-color; }
        }
        &.completed {
          .step-counter { background: $success-color; color: white; }
          .step-name { color: $success-color; }
        }
      }

      .stepper-line {
        flex: 1;
        height: 2px;
        background: #e0e0e0;
        margin: 0 10px;
        margin-top: -24px;
      }
    }

    .wizard-container {
      background: white;
      border-radius: 24px;
      padding: 35px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.05);
      border: 1px solid rgba(0,0,0,0.03);

      .wizard-header {
        margin-bottom: 30px;
        .back-link {
          background: none; border: none; color: $primary-color; font-weight: 600; cursor: pointer; padding: 0; margin-bottom: 15px; font-size: 0.9rem;
          &:hover { text-decoration: underline; }
        }
        h2 { font-size: 1.8rem; font-weight: 800; color: $text-color; margin: 0; }
      }

      .step-view {
        animation: fadeIn 0.4s ease-out;
        
        &.text-center { text-align: center; }

        .step-card {
          max-width: 600px;
          margin: 0 auto;
          padding: 30px;
          border: 1px solid rgba(0,0,0,0.05);
          border-radius: 20px;
          background: rgba(0,0,0,0.01);

          .icon-circle { font-size: 4rem; margin-bottom: 20px; }
          h3 { font-size: 1.5rem; margin-bottom: 15px; font-weight: 700; color: $text-color; }
          p { color: $text-secondary; line-height: 1.6; margin-bottom: 25px; }
        }

        .doc-rows-list {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 20px;
          margin: 25px 0;

          .doc-row {
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            align-items: stretch;
            padding: 24px;
            background: white;
            border: 1px solid rgba(0,0,0,0.06);
            border-radius: 16px;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            position: relative;
            
            &:hover { 
              background: white;
              border-color: rgba($primary-color, 0.3); 
              transform: translateY(-4px);
              box-shadow: 0 12px 30px rgba(0,0,0,0.08);
            }

            &.already-uploaded {
              border-top: 5px solid #28a745;
              background: rgba(40, 167, 69, 0.01);
            }

            .doc-meta {
              display: flex;
              flex-direction: column;
              gap: 8px;
              flex: 1;
              margin-bottom: 20px;

              .doc-title { 
                font-weight: 800; 
                color: $text-color; 
                font-size: 1.05rem;
                display: block;
              }
              .doc-description { 
                font-size: 0.82rem; 
                color: $text-secondary; 
                white-space: pre-line; 
                margin-top: 8px; 
                line-height: 1.6;
                padding: 12px;
                background: #f8f9fa;
                border-radius: 10px;
                border: 1px solid rgba(0,0,0,0.03);
              }
              .doc-status-badge {
                display: inline-flex;
                align-items: center;
                gap: 5px;
                background: rgba(40, 167, 69, 0.1);
                color: #28a745;
                padding: 4px 10px;
                border-radius: 100px;
                font-size: 0.75rem;
                font-weight: 700;
                width: fit-content;
              }
            }

            .doc-actions {
              display: flex;
              flex-direction: column;
              align-items: stretch;
              gap: 12px;
              padding-top: 15px;
              border-top: 1px solid rgba(0,0,0,0.05);

              .file-status {
                display: flex;
                flex-direction: column;
                align-items: flex-start;
                gap: 3px;
                .selected-badge { 
                  font-size: 0.65rem; 
                  font-weight: 800; 
                  color: $success-color; 
                  background: rgba($success-color, 0.1); 
                  padding: 2px 8px; 
                  border-radius: 4px; 
                  text-transform: uppercase;
                }
                .file-name { 
                  font-size: 0.75rem; 
                  color: $text-secondary; 
                  max-width: 100%; 
                  overflow: hidden; 
                  text-overflow: ellipsis; 
                  white-space: nowrap; 
                  font-style: italic;
                }
              }

              .upload-btn-wizard {
                display: block;
                padding: 10px;
                text-align: center;
                background: rgba($primary-color, 0.08);
                color: $primary-color;
                border-radius: 10px;
                font-weight: 800;
                font-size: 0.9rem;
                cursor: pointer;
                transition: all 0.2s;
                border: 2px dashed rgba($primary-color, 0.2);

                &:hover { 
                  background: $primary-color; 
                  color: white; 
                  border-color: $primary-color;
                  box-shadow: 0 4px 12px rgba($primary-color, 0.2);
                }

                &.disabled {
                  opacity: 0.5;
                  cursor: not-allowed;
                  pointer-events: none;
                }
              }
            }
          }
        }

        .status-card {
           padding: 50px 30px;
           border-radius: 20px;
           
           &.pending { background: #fff8e1; border: 1px solid #ffe082; h3 { color: #f57f17; } }
           &.success { background: #e8f5e9; border: 1px solid #a5d6a7; h3 { color: #2e7d32; } }
           
           .status-icon { font-size: 4rem; margin-bottom: 20px; }
           .timeline-status {
             margin-top: 25px;
             font-weight: 700;
             color: #666;
             text-transform: uppercase;
             font-size: 0.8rem;
             letter-spacing: 1px;
           }
        }

        .payment-summary-wizard {
           background: white;
           padding: 20px;
           border-radius: 12px;
           margin: 20px 0;
           border: 1px solid rgba(0,0,0,0.05);

           .sum-row {
             display: flex;
             justify-content: space-between;
             margin-bottom: 10px;
             color: #555;
             .price { font-size: 1.5rem; color: #d35400; }
           }
        }
      }
    }

    .btn-primary-wizard, .btn-submit-wizard, .btn-pay-wizard {
      padding: 14px 40px;
      background: $primary-color;
      color: white;
      border: none;
      border-radius: 12px;
      font-weight: 800;
      font-size: 1.1rem;
      cursor: pointer;
      box-shadow: 0 4px 15px rgba($primary-color, 0.3);
      &:disabled { opacity: 0.6; cursor: not-allowed; }
      &:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 6px 20px rgba($primary-color, 0.4); }
    }

    .cert-actions-wizard {
      display: flex;
      gap: 15px;
      justify-content: center;
      margin-top: 25px;
      
      button {
        padding: 12px 25px;
        border-radius: 10px;
        font-weight: 700;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .btn-view-wizard { background: white; border: 2px solid $primary-color; color: $primary-color; }
      .btn-download-wizard { background: $primary-color; border: none; color: white; }
    }

    .wizard-footer-actions {
      display: flex;
      align-items: center;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid rgba(0,0,0,0.05);

      .spacer { flex: 1; }

      .btn-back-wizard {
        display: flex; align-items: center; gap: 8px;
        background: transparent; border: 1.5px solid #cbd5e1; color: #64748b;
        padding: 10px 24px; border-radius: 10px; font-weight: 700; cursor: pointer;
        transition: all 0.2s;
        &:hover { background: #f8fafc; border-color: #94a3b8; color: #334155; }
      }

      .btn-next-wizard {
        display: flex; align-items: center; gap: 8px;
        background: $primary-color; border: none; color: white;
        padding: 10px 24px; border-radius: 10px; font-weight: 700; cursor: pointer;
        box-shadow: 0 4px 12px rgba($primary-color, 0.2); transition: all 0.2s;
        &:disabled { background: #e2e8f0; color: #94a3b8; box-shadow: none; cursor: not-allowed; }
        &:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 15px rgba($primary-color, 0.3); }
      }
    }
  `]

})
export class UserDashboardComponent implements OnInit {
  activeWizardService = signal<any>(null);
  currentWizardStep = signal<number>(1);
  lastPaymentTransactionId = signal<string | null>(null);
  today = new Date();

  isDirectPayment = computed(() => {
    const service = this.activeWizardService();
    if (!service) return false;
    const lid = String(service.ledgerID || service.ledgerId || service.ledgerid || service.feeItemId || service.id || '');
    const name = (service.ledgerName || service.ledgerDescription || '').toLowerCase();
    // Ledger ID '1' or Ethics Booklet
    return lid === '1' || name.includes('booklet') || name.includes('medical ethics');
  });

  activeWizardReceipt = computed(() => {
    const service = this.activeWizardService();
    if (!service) return null;
    const lid = String(service.feeItemId || service.ledgerID || service.ledgerId || service.ledgerid || '');
    const app = this.getApplicationForLedger(lid);
    
    const receipts = this.receiptsList();
    if (!receipts || receipts.length === 0) return null;

    // Priority 1: Match by the transaction ID of the payment just completed
    const lastTxId = this.lastPaymentTransactionId();
    if (lastTxId) {
      const match = receipts.find((r: any) => (r.transactionNo || r.transactionid || r.transaction_no) === lastTxId);
      if (match) return match;
    }

    // Priority 2: Match by Application ID
    if (app) {
      const appId = String(app.applicationId || app.applicationID || app.id || app.registratinID || app.registrationID || app.application_id || app.ApplicationId || '').toLowerCase();
      if (appId) {
        const match = receipts.find((r: any) => {
          const rAppId = String(r.applicationId || r.ApplicationId || r.registratinID || r.registrationID || r.application_id || r.renewalID || r.renewalId || '').toLowerCase();
          return rAppId === appId;
        });
        if (match) return match;
      }
    }

    // Priority 3: Match by Ledger Description/Name (pick the latest)
    const ledgerName = (service.ledgerName || service.ledgerDescription || '').toLowerCase().trim();
    if (ledgerName) {
      const matches = receipts.filter((r: any) => {
        const rName = (r.ledgerDescription || r.feeItemname || r.type || '').toLowerCase().trim();
        return rName === ledgerName || rName.includes(ledgerName) || ledgerName.includes(rName);
      });
      if (matches.length > 0) {
        // Sort by date descending
        return matches.sort((a: any, b: any) => new Date(b.receiptDate || 0).getTime() - new Date(a.receiptDate || 0).getTime())[0];
      }
    }

    return null;
  });

  // Logic to determine the current step for a service based on user-provided rules
  evaluateWizardState(service: any): number {
    const lid = String(service.ledgerID || service.ledgerId || service.ledgerid || service.feeItemId || service.id || '');
    const app = this.getApplicationForLedger(lid);
    if (!app) return 1;

    const getStatus = (val: any) => (val || 'N').toString().toUpperCase();
    const docStatus = getStatus(app.documentStatus || app.DocumentStatus || app.documentstatus);
    const payStatus = getStatus(app.paymentStatus || app.PaymentStatus || app.paymentstatus);
    const appStatus = getStatus(app.applicationStatus || app.ApplicationStatus || app.applicationstatus);

    console.log(`Evaluating wizard state for ${service.ledgerName}: App=${appStatus}, Doc=${docStatus}, Pay=${payStatus}`);

    // 1. Fully Completed -> Step 5 (Certificate/Download)
    if (this.isCompleted(app)) {
      return 5;
    }

    // 2. Payment Approved -> Step 5 (Certificate/Download)
    if (this.isPaid(app)) {
      return 5;
    }

    // 2. Documents Approved -> Payment Step (Step 4)
    if (docStatus === 'A' || docStatus === 'APPROVED' || docStatus === 'SUCCESS') {
      return 4;
    }

    // 3. Documents Pending Verification or in-progress -> Verification Step (Step 3)
    if (docStatus === 'P' || docStatus === 'PENDING' || docStatus === 'I') {
      return 3;
    }

    // 5. If documents are already uploaded (even if status is N/Other), move to Step 3
    const uploadedDocs = this.getApplicationDocuments(service.ledgerName, app.applicationId || app.applicationID);
    if (uploadedDocs.length > 0) {
      return 3;
    }

    // 6. Default to Upload Step for any other state with an existing application
    if (this.isDirectPayment()) return 4;
    return 2;
  }

  // Helper to get step status for the grid
  getServiceProgressStatus(service: any): string {
    const lid = this.getLedgerId(service);
    const app = this.getApplicationForLedger(lid);

    if (app) {
      const name = (service.ledgerName || service.ledgerDescription || '').toLowerCase();
      const isNoc = name.includes('no objection certificate') || name.includes('noc');

      // 1. Check for final completion
      if (this.isCompleted(app)) return 'Completed';

      // 2. Check for payment success
      if (this.isPaid(app)) {
        if (isNoc) return 'In Progress'; // Keep View Progress until admin approves (Status C)
        return 'Completed';
      }

      // 3. Document Verification Check
      if (this.isVerified(app)) return 'Verified ✓';

      const showBtn = (app.showButton || app.showbutton || '').toString();
      if (showBtn === 'ViewProgress') return 'In Progress';

      // If an application exists but status is not completed, it's in progress
      return 'In Progress';
    }

    // ✅ Fallback to explicit status if provided in the object
    if (service.status) {
      return this.getStatusLabel(service.status);
    }

    if (service.showButton === 'ViewProgress') {
      return 'In Progress';
    }

    if (service.isCompleted) {
      return 'Completed';
    }

    return 'Not Applied';
  }

  hasCertificate(ledgerName: any): boolean {
    if (!ledgerName) return true;
    const name = String(ledgerName).toLowerCase();
    // User requested to remove certificate for "For recording change of name in the register"
    return !name.includes('recording change of name');
  }

  canContinueUpload(): boolean {
    return this.activeWizardService() != null;
  }

  canProceedVerification(): boolean {
    // Enable "Proceed to Verification" only if all required documents are present (local or backend)
    return this.hasAllRequiredInputs();
  }

  canProceedPayment(): boolean {
    const app = this.findAppForWizard();
    return this.isVerified(app);
  }

  canViewCertificate(): boolean {
    const app = this.findAppForWizard();
    if (!app) return false;

    const appStatus = (app.applicationStatus || app.ApplicationStatus || app.status || app.applicationstatus || app.paymetstatus || '').toUpperCase().trim();
    const isPaid = this.isPaid(app);
    
    return appStatus === 'A' || appStatus === 'APPROVED' || appStatus === 'C' || appStatus === 'COMPLETED' || isPaid;
  }



  // --- Wizard Navigation Helpers ---

  canGoToNextStep(): boolean {
    const step = this.currentWizardStep();

    if (step === 1) return this.canContinueUpload();
    if (step === 2) return this.canProceedVerification();
    if (step === 3) return this.canProceedPayment();
    if (step === 4) return this.canViewCertificate();

    return false;
  }

  openServiceWizard(service: any) {
    this.selectedService.set(service);
    const lid = service.feeItemId || service.ledgerID || service.ledgerId;
    const app = this.getApplicationForLedger(lid);

    // Auto-pre-populate payment for amount if it's the payment step
    const fee = service.feeAmount || this.findFeeForLedger(lid);
    if (fee > 0) {
      this.paymentAmount.set(fee);
    }

    this.activeWizardService.set(service);
    this.configureRequiredDocuments(service);
    this.currentWizardStep.set(this.evaluateWizardState(service));
  }

  goToNextStep() {
    if (this.canGoToNextStep()) {
      let next = this.currentWizardStep() + 1;
      if (this.isDirectPayment() && (next === 2 || next === 3)) {
        next = 4;
      }
      this.currentWizardStep.set(next < 5 ? next : 5);
    }
  }

  goToPreviousStep() {
    let prev = this.currentWizardStep() - 1;
    if (this.isDirectPayment() && (prev === 2 || prev === 3)) {
      prev = 1;
    }
    this.currentWizardStep.set(prev > 1 ? prev : 1);
  }

  // --- Helper to find already uploaded documents for a requirement ---
  findUploadedDocForRequirement(req: any): any {
    const activeService = this.activeWizardService();
    if (!activeService) return null;

    const app = this.getApplicationForLedger(this.getLedgerId(activeService));
    const appId = this.currentApplicationId() || app?.applicationId || app?.applicationID || app?.id;

    // If we don't have an application ID yet, we cannot reliably show "Submitted" status from backend
    if (!appId) return null;

    const uploadedDocuments = this.getApplicationDocuments(activeService.ledgerName, appId);
    if (!uploadedDocuments || uploadedDocuments.length === 0) return null;

    // Match by documentType (from API) vs type (from requirement definition)
    return uploadedDocuments.find((doc: any) =>
      (doc.documentType || '').toLowerCase() === (req.type || '').toLowerCase()
    );
  }

  getFileNameFromUrl(url: string): string {
    if (!url) return 'View Document';
    try {
      const decodedUrl = decodeURIComponent(url);
      const parts = decodedUrl.split('/');
      const lastPart = parts[parts.length - 1];
      // GMC files often have format: PractitionerID_Timestamp_ActualName.ext
      const match = lastPart.match(/^[A-Z0-9]+_\d+_(.+)$/);
      return match ? match[1] : lastPart;
    } catch {
      return 'View Document';
    }
  }

  // Simplified helper for wizard status
  hasAllRequiredInputs(): boolean {
    const requirements = this.requiredDocumentsForCurrentService();
    const localFiles = this.selectedAppServiceFiles();

    // For each requirement, it must either be in localFiles OR already uploaded in backend
    return requirements.every((req: any) => {
      const isSelectedLocally = !!localFiles[req.id];
      const isUploadedInBackend = !!this.findUploadedDocForRequirement(req);
      return isSelectedLocally || isUploadedInBackend;
    });
  }

  // Helper to check if everything is already in the backend
  allDocumentsUploaded(): boolean {
    const requirements = this.requiredDocumentsForCurrentService();
    if (requirements.length === 0) return true;
    return requirements.every((req: any) => !!this.findUploadedDocForRequirement(req));
  }

  // Helper to check if there are new files pending upload
  hasNewFilesToUpload(): boolean {
    return Object.keys(this.selectedAppServiceFiles()).length > 0;
  }

  isDocumentVerified(): boolean {
    const app = this.findAppForWizard();
    return this.isVerified(app);
  }

  isPaid(app: any): boolean {
    if (!app) return false;
    const ps = (app.PaymentStatus || app.paymentStatus || app.paymentstatus || app.payment_status || app.Payment_Status || app.paid || app.paymetstatus || app.paymetStatus || '').toString().toUpperCase().trim();
    return ps === 'A' || ps === 'APPROVED' || ps === 'PAID' || ps === 'SUCCESS' || ps === 'TRUE' || ps === 'YES' || ps === '1';
  }

  isCompleted(app: any): boolean {
    if (!app) return false;
    const as = (app.ApplicationStatus || app.applicationStatus || app.applicationstatus || '').toString().toUpperCase().trim();
    return as === 'C' || as === 'COMPLETED';
  }


  findAppForWizard(): any {
    const service = this.activeWizardService();
    if (!service) return null;

    // 1. Always look for the "best" application for this ledger first (highest progression/paid)
    const lid = this.getLedgerId(service);
    const bestApp = this.getApplicationForLedger(lid);

    // 2. If the "best" application is already paid, prioritize it to show success UI
    if (this.isPaid(bestApp)) return bestApp;

    // 3. Otherwise, if we have a current session application ID, try to find that specific one
    const appId = this.currentApplicationId();
    if (appId) {
      const targetId = String(appId).toLowerCase().trim();
      const app = this.applicationsList().find(a => {
        const id = String(a.applicationId || a.applicationID || a.id || a.registratinID || a.registrationID || a.application_id || '').toLowerCase().trim();
        return id === targetId || (id.length > 5 && targetId.includes(id)) || (targetId.length > 5 && id.includes(targetId));
      });
      if (app) return app;
    }

    // 4. Default back to the best available match for the ledger
    return bestApp;
  }

  isVerified(app: any): boolean {
    if (!app) return false;
    const docS = (app.documentStatus || app.DocumentStatus || app.documentstatus || '').toString().toUpperCase();
    if (docS === 'A' || docS === 'APPROVED' || docS === 'SUCCESS') return true;

    // Only fallback to 'status' if documentStatus is missing to avoid collision with payment 'A'
    if (!docS) {
      const s = (app.status || '').toString().toUpperCase();
      return s === 'A' || s === 'APPROVED' || s === 'SUCCESS';
    }
    return false;
  }

  isPending(app: any): boolean {
    return !this.isVerified(app);
  }

  selectServiceForWizard(service: any) {
    const userId = this.practitionerData()?.practitionerID || this.practitionerData()?.practitionerId;
    if (!userId) return;

    const lid = String(service.ledgerID || service.ledgerId || service.ledgerid || service.feeItemId || service.id || '');
    if (!lid) return;

    this.isApplying.set(true);
    this.adminService.checkServiceStatus(userId, lid).subscribe({
      next: (res: any) => {
        // If the application is already completed ('C') or Paid ('A'), ask if they want to start a fresh one
        const appStatus = (res.applicationStatus || res.ApplicationStatus || res.status || '').toString().toUpperCase().trim();
        const isPaid = this.isPaid(res);
        const alreadyCompleted = appStatus === 'C' || appStatus === 'COMPLETED' || isPaid;

        if (alreadyCompleted) {
          if (confirm('You have already completed this application. Would you like to start a fresh application for this service?')) {
            this.adminService.applyForService(userId, lid).subscribe({
              next: (applyRes: any) => {
                this.selectedService.set(service);
                this.activeWizardService.set(service);
                this.currentApplicationId.set(applyRes.applicationId);
                this.currentWizardStep.set(1);
                this.selectedAppServiceFiles.set({});
                this.configureRequiredDocuments(service);
                this.loadApplications(userId);
                this.isApplying.set(false);
                
                this.router.navigate([], {
                  relativeTo: this.route,
                  queryParams: { serviceId: lid },
                  queryParamsHandling: 'merge'
                });
              },
              error: (err) => {
                console.error('Failed to create fresh application', err);
                this.isApplying.set(false);
              }
            });
            return;
          }
        }

        this.selectedService.set(service);
        this.activeWizardService.set(service);
        this.currentApplicationId.set(res.applicationId || null);
        this.loadPaymentDetails(); // Pre-load receipts for final step

        // Refresh documents and applications to ensure visibility of previous progress
        this.loadDocuments(userId, res.applicationId);
        this.loadApplications(userId);

        // Update URL to persist this service selection
        this.router.navigate([], {
          relativeTo: this.route,
          queryParams: { serviceId: lid },
          queryParamsHandling: 'merge'
        });

        // Sync local application list with server check results BEFORE evaluating step
        if (res.applicationId) {
          this.applicationsList.update((list: any[]) => {
            const existing = list.find((a: any) => (a.applicationId || a.applicationID) === res.applicationId);
            if (existing) {
              return list.map((a: any) => (a.applicationId || a.applicationID) === res.applicationId ? { ...a, ...res } : a);
            } else {
              return [{ ...res, ledgerID: lid }, ...list];
            }
          });
        }

        // Configure required documents based on service type
        this.configureRequiredDocuments(service);

        // Evaluate step based on synced applicationsList, prioritizing server's suggested step
        let step = res.step || this.evaluateWizardState(service);

        // Final sanity check for Step 5: check if ANY application for this ledger is completed OR paid
        const bestApp = this.getApplicationForLedger(lid);
        const bestStatus = (bestApp?.applicationStatus || bestApp?.ApplicationStatus || '').toString().toUpperCase();
        const isCompleted = bestStatus === 'A' || bestStatus === 'APPROVED' || bestStatus === 'C' || bestStatus === 'COMPLETED' || this.isPaid(bestApp);

        if (step >= 5 && !isCompleted) {
          step = 4;
        }
        if (step > 5) step = 5;
        this.currentWizardStep.set(step);

        // Auto-poll receipt if we land on Step 5
        if (step === 5) {
          setTimeout(() => this.autoPollReceipt(), 500);
        }

        this.isApplying.set(false);
      },
      error: (err: any) => {
        console.error('Check status failed', err);
        this.isApplying.set(false);
        this.selectedService.set(service);
        this.activeWizardService.set(service);
        this.configureRequiredDocuments(service);
        this.currentWizardStep.set(this.evaluateWizardState(service));
      }
    });
  }

  private configureRequiredDocuments(service: any) {
    const name = (service.ledgerName || service.ledgerDescription || '').toLowerCase();
    const lid = service.feeItemId || service.ledgerID || service.ledgerId;

    // Set payment amount
    const fee = service.feeAmount || this.findFeeForLedger(lid);
    if (fee > 0) {
      this.paymentAmount.set(fee);
    }

    const isProvisionalForGraduates = name.includes('provisional certificate for state medical graduates');
    const isAdditionalQual = name.includes('entering each additional qualification');
    const isChangeOfName = name.includes('change of name');
    const isNoc = name.includes('no objection certificate') || name.includes('noc');
    const isRenewal = name.includes('renewal') || name.includes('continuation');
    const isValidityCert = name.includes('registration validity certificate') || name.includes('validity certificate');
    this.isRenewalSelected.set(isRenewal);
    const isGOS = name.includes('good standing') || name.includes('gos');
    const isDuplicateRegistration = name.includes('duplicate') && name.includes('registration');

    const isEthicsBooklet = name.includes('booklet') || name.includes('medical ethics');
    const isPermanent = name.includes('permanent registration');

    this.isGOSSelected.set(isGOS);
    if (isGOS) {
      // Logic for GOS
    }

    if (isProvisionalForGraduates) {
      this.requiredDocumentsForCurrentService.set([
        { id: 'photo', label: 'Photo', type: 'Photo', fileName: 'Photo', accept: '.jpg,.png' },
        { id: 'address', label: 'Address proof (Aadhaar Card, Election ID)', type: 'Address proof (Aadhaar Card, Election ID)', fileName: 'AddressProof', accept: '.pdf' },
        { id: 'sslc', label: 'SSLC Marcks card', type: 'SSLC Marcks card', fileName: 'SSLC', accept: '.pdf' },
        { id: 'marks', label: 'Final year MarksCard', type: 'Final year MarksCard', fileName: 'FinalYearMarks', accept: '.pdf' }
      ]);
    } else if (isAdditionalQual) {
      this.isAdditionalQualSelected.set(true);
      this.loadCourseDropdown();
      this.checkExistingAdditionalDegree();
      this.requiredDocumentsForCurrentService.set([
        { id: 'marks', label: 'Final year marks card', type: 'Final year marks card', fileName: 'FinalYearMarks', accept: '.pdf' },
        { id: 'pdc', label: 'PDC certificate', type: 'PDC certificate', fileName: 'PDC', accept: '.pdf' },
        { id: 'convocation', label: 'Convocation certificate', type: 'Convocation certificate', fileName: 'Convocation', accept: '.pdf' }
      ]);
    } else if (isChangeOfName) {
      this.requiredDocumentsForCurrentService.set([
        { id: 'marriage', label: 'Marriage Certificate', type: 'Marriage Certificate', fileName: 'MarriageCertificate', accept: '.pdf' },
        { id: 'other_cert', label: 'Other certificate', type: 'Other certificate', fileName: 'OtherCertificate', accept: '.pdf' }
      ]);
    } else if (isNoc) {
      this.requiredDocumentsForCurrentService.set([
        { id: 'noc_doc', label: 'Bond Relieving Letter / Exemption of Bank Payment Receipt / Exemption of Bank Guarantee (Upload any one)', type: 'NOC Support Document', fileName: 'NOC_Doc', accept: '.pdf' }
      ]);
    } else if (isGOS) {
      this.requiredDocumentsForCurrentService.set([
        { id: 'noc_doc', label: 'Bond Relieving Letter / Exemption of Bank Payment Receipt / Exemption of Bank Guarantee (Upload any one)', type: 'GOS Support Document', fileName: 'GOS_Doc', accept: '.pdf' }
      ]);
    } else if (isRenewal || isValidityCert) {
      this.requiredDocumentsForCurrentService.set([
        { id: 'cme', label: 'CME point certificate', type: 'CME Certificate', fileName: 'CMECertificate', accept: '.pdf,.jpg,.png' }
      ]);
    } else if (isDuplicateRegistration) {
      this.requiredDocumentsForCurrentService.set([
        { id: 'policeReport', label: 'Missing/loss report to be filed with Police Station.', type: 'Police Report', fileName: 'PoliceReport', accept: '.pdf' },
        {
          id: 'affidavit',
          label: 'Stamped Affidavit sworn before Notary to be submitted to Council.',
          description: `Stamped Affidavit sworn before Notary to be submitted to Council. Affidavit to contain following details:
a. That I am registered with Goa Medical Council with ____ registration number.
b. That Certificate of Registration bearing registration number ____ issued by the Goa Medical Council is misplaced/lost at my end.
c. I request you to issue me a Duplicate Registration Certificate based on my affidavit.
d. I have filed missing/lost report with (____ name of Police station) Police station bearing report no. ____ dated ____. Copy of the same is attached.
e. I undertake to indemnify council for any loss it may suffer on account of issue of Duplicate Registration Certificate at my request.
f. I undertake to return back original Registration Certificate if found by me in future.`,
          type: 'Affidavit',
          fileName: 'Affidavit',
          accept: '.pdf'
        },
        { id: 'applicationLetter', label: 'Application on plain paper addressed to The Registrar, Goa Medical Council', type: 'Application Letter', fileName: 'ApplicationLetter', accept: '.pdf' },
        { id: 'photo', label: '1 Passport size photograph', type: 'Photograph', fileName: 'Photo', accept: '.jpg,.png' }
      ]);
    } else if (isEthicsBooklet) {
      this.requiredDocumentsForCurrentService.set([]);
    } else if (isPermanent) {
      this.requiredDocumentsForCurrentService.set([
        { id: 'provisional_cert', label: 'Provisional Registration Certificate', type: 'Provisional Certificate', fileName: 'ProvisionalCertificate', accept: '.pdf' },
        { id: 'internship_cert', label: 'Internship Completion Certificate', type: 'Internship Certificate', fileName: 'InternshipCertificate', accept: '.pdf' },
        { id: 'marks_card', label: 'Final MBBS Marks Card', type: 'Final Marks Card', fileName: 'FinalMarksCard', accept: '.pdf' }
      ]);
    } else {
      this.requiredDocumentsForCurrentService.set([]);
    }
  }

  resetWizard() {
    this.activeWizardService.set(null);
    this.currentWizardStep.set(1);
    this.selectedAppServiceFiles.set({});
    this.paymentAmount.set(0);
    this.gosReason.set('');
    this.gosAddress.set('');
    this.isGOSSelected.set(false);
    this.isGOSDetailsSaved.set(false);
    this.isAdditionalQualSelected.set(false);
    this.isAdditionalDegreeSaved.set(false);
    this.selectedAdditionalDegree.set('');

    // Clear serviceId from URL
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { serviceId: null },
      queryParamsHandling: 'merge'
    });
  }

  finishApplication() {
    const service = this.activeWizardService();
    const pid = this.practitionerData()?.practitionerID || this.practitionerData()?.practitionerId;
    const app = service ? this.getApplicationForLedger(service.feeItemId || service.ledgerID || service.ledgerId) : null;
    const appId = app?.applicationId || app?.applicationID || app?.id;

    if (appId && pid) {
      this.adminService.completeApplication(appId, pid).subscribe({
        next: () => {
          this.resetWizard();
          this.loadPractitionerData(); // Refresh list to allow "Apply" again
        },
        error: (err: any) => {
          console.error('Final completion failed', err);
          // Still reset locally to unblock user
          this.resetWizard();
          this.loadPractitionerData();
        }
      });
    } else {
      this.resetWizard();
    }
  }

  auth = inject(AuthService);
  adminService = inject(AdminService);
  private fb = inject(FormBuilder);

  constructor() {
    effect(() => {
      const step = this.currentWizardStep();
      const service = this.activeWizardService();

      if (step === 3 && service) {
        // Start polling for verification status if not already approved
        const app = this.getApplicationForLedger(this.getLedgerId(service));
        const status = (app?.documentStatus || app?.DocumentStatus || '').toString().toUpperCase();
        if (status !== 'A' && status !== 'APPROVED') {
          this.autoPollVerificationStatus();
        }
      } else if (step === 4 && service) {
        // Refresh applications immediately when entering step 4 to ensure latest payment status
        const pid = this.practitionerData()?.practitionerID || this.practitionerData()?.practitionerId;
        if (pid) this.loadApplications(pid);

        // Sync selectedLedger and paymentAmount when entering step 4
        const lid = service.feeItemId || service.ledgerID || service.ledgerId;
        const fee = service.feeAmount || this.findFeeForLedger(lid);

        const ledgerObj = this.ledgers().find((l: any) => (l.feeItemId || l.ledgerID) == lid);
        if (ledgerObj && (!this.selectedLedger() || (this.getLedgerId(this.selectedLedger()) != lid))) {
          this.selectedLedger.set(ledgerObj);
        }

        if (fee > 0 && (this.paymentAmount() === 0 || this.isAmountPredefined())) {
          this.paymentAmount.set(fee);
        }

        // Fetch late fee details if it's a renewal
        if (this.isRenewalSelected()) {
          const pid = this.practitionerData()?.practitionerID || this.practitionerData()?.practitionerId;
          const app = this.getApplicationForLedger(lid);
          const appId = app?.applicationId || app?.applicationID || app?.id || app?.registratinID || app?.registrationID || app?.application_id;

          if (pid && appId) {
            this.adminService.getLateFeeDetails(pid, appId).subscribe({
              next: (details: any) => {
                this.lateFeeDetails.set(details);
                if (details?.totalAmount) {
                  this.paymentAmount.set(details.totalAmount);
                }
              },
              error: (err: any) => console.error('Failed to fetch late fee details', err)
            });
          }
        }
      } else if (step !== 4) {
        // Reset late fee details when leaving step 4
        this.lateFeeDetails.set(null);
      }
    });
  }



  practitionerData = signal<any>(null);
  isLoading = signal<boolean>(true);
  error = signal<string | null>(null);

  activeTab = signal<string>('welcome');
  activeProfileSubTab = signal<string>('personal');
  receiptsList = signal<any[]>([]);

  resAddress = signal<any>(null);
  profAddress = signal<any>(null);
  educationalInfo = signal<any[]>([]);
  ledgers = signal<any[]>([]);
  selectedLedger = signal<any>(null);
  paymentAmount = signal<number>(0);

  findFeeForLedger(lid: any): number {
    const list = this.ledgers();
    // Match by any variant of ID
    const ledger = list.find((l: any) =>
      String(l.feeItemId || l.ledgerID || l.ledgerId || l.feeItemID) === String(lid)
    );
    return ledger ? (ledger.feeAmount || ledger.amount || 0) : 0;
  }

  isAmountPredefined = computed(() => {
    const service = this.activeWizardService();
    if (!service) return false;
    const lid = service.feeItemId || service.ledgerID || service.ledgerId;
    const fee = this.findFeeForLedger(lid);
    return fee > 0;
  });

  isProcessingPayment = signal<boolean>(false);
  paymentStatus = signal<{ success: boolean; message: string } | null>(null);

  // Document Management
  documentList = signal<any[]>([]);
  isAddingDocument = signal<boolean>(false);
  isUploading = signal<boolean>(false);
  isUploaded = signal<boolean>(false);
  certificatesData = signal<any[]>([]);
  selectedDocFile: File | null = null;
  dynamicDocuments = signal<any[]>([]);
  selectedDynamicFiles = signal<{ [id: string]: File }>({});

  serviceLedgers = signal<any[]>([]);
  selectedService = signal<any>(null);
  isApplying = signal<boolean>(false);
  requiredDocumentsForCurrentService = signal<any[]>([]);
  selectedAppServiceFiles = signal<{ [id: string]: File }>({});
  isSavingAppDocs = signal<boolean>(false);
  currentApplicationId = signal<string | null>(null);
  applicationsList = signal<any[]>([]);
  gosReason = signal<string>('');
  gosAddress = signal<string>('');
  isGOSSelected = signal<boolean>(false);
  isSavingGOSDetails = signal<boolean>(false);
  isGOSDetailsSaved = signal<boolean>(false);
  isRenewalSelected = signal<boolean>(false);
  lateFeeDetails = signal<any>(null);

  // Status flags for Document Verification Flow
  isDocumentLocked = computed(() => this.isDocumentVerified());
  showVerifiedMessage = computed(() => this.isDocumentVerified());
  showVerificationMessage = computed(() => {
    const service = this.activeWizardService();
    if (!service) return false;
    const app = this.getApplicationForLedger(this.getLedgerId(service));
    if (!app) return false;
    const status = (app.documentStatus || app.DocumentStatus || '').toString().toUpperCase();
    // Show verification message for 'P' or any state that isn't 'A'
    return status === 'P' || status === 'PENDING' || (status !== 'A' && status !== 'APPROVED' && status !== '');
  });

  courseDropdown = signal<any[]>([]);
  selectedAdditionalDegree = signal<string>('');
  isAdditionalQualSelected = signal<boolean>(false);
  isSavingAdditionalDegree = signal<boolean>(false);
  isAdditionalDegreeSaved = signal<boolean>(false);
  savedAdditionalDegree = signal<any>(null);
  universityDropdown = signal<any[]>([]);
  selectedUniversity = signal<string>('');
  selectedMonth = signal<string>('');
  selectedYear = signal<string>('');

  hasAllFilesSelected = computed(() => {
    const files = this.selectedAppServiceFiles();
    const requirements = this.requiredDocumentsForCurrentService();

    // For GOS, details must also be saved
    if (this.isGOSSelected() && !this.isGOSDetailsSaved()) {
      return false;
    }

    // For Additional Qualification, degree must also be saved
    if (this.isAdditionalQualSelected() && !this.isAdditionalDegreeSaved()) {
      return false;
    }

    return requirements.length > 0 && Object.keys(files).length === requirements.length;
  });

  years: number[] = [];
  months = [
    { name: 'January', value: '01' }, { name: 'February', value: '02' }, { name: 'March', value: '03' },
    { name: 'April', value: '04' }, { name: 'May', value: '05' }, { name: 'June', value: '06' },
    { name: 'July', value: '07' }, { name: 'August', value: '08' }, { name: 'September', value: '09' },
    { name: 'October', value: '10' }, { name: 'November', value: '11' }, { name: 'December', value: '12' }
  ];

  courseOptions: any[] = [];
  universityOptions: any[] = [];
  collegeOptions: any[] = [];

  educationForm: FormGroup = this.fb.group({
    degree: ['', Validators.required],
    courseName: [''],
    otherSubject: [''],
    passMonth: ['', Validators.required],
    passYear: ['', Validators.required],
    university: [''],
    college: ['', Validators.required],
    certificateNo: [''],
    certificateDate: ['']
  });

  documentForm: FormGroup = this.fb.group({
    certificateId: ['', Validators.required],
    file: [null, Validators.required]
  });




  tabs = [
    { id: 'welcome', label: 'Welcome', icon: '👋' },
    { id: 'profile', label: 'My Profile', icon: '👤' },
    { id: 'receipts', label: 'Receipts', icon: '🧾' },
    { id: 'apply-services', label: 'Apply Services', icon: '' }
  ];
  profileTabs = [
    { id: 'personal', label: 'Personal Info' },
    { id: 'contact', label: 'Contact Info' },
    { id: 'educational', label: 'Educational Info' },
    { id: 'documents', label: 'My Documents' }
  ];

  councilService = inject(CouncilMasterService);
  showCouncilModal = signal<boolean>(false);
  councilsList = signal<any[]>([]);
  selectedNocCouncilId = signal<string | null>(null);
  isNocSelected = computed(() => {
    const s = this.activeWizardService() || this.selectedLedger();
    if (!s) return false;
    const lid = this.getLedgerId(s).replace(/\s+/g, '').toUpperCase();
    const name = this.getLedgerName(s).toLowerCase();
    return name.includes('noc') || name.includes('no objection') || lid === 'LED27';
  });

  selectedCouncilAddress = computed(() => {
    const id = this.selectedNocCouncilId();
    if (!id || id === 'null') return '';
    const council = this.councilsList().find((c: any) => (c.councilId || c.id || c.CouncilId) == id);
    if (!council) return '';

    // Prioritize the full 'address' field from the API, fallback to constructed address
    return council.address || council.Address || council.councilAddress || [
      council.address,
      council.address2,
      council.city,
      council.zipCode
    ].filter(p => !!p).join(', ');
  });

  selectedCouncilName = computed(() => {
    const id = this.selectedNocCouncilId();
    if (!id || id === 'null') return '';
    const council = this.councilsList().find((c: any) => (c.councilId || c.id || c.CouncilId) == id);
    return council ? (council.councilName || council.name || council.CouncilName) : '';
  });

  activeTabData = () => this.tabs.find((t: any) => t.id === this.activeTab());
  activeProfileSubTabData = () => this.profileTabs.find((t: any) => t.id === this.activeProfileSubTab());

  setProfileSubTab(id: string) {
    this.activeProfileSubTab.set(id);
    const pid = this.practitionerData()?.practitionerID || this.practitionerData()?.practitionerId;
    if (id === 'documents' && pid) {
      this.loadDocuments(pid);
      this.loadCertificates();
      this.loadApplications(pid);
    }
  }

  getLedgerId(ledger: any): string {
    if (!ledger) return '';
    return String(ledger.feeItemId !== undefined ? ledger.feeItemId : (ledger.ledgerID || ledger.ledgerId || ledger.ledgerid || ledger.id || ''));
  }

  getLedgerName(ledger: any): string {
    if (!ledger) return '';
    return ledger.ledgerName || ledger.feeItemName || ledger.ledgerDescription || '';
  }

  onLedgerChange(event: any) {
    const val = event.target.value;
    if (!val) {
      this.selectedLedger.set(null);
      this.paymentAmount.set(0);
      return;
    }

    const ledger = this.ledgers().find((l: any) => String(this.getLedgerId(l)) === String(val));
    if (ledger) {
      this.selectedLedger.set(ledger);

      // Auto-populate amount if linked
      const fee = ledger.feeAmount || this.findFeeForLedger(val);
      if (fee > 0) {
        this.paymentAmount.set(fee);
      }

      // NOC detection is now handled by computed signal
      this.selectedNocCouncilId.set(null);
    } else {
      this.selectedNocCouncilId.set(null);
    }
  }

  loadCouncils() {
    this.adminService.getAllCouncils().subscribe({
      next: (data: any) => {
        const list = Array.isArray(data) ? data : (data?.result || data?.data || []);
        this.councilsList.set(list);
      },
      error: (err: any) => console.error('Failed to load councils', err)
    });
  }

  confirmCouncilSelection() {
    if (this.selectedNocCouncilId() && this.selectedNocCouncilId() !== 'null') {
      this.showCouncilModal.set(false);
    } else {
      alert('Please select a council to proceed.');
    }
  }

  closeCouncilModal() {
    this.showCouncilModal.set(false);

    // Reset payment selection if cancelled without a council for NOC
    const councilId = this.selectedNocCouncilId();
    if (this.isNocSelected() && (!councilId || councilId === 'null')) {
      this.selectedLedger.set(null);
      this.paymentAmount.set(0);
    }
  }

  private loadRazorpayScript(): Promise<void> {
    return new Promise((resolve, reject) => {
      if ((window as any).Razorpay) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Razorpay SDK failed to load'));
      document.body.appendChild(script);
    });
  }

  loadDocuments(pid: string, applicationId?: string) {
    this.adminService.getPractitionerDocuments(pid, applicationId).subscribe({
      next: (data: any) => {
        const customOrder: { [key: string]: number } = {
          'Final year marks card': 1,
          'PDC certificate': 2,
          'Convocation certificate': 3
        };

        const topLevelAppId = data?.applicationId || data?.ApplicationId || '';
        let apiData = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : (Array.isArray(data?.result) ? data.result : []));

        // If apiData is a flat list of documents (usually when applicationId is passed), 
        // we wrap it in a pseudo-group to maintain compatibility with the rest of the component
        if (applicationId && apiData.length > 0 && !apiData[0].documents) {
          const serviceName = this.activeWizardService()?.ledgerName || 'Current Application';
          apiData = [{
            documentName: serviceName,
            documents: apiData
          }];
        }

        const sortedData = apiData.map((group: any) => ({
          ...group,
          documents: (group.documents || []).map((d: any) => {
            let docUrl = d.documentUrl || d.url || d.documentURL;
            if (docUrl && !docUrl.startsWith('http')) {
              docUrl = `https://localhost:7146/${docUrl.startsWith('/') ? docUrl.substring(1) : docUrl}`;
            }
            return {
              ...d,
              documentUrl: docUrl,
              applicationId: d.applicationId || d.applicationID || d.ApplicationId || topLevelAppId || applicationId
            };
          }).sort((a: any, b: any) => {
            const typeA = a.documentType || '';
            const typeB = b.documentType || '';

            const valA = customOrder[typeA] || 99;
            const valB = customOrder[typeB] || 99;

            if (valA !== valB) return valA - valB;
            return typeA.localeCompare(typeB, undefined, { numeric: true, sensitivity: 'base' });
          })
        }));

        if (applicationId) {
          // Merge application-specific documents into the existing list to maintain global visibility
          this.documentList.update(currentList => {
            const newList = [...currentList];
            const targetAppIdStr = String(applicationId).toLowerCase();

            sortedData.forEach((newGroup: any) => {
              const index = newList.findIndex(g =>
                (g.documentName || '').toLowerCase().trim() === (newGroup.documentName || '').toLowerCase().trim()
              );

              if (index !== -1) {
                // Merge documents: Keep existing docs from OTHER applications, 
                // but replace any existing docs for THIS application with the fresh data
                const otherDocs = (newList[index].documents || []).filter((d: any) => {
                  const docAppId = String(d.applicationId || d.applicationID || d.id || d.registratinID || d.registrationID || d.application_id || d.ApplicationId || '').toLowerCase();
                  return docAppId !== targetAppIdStr;
                });

                newList[index] = {
                  ...newList[index],
                  ...newGroup,
                  documents: [...otherDocs, ...newGroup.documents]
                };
              } else {
                newList.push(newGroup);
              }
            });
            return newList;
          });
        } else {
          this.documentList.set(sortedData);
        }
      },
      error: (err: any) => {
        console.error('Failed to load documents', err);
        if (!applicationId) this.documentList.set([]);
      }
    });
  }

  loadCertificates() {
    this.adminService.getAllCertificates().subscribe({
      next: (data: any) => {
        const list = Array.isArray(data) ? data : (data?.result || []);
        this.certificatesData.set(list);
      },
      error: (err: any) => {
        console.error('Failed to load certificates', err);
      }
    });
  }

  toggleAddDocument() {
    this.isAddingDocument.update((v: any) => !v);
    if (!this.isAddingDocument()) {
      this.documentForm.reset();
      this.selectedDocFile = null;
      this.dynamicDocuments.set([]);
      this.selectedDynamicFiles.set({});
      this.isUploading.set(false);
      this.isUploaded.set(false);
    }
  }

  onDocumentFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.selectedDocFile = file;
      this.documentForm.patchValue({ file: file });
    }
  }

  onDynamicFileSelected(event: any, docId: string) {
    const file = event.target.files[0];
    if (file) {
      this.selectedDynamicFiles.update((files: any) => ({
        ...files,
        [docId]: file
      }));
    }
  }

  saveDocument() {
    const pid = this.practitionerData()?.practitionerID;
    if (!pid) return;

    const { certificateId } = this.documentForm.value;
    const selectedCert = this.certificatesData().find((c: any) => c.id == certificateId);
    const docNameBase = selectedCert ? selectedCert.name : 'Unknown';

    this.isUploading.set(true);

    // Check if we have dynamic documents to upload
    const dynamicDocs = this.dynamicDocuments();
    if (dynamicDocs.length > 0) {
      const selectedFiles = this.selectedDynamicFiles();
      const uploads = dynamicDocs
        .filter((doc: any) => selectedFiles[doc.id])
        .map((doc: any) => {
          const file = selectedFiles[doc.id];
          const docType = doc.docdetailes;
          const docName = docNameBase; // DocumentName as certificate name
          return this.adminService.uploadPractitionerDocument("", pid, docType, file, docName);
        });

      if (uploads.length === 0) {
        alert('Please select at least one document to upload');
        this.isUploading.set(false);
        return;
      }

      forkJoin(uploads).subscribe({
        next: () => {
          this.isUploading.set(false);
          this.isUploaded.set(true);
          this.loadDocuments(pid);
        },
        error: (err: any) => {
          console.error('Bulk upload failed', err);
          alert('Failed to upload some documents. Please try again.');
          this.isUploading.set(false);
        }
      });
    } else {
      // Fallback to single file upload (though UI will hide this if dynamicDocs exist)
      if (this.documentForm.invalid || !this.selectedDocFile) {
        this.documentForm.markAllAsTouched();
        this.isUploading.set(false);
        return;
      }

      const docName = docNameBase;
      const docType = docName;

      this.adminService.uploadPractitionerDocument("", pid, docType!, this.selectedDocFile, docName!).subscribe({
        next: () => {
          this.isUploading.set(false);
          this.isUploaded.set(true);
          this.loadDocuments(pid);
        },
        error: (err: any) => {
          console.error('Upload failed', err);
          alert('Failed to upload document');
          this.isUploading.set(false);
        }
      });
    }
  }

  deleteDocument(docId: string) {
    const pid = this.practitionerData()?.practitionerID;
    if (confirm('Are you sure you want to delete this document?')) {
      this.adminService.deletePractitionerDocument(docId).subscribe({
        next: () => {
          alert('Document deleted successfully');
          if (pid) this.loadDocuments(pid);
        },
        error: (err: any) => {
          console.error('Delete failed', err);
          alert('Failed to delete document');
        }
      });
    }
  }

  onAmountInput(event: any) {
    const val = parseFloat(event.target.value);
    this.paymentAmount.set(isNaN(val) ? 0 : val);
  }

  async initiateRazorpayPayment() {
    const wizardService = this.activeWizardService();
    const app = wizardService ? this.getApplicationForLedger(wizardService.feeItemId || wizardService.ledgerID || wizardService.ledgerId) : null;

    const ledger = this.selectedLedger();
    let ledId = this.getLedgerId(ledger);
    let amt = this.paymentAmount();

    // In wizard flow, use the wizard's service and amount
    if (wizardService && app && !ledId) {
      ledId = wizardService.feeItemId || wizardService.ledgerID || wizardService.ledgerId;
      amt = app.amount || 500; // Default fallback if amount not sent from API
    }

    const isAlreadyPaid = this.isPaid(app) || this.isPaid(this.getApplicationForLedger(ledId));

    if (isAlreadyPaid) {
      alert('Payment for this service is already completed and verified.');
      return;
    }

    if (!ledId || amt <= 0) {
      // Final attempt to find fee if not set
      const fallbackFee = this.findFeeForLedger(ledId);
      if (fallbackFee > 0) {
        amt = fallbackFee;
        this.paymentAmount.set(amt);
      } else {
        if (!wizardService) alert('Please select a service and enter amount.');
        return;
      }
    }

    const payName = wizardService?.ledgerName || this.getLedgerName(ledger) || 'GMC Service';

    // NOC Council Selection Enforcement
    if (this.isNocSelected() && (!this.selectedNocCouncilId() || this.selectedNocCouncilId() === 'null')) {
      this.isProcessingPayment.set(false);
      return;
    }

    this.isProcessingPayment.set(true);
    this.paymentStatus.set(null);

    try {
      await this.loadRazorpayScript();

      const pDataRaw = this.practitionerData();
      const pDataClean = pDataRaw?.result || pDataRaw || {};
      const practitionerId = pDataClean.practitionerID || pDataClean.practitionerId || '';

      const paymentFor = ledId || 'GMC Service'; // Use ID instead of Name for better backend mapping
      const councilId = this.isNocSelected() ? this.selectedNocCouncilId() : '1'; // Default to 1 if not NOC

      // PRIORITY 1: Use the signal-stored ID from the workflow API
      // PRIORITY 2: Fallback to the application record found by ledger ID
      const applicationId = this.currentApplicationId() || app?.applicationId || app?.applicationID || app?.id || app?.registratinID || app?.registrationID || app?.application_id || null;

      console.log('Final Application ID for Order Creation:', applicationId);

      this.adminService.createOrder(amt, practitionerId, paymentFor, councilId, applicationId).subscribe({
        next: (orderRes: any) => {
          const orderId = orderRes?.orderId || orderRes?.result?.orderId || orderRes?.id || orderRes;

          if (!orderId) {
            throw new Error('Failed to create order ID from backend');
          }

          const options = {
            key: environment.razorpayKey,
            amount: this.paymentAmount() * 100, // Amount in paise
            currency: 'INR',
            name: 'GMC Portal',
            description: `Payment for ${payName}`,
            order_id: orderId,
            handler: (response: any) => {
              this.verifyPayment(response);
            },
            prefill: {
              name: this.practitionerData()?.name || '',
              email: this.practitionerData()?.email || '',
              contact: this.practitionerData()?.mobile || ''
            },
            theme: {
              color: '#0077B6'
            },
            modal: {
              ondismiss: () => {
                this.isProcessingPayment.set(false);
              }
            }
          };

          const rzp = new (window as any).Razorpay(options);
          rzp.open();
        },
        error: (err: any) => {
          console.error('Order creation failed', err);
          this.paymentStatus.set({ success: false, message: 'Failed to initiate payment. Please try again.' });
          this.isProcessingPayment.set(false);
        }
      });
    } catch (err) {
      console.error('Razorpay initialization failed', err);
      this.paymentStatus.set({ success: false, message: 'Payment gateway is currently unavailable.' });
      this.isProcessingPayment.set(false);
    }
  }

  private verifyPayment(razorpayResponse: any) {
    console.log('Payment successful, notifying backend...', razorpayResponse);

    const pDataRaw = this.practitionerData();
    const pDataClean = pDataRaw?.result || pDataRaw || {};
    const pid = pDataClean.practitionerID || pDataClean.practitionerId || '';

    const wizardService = this.activeWizardService();
    const ledger = this.selectedLedger();
    const ledId = wizardService ? (wizardService.feeItemId || wizardService.ledgerID || wizardService.ledgerId) : this.getLedgerId(ledger);
    const app = wizardService ? this.getApplicationForLedger(ledId) : null;
    const appId = app?.applicationId || app?.applicationID || app?.id || app?.registratinID || app?.registrationID || app?.application_id || app?.ApplicationId || '';

    const webhookPayload = {
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: razorpayResponse.razorpay_payment_id,
            order_id: razorpayResponse.razorpay_order_id,
            amount: Math.round(this.paymentAmount() * 100), // Ensure integer paise
            status: "captured",
            notes: {
              practitionerID: pid,
              paymentFor: ledId,
              applicationId: appId,
              ApplicationId: appId,
              councilId: this.isNocSelected() ? this.selectedNocCouncilId() : '',
              councilName: this.isNocSelected() ? this.selectedCouncilName() : '',
              deliveryAddress: this.isNocSelected() ? this.selectedCouncilAddress() : ''
            }
          }
        }
      }
    };

    // Notify the webhook - this is now the only API call used to finalize payment
    this.adminService.hitPaymentWebhook(webhookPayload).subscribe({
      next: (res: any) => {
        console.log('Webhook hit successfully', res);
        alert('Payment Verified Successfully');
        this.paymentStatus.set({ success: true, message: 'Payment Verified Successfully' });
        this.lastPaymentTransactionId.set(razorpayResponse.razorpay_payment_id);

        // Update local application status immediately to prevent 'asking again'
        const activeService = this.activeWizardService();
        if (activeService) {
          const lid = String(this.getLedgerId(activeService)).toLowerCase().replace('led', '').trim();
          this.applicationsList.update((list: any[]) => list.map((app: any) => {
            const appLid = String(this.getLedgerId(app)).toLowerCase().replace('led', '').trim();
            if (appLid === lid || (app.applicationId && app.applicationId === appId)) {
              return {
                ...app,
                paymentStatus: 'A',
                paymentstatus: 'A',
                PaymentStatus: 'A',
                paymetstatus: 'A',
                paymetStatus: 'A',
                applicationStatus: 'A' // Force to approved state to enable step 5
              };
            }
            return app;
          }));
        }

        // Refresh official data from server immediately
        this.loadApplications(pid);

        // Task 1: Show Payment Verified Successfully in Step 4
        // We stay in Step 4 for a few seconds to show the success card
        if (this.activeWizardService()) {
          this.paymentStatus.set({ success: true, message: 'Payment Verified Successfully' });
          
          // Task 2: Automatically move to Step 5 after a brief delay
          setTimeout(() => {
            if (this.activeWizardService()) {
              this.currentWizardStep.set(5); 
              this.loadApplications(pid);
              this.loadPaymentDetails(); 
              this.autoPollReceipt();
              this.paymentStatus.set(null); // Clear only after moving to step 5
            }
          }, 2500);
        } else {
          this.paymentStatus.set({ success: true, message: 'Payment Verified Successfully' });
          this.setActiveTab('receipts');
          this.loadPaymentDetails();
          // Delay clearing for non-wizard too
          setTimeout(() => this.paymentStatus.set(null), 3000);
        }
        
        this.isProcessingPayment.set(false);
        this.selectedLedger.set(null);
        this.paymentAmount.set(0);
      },
      error: (err: any) => {
        console.error('Webhook notification failed', err);
        // Providing clear error feedback if the webhook fails
        this.paymentStatus.set({ success: false, message: 'Payment confirmed but record update failed. Please contact support.' });
        this.isProcessingPayment.set(false);
      }
    });
  }

  private autoPollReceipt() {
    const service = this.activeWizardService();
    const app = service ? this.getApplicationForLedger(service.feeItemId || service.ledgerID || service.ledgerId || service.ledgerid) : null;
    const appId = app?.applicationId || app?.applicationID || app?.id || app?.registratinID || app?.registrationID || app?.application_id;

    let attempts = 0;
    const maxAttempts = 12; // Try for 36 seconds
    const intervalId = setInterval(() => {
      attempts++;
      this.loadPaymentDetails(appId);

      const receipt = this.activeWizardReceipt();
      if (receipt) {
        clearInterval(intervalId);
        // Polling stopped. User can now manually view/print receipt and certificate from the UI.
        console.log('Receipt record found during polling. Ready for manual interaction.');
      } else if (attempts >= maxAttempts || this.currentWizardStep() !== 5 || !this.activeWizardService()) {
        clearInterval(intervalId);
      }
    }, 3000);
  }

  private isPollingVerification = false;
  private autoPollVerificationStatus() {
    if (this.isPollingVerification) return;

    const pid = this.practitionerData()?.practitionerID || this.practitionerData()?.practitionerId;
    if (!pid) return;

    this.isPollingVerification = true;

    const intervalId = setInterval(() => {
      const step = this.currentWizardStep();
      const service = this.activeWizardService();
      if (!service) {
        clearInterval(intervalId);
        this.isPollingVerification = false;
        return;
      }

      const app = this.findAppForWizard();
      const isVerified = this.isVerified(app);
      const isPaid = this.isPaid(app);

      // Condition 1: If in Step 3 and verified -> Stop and move to 4
      if (step === 3 && isVerified) {
        clearInterval(intervalId);
        this.isPollingVerification = false;
        this.loadApplications(pid);
        this.currentWizardStep.set(4);
        return;
      }

      // Condition 2: If in Step 4 and paid -> Show Success then move to 5
      if (step === 4 && isPaid) {
        // We don't clear the interval immediately to keep showing the success card
        // But we trigger the transition
        setTimeout(() => {
          if (this.currentWizardStep() === 4) {
            this.currentWizardStep.set(5);
            this.autoPollReceipt();
          }
        }, 3000);

        clearInterval(intervalId);
        this.isPollingVerification = false;
        this.loadApplications(pid);
        return;
      }

      // Condition 3: If step changed away from 3/4 -> Stop
      if (step !== 3 && step !== 4) {
        clearInterval(intervalId);
        this.isPollingVerification = false;
        return;
      }

      this.loadApplications(pid);
    }, 5000);
  }


  getFilteredPersonalData() {
    let data = this.practitionerData();
    if (!data) return [];
    if (data.result) data = data.result;

    const excludedFields = [
      'createdOn', 'createdBy', 'photo', 'thumb', 'sign', 'barcode',
      'id', 'roleId', 'password', 'practitionerId', 'practitionerID',
      'countryId', 'stateId', 'councilId', 'districtId'
    ];

    const dateFields = ['birthDate', 'registrationDate', 'validUpTo', 'councilRegistrationDate', 'oldRegDate'];

    return Object.entries(data)
      .filter(([key]) => !excludedFields.includes(key))
      .map(([key, value]) => {
        let formattedValue = value;

        // Format date fields
        if (dateFields.includes(key) && value) {
          const date = new Date(String(value));
          if (!isNaN(date.getTime())) {
            const day = String(date.getDate()).padStart(2, '0');
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const year = date.getFullYear();
            formattedValue = `${day}-${month}-${year}`;
          }
        }

        // Format status fields
        if ((key.toLowerCase().includes('status') || key.toLowerCase() === 'vote') && value && String(value).length === 1) {
          formattedValue = this.getStatusLabel(String(value));
        }

        return {
          label: this.formatLabel(key),
          value: formattedValue
        };
      });
  }

  getFilteredAddressData(type: 'R' | 'P') {
    let data = type === 'R' ? this.resAddress() : this.profAddress();
    if (!data) return [];
    
    // Handle nested result or array
    if (data.result) data = data.result;
    if (Array.isArray(data)) data = data[0];
    if (!data || typeof data !== 'object') return [];

    const excludedFields = ['clientID', 'addressType', 'country', 'state', 'district', 'id', 'Id', 'ID'];

    // Define custom order and labels for better UX
    const fieldMapping: { [key: string]: string } = {
      'address1': 'Address Line 1',
      'address2': 'Address Line 2',
      'city': 'City',
      'districtName': 'District',
      'stateName': 'State',
      'countryName': 'Country',
      'zip': 'Pin Code',
      'phone1': 'Phone 1',
      'phone2': 'Phone 2',
      'placeType': 'Place Type'
    };

    return Object.entries(data)
      .filter(([key]) => !excludedFields.includes(key) && data[key])
      .map(([key, value]) => ({
        label: fieldMapping[key] || this.formatLabel(key),
        value: value
      }));
  }


  formatLabel(key: string): string {
    // Handle specific cases or generic camelCase
    if (key.toLowerCase() === 'zip') return 'Pin Code';

    const result = key.replace(/([A-Z])/g, " $1");
    return result.charAt(0).toUpperCase() + result.slice(1).trim();
  }

  setActiveTab(tabId: string) {
    this.activeTab.set(tabId);

    // Reset wizard state when switching tabs manually via sidebar
    this.activeWizardService.set(null);

    // Persist tab in URL and clear serviceId to ensure grid is shown
    const queryParams: any = {
      tab: tabId,
      serviceId: null
    };

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: queryParams,
      queryParamsHandling: 'merge'
    });

    const pid = this.practitionerData()?.practitionerID;
    if (tabId === 'receipts') {
      this.loadPaymentDetails();
    }
    if (tabId === 'apply-services' && pid) {
      this.loadApplications(pid);
      this.loadDocuments(pid);
    }
  }

  getStatusLabel(status: string): string {
    const s = (status || 'P').toUpperCase();
    if (s === 'A') return 'Approved';
    if (s === 'R') return 'Rejected';
    return 'In Progress';
  }

  getStatusClass(status: string): string {
    const s = (status || 'P').toUpperCase();
    if (s === 'A') return 'success';
    if (s === 'R') return 'danger';
    return 'warning';
  }

  loadApplications(pid: string) {
    this.adminService.getApplications(pid).subscribe({
      next: (data: any) => {
        const list = Array.isArray(data) ? data : (data?.data || (Array.isArray(data?.result) ? data.result : []));

        // Sort by ID descending to ensure the latest application is prioritized
        const sortedList = [...list].sort((a: any, b: any) => {
          const idA = String(a.applicationId || a.applicationID || a.id || '').toUpperCase();
          const idB = String(b.applicationId || b.applicationID || b.id || '').toUpperCase();
          return idB.localeCompare(idA);
        });

        // Enrich applications with ledgerNames from the serviceLedgers list if missing
        const enrichedList = sortedList.map((app: any) => {
          if (!app.ledgerName && !app.serviceName) {
            const service = this.serviceLedgers().find((s: any) =>
              s.ledgerID === app.ledgerID || s.ledgerID === app.ledgerId ||
              s.ledgerId === app.ledgerID || s.ledgerId === app.ledgerId
            );
            if (service) {
              return { ...app, ledgerName: service.ledgerName };
            }
          }
          return app;
        });

        this.applicationsList.set(enrichedList);
      },
      error: (err: any) => console.error('Failed to load applications', err)
    });
  }

  getApplicationDocuments(ledgerName: string, targetApplicationId?: any): any[] {
    const docs = this.documentList();
    if (!docs || docs.length === 0) return [];

    const searchName = (ledgerName || '').toLowerCase().trim();
    const group = docs.find((g: any) => {
      const docName = (g.documentName || '').toLowerCase().trim();
      // Improved matching: handles long names and partial matches
      return docName === searchName ||
        (searchName.length > 5 && docName.includes(searchName)) ||
        (docName.length > 5 && searchName.includes(docName)) ||
        // Specific case for Additional Qualification which often has long descriptions
        (searchName.includes('additional qualification') && docName.includes('additional qualification'));
    });

    if (!group || !group.documents) return [];

    if (targetApplicationId) {
      const targetIdStr = String(targetApplicationId).toLowerCase();
      return group.documents.filter((d: any) => {
        const docAppId = String(d.applicationId || d.applicationID || d.id || d.registratinID || d.registrationID || d.application_id || d.ApplicationId || '').toLowerCase();
        return docAppId === targetIdStr;
      });
    }

    return group.documents;
  }

  getApplicationForLedger(ledgerID: string): any {
    if (!ledgerID) return null;
    const targetLedgerId = String(ledgerID).toLowerCase().replace('led', '').trim();

    const matches = this.applicationsList().filter((app: any) => {
      // 1. Try ID matching (normalized)
      const appLid = String(app.ledgerID || app.ledgerId || app.ledgerid || app.feeItemId || app.FeeItemID || '').toLowerCase().replace('led', '').trim();
      if (appLid && targetLedgerId && appLid === targetLedgerId) return true;

      // 2. Try Name matching (fallback)
      const appName = (app.ledgerName || app.serviceName || app.ledgerDescription || app.ServiceName || '').toLowerCase().trim();

      // Find the service name for the target ledger to compare
      const service = this.serviceLedgers().find(s =>
        String(s.ledgerID || s.ledgerId || s.ledgerid || s.feeItemId || s.id || '').toLowerCase().replace('led', '').trim() === targetLedgerId
      );
      const searchName = (service?.ledgerName || service?.name || '').toLowerCase().trim();

      if (appName && searchName) {
        if (appName === searchName || appName.includes(searchName) || searchName.includes(appName)) return true;
      }

      return false;
    });

    if (matches.length === 0) {
      console.log(`[getApplicationForLedger] No matches found for LedgerID: ${ledgerID}`);
      return null;
    }

    // Sort by progression score and then by date
    const getProgressionScore = (app: any) => {
      const getS = (v: any) => (v || 'N').toString().toUpperCase().trim();
      const appS = getS(app.applicationStatus || app.ApplicationStatus || app.applicationstatus || app.application_status || app.Application_Status);
      const docS = getS(app.documentStatus || app.DocumentStatus || app.documentstatus || app.document_status || app.Document_Status);
      const payS = getS(app.paymentStatus || app.PaymentStatus || app.paymentstatus || app.payment_status || app.Payment_Status || app.paid || app.paymetstatus || app.paymetStatus);

      // Score 105+: Explicitly paid or success
      if (payS === 'A' || payS === 'PAID' || payS === 'SUCCESS' || payS === 'TRUE' || payS === 'YES' || payS === '1') return 105;

      // Score 100: Application fully completed/approved (implies paid)
      if (appS === 'A' || appS === 'APPROVED' || appS === 'C' || appS === 'COMPLETED') return 100;

      if (payS === 'P' || payS === 'PENDING') return 90;
      if (docS === 'A' || docS === 'APPROVED') return 80;
      if (docS === 'P' || docS === 'PENDING') return 70;
      return 10;
    };

    matches.sort((a: any, b: any) => {
      const scoreA = getProgressionScore(a);
      const scoreB = getProgressionScore(b);
      if (scoreA !== scoreB) return scoreB - scoreA;

      const dateA = new Date(a.appliedDate || a.createdDate || a.createdOn || 0).getTime();
      const dateB = new Date(b.appliedDate || b.createdDate || b.createdOn || 0).getTime();
      return dateB - dateA;
    });

    return matches[0];
  }

  applyForService(service: any) {
    const userId = this.practitionerData()?.practitionerID || this.practitionerData()?.practitionerId;
    if (!userId) {
      alert('Please log in to apply for services.');
      return;
    }

    const lid = String(service.ledgerID || service.ledgerId || service.ledgerid || service.feeItemId || service.id || '');
    if (!lid) {
      alert('Could not identify the service to apply for.');
      return;
    }

    this.isApplying.set(true);
    this.adminService.applyForService(userId, lid).subscribe({
      next: (res: any) => {
        this.isApplying.set(false);
        this.selectedService.set(service);
        this.activeWizardService.set(service);
        this.currentApplicationId.set(res.applicationId || null);

        // Refresh data and ensure immediate availability
        const newApp = res?.result || res?.data || res;
        if (newApp) {
          // Add ledger info and initial status fields to ensure immediate 'View Progress' visibility
          if (!newApp.ledgerID && !newApp.ledgerId && !newApp.ledgerid) {
            newApp.ledgerID = service.ledgerID;
          }
          this.applicationsList.update((list: any[]) => {
            const existing = list.find((a: any) => (a.applicationId || a.applicationID) === (newApp.applicationId || newApp.applicationID));
            if (existing) {
              return list.map((a: any) => (a.applicationId || a.applicationID) === (newApp.applicationId || newApp.applicationID) ? { ...a, ...newApp } : a);
            }
            return [{ ...newApp }, ...list];
          });
        }

        this.loadApplications(userId);
        this.loadDocuments(userId);

        // Configure documents and transition to correct step
        this.configureRequiredDocuments(service);

        // Use the step directly from the backend but strictly enforce Step 5 only if status is 'C'
        let step = res.step || this.evaluateWizardState(service);

        // Check status of the best available application for this service
        const bestApp = this.getApplicationForLedger(lid);
        const bestStatus = (bestApp?.applicationStatus || bestApp?.ApplicationStatus || '').toString().toUpperCase();
        const isCompleted = bestStatus === 'C' || bestStatus === 'A' || bestStatus === 'APPROVED' || bestStatus === 'COMPLETED';

        if (step >= 5 && !isCompleted) {
          step = 4;
        }
        if (step > 5) step = 5;
        this.currentWizardStep.set(step);

        // Auto-poll receipt if we land on Step 5
        if (step === 5) {
          setTimeout(() => this.autoPollReceipt(), 500);
        }

        // Clear previous selections
        this.selectedAppServiceFiles.set({});
      },
      error: (err) => {
        this.isApplying.set(false);
        console.error('Apply failed', err);
        alert('Failed to apply for service. Please try again.');
      }
    });
  }

  onServiceActionClick(service: any) {
    const status = this.getServiceProgressStatus(service);
    const lid = this.getLedgerId(service);
    console.log(`Service action clicked. Status: ${status}, Ledger: ${lid}`);

    if (status === 'Not Applied') {
      this.applyForService(service);
    } else {
      // For 'Completed' or 'In Progress', go to wizard
      // Wizard now handles 'Completed' by asking for a fresh application
      this.selectServiceForWizard(service);
    }
  }

  onAppServiceFileSelected(event: any, docId: string) {
    const file = event.target.files[0];
    if (file) {
      this.selectedAppServiceFiles.update(files => ({
        ...files,
        [docId]: file
      }));
    }
  }

  saveAppServiceDocuments() {
    const userId = this.auth.currentUser()?.id;
    const pData = this.practitionerData();
    const activeService = this.activeWizardService();
    const app = this.getApplicationForLedger(activeService?.ledgerID);

    const applicationId = this.currentApplicationId() || app?.applicationId || app?.applicationID || app?.id || app?.registratinID || app?.registrationID || app?.application_id;
    const pid = pData?.practitionerID || pData?.practitionerId || userId;

    if (!userId || !applicationId) {
      alert('Application session not found. Please try applying again.');
      return;
    }

    const files = this.selectedAppServiceFiles();
    const requirements = this.requiredDocumentsForCurrentService();

    // Check if we have everything (either local or backend)
    if (!this.hasAllRequiredInputs()) {
      alert('Please select all required documents before saving.');
      return;
    }

    this.isSavingAppDocs.set(true);
    this.executeDocumentUploads(requirements, files, applicationId, pid, activeService, userId);
  }

  saveGOSAdditionalDetails() {
    const pData = this.practitionerData();
    const activeService = this.activeWizardService();
    const app = this.getApplicationForLedger(activeService?.ledgerID);
    const userId = this.auth.currentUser()?.id;

    const applicationId = this.currentApplicationId() || app?.applicationId || app?.applicationID || app?.id || app?.registratinID || app?.registrationID || app?.application_id;
    const pid = pData?.practitionerID || pData?.practitionerId || userId;
    const ledgerId = activeService?.ledgerID || activeService?.ledgerId;
    const reason = this.gosReason();
    const address = this.gosAddress();

    if (!reason || !address) {
      alert('Please provide both the reason and destination address for GOS certificate.');
      return;
    }

    if (!applicationId || !pid || !ledgerId) {
      alert('Application session not found. Please try again.');
      return;
    }

    this.isSavingGOSDetails.set(true);
    this.adminService.saveGOSDetails(applicationId, pid, ledgerId, reason, address).subscribe({
      next: () => {
        this.isSavingGOSDetails.set(false);
        this.isGOSDetailsSaved.set(true);
        alert('Reason and Address saved successfully. You can now proceed to upload certificates.');
      },
      error: (err) => {
        console.error('Failed to save GOS details', err);
        this.isSavingGOSDetails.set(false);
        alert('Failed to save certificate details. Please try again.');
      }
    });
  }

  loadCourseDropdown() {
    this.adminService.getCourseDropdown().subscribe({
      next: (data: any) => {
        const list = Array.isArray(data) ? data : (data?.result || data?.data || []);
        this.courseDropdown.set(list);
      },
      error: (err) => console.error('Failed to load course dropdown', err)
    });
  }

  loadUniversityDropdown() {
    this.adminService.getUniversitiesDropdown().subscribe({
      next: (data: any) => {
        const list = Array.isArray(data) ? data : (data?.result || data?.data || []);
        this.universityDropdown.set(list);
      },
      error: (err) => console.error('Failed to load university dropdown', err)
    });
  }

  getMonthName(val: any): string {
    if (!val) return '';
    const sVal = String(val).padStart(2, '0');
    const month = this.months.find(m => m.value === sVal);
    return month ? month.name : val;
  }

  saveAdditionalDegreeDetails() {
    const pData = this.practitionerData();
    const activeService = this.activeWizardService();
    const app = this.getApplicationForLedger(activeService?.ledgerID);
    const userId = this.auth.currentUser()?.id;

    const applicationId = app?.applicationId || app?.applicationID || app?.id || app?.registratinID || app?.registrationID || app?.application_id;
    const pid = pData?.practitionerID || pData?.practitionerId || userId;
    const ledgerId = activeService?.ledgerID || activeService?.ledgerId;
    const degreeId = this.selectedAdditionalDegree();
    const universityId = this.selectedUniversity();
    const month = this.selectedMonth();
    const year = this.selectedYear();

    if (!degreeId || !universityId || !month || !year) {
      alert('Please complete all fields.');
      return;
    }

    if (!applicationId || !pid || !ledgerId) {
      alert('Application session not found. Please try again.');
      return;
    }

    this.isSavingAdditionalDegree.set(true);
    this.adminService.saveAdditionalDegree(applicationId, pid, ledgerId, degreeId, universityId, month, year).subscribe({
      next: () => {
        this.isSavingAdditionalDegree.set(false);
        this.isAdditionalDegreeSaved.set(true);
        // Fetch saved info to display
        this.adminService.getAdditionalDegree(degreeId, applicationId, pid).subscribe({
          next: (saved: any) => this.savedAdditionalDegree.set(saved),
          error: (err) => console.error('Failed to fetch saved degree', err)
        });
        alert('Degree details saved successfully. You can now proceed to upload certificates.');
      },
      error: (err) => {
        console.error('Failed to save additional degree', err);
        this.isSavingAdditionalDegree.set(false);
        alert('You are not eligible to apply again for this course as the certificate has already been issued.');
      }
    });
  }

  checkExistingAdditionalDegree() {
    const activeService = this.activeWizardService();
    const app = this.getApplicationForLedger(activeService?.ledgerID || 'LED6');
    const applicationId = app?.applicationId || app?.applicationID || app?.id || app?.registratinID || app?.registrationID || app?.application_id;
    const pData = this.practitionerData();
    const userId = this.auth.currentUser()?.id;
    const pid = pData?.practitionerID || pData?.practitionerId || userId;

    if (applicationId && pid) {
      this.adminService.getAdditionalDegreeDetailsByLedger('LED6', applicationId, pid).subscribe({
        next: (saved: any) => {
          if (saved && (saved.courseName || saved.courseId)) {
            this.savedAdditionalDegree.set(saved);
            this.isAdditionalDegreeSaved.set(true);
            if (saved.courseId) this.selectedAdditionalDegree.set(saved.courseId);
          }
        },
        error: (err) => console.warn('No existing additional degree details found via ledger', err)
      });
    }
  }

  private executeDocumentUploads(requirements: any[], files: any, applicationId: string, pid: string, activeService: any, userId: any) {
    // Only upload files that are actually selected locally
    const uploads = requirements
      .filter(req => !!files[req.id])
      .map(req => {
        const file = files[req.id];
        const docType = req.type;
        const docName = activeService?.ledgerName || req.fileName;
        return this.adminService.uploadPractitionerDocument(applicationId, pid, docType, file, docName);
      });

    if (uploads.length === 0) {
      this.isSavingAppDocs.set(false);
      // Stay on Step 2; canGoToNextStep will enable the footer button if status is P
      this.currentWizardStep.set(2);
      return;
    }

    forkJoin(uploads).subscribe({
      next: (responses: any[]) => {
        this.isSavingAppDocs.set(false);
        this.loadDocuments(userId, applicationId); // Refresh specific application documents
        this.loadApplications(userId); // Refresh applications list

        // After upload, stay on Step 2 to allow the user to see the 'Proceed to Verification' button enabled
        // unless the server explicitly instructs to move to a different step
        const lastResponse = responses[responses.length - 1];
        const serverStep = lastResponse?.step || lastResponse?.data?.step || 3;
        this.currentWizardStep.set(Number(serverStep));
      },
      error: (err) => {
        console.error('Document upload failed', err);
        this.isSavingAppDocs.set(false);
        alert('Failed to upload some documents. Please try again.');
      }
    });
  }

  resetApplication() {
    this.selectedService.set(null);
    this.selectedAppServiceFiles.set({});
  }

  generateReceipt(receiptNo: string) {
    if (!receiptNo) {
      alert('Receipt Number is missing.');
      return;
    }

    // Using generateCashbookReceipt as it's the professional server-side PDF generator
    this.adminService.generateCashbookReceipt(receiptNo).subscribe({
      next: (blob: any) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Receipt_${receiptNo}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err) => {
        console.error('Failed to generate receipt', err);
        alert('Failed to generate receipt PDF.');
      }
    });
  }

  printCertificate(receipt: any) {
    // Handle both object and string (ID)
    // Priority: renewalId -> renewalID -> applicationId -> applicationID -> id
    const rid = typeof receipt === 'object' ? 
      (receipt.renewalId || receipt.renewalID || receipt.applicationId || receipt.applicationID || receipt.id || receipt.registratinID || receipt.registrationID) : 
      receipt;
    const pid = this.auth.currentUser()?.id;

    if (!rid || !pid) {
      alert('Required data (ID or User ID) is missing.');
      return;
    }

    // Security guard: Check if this service supports certificates before calling API
    const ledgerName = typeof receipt === 'object' ? (receipt.ledgerDescription || receipt.feeItemname || receipt.type) : '';
    if (ledgerName && !this.hasCertificate(ledgerName)) {
      alert('Your application has been approved and your name has been successfully updated in our records.');
      return;
    }

    this.adminService.printCertificate(rid, pid).subscribe({
      next: (blob: any) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Certificate_${rid}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: (err) => {
        console.error('Failed to print certificate', err);
        alert('Failed to generate certificate PDF.');
      }
    });
  }

  loadPaymentDetails(appId?: string) {
    const userId = this.auth.currentUser()?.id;
    if (userId) {
      this.adminService.getPaymentDetails(userId, appId).subscribe({
        next: (data: any) => {
          const records = Array.isArray(data) ? data : (data?.data || (Array.isArray(data?.result) ? data.result : []));

          // If polling for a specific appId, we merge with existing list or prioritize the new record
          this.receiptsList.set(records.map((item: any) => {
            const rawName = item.ledgerDescription || item.feeItemname || item.type || '';
            const supportsCert = this.hasCertificate(rawName);
            const displayName = (rawName.toLowerCase().includes('certificate') || !supportsCert) ? rawName : rawName + ' Certificate';
            return {
              ...item,
              displayName: displayName,
              certificateIssued: item.certificateIssued ? this.getStatusLabel(item.certificateIssued) : (item.certificateissued ? this.getStatusLabel(item.certificateissued) : '-')
            };
          }));
        },
        error: (err) => {
          console.error('Error fetching payment details:', err);
        }
      });
    }
  }







  setupAddressListeners() {
    // Methods related to editing addresses have been removed as the profile is now read-only.
  }

  refreshAllServiceStatuses(userId: string, services: any[]) {
    if (!userId || !services.length) return;

    const statusCalls = services.map(s => {
      const lid = String(s.feeItemId || s.ledgerID || s.ledgerId || s.id || '');
      return this.adminService.checkServiceStatus(userId, lid).pipe(
        catchError(() => of(null)),
        map(res => ({ lid, res }))
      );
    });

    forkJoin(statusCalls).subscribe(results => {
      // Update applicationsList (Authoritative for previous progress)
      this.applicationsList.update(list => {
        const newList = [...list];
        results.forEach(({ lid, res }) => {
          if (!res) return;
          const r = res as any;

          // Match by Application ID first
          const appId = r.applicationId || r.applicationID;
          if (appId) {
            const idx = newList.findIndex(a => (a.applicationId || a.applicationID) === appId);
            if (idx > -1) {
              newList[idx] = { ...newList[idx], ...r };
            } else {
              newList.push({ ...r, ledgerID: lid });
            }
          } else if (r.showButton) {
            const idx = newList.findIndex(a => String(a.ledgerID || a.ledgerId || a.ledgerid || a.feeItemId || '') === lid);
            if (idx > -1) {
              newList[idx] = { ...newList[idx], ...r };
            }
          }
        });
        return newList;
      });

      // ALSO update serviceLedgers to reflect status/buttons in the main grid
      this.serviceLedgers.update(ledgers => ledgers.map(s => {
        const match = results.find(r => r.lid === String(s.feeItemId || s.ledgerID || s.ledgerId || s.id));
        if (match && match.res) {
          const r = match.res as any;
          return {
            ...s,
            status: r.status || r.applicationStatus || r.ApplicationStatus || s.status,
            showButton: r.showButton || r.showbutton || s.showButton
          };
        }
        return s;
      }));
    });
  }

  private router = inject(Router);
  private route = inject(ActivatedRoute);

  loadPractitionerData() {
    const userId = this.auth.currentUser()?.id;
    if (userId) {
      this.loadCouncils();

      // Load applications and documents immediately for dashboard persistence
      this.loadApplications(userId);
      this.loadDocuments(userId);

      this.adminService.getPractitionerById(userId).subscribe({
        next: (data: any) => {
          this.practitionerData.set(data);
          this.isLoading.set(false);
          const pid = data?.practitionerID || data?.practitionerId || userId;

          // Fetch Addresses using Practitioner ID (clientId)
          this.adminService.getAddress(pid, 'R').subscribe(addrData => {
            const res = (addrData as any)?.result || addrData;
            this.resAddress.set(res);
          });

          this.adminService.getAddress(pid, 'P').subscribe(addrData => {
            const prof = (addrData as any)?.result || addrData;
            this.profAddress.set(prof);
          });

          // Fetch Education using Practitioner ID
          this.loadEducation(pid);

          if (pid) {
            // Load using practitionerID (P2026...) which is the correct key for documents/apps
            this.loadApplications(pid);
            this.loadDocuments(pid);
          }
        },
        error: (err) => {
          this.error.set('Failed to load practitioner profile data.');
          this.isLoading.set(false);
          console.error('Error fetching practitioner data:', err);
        }
      });
    }
  }

  ngOnInit() {
    this.loadPractitionerData();

    // Initialize years
    const currentYear = new Date().getFullYear();
    const yearList = [];
    for (let i = currentYear; i >= 1950; i--) {
      yearList.push(i);
    }
    this.years = yearList;

    const userId = this.auth.currentUser()?.id;
    if (userId) {
      this.loadCourseDropdown();
      this.loadUniversityDropdown();

      forkJoin({
        paymentLedgers: this.adminService.getPaymentLedgers().pipe(catchError(() => of([]))),
        ledgerNames: this.adminService.getLedgerNames().pipe(catchError(() => of([])))
      }).subscribe(({ paymentLedgers, ledgerNames }: any) => {
        // 1. Set Ledgers first (master fee data)
        const pList = Array.isArray(paymentLedgers) ? paymentLedgers : (paymentLedgers?.result || paymentLedgers?.data || []);
        this.ledgers.set(pList);

        // 2. Process Ledger Names (Apply Services)
        let listArr = Array.isArray(ledgerNames) ? ledgerNames : (ledgerNames?.result || ledgerNames?.data || []);

        // Filter out specified names
        const namesToRemove = [
          'RENEWAL 30TH JUNE SERIVE',
          'RENEWAL AFTER 30TH JUNE',
          'CME REGISTRATION',
          'TEMPORARY REGISTRATION',
          'NO OBJECTION FOR PRC',
          'No Objection Certificate For PRC',
          'CME PROGRAM RECEIPT',
          'Re-entering the name in the Register',
          'Permanent Registration for State Medical Institute',
          'Permanent Registration for Foreign Medical Graduates',
          'Permanent Registration for Foreign Medical Institute',
          'Foreign Medical Institute Graduates',
          'Provisional Certificate for State Medical Graduates',
          'Provisional Certificate Foreigne Medical Graduates',
          'Issue of a certified copy of an entry in the register'
        ].map(n => n.toLowerCase());

        listArr = listArr.filter((item: any) => {
          const name = (item.ledgerName || '').toLowerCase();
          return !namesToRemove.some(toRemove => name.includes(toRemove));
        });

        // Custom Sort: F, N, G, C, R, L, B
        const orderMap: { [key: string]: number } = {
          'F': 1, 'N': 2, 'G': 3, 'C': 4, 'R': 5, 'L': 6, 'B': 7
        };

        listArr.sort((a: any, b: any) => {
          const nameA = (a.ledgerName || '').trim();
          const nameB = (b.ledgerName || '').trim();

          // Absolute priority for "recording change of name"
          const targetName = 'For recording change of name in the register';
          if (nameA.includes(targetName)) return -1;
          if (nameB.includes(targetName)) return 1;

          const charA = nameA.charAt(0).toUpperCase();
          const charB = nameB.charAt(0).toUpperCase();

          const posA = orderMap[charA] || 99;
          const posB = orderMap[charB] || 99;

          if (posA !== posB) return posA - posB;
          return nameA.localeCompare(nameB);
        });

        // Enrich with feeAmount correctly using the now-loaded ledgers master
        const enriched = listArr.map((s: any) => {
          const lid = s.feeItemId || s.ledgerID || s.ledgerId || s.id;
          const fee = this.findFeeForLedger(lid);
          return { ...s, feeAmount: fee || s.feeAmount || 0 };
        });

        this.serviceLedgers.set(enriched);

        // AUTHORITATIVE SYNC: Fetch ground truth button labels for all services via check-status API
        this.refreshAllServiceStatuses(userId, enriched);

        // Restore state from URL query parameters
        const params = this.route.snapshot.queryParams;
        if (params['tab']) {
          this.activeTab.set(params['tab']);

          if (params['tab'] === 'apply-services' && params['serviceId']) {
            const serviceId = params['serviceId'];
            const service = enriched.find((s: any) =>
              String(s.feeItemId || s.ledgerID || s.ledgerId || s.id) === String(serviceId)
            );
            if (service) {
              this.selectServiceForWizard(service);
            }
          }
        }
      });

      // Load certificates early for Apply Services mapping
      this.loadCertificates();

      // Listen for certificate selection to fetch dynamic documents
      this.documentForm.get('certificateId')?.valueChanges.subscribe(certId => {
        if (certId) {
          const selectedCert = this.certificatesData().find(c => c.id == certId);

          // Special handling for Provisional Certificate for State Medical Graduates
          if (selectedCert && selectedCert.name && selectedCert.name.includes('Provisional Certificate for State Medical Graduates')) {
            this.dynamicDocuments.set([
              { id: 'photo', docdetailes: '1.Photo' },
              { id: 'address_proof', docdetailes: '2.Address proof either Aadhaar, Passport or Election ID' },
              { id: 'sslc_marks', docdetailes: '3.SSLC Markscard (For DOB Verification)' },
              { id: 'final_marks', docdetailes: '4.Final year MarksCard' }
            ]);
            this.selectedDynamicFiles.set({});
            return;
          }

          if (selectedCert && selectedCert.typeid) {
            this.adminService.getDocumentsForServices(selectedCert.typeid).subscribe({
              next: (docs: any) => {
                this.dynamicDocuments.set(docs || []);
                this.selectedDynamicFiles.set({});
              },
              error: (err: any) => {
                console.error('Failed to fetch dynamic documents', err);
                this.dynamicDocuments.set([]);
              }
            });
          }
        } else {
          this.dynamicDocuments.set([]);
          this.selectedDynamicFiles.set({});
        }
      });
    } else {
      this.error.set('User identifier not found in session.');
      this.isLoading.set(false);
    }
  }

  loadEducation(userId: string) {
    this.adminService.getCourses().subscribe({
      next: (courses: any) => {
        const courseList = Array.isArray(courses) ? courses : (courses?.result || courses?.data || []);
        this.courseOptions = courseList.map((c: any) => ({
          id: c.courseId || c.courseID || c.id || c.CourseId || c.subCode || c.code,
          name: c.courseName || c.courseDescription || c.name || c.CourseDescription || c.educationName || c.course_name
        }));

        this.adminService.getEducation(userId).subscribe((data: any) => {
          const records = Array.isArray(data) ? data : (data?.data || (Array.isArray(data?.result) ? data.result : []));
          
          this.educationalInfo.set(records.map((edu: any) => {
            const monthVal = edu.monthOfPassing ? String(edu.monthOfPassing).padStart(2, '0') : '';
            const monthObj = this.months.find((m: any) => m.value === monthVal);
            const monthName = monthObj ? monthObj.name : (edu.monthOfPassing || '');
            
            // Aggressive lookup for degree name
            const courseFromMaster = this.courseOptions.find(c => 
              (c.id && (c.id == edu.subCode || c.id == edu.educationID || c.id == edu.educationId)) ||
              (c.name && (c.name == edu.subCode || c.name == edu.educationName))
            );

            const degreeName = edu.educationName || edu.degreeName || edu.courseDescription || edu.subject || courseFromMaster?.name || '-';

            return {
              ...edu,
              educationName: degreeName,
              universityName: edu.universityName || edu.univName || '-',
              colName: edu.colName || edu.collegeName || edu.college || '-',
              convertedDate: `${monthName} ${edu.yearOfPassing || ''}`.trim() || '-',
              courseName: edu.subject || edu.courseName || '-'
            };
          }));
        });
      },
      error: () => {
        this.adminService.getEducation(userId).subscribe((data: any) => {
          const records = Array.isArray(data) ? data : (data?.data || (Array.isArray(data?.result) ? data.result : []));
          this.educationalInfo.set(records.map((edu: any) => ({
            ...edu,
            educationName: edu.educationName || edu.degreeName || edu.courseDescription || edu.subject || '-',
            universityName: edu.universityName || edu.univName || '-',
            colName: edu.colName || edu.collegeName || edu.college || '-',
            convertedDate: (edu.monthOfPassing || edu.yearOfPassing) ? `${edu.monthOfPassing} ${edu.yearOfPassing}` : '-',
            courseName: edu.subject || edu.courseName || '-'
          })));
        });
      }
    });
  }

}

