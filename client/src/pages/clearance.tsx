import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import Header from '@/components/header';
import Footer from '@/components/footer';
import CartSidebar from '@/components/cart-sidebar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Star, ShoppingCart, Timer, Flame, Zap } from 'lucide-react';
import { useCartStore } from '@/lib/cart-store';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { Product } from '@shared/schema';

export default function Clearance() {
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0, seconds: 0 });
  const [loadingProducts, setLoadingProducts] = useState<Set<number>>(new Set());
  const { data: allProducts, isLoading } = useQuery<Product[]>({
    queryKey: ['/api/products'],
  });
  
  const { addItem, triggerCartAnimation } = useCartStore();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Generate 50 random clearance products with dramatic discounts - seeded daily
  const getDailySeed = () => {
    const today = new Date();
    return today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
  };

  const seededRandom = (seed: number) => {
    const x = Math.sin(seed) * 10000;
    return x - Math.floor(x);
  };

  const clearanceProducts = allProducts ? 
    (() => {
      const seed = getDailySeed();
      const shuffledProducts = [...allProducts]
        .map((product, index) => ({ product, sort: seededRandom(seed + index) }))
        .sort((a, b) => a.sort - b.sort)
        .slice(0, 50)
        .map(({ product }, index) => {
          const discountSeed = seed + product.id;
          const discountPercent = [50, 55, 60, 65, 70, 75][Math.floor(seededRandom(discountSeed) * 6)];
          const originalPrice = parseFloat(product.price);
          const clearancePrice = originalPrice * (1 - discountPercent / 100);
          
          return {
            ...product,
            originalPrice,
            clearancePrice,
            discountPercent,
            urgencyLevel: index < 10 ? 'critical' : index < 25 ? 'high' : 'medium'
          };
        });
      return shuffledProducts;
    })() : [];

  // Calculate time until next day for countdown
  const calculateTimeUntilMidnight = () => {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    
    const diff = tomorrow.getTime() - now.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    
    return { hours, minutes, seconds };
  };

  // Countdown timer effect
  useEffect(() => {
    // Set initial countdown
    setTimeLeft(calculateTimeUntilMidnight());
    
    const timer = setInterval(() => {
      const newTimeLeft = calculateTimeUntilMidnight();
      setTimeLeft(newTimeLeft);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const addToCartMutation = useMutation({
    mutationFn: async (data: { productId: number; quantity: number; price: number }) => {
      // Set loading state for this specific product
      setLoadingProducts(prev => new Set(prev).add(data.productId));
      
      await api.cart.addItem(data.productId, data.quantity, user?.id?.toString(), data.price);
      return data;
    },
    onSuccess: (data) => {
      const product = clearanceProducts.find(p => p.id === data.productId);
      if (product) {
        addItem({
          id: product.id,
          name: product.title,
          price: data.price,
          image: product.image,
          quantity: data.quantity,
        });
        triggerCartAnimation();
        queryClient.invalidateQueries({ queryKey: ['/api/cart'] });
        
        // Automatically open cart after adding clearance item
        useCartStore.getState().openCart();
        
        toast({
          title: "🔥 CLEARANCE ITEM ADDED!",
          description: `${product.title} - You saved $${(product.originalPrice - data.price).toFixed(2)}!`,
        });
      }
      
      // Remove loading state for this product
      setLoadingProducts(prev => {
        const newSet = new Set(prev);
        newSet.delete(data.productId);
        return newSet;
      });
    },
    onError: (error, data) => {
      // Remove loading state on error too
      setLoadingProducts(prev => {
        const newSet = new Set(prev);
        newSet.delete(data.productId);
        return newSet;
      });
    },
  });

  const handleAddToCart = (product: any) => {
    addToCartMutation.mutate({
      productId: product.id,
      quantity: 1,
      price: product.clearancePrice
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-yellow-50">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse">
            <div className="h-32 bg-gradient-to-r from-red-200 to-orange-200 rounded-lg mb-8"></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[...Array(12)].map((_, i) => (
                <div key={i} className="h-96 bg-gray-200 rounded-lg"></div>
              ))}
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-yellow-50">
      <Header />
      
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-red-600 via-orange-600 to-red-700 text-white py-12 mb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex justify-center items-center mb-4">
            <Flame className="w-8 h-8 mr-2 animate-bounce text-yellow-300" />
            <h1 className="text-4xl md:text-6xl font-black tracking-tight">
              CLEARANCE SALE
            </h1>
            <Flame className="w-8 h-8 ml-2 animate-bounce text-yellow-300" />
          </div>
          
          <div className="flex justify-center items-center mb-6">
            <Zap className="w-6 h-6 mr-2 text-yellow-300" />
            <p className="text-xl md:text-2xl font-bold">
              LAST CALL - UP TO 75% OFF!
            </p>
            <Zap className="w-6 h-6 ml-2 text-yellow-300" />
          </div>

          {/* Countdown Timer */}
          <div className="bg-black/20 backdrop-blur-sm rounded-lg p-4 inline-block">
            <div className="flex items-center justify-center space-x-4">
              <Timer className="w-6 h-6 text-yellow-300" />
              <div className="text-2xl font-mono font-bold">
                {String(timeLeft.hours).padStart(2, '0')}:
                {String(timeLeft.minutes).padStart(2, '0')}:
                {String(timeLeft.seconds).padStart(2, '0')}
              </div>
            </div>
            <p className="text-sm mt-1 text-yellow-200">Time Left for These Deals!</p>
          </div>
        </div>
      </div>

      {/* Products Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="mb-8 text-center">
          <Badge className="bg-red-600 text-white px-6 py-2 text-lg font-bold mb-4">
            🚨 50 ITEMS - WHILE SUPPLIES LAST 🚨
          </Badge>
          <p className="text-gray-600 text-lg">
            These prices will never be this low again. Shop now before they're gone forever!
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {clearanceProducts.map((product) => (
            <Card 
              key={product.id} 
              className={`group hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 border-2 ${
                product.urgencyLevel === 'critical' ? 'border-red-500 bg-red-50' :
                product.urgencyLevel === 'high' ? 'border-orange-500 bg-orange-50' :
                'border-yellow-500 bg-yellow-50'
              }`}
            >
              <CardContent className="p-0">
                {/* Urgency Badge */}
                <div className="relative overflow-hidden rounded-t-lg">
                  {product.urgencyLevel === 'critical' && (
                    <Badge className="absolute top-2 left-2 z-10 bg-red-600 text-white animate-pulse">
                      🔥 ALMOST GONE!
                    </Badge>
                  )}
                  {product.urgencyLevel === 'high' && (
                    <Badge className="absolute top-2 left-2 z-10 bg-orange-600 text-white">
                      ⚡ SELLING FAST
                    </Badge>
                  )}
                  
                  {/* Discount Badge */}
                  <Badge className="absolute top-2 right-2 z-10 bg-green-600 text-white text-lg font-bold">
                    -{product.discountPercent}%
                  </Badge>

                  {/* Product Image */}
                  <img
                    src={product.image}
                    alt={product.title}
                    className="w-full h-48 object-contain bg-white group-hover:scale-105 transition-transform duration-200"
                    loading="lazy"
                    decoding="async"
                  />
                </div>

                <div className="p-4">
                  {/* Product Title */}
                  <h3 className="font-semibold text-sm text-gray-900 mb-2 line-clamp-2">
                    {product.title}
                  </h3>
                  
                  {/* Rating */}
                  <div className="flex items-center mb-3">
                    <div className="flex items-center">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3 h-3 ${
                            i < Math.floor(parseFloat(product.rating || '0'))
                              ? "text-yellow-400 fill-current"
                              : "text-gray-300"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-gray-500 ml-1">
                      ({product.ratingCount || 0})
                    </span>
                  </div>

                  {/* Pricing - Dramatic Display */}
                  <div className="mb-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-2xl font-black text-red-600">
                          ${product.clearancePrice.toFixed(2)}
                        </div>
                        <div className="text-sm text-gray-500 line-through">
                          Was: ${product.originalPrice.toFixed(2)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-green-600">
                          SAVE
                        </div>
                        <div className="text-lg font-bold text-green-600">
                          ${(product.originalPrice - product.clearancePrice).toFixed(2)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Add to Cart Button */}
                  <Button
                    onClick={() => handleAddToCart(product)}
                    disabled={loadingProducts.has(product.id)}
                    className={`w-full font-bold text-white transition-all duration-200 ${
                      product.urgencyLevel === 'critical' 
                        ? 'bg-red-600 hover:bg-red-700' 
                        : 'bg-orange-600 hover:bg-orange-700'
                    }`}
                  >
                    <ShoppingCart className="w-4 h-4 mr-2" />
                    {loadingProducts.has(product.id) ? 'Adding...' : 'GRAB THIS DEAL!'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="mt-12 text-center bg-gradient-to-r from-red-600 to-orange-600 text-white rounded-lg p-8">
          <h2 className="text-3xl font-black mb-4">Don't Wait - These Deals End Soon!</h2>
          <p className="text-xl mb-4">
            Once these clearance items are gone, they're gone FOREVER!
          </p>
          <Badge className="bg-yellow-500 text-black px-6 py-2 text-lg font-bold">
            ⏰ FINAL HOURS - SHOP NOW!
          </Badge>
        </div>
      </div>
      
      <Footer />
      
      {/* Cart Sidebar */}
      <CartSidebar onCheckout={() => {}} />
      

    </div>
  );
}