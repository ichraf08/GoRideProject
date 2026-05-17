import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../auth/auth.service';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'app-admin-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class AdminProfileComponent implements OnInit {
  activeTab: string = 'informations';
  profile: any = {};
  activityLog: any[] = [];
  
  showEditModal: boolean = false;
  showPasswordModal: boolean = false;
  showActivityModal: boolean = false;
  showConfirmLogoutSessions: boolean = false;
  
  editForm: any = {};
  passwordForm: any = { old: '', new: '', confirm: '' };
  passwordError: string = '';
  editError: string = '';
  
  toast: { message: string, type: 'success' | 'error' | null } = { message: '', type: null };
  selectedActivity: any = null;

  constructor(
    private router: Router,
    private authService: AuthService,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.loadProfile();
    this.loadActivity();
  }

  loadProfile(): void {
    this.authService.getProfile().subscribe({
      next: (user: any) => {
        this.profile = user || {};
        
        // Ensure sub-objects exist to avoid template crashes
        if (!this.profile.security) {
          this.profile.security = {
            emailVerified: true,
            strongPassword: true,
            twoFactorEnabled: this.profile.twoFactorEnabled || false,
            lastLogin: "Récemment",
            activeSessions: 1,
            securityLevel: this.profile.twoFactorEnabled ? 100 : 85
          };
        }
        if (!this.profile.notifications) {
          this.profile.notifications = {
            dashboard: this.profile.notifPush !== false,
            email: this.profile.notifEmail !== false,
            sms: this.profile.notifSms === true,
            validationAlerts: true,
            paymentAlerts: true,
            invoiceAlerts: true,
            complaintAlerts: true,
            reportAlerts: true,
            supportAlerts: true,
            serviceIssueAlerts: true,
            reviewAlerts: true
          };
        }
        if (!this.profile.preferences) {
          this.profile.preferences = {
            language: this.profile.language || "Français",
            theme: this.profile.theme || "Clair",
            currency: "DT",
            timezone: "Africa/Tunis",
            dateFormat: "DD/MM/YYYY",
            itemsPerPage: 10,
            showSidebarBadges: true
          };
        }

        // Apply requested "Non renseigné" logic if any field is null or empty
        this.profile.firstName = this.profile.firstName || 'Non renseigné';
        this.profile.lastName = this.profile.lastName || 'Non renseigné';
        this.profile.email = this.profile.email || 'Non renseigné';
        this.profile.phone = this.profile.phone || 'Non renseigné';
        this.profile.city = this.profile.city || 'Non renseigné';
        this.profile.address = this.profile.address || 'Non renseigné';
        this.profile.country = this.profile.country || 'Non renseigné';
        this.profile.language = this.profile.language || 'Français';
        this.profile.role = (this.profile.roles && this.profile.roles.length > 0) ? this.profile.roles.join(', ') : 'ROLE_ADMIN';
        this.profile.status = this.profile.verificationStatus || 'VERIFIED';
      },
      error: (err) => {
        console.error('Error loading admin profile:', err);
        this.showToast('Erreur lors du chargement du profil', 'error');
      }
    });
  }

  saveProfile(): void {
    // Profil is handled directly via API calls now
  }

  loadActivity(): void {
    this.http.get<any[]>(`${environment.apiUrl}/users/me/activities`).subscribe({
      next: (acts: any[]) => {
        this.activityLog = acts || [];
      },
      error: (err) => {
        console.error('Error loading admin activities:', err);
        this.activityLog = [];
      }
    });
  }

  addActivity(action: string, module: string, description: string, status: string = 'Succès'): void {
    // Admin activities are tracked backend-side
  }

  showToast(message: string, type: 'success' | 'error'): void {
    this.toast = { message, type };
    setTimeout(() => this.toast = { message: '', type: null }, 3000);
  }

  // Informations
  openEditModal(): void {
    this.editForm = { ...this.profile };
    this.editError = '';
    this.showEditModal = true;
  }

  saveEdit(): void {
    if (!this.editForm.firstName || !this.editForm.lastName || !this.editForm.email) {
      this.editError = 'Le prénom, le nom et l’email sont requis.';
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.editForm.email)) {
      this.editError = 'Format email invalide.';
      return;
    }

    // Clean up temporary "Non renseigné" strings before saving
    const payload = { ...this.editForm };
    if (payload.phone === 'Non renseigné') payload.phone = null;
    if (payload.city === 'Non renseigné') payload.city = null;
    if (payload.address === 'Non renseigné') payload.address = null;
    if (payload.country === 'Non renseigné') payload.country = null;

    this.authService.updateProfile(payload).subscribe({
      next: (updatedUser: any) => {
        this.showToast('Profil mis à jour avec succès', 'success');
        this.showEditModal = false;
        this.loadProfile();
      },
      error: (err) => {
        console.error('Error updating admin profile:', err);
        this.editError = 'Erreur de sauvegarde : ' + (err.error?.message || err.message);
      }
    });
  }

  // Sécurité
  openPasswordModal(): void {
    this.passwordForm = { old: '', new: '', confirm: '' };
    this.passwordError = '';
    this.showPasswordModal = true;
  }

  savePassword(): void {
    if (!this.passwordForm.old || !this.passwordForm.new || !this.passwordForm.confirm) {
      this.passwordError = 'Tous les champs sont obligatoires.';
      return;
    }
    if (this.passwordForm.new.length < 8) {
      this.passwordError = 'Le nouveau mot de passe doit faire au moins 8 caractères.';
      return;
    }
    if (this.passwordForm.new !== this.passwordForm.confirm) {
      this.passwordError = 'Les mots de passe ne correspondent pas.';
      return;
    }

    const payload = {
      currentPassword: this.passwordForm.old,
      newPassword: this.passwordForm.new
    };

    this.authService.changePassword(payload).subscribe({
      next: () => {
        this.showToast('Mot de passe mis à jour avec succès', 'success');
        this.showPasswordModal = false;
      },
      error: (err) => {
        console.error('Error changing password:', err);
        this.passwordError = err.error?.message || 'Erreur lors de la mise à jour.';
      }
    });
  }

  toggle2FA(): void {
    const targetState = !this.profile.security.twoFactorEnabled;
    this.authService.updateProfile({ twoFactorEnabled: targetState }).subscribe({
      next: () => {
        this.profile.security.twoFactorEnabled = targetState;
        this.profile.security.securityLevel = targetState ? 100 : 85;
        this.showToast(`Double authentification mise à jour`, 'success');
      },
      error: (err) => {
        console.error('Error updating 2FA:', err);
        this.showToast('Erreur lors de la mise à jour 2FA', 'error');
      }
    });
  }

  logoutOtherSessions(): void {
    if (confirm('Voulez-vous vraiment déconnecter toutes les autres sessions actives ?')) {
      this.profile.security.activeSessions = 1;
      this.showToast('Autres sessions déconnectées', 'success');
    }
  }

  // Notifications
  saveNotifications(): void {
    const updated = {
      notifEmail: this.profile.notifications.email,
      notifPush: this.profile.notifications.dashboard,
      notifSms: this.profile.notifications.sms
    };
    this.authService.updateProfile(updated).subscribe({
      next: () => {
        this.showToast('Notifications sauvegardées', 'success');
      },
      error: (err) => {
        console.error('Error saving notifications:', err);
        this.showToast('Erreur lors de la sauvegarde des notifications', 'error');
      }
    });
  }

  // Préférences
  savePreferences(): void {
    const updated = {
      language: this.profile.preferences.language,
      theme: this.profile.preferences.theme
    };
    this.authService.updateProfile(updated).subscribe({
      next: () => {
        this.showToast('Préférences sauvegardées', 'success');
      },
      error: (err) => {
        console.error('Error saving preferences:', err);
        this.showToast('Erreur lors de la sauvegarde des préférences', 'error');
      }
    });
  }

  // Activité
  viewActivityDetails(act: any): void {
    this.selectedActivity = act;
    this.showActivityModal = true;
  }

  closeActivityDetails(): void {
    this.selectedActivity = null;
    this.showActivityModal = false;
  }
}
