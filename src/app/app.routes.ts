import {Routes} from '@angular/router';
import {HomePageComponent} from "./pages/home-page/home-page.component";
import {AddProductComponent} from "./pages/add-product/add-product.component";
import {OrderComponent} from "./pages/order/order.component";
import {InventoryManagementComponent} from "./pages/inventory-management/inventory-management.component";
import {RoleLandingComponent} from "./pages/role-landing/role-landing.component";

export const routes: Routes = [
  {path: '', component: RoleLandingComponent},
  { path: 'products', component: HomePageComponent },
  {path: 'add-product', component: AddProductComponent},
  {path: 'orders', component: OrderComponent},
  {path: 'inventory', component: InventoryManagementComponent}
];
