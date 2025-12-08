import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {Inventory} from "../../model/inventory";

@Injectable({
  providedIn: 'root'
})
export class InventoryService {
  private http = inject(HttpClient);
  private baseUrl = 'http://localhost:9000/api/inventory'; // adjust to your backend

  getInventory(): Observable<Inventory[]> {
    return this.http.get<Inventory[]>(`${this.baseUrl}/all`);
  }

  updateInventory(skuCode: string, quantity: number): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}`, { skuCode, quantity });
  }
}
