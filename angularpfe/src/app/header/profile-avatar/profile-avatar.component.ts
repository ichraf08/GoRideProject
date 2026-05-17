import { Component, Input, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-profile-avatar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="avatar-container" [ngStyle]="{'width': size + 'px', 'height': size + 'px', 'font-size': fontSize + 'px'}">
      <img *ngIf="photoUrl; else initialsTemplate" [src]="photoUrl" class="avatar-img" alt="Profile" (error)="onImageError()">
      <ng-template #initialsTemplate>
        <div class="avatar-initials" [ngStyle]="{'background': backgroundColor}">
          {{ initials }}
        </div>
      </ng-template>
      <div class="online-status" *ngIf="showStatus" [ngStyle]="{'width': statusSize + 'px', 'height': statusSize + 'px'}"></div>
    </div>
  `,
  styles: [`
    .avatar-container {
      display: inline-block;
      border-radius: 50%;
      position: relative;
      user-select: none;
      flex-shrink: 0;
      transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .avatar-container:hover {
      transform: scale(1.08);
      filter: brightness(1.05);
    }
    .avatar-img {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      object-fit: cover;
      border: 2px solid #fff;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
    }
    .avatar-initials {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #ffffff;
      font-weight: 700;
      letter-spacing: -0.5px;
      border: 2px solid #fff;
      text-transform: uppercase;
      box-shadow: 0 4px 12px rgba(37, 99, 235, 0.2);
    }
    .online-status {
      position: absolute;
      bottom: 2%;
      left: 2%;
      background: #10b981;
      border: 2.5px solid #fff;
      border-radius: 50%;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      z-index: 2;
    }
  `]
})
export class ProfileAvatarComponent implements OnInit, OnChanges {
  @Input() firstName: string = '';
  @Input() lastName: string = '';
  @Input() photoUrl?: string;
  @Input() size: number = 40;
  @Input() showStatus: boolean = true;

  initials: string = '';
  backgroundColor: string = '#2563EB'; // GoRide Primary Blue
  fontSize: number = 14;
  statusSize: number = 12;

  // Premium colors array (GoRide platform colors)
  private colors = [
    '#2563EB', // GoRide Blue
    '#1e293b', // Slate
    '#ea580c', // Orange
    '#7c3aed', // Purple
  ];

  ngOnInit(): void {
    this.calculateAvatar();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['firstName'] || changes['lastName'] || changes['photoUrl'] || changes['size']) {
      this.calculateAvatar();
    }
  }

  calculateAvatar(): void {
    this.fontSize = this.size * 0.4; // Responsive font size
    this.statusSize = Math.max(this.size * 0.25, 10); // Status dot size relative to avatar
    
    if (!this.photoUrl) {
      this.initials = this.getInitials();
      this.backgroundColor = this.getColorFromName();
    }
  }

  getInitials(): string {
    let f = this.firstName ? this.firstName.charAt(0).toUpperCase() : '';
    let l = this.lastName ? this.lastName.charAt(0).toUpperCase() : '';
    if (!f && !l) return 'U';
    return `${f}${l}`;
  }

  getColorFromName(): string {
    const name = `${this.firstName}${this.lastName}`;
    if (!name) return this.colors[0];
    
    // Simple hash function to always assign same color to same name
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % this.colors.length;
    return this.colors[index];
  }

  onImageError(): void {
    // If image fails to load, fallback to initials
    this.photoUrl = undefined;
    this.calculateAvatar();
  }
}
