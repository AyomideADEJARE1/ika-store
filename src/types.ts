export interface Category { id: string; name: string; sort: number; count?: number }
export interface Product {
  id: number; slug: string; name: string; categoryId: string | null; description: string;
  price: number | null; image: string; featured: boolean; active: boolean; inStock: boolean; sort: number; updatedAt?: string;
}
export interface Settings {
  shop_name: string; whatsapp: string; phone_display: string; email: string; address: string; maps_query: string;
  ticker: string[]; hero_images: string[]; hero_title: string; hero_text: string; shop_photo: string; paystack_enabled: boolean;
}
export interface Catalog { categories: Category[]; products: Product[]; settings: Settings }
