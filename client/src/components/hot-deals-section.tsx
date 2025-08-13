import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Star } from "lucide-react";
import { Product } from "@shared/schema";
import { useCartStore } from "@/lib/cart-store";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

export default function HotDealsSection() {
  const { data: hotDeals, isLoading } = useQuery<Product[]>({
    queryKey: ["/api/products/hot-deals"],
  });
  
  const { addItem, triggerCartAnimation } = useCartStore();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6 mb-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-48 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-64 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!hotDeals || hotDeals.length === 0) {
    return null;
  }

  // Generate random discount percentages for each product
  const discounts = [25, 30, 20, 35]; // Different discounts for variety

  return (
    <div className="bg-gradient-to-r from-red-50 to-orange-50 rounded-lg shadow-md border border-red-200 p-4 sm:p-6 mb-6 sm:mb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 space-y-4 sm:space-y-0">
        <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
          <Badge className="bg-red-600 text-white px-3 sm:px-4 py-2 text-sm font-bold">
            🔥 HOT DEALS
          </Badge>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Limited Time Offers</h2>
            <p className="text-sm sm:text-base text-gray-600">Don't miss these amazing deals - practice shopping now!</p>
          </div>
        </div>
        <div className="text-center sm:text-right">
          <div className="text-2xl sm:text-3xl">⚡</div>
          <div className="text-xs sm:text-sm text-gray-500 font-medium">Save Big Today</div>
        </div>
      </div>

      {/* Hot Deals Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
        {hotDeals.slice(0, 4).map((product, index) => {
          const discount = discounts[index];
          const productPrice = typeof product.price === 'string' ? parseFloat(product.price) : product.price;
          const originalPrice = Math.round(productPrice / (1 - discount / 100));
          
          return (
            <div
              key={product.id}
              className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow duration-200 group"
            >
              {/* Discount Badge */}
              <div className="relative">
                <img
                  src={`/i/p/${product.id}?w=512&fmt=webp&q=75`}
                  srcSet={[
                    `/i/p/${product.id}?w=256&fmt=webp&q=75 256w`,
                    `/i/p/${product.id}?w=512&fmt=webp&q=75 512w`,
                    `/i/p/${product.id}?w=640&fmt=webp&q=75 640w`,
                  ].join(", ")}
                  sizes="(max-width: 640px) 50vw, 25vw"
                  alt={product.title}
                  className="w-full h-48 object-contain bg-gray-50 group-hover:scale-105 transition-transform duration-200"
                  loading="lazy"
                  decoding="async"
                />
                <div className="absolute top-2 left-2">
                  <Badge className="bg-red-600 text-white font-bold">
                    -{discount}%
                  </Badge>
                </div>
              </div>

              {/* Product Info */}
              <div className="p-4">
                <h3 className="font-semibold text-sm text-gray-900 mb-2 line-clamp-2">
                  {product.title}
                </h3>
                
                {/* Rating */}
                <div className="flex items-center mb-2">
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

                {/* Pricing */}
                <div className="flex items-center space-x-2 mb-3">
                  <span className="text-lg font-bold text-red-600">
                    ${product.salePrice || productPrice.toFixed(2)}
                  </span>
                  {product.msrp && parseFloat(product.msrp) > parseFloat(product.salePrice || product.price) ? (
                    <span className="text-sm text-gray-500 line-through">
                      ${product.msrp}
                    </span>
                  ) : (
                    <span className="text-sm text-gray-500 line-through">
                      ${originalPrice.toFixed(2)}
                    </span>
                  )}
                </div>

                {/* Add to Cart Button */}
                <Button
                  size="sm"
                  className="w-full bg-amazon-orange hover:bg-amazon-orange/90 text-white font-semibold"
                  onClick={async () => {
                    try {
                      // Use the same API method as regular products
                      await api.cart.addItem(product.id, 1, user?.id?.toString(), productPrice);
                      
                      // Add to local cart store for instant feedback
                      addItem({
                        id: product.id,
                        name: product.title,
                        price: productPrice,
                        image: product.image,
                        quantity: 1,
                      });
                      
                      // Trigger cart animation
                      triggerCartAnimation();
                      
                      // Invalidate cart cache to refresh count
                      queryClient.invalidateQueries({ queryKey: ['/api/cart'] });
                      
                      // Show success toast
                      toast({
                        title: "Added to cart!",
                        description: `${product.title} has been added to your cart.`,
                      });
                    } catch (error) {
                      console.error('Cart error:', error);
                      toast({
                        title: "Error",
                        description: "Failed to add item to cart. Please try again.",
                        variant: "destructive",
                      });
                    }
                  }}
                >
                  Add to Cart
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}