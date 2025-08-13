import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRoute, Link } from 'wouter';
import { api } from '@/lib/api';
import Header from '@/components/header';
import CategoryNavigation from '@/components/category-navigation';
import ProductCard from '@/components/product-card';
import CartSidebar from '@/components/cart-sidebar';
import CheckoutModal from '@/components/checkout-modal';
import OrderTrackingModal from '@/components/order-tracking-modal';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCartStore } from '@/lib/cart-store';
import { Filter } from 'lucide-react';
import { getCategoryDisplayName } from '@/lib/categories';
import { searchProducts } from '@/lib/search-utils';
import { randomizeProducts } from '@/lib/shuffle-utils';

export default function Category() {
  const [match, params] = useRoute('/category/:category');
  const category = params?.category || 'all';


  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isTrackingOpen, setIsTrackingOpen] = useState(false);
  const [lastOrderId, setLastOrderId] = useState<number | null>(null);
  

  
  const { data: products = [], isLoading } = useQuery({
    queryKey: ['/api/products'],
    queryFn: () => api.products.getAll(),
  });

  const categories = Array.from(new Set(products.map(p => p.category)));

  const filteredProducts = searchProducts(products, '', category);

  // Always shuffle products for dynamic browsing experience  
  const displayProducts = randomizeProducts(filteredProducts);

  const handleOrderComplete = (orderId: number) => {
    setLastOrderId(orderId);
    setIsCheckoutOpen(false);
    setIsTrackingOpen(true);
  };



  const categoryTitle = category === 'all' 
    ? 'All Products' 
    : getCategoryDisplayName(category);

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <CategoryNavigation currentCategory={category} />
      
      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-amazon-dark mb-2">{categoryTitle}</h1>
          <p className="text-gray-600">
            {filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'} found
          </p>
        </div>



        {/* Products Grid */}
        <div id="products">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-6">
            {[...Array(12)].map((_, i) => (
              <div key={i} className="bg-white rounded-lg p-4 animate-pulse">
                <div className="w-full h-48 bg-gray-300 rounded mb-3"></div>
                <div className="h-4 bg-gray-300 rounded mb-2"></div>
                <div className="h-3 bg-gray-300 rounded mb-2"></div>
                <div className="h-4 bg-gray-300 rounded"></div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6">
            {displayProducts.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {displayProducts.length === 0 && !isLoading && (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No products found matching your criteria.</p>
          </div>
        )}
        </div>
      </main>

      {/* Cart Sidebar */}
      <CartSidebar onCheckout={() => setIsCheckoutOpen(true)} />
      
      {/* Overlay for cart */}
      {useCartStore.getState().isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={() => useCartStore.getState().toggleCart()}
        />
      )}

      {/* Checkout Modal */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        onComplete={handleOrderComplete}
      />

      {/* Order Tracking Modal */}
      <OrderTrackingModal
        isOpen={isTrackingOpen}
        onClose={() => setIsTrackingOpen(false)}
        orderId={lastOrderId}
      />
    </div>
  );
}