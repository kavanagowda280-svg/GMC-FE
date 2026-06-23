import { Component, Input, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd, ActivatedRoute } from '@angular/router';
import { filter } from 'rxjs/operators';
import { SharedSidebarComponent, SidebarItem } from '../../../../shared/components/shared-sidebar/shared-sidebar.component';

@Component({
    selector: 'app-practitioner-sidebar',
    standalone: true,
    imports: [CommonModule, RouterModule, SharedSidebarComponent],
    templateUrl: './practitioner-sidebar.component.html',
    styleUrl: './practitioner-sidebar.component.scss'
})
export class PractitionerSidebarComponent implements OnInit {
    private router = inject(Router);
    private route = inject(ActivatedRoute);

    @Input() activeSection: string = 'Practitioner';

    menuItems: SidebarItem[] = [
        { label: 'Practitioner List', section: 'Practitioner', icon: '👥', route: '/admin/users', queryParams: { section: 'Practitioner' } },
        { label: 'Good Standing List', section: 'GoodStanding', icon: '📜', route: '/admin/good-standing' },
        { label: 'NOC List', section: 'NOC', icon: '📄', route: '/admin/noc-list' },
        { label: 'Change of Name List', section: 'ChangeOfName', icon: '✏️', route: '/admin/change-of-name-list' },
        { label: 'Duplicate Registration List', section: 'DuplicateRegistration', icon: '📝', route: '/admin/duplicate-registration-list' },
        { label: 'Renewal Registration List', section: 'RenewalRegistration', icon: '🔄', route: '/admin/renewal-registration-list' },
        { label: 'Additional Qualification List', section: 'AdditionalQualification', icon: '🎓', route: '/admin/additional-qualification-list' },
        { label: 'Validity Certificate List', section: 'ValidityCertificate', icon: '✅', route: '/admin/validity-certificate-list' },
        { label: 'PRC List', section: 'PRC', icon: '🏢', route: '/admin/users', queryParams: { section: 'PRC' } },
        { label: 'FMG List', section: 'FMG', icon: '📋', route: '/admin/users', queryParams: { section: 'FMG' } }
    ];

    displayItems: SidebarItem[] = [];

    ngOnInit() {
        this.updateActiveState();

        this.router.events.pipe(
            filter(event => event instanceof NavigationEnd)
        ).subscribe(() => {
            this.updateActiveState();
        });
    }

    updateActiveState() {
        this.displayItems = this.menuItems.map(item => {
            const section = item.section || item.label;
            return {
                ...item,
                active: this.isActive(section)
            };
        });
    }

    isActive(section: string): boolean {
        const currentSection = this.route.snapshot.queryParams['section'];
        const urlPath = this.router.url.split('?')[0];

        // Handle dedicated routes
        if (section === 'GoodStanding' && urlPath === '/admin/good-standing') return true;
        if (section === 'NOC' && urlPath === '/admin/noc-list') return true;
        if (section === 'ChangeOfName' && urlPath === '/admin/change-of-name-list') return true;
        if (section === 'DuplicateRegistration' && urlPath === '/admin/duplicate-registration-list') return true;
        if (section === 'RenewalRegistration' && urlPath === '/admin/renewal-registration-list') return true;
        if (section === 'AdditionalQualification' && urlPath === '/admin/additional-qualification-list') return true;
        if (section === 'ValidityCertificate' && urlPath === '/admin/validity-certificate-list') return true;

        // Only highlight if we are in the users/practitioner module
        const isUsersArea = urlPath === '/admin/users' || urlPath.startsWith('/admin/practitioner/');
        if (!isUsersArea) return false;

        // If query param exists, it dominates the state
        if (currentSection) {
            return currentSection === section;
        }

        // Default to Practitioner if no specific section is requested (main list or profile view)
        // Ensure we don't highlight Practitioner when on specialized routes
        const isDedicatedRoute = ['/admin/good-standing', '/admin/noc-list', '/admin/change-of-name-list', '/admin/duplicate-registration-list', '/admin/renewal-registration-list', '/admin/additional-qualification-list', '/admin/validity-certificate-list'].includes(urlPath);
        if (isDedicatedRoute) return false;

        return section === 'Practitioner';
    }
}
