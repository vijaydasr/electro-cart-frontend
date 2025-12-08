export interface Order {
  id?: number;
  orderNumber?: string;
  skuCode: string;
  price: number;
  quantity: number;
  userDetails: UserDetails
}

export interface UserDetails {
  emailId: string;
  username: string;
  firstName: string;
  lastName: string;
}
