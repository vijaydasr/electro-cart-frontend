import { Component, EventEmitter, Output, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgIf } from '@angular/common';
import { ProductService } from '../../services/product/product.service';
import { Product } from '../../model/product';

@Component({
  selector: 'app-add-product-modal',
  standalone: true,
  imports: [ReactiveFormsModule, NgIf],
  templateUrl: './add-product-modal.component.html',
})
export class AddProductModalComponent {
  @Output() close = new EventEmitter<void>();

  private fb = inject(FormBuilder);
  private productService = inject(ProductService);

  productCreated = false;

  addProductForm = this.fb.group({
    skuCode: ['', [Validators.required, Validators.minLength(3)]],
    name: ['', [Validators.required, Validators.minLength(3)]],
    description: ['', [Validators.required, Validators.minLength(10)]],
    price: [null, [Validators.required, Validators.min(1)]],
  });

  onSubmit() {
    if (this.addProductForm.invalid) return;

    const product: Product = {
      skuCode: this.addProductForm.get('skuCode')!.value!,
      name: this.addProductForm.get('name')!.value!,
      description: this.addProductForm.get('description')!.value!,
      price: Number(this.addProductForm.get('price')!.value!)
    };

    this.productService.createProduct(product).subscribe(() => {
      this.productCreated = true;

      setTimeout(() => {
        this.productCreatedEvent.emit();   // notify parent
      }, 500);
    });
  }

  dismiss() {
    this.close.emit();
  }

  @Output() productCreatedEvent = new EventEmitter<void>();

}
