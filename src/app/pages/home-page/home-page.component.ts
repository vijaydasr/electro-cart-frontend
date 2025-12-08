import {
  Component,
  OnDestroy,
  OnInit,
  signal,
  computed,
  inject,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { OidcSecurityService } from 'angular-auth-oidc-client';
import { Product } from '../../model/product';
import { ProductService } from '../../services/product/product.service';
import { OrderService } from '../../services/order/order.service';
import { Order } from '../../model/order';
import { take } from 'rxjs';
import {AddProductModalComponent} from "../../modals/add-product-model/add-product-modal.component";

@Component({
  selector: 'app-homepage',
  standalone: true,
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.css',
  imports: [FormsModule, AddProductModalComponent],
})
export class HomePageComponent implements OnInit, OnDestroy {
  private readonly oidcSecurityService = inject(OidcSecurityService);
  private readonly productService = inject(ProductService);
  private readonly orderService = inject(OrderService);
  private readonly router = inject(Router);

  showAddModal = signal(false);

  openAddProductModal() {
    this.showAddModal.set(true);
  }

  closeAddProductModal() {
    this.showAddModal.set(false);
  }

  productAddedSuccess = signal(false);

  isAuthenticated = signal(false);

  products = signal<Product[]>([]);
  loading = signal(true);
  loadError = signal<string | null>(null);

  searchTerm = signal('');
  priceFilter = signal<'all' | 'lt5000' | 'btw5000_10000' | 'gt10000'>('all');

  filteredProducts = computed<Product[]>(() => {
    let list = this.products();
    const term = this.searchTerm().toLowerCase().trim();
    const priceFilter = this.priceFilter();

    if (term) {
      list = list.filter((p) => {
        const name = (p.name ?? '').toLowerCase();
        const sku = (p.skuCode ?? '').toLowerCase();
        return name.includes(term) || sku.includes(term);
      });
    }

    list = list.filter((p) => {
      const price = Number(p.price) || 0;
      switch (priceFilter) {
        case 'lt5000':
          return price < 5000;
        case 'btw5000_10000':
          return price >= 5000 && price <= 10000;
        case 'gt10000':
          return price > 10000;
        default:
          return true;
      }
    });

    return list;
  });

  // --- order state ---
  quantityIsNull = signal(false);
  orderSuccess = signal(false);
  orderFailed = signal(false);
  private successTimeout: any;
  isAdmin = signal(false);

  ngOnInit(): void {
    // watch auth state
    this.oidcSecurityService.isAuthenticated$.subscribe(({ isAuthenticated }) => {
      this.isAuthenticated.set(isAuthenticated);

      if (isAuthenticated) {
        this.loadProducts();
        this.loadRolesFromToken();   // 👈 determine admin for this page
      } else {
        this.isAdmin.set(false);
      }
    });

    // Optionally: bootstrap load (guest users)
    this.loadProducts();
  }

  ngOnDestroy(): void {
    clearTimeout(this.successTimeout);
  }

  // --- data loading ---

  private loadProducts(): void {
    if (!this.isAuthenticated()) {
      // Don’t call backend until logged in
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.loadError.set(null);

    this.productService.getProducts().subscribe({
      next: products => {
        this.products.set(products);
        this.loading.set(false);
      },
      error: err => {
        console.error(err);
        this.loading.set(false);
        this.loadError.set("Unable to load products. Please try again");
      }
    });
  }

  private loadRolesFromToken() {
    this.oidcSecurityService.getPayloadFromIdToken().subscribe(payload => {
      this.isAdmin.set(this.hasAdminRole(payload));
    });
  }

  private hasAdminRole(payload: any): boolean {
    const roles: string[] = [];

    if (Array.isArray(payload.role)) {
      roles.push(...payload.role);
    }
    if (Array.isArray(payload.roles)) {
      roles.push(...payload.roles);
    }
    if (payload.realm_access?.roles) {
      roles.push(...payload.realm_access.roles);
    }
    if (payload.resource_access?.['angular-client']?.roles) {
      roles.push(...payload.resource_access['angular-client'].roles);
    }

    return roles.some(r => {
      const val = String(r).toLowerCase();
      return val === 'admin' || val === 'role_admin' || val === 'warehouse_admin';
    });
  }

  reloadProducts(): void {
    this.loadProducts();
  }

  // --- filters ---

  onSearch(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchTerm.set(target.value);
  }

  onPriceFilterChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.priceFilter.set(target.value as any);
  }

  // --- success alert ---

  showSuccessMessage() {
    this.orderSuccess.set(true);

    this.successTimeout = setTimeout(() => {
      this.triggerFadeOut();
    }, 5000);
  }

  dismissSuccess() {
    this.triggerFadeOut();
  }

  private triggerFadeOut() {
    const el = document.querySelector('.animate-fadeIn');
    if (!el) return;

    el.classList.add('fade-out');

    setTimeout(() => {
      this.orderSuccess.set(false);
    }, 600);
  }

  // --- navigation ---

  goToCreateProductPage() {
    this.router.navigateByUrl('/add-product');
  }

  // --- ordering ---

  orderProduct(product: Product, quantity: string) {
    this.quantityIsNull.set(false);
    this.orderFailed.set(false);
    this.orderSuccess.set(false);

    if (!quantity) {
      this.orderFailed.set(true);
      this.quantityIsNull.set(true);
      return;
    }

    this.oidcSecurityService.userData$.pipe(take(1)).subscribe((result) => {
      const userDetails = {
        emailId: result.userData.email,
        username: result.userData.preferred_username,
        firstName: result.userData.given_name,
        lastName: result.userData.family_name,
      };

      const order: Order = {
        skuCode: product.skuCode,
        price: product.price,
        quantity: Number(quantity),
        userDetails: userDetails,
      };

      this.orderService.orderProduct(order).subscribe({
        next: () => {
          this.orderFailed.set(false);
          this.quantityIsNull.set(false);
          this.showSuccessMessage();
        },
        error: (error) => {
          console.error('Order failed', error);
          this.orderFailed.set(true);
          this.orderSuccess.set(false);
        },
      });
    });
  }

  onProductAddedFromModal() {
    this.showAddModal.set(false);     // close modal
    this.productAddedSuccess.set(true);

    setTimeout(() => this.productAddedSuccess.set(false), 5000);

    this.loadProducts();
  }
}
