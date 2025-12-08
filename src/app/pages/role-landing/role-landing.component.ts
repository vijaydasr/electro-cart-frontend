import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { OidcSecurityService } from 'angular-auth-oidc-client';

@Component({
  selector: 'app-role-landing',
  standalone: true,
  template: `
    <div class="min-h-[40vh] flex items-center justify-center text-slate-500">
      Redirecting…
    </div>
  `
})
export class RoleLandingComponent implements OnInit {
  private oidcSecurityService = inject(OidcSecurityService);
  private router = inject(Router);

  ngOnInit(): void {
    this.router.navigate(['/products']);
  }
}
