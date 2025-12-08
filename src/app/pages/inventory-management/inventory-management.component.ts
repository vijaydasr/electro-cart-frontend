import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import {NgIf, NgFor, NgClass} from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InventoryService } from '../../services/inventory/inventory.service';
import { Inventory } from '../../model/inventory';
import { ProductService } from '../../services/product/product.service';
import { Product } from '../../model/product';

@Component({
  selector: 'app-inventory-management',
  standalone: true,
  imports: [FormsModule, NgClass],
  templateUrl: './inventory-management.component.html',
  styleUrl: './inventory-management.component.css'
})
export class InventoryManagementComponent implements OnInit, OnDestroy {

  private inventoryService = inject(InventoryService);
  private productService = inject(ProductService);

  inventory: Inventory[] = [];
  products: Product[] = [];

  loading = true;
  error = false;

  // New item form (now uses dropdown for SKU)
  selectedSkuCode: string = '';
  newQuantity: number | null = null;

  // Notifications
  successMessage: string | null = null;
  errorMessage: string | null = null;
  successFadingOut = false;
  errorFadingOut = false;
  private successTimeoutId: any;
  private errorTimeoutId: any;

  ngOnInit(): void {
    this.loadInventory();
    this.loadProducts();
  }

  ngOnDestroy(): void {
    clearTimeout(this.successTimeoutId);
    clearTimeout(this.errorTimeoutId);
  }

  loadInventory(): void {
    this.loading = true;
    this.error = false;

    this.inventoryService.getInventory().subscribe({
      next: (data) => {
        this.inventory = data;
        this.loading = false;
      },
      error: (err) => {
        console.error(err);
        this.loading = false;
        this.error = true;
        this.showError('Unable to load inventory. Please try again.');
      }
    });
  }

  loadProducts(): void {
    this.productService.getProducts().subscribe({
      next: (products) => {
        this.products = products;
      },
      error: (err) => {
        console.error('Failed to load products for inventory dropdown', err);
        this.showError('Unable to load products list for inventory.');
      }
    });
  }

  // Update existing item
  save(item: Inventory): void {
    if (item.quantity == null || item.quantity < 0) {
      this.showError('Quantity must be zero or greater.');
      return;
    }

    this.inventoryService.updateInventory(item.skuCode, item.quantity).subscribe({
      next: () => {
        this.showSuccess(`Stock updated for ${item.skuCode}.`);
      },
      error: (err) => {
        console.error(err);
        this.showError(`Failed to update stock for ${item.skuCode}.`);
      }
    });
  }

  // Create / update inventory for an existing product
  createNewItem(): void {
    if (!this.selectedSkuCode) {
      this.showError('Please select a product to adjust inventory.');
      return;
    }
    if (this.newQuantity == null || this.newQuantity < 0) {
      this.showError('Quantity must be zero or greater.');
      return;
    }

    this.inventoryService.updateInventory(this.selectedSkuCode, this.newQuantity).subscribe({
      next: () => {
        this.showSuccess(`Inventory updated for ${this.selectedSkuCode}.`);
        this.newQuantity = null;
        // Keep selectedSkuCode so you can adjust same item again easily
        this.loadInventory(); // refresh list
      },
      error: (err) => {
        console.error(err);
        this.showError(`Failed to update inventory for ${this.selectedSkuCode}.`);
      }
    });
  }

  // ---- Notifications ----

  private showSuccess(message: string): void {
    this.clearSuccessTimeout();
    this.successMessage = message;
    this.successFadingOut = false;

    this.successTimeoutId = setTimeout(() => {
      this.successFadingOut = true;
      setTimeout(() => {
        this.successMessage = null;
        this.successFadingOut = false;
      }, 600);
    }, 5000);
  }

  dismissSuccess(): void {
    this.clearSuccessTimeout();
    this.successFadingOut = true;
    setTimeout(() => {
      this.successMessage = null;
      this.successFadingOut = false;
    }, 600);
  }

  private clearSuccessTimeout(): void {
    if (this.successTimeoutId) {
      clearTimeout(this.successTimeoutId);
    }
  }

  private showError(message: string): void {
    this.clearErrorTimeout();
    this.errorMessage = message;
    this.errorFadingOut = false;

    this.errorTimeoutId = setTimeout(() => {
      this.errorFadingOut = true;
      setTimeout(() => {
        this.errorMessage = null;
        this.errorFadingOut = false;
      }, 600);
    }, 5000);
  }

  dismissError(): void {
    this.clearErrorTimeout();
    this.errorFadingOut = true;
    setTimeout(() => {
      this.errorMessage = null;
      this.errorFadingOut = false;
    }, 600);
  }

  private clearErrorTimeout(): void {
    if (this.errorTimeoutId) {
      clearTimeout(this.errorTimeoutId);
    }
  }
}
