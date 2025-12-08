import { Component, inject, OnInit, signal } from '@angular/core';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { Router } from '@angular/router';
import { OrderService } from '../../services/order/order.service';
import { Order } from '../../model/order';
import { take } from 'rxjs';

@Component({
  selector: 'app-order',
  standalone: true,
  imports: [],
  templateUrl: './order.component.html',
  styleUrl: './order.component.css'
})
export class OrderComponent implements OnInit {

  protected readonly oidcSecurityService = inject(OidcSecurityService);
  private readonly orderService = inject(OrderService);
  readonly router = inject(Router);

  // auth / roles
  isAuthenticated = signal(false);
  isAdmin = signal(false);

  // user identity (for filtering)
  private currentEmail: string | null = null;
  private currentPreferredUsername: string | null = null;

  // data
  orders: Order[] = [];
  filteredOrders: Order[] = [];

  // ui state
  loading = false;
  loadError: string | null = null;

  // filters
  searchTerm = '';
  // statusFilter: 'all' | 'PENDING' | 'COMPLETED' | 'CANCELLED' = 'all';

  ngOnInit(): void {
    this.oidcSecurityService.isAuthenticated$.subscribe(({ isAuthenticated }) => {
      this.isAuthenticated.set(isAuthenticated);

      if (!isAuthenticated) {
        // not logged in → you can show the login prompt in template
        return;
      }

      // get user info (email / username)
      this.oidcSecurityService.userData$
        .pipe(take(1))
        .subscribe(({ userData }) => {
          this.currentEmail = userData.email ?? null;
          this.currentPreferredUsername = userData.preferred_username ?? null;
        });

      // get roles from token, then load orders
      this.oidcSecurityService.getPayloadFromIdToken()
        .pipe(take(1))
        .subscribe(payload => {
          this.isAdmin.set(this.hasAdminRole(payload));
          this.loadOrders();
        });
    });
  }

  // ---- roles ----

  private hasAdminRole(payload: any): boolean {
    const roles: string[] = [];

    if (Array.isArray(payload?.role)) {
      roles.push(...payload.role);
    }
    if (Array.isArray(payload?.roles)) {
      roles.push(...payload.roles);
    }
    if (payload?.realm_access?.roles) {
      roles.push(...payload.realm_access.roles);
    }
    if (payload?.resource_access?.['angular-client']?.roles) {
      roles.push(...payload.resource_access['angular-client'].roles);
    }

    return roles.some(r => {
      const val = String(r).toLowerCase();
      return val === 'admin' || val === 'role_admin' || val === 'warehouse_admin';
    });
  }

  // ---- data loading ----

  loadOrders(): void {
    this.loading = true;
    this.loadError = null;

    this.orderService.getOrders().subscribe({
      next: (orders) => {
        this.orders = orders;
        this.applyFilters();
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading orders:', error);
        this.loading = false;
        this.loadError = 'Unable to load your orders. Please try again.';
      }
    });
  }

  // ---- filters ----

  onSearchOrders(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchTerm = target.value.toLowerCase().trim();
    this.applyFilters();
  }

  // onStatusFilterChange(event: Event): void {
  //   const target = event.target as HTMLSelectElement;
  //   this.statusFilter = target.value as any;
  //   this.applyFilters();
  // }

  private applyFilters(): void {
    let list = [...this.orders];

    // 1) user vs admin
    if (!this.isAdmin() && this.currentEmail) {
      list = list.filter(order => this.orderBelongsToCurrentUser(order));
    }

    // 2) search: by order id / sku
    if (this.searchTerm) {
      list = list.filter((o: any) => {
        const id = (o.id ?? o.orderNumber ?? '').toString().toLowerCase();
        const sku = (o.skuCode ?? '').toLowerCase();
        return id.includes(this.searchTerm) || sku.includes(this.searchTerm);
      });
    }

    // 3) status filter
    // if (this.statusFilter !== 'all') {
    //   list = list.filter((o: any) => {
    //     const status = (o.status ?? '').toUpperCase();
    //     return status === this.statusFilter;
    //   });
    // }

    this.filteredOrders = list;
  }

  private orderBelongsToCurrentUser(order: Order): boolean {
    // Assuming your backend stores the userDetails like when creating orders:
    // userDetails: { emailId, firstName, lastName }
    const anyOrder = order as any;
    const userDetails = anyOrder.userDetails;

    if (userDetails?.emailId && this.currentEmail) {
      return userDetails.emailId === this.currentEmail;
    }

    // fallback: if there's a username on the order & preferred_username
    if (anyOrder.username && this.currentPreferredUsername) {
      return anyOrder.username === this.currentPreferredUsername;
    }
    if (anyOrder.userName && this.currentPreferredUsername) {
      return anyOrder.userName === this.currentPreferredUsername;
    }

    // if we can't decide, be safe and hide it for non-admin
    return false;
  }
}
