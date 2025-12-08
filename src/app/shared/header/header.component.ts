import {Component, inject, OnInit} from '@angular/core';
import {OidcSecurityService} from "angular-auth-oidc-client";
import {RouterLink, RouterLinkActive, RouterOutlet} from "@angular/router";
import {NgIf} from "@angular/common";

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    RouterLinkActive,
    NgIf,
    RouterLink,
    RouterOutlet
  ],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent implements OnInit {

  private readonly oidcSecurityService = inject(OidcSecurityService);

  isAuthenticated = false;
  username = "";
  isMenuOpen = false;
  isDarkMode = false;
  isSidebarOpen = false;
  isAdmin = false;

  ngOnInit(): void {
    // Auth state
    this.oidcSecurityService.isAuthenticated$.subscribe(({ isAuthenticated }) => {
      this.isAuthenticated = isAuthenticated;

      if (isAuthenticated) {
        this.loadRolesFromToken();
      } else {
        this.isAdmin = false;
      }
    });

    // Basic profile
    this.oidcSecurityService.userData$.subscribe(({ userData }) => {
      if (!userData) {
        this.username = '';
        return;
      }

      this.username =
        userData.preferred_username ??
        userData.name ??
        userData.email ??
        '';
    });

    // Theme init...
    const root = document.documentElement;
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
      this.isDarkMode = true;
      root.classList.add('dark');
    } else {
      this.isDarkMode = false;
      root.classList.remove('dark');
    }
  }

  private loadRolesFromToken() {
    // 👇 See what’s actually inside the ID token payload
    this.oidcSecurityService.getPayloadFromIdToken().subscribe(payload => {
      console.log('ID token payload:', payload); // <-- check this in devtools

      this.isAdmin = this.hasAdminRole(payload);
    });
  }

  private hasAdminRole(payload: any): boolean {
    const roles: string[] = [];

    // Adjust these depending on your IdP (Keycloak, Auth0, etc.)
    // Common patterns:

    // 1) Simple "role" / "roles" claim
    if (Array.isArray(payload.role)) {
      roles.push(...payload.role);
    }
    if (Array.isArray(payload.roles)) {
      roles.push(...payload.roles);
    }

    // 2) Keycloak realm roles
    if (payload.realm_access?.roles) {
      roles.push(...payload.realm_access.roles);
    }

    // 3) Keycloak client roles (replace 'shop-frontend' with your client ID)
    if (payload.resource_access?.['angular-client']?.roles) {
      roles.push(...payload.resource_access['angular-client'].roles);
    }

    // Normalize and check
    return roles.some(r => {
      const val = String(r).toLowerCase();
      return val === 'admin' || val === 'role_admin' || val === 'warehouse_admin';
    });
  }

  toggleMenu() {
    this.isMenuOpen = !this.isMenuOpen;

    const menu = document.getElementById('mobile-menu');
    if (menu) {
      menu.classList.toggle('hidden', !this.isMenuOpen);
    }
  }

  toggleDarkMode() {
    this.isDarkMode = !this.isDarkMode;
    const root = document.documentElement;

    if (this.isDarkMode) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }

  toggleSidebar() {
    this.isSidebarOpen = !this.isSidebarOpen;
  }

  closeSidebar() {
    this.isSidebarOpen = false;
  }

  login(): void {
    this.oidcSecurityService.authorize();
  }

  logout(): void {
    this.oidcSecurityService
      .logoff()
      .subscribe((result) => console.log(result));
  }
}
