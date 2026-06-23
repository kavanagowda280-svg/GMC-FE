import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { finalize } from 'rxjs/operators';

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="change-password-container">
      <div class="header">
        <h2>Change Password</h2>
        <p>You are logging in for the first time. Please update your password to continue.</p>
      </div>

      <form [formGroup]="passwordForm" (ngSubmit)="onSubmit()">
        <div class="form-group">
          <label>New Password</label>
          <input type="password" formControlName="newPassword" placeholder="Enter new password">
          <div *ngIf="passwordForm.get('newPassword')?.touched && passwordForm.get('newPassword')?.invalid" class="error">
            Password must be at least 6 characters
          </div>
        </div>

        <div class="form-group">
          <label>Confirm Password</label>
          <input type="password" formControlName="confirmPassword" placeholder="Confirm new password">
          <div *ngIf="passwordForm.get('confirmPassword')?.touched && passwordForm.errors?.['mismatch']" class="error">
            Passwords do not match
          </div>
        </div>

        <button type="submit" [disabled]="passwordForm.invalid || isLoading()">
          <span *ngIf="!isLoading()">Update Password</span>
          <span *ngIf="isLoading()">Updating...</span>
        </button>

        <div class="error-msg" *ngIf="error()">
          {{ error() }}
        </div>
      </form>
    </div>
  `,
  styles: [`
    @import '../../../../styles/variables';
    @import '../../../../styles/mixins';

    .change-password-container {
      max-width: 400px;
      margin: 60px auto;
      padding: 30px;
      background: white;
      border-radius: 12px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.05);

      .header {
        text-align: center;
        margin-bottom: 25px;
        h2 { margin-bottom: 8px; color: $text-color; }
        p { color: $text-secondary; font-size: 0.9rem; line-height: 1.4; }
      }

      .form-group {
        margin-bottom: 20px;
        label { display: block; margin-bottom: 8px; font-weight: 500; font-size: 0.9rem; }
        input { @include modern-input; }
        .error { color: $error-color; font-size: 0.8rem; margin-top: 5px; }
      }

      button { @include button-1; width: 100%; margin-top: 10px; }

      .error-msg {
        margin-top: 20px;
        padding: 12px;
        background: rgba($error-color, 0.1);
        color: $error-color;
        border-radius: 8px;
        text-align: center;
        font-size: 0.9rem;
      }
    }
  `]
})
export class ChangePasswordComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  isLoading = signal(false);
  error = signal('');

  passwordForm = this.fb.group({
    newPassword: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', Validators.required]
  }, { validators: this.passwordMatchValidator });

  passwordMatchValidator(g: any) {
    return g.get('newPassword').value === g.get('confirmPassword').value
      ? null : { 'mismatch': true };
  }

  onSubmit() {
    if (this.passwordForm.invalid) return;

    this.isLoading.set(true);
    this.error.set('');

    const user = this.auth.currentUser();
    if (!user) {
      this.error.set('Session expired. Please login again.');
      return;
    }

    const payload = {
      userName: user.username,
      newPassword: this.passwordForm.value.newPassword || ''
    };

    this.auth.changePassword(payload)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: () => {
          alert('Password updated successfully! Please login again with your new password.');
          this.auth.logout();
        },
        error: (err) => {
          this.error.set(err.error?.message || 'Failed to update password. Please try again.');
        }
      });
  }
}
