import { Component, inject, signal } from '@angular/core';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { Router } from '@angular/router';
import { OrderService } from '../../services/order/order.service';
import { Order } from '../../model/order'; // adjust path if needed

@Component({
  selector: 'app-order',
  standalone: true,
  imports: [],
  templateUrl: './order.component.html',
  styleUrl: './order.component.css',
})
export class OrderComponent {
  protected readonly oidcSecurityService = inject(OidcSecurityService);
  private readonly orderService = inject(OrderService);
  readonly router = inject(Router);

  isAuthenticated = signal(false);

  orders: Order[] = [];
  filteredOrders: Order[] = [];

  loading = false;
  loadError: string | null = null;

  searchTerm = '';

  ngOnInit(): void {
    // watch auth state
    this.oidcSecurityService.isAuthenticated$.subscribe(
      ({ isAuthenticated }) => {
        this.isAuthenticated.set(isAuthenticated);
        if (isAuthenticated) {
          this.loadOrders();
        }
      }
    );

    // if you want to eagerly try loading even before auth emits:
    // this.loadOrders();
  }

  loadOrders() {
    if (!this.isAuthenticated()) {
      // redirect to login
      this.oidcSecurityService.authorize();
      return;
    }

    this.loading = true;
    this.loadError = null;

    this.orderService.getOrders().subscribe({
      next: (orders) => {
        console.log('Loaded orders:', orders);
        this.orders = orders;
        this.applyFilters();
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading orders:', error);
        this.loading = false;
        this.loadError = 'Unable to load your orders. Please try again.';
      },
    });
  }

  // --- filters ---

  onSearchOrders(event: Event) {
    const target = event.target as HTMLInputElement;
    this.searchTerm = target.value.toLowerCase().trim();
    this.applyFilters();
  }

  private applyFilters() {
    let list = [...this.orders];

    if (this.searchTerm) {
      list = list.filter((o) => {
        const id = (o.id ?? o['orderNumber'] ?? '').toString().toLowerCase();
        const sku = (o.skuCode ?? '').toLowerCase();
        return id.includes(this.searchTerm) || sku.includes(this.searchTerm);
      });
    }

    this.filteredOrders = list;
  }
}
