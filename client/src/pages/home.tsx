import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'wouter';
import { api } from '@/lib/api';
import Header from '@/components/header';
import CategoryNavigation from '@/components/category-navigation';
import ProductCard from '@/components/product-card';
import CartSidebar from '@/components/cart-sidebar';
import CheckoutModal from '@/components/checkout-modal';
import OrderTrackingModal from '@/components/order-tracking-modal';
import Footer from '@/components/footer';

import { UserStats } from '@/components/user-stats';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCartStore } from '@/lib/cart-store';
import { Filter, Shield, Infinity, Heart, Package, ShoppingBag, Home as HomeIcon } from 'lucide-react';
import BuyNothingHeroLogo from '@/components/buy-nothing-hero-logo';
import HotDealsSection from '@/components/hot-deals-section';
import { sortCategoriesByOrder, getCategoryDisplayName } from '@/lib/categories';
import { searchProducts } from '@/lib/search-utils';
import { randomizeProducts } from '@/lib/shuffle-utils';

export default function Home() {
  const [selectedCategory, setSelectedCategory] = useState('all');


  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isTrackingOpen, setIsTrackingOpen] = useState(false);
  const [lastOrderId, setLastOrderId] = useState<number | null>(null);
  

  const { user } = useAuth();
  
  const { data: products = [], isLoading } = useQuery({
    queryKey: ['/api/products'],
    queryFn: () => api.products.getAll(),
  });

  const filteredProducts = searchProducts(products, '', selectedCategory);

  // Always shuffle products for dynamic browsing experience
  const displayProducts = randomizeProducts(filteredProducts);

  const categories = Array.from(new Set(products.map(p => p.category)));
  // Filter out Hot Deals from category dropdown
  const filteredCategories = categories.filter(category => category !== 'hot deals');
  const sortedCategories = sortCategoriesByOrder(filteredCategories);

  const handleOrderComplete = (orderId: number) => {
    setLastOrderId(orderId);
    setIsCheckoutOpen(false);
    setIsTrackingOpen(true);
  };



  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <CategoryNavigation />

      {/* Hero Section */}
      <div className="relative bg-gradient-to-r from-gray-100 to-gray-200 text-gray-900 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-ghost-teal/10 to-amazon-blue/10"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-center">
            <div className="text-center lg:text-left">
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-4 sm:mb-6 text-amazon-dark">
                Happy BuyNothing Day!
              </h1>
              <p className="text-base sm:text-lg md:text-xl mb-6 sm:mb-8 text-gray-600">
                Discover amazing deals on electronics, fashion, jewelry, and more. Experience the joy of shopping without the commitment!
              </p>
              <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
                <Link href="/clearance">
                  <Button 
                    size="lg" 
                    className="bg-red-600 hover:bg-red-700 text-white font-bold px-8 py-3 text-lg transform hover:scale-105 transition-all duration-200"
                  >
                    🔥 Clearance Sale Last Call! 🔥
                  </Button>
                </Link>
              </div>
            </div>
            <div className="relative flex justify-center lg:justify-end">
              <BuyNothingHeroLogo className="w-full max-w-sm sm:max-w-md lg:max-w-lg h-auto opacity-95 rounded-lg shadow-xl" />
            </div>
          </div>
        </div>
      </div>



      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        {/* User Stats Dashboard */}
        <div className="mb-8">
          <UserStats />
        </div>
        

        
        {/* Hot Deals Section */}
        <HotDealsSection />

        {/* Filters */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-center mb-6 bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="w-full sm:w-auto">
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {sortedCategories.map(category => (
                  <SelectItem key={category} value={category}>
                    {getCategoryDisplayName(category)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Product Grid */}
        <div id="products">
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
              {[...Array(12)].map((_, i) => (
                <div key={i} className="bg-white rounded-lg shadow-sm border border-gray-200 animate-pulse">
                  <div className="h-40 bg-gray-200 rounded-t-lg"></div>
                  <div className="p-3">
                    <div className="h-3 bg-gray-200 rounded mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded mb-2 w-3/4"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid gap-3 sm:gap-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {displayProducts.map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>

        {displayProducts.length === 0 && !isLoading && (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No products found matching your criteria.</p>
          </div>
        )}
      </main>

      {/* Modals and Sidebars */}
      <CartSidebar onCheckout={() => setIsCheckoutOpen(true)} />
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        onComplete={handleOrderComplete}
      />
      <OrderTrackingModal
        isOpen={isTrackingOpen}
        onClose={() => setIsTrackingOpen(false)}
        orderId={lastOrderId}
      />

      
      <Footer />
    </div>
  );
}
