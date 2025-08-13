import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useCartStore } from '@/lib/cart-store';
import { Button } from '@/components/ui/button';
import { X, Plus, Minus, Trash2, ShoppingCart, Info } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

interface CartSidebarProps {
  onCheckout: () => void;
}

export default function CartSidebar({ onCheckout }: CartSidebarProps) {
  const { isOpen, toggleCart } = useCartStore();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  const { data: cartItems = [], isLoading } = useQuery({
    queryKey: ['/api/cart', user?.id || 'guest'],
    queryFn: () => api.cart.getItems(user?.id?.toString() || 'guest'),
  });

  const updateQuantityMutation = useMutation({
    mutationFn: ({ id, quantity }: { id: number; quantity: number }) =>
      api.cart.updateItem(id, quantity),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/cart'] });
      // Keep cart open for seamless quantity updates
    },
  });

  const removeItemMutation = useMutation({
    mutationFn: (id: number) => api.cart.removeItem(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/cart'] });
      toast({
        title: "Item removed",
        description: "Item has been removed from your cart.",
      });
      // Keep cart open for better UX - don't auto-close
    },
  });

  const total = cartItems.reduce((sum, item) => {
    const price = item.customPrice ? parseFloat(item.customPrice) : parseFloat(item.product?.price || '0');
    return sum + (price * item.quantity);
  }, 0);

  const handleUpdateQuantity = (id: number, quantity: number) => {
    if (quantity <= 0) {
      removeItemMutation.mutate(id);
    } else {
      updateQuantityMutation.mutate({ id, quantity });
    }
  };

  const userBalance = parseFloat(user?.creditBalance || "0");
  const canAffordCart = userBalance >= total;
  const isGuest = !user;

  const handleCheckout = () => {
    if (cartItems.length === 0) {
      toast({
        title: "Cart is empty",
        description: "Add some items to your cart before checking out.",
        variant: "destructive",
      });
      return;
    }
    
    // Skip balance check for guest users
    if (!isGuest && !canAffordCart) {
      toast({
        title: "Insufficient NoBucks",
        description: `You need $${(total - userBalance).toFixed(2)} more. Complete anti-consumption tasks to earn rewards!`,
        variant: "destructive",
      });
      return;
    }
    
    onCheckout();
  };

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 transition-opacity duration-300"
          onClick={toggleCart}
        />
      )}
      
      {/* Sidebar */}
      <div
        className={`fixed inset-y-0 right-0 w-80 bg-white shadow-xl transform transition-transform duration-300 ease-in-out z-50 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside cart
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-3 border-b border-gray-200 bg-amazon-navy">
            <h3 className="text-sm font-semibold flex items-center text-white">
              <ShoppingCart className="w-4 h-4 mr-2" />
              Your Cart
            </h3>
            <Button variant="ghost" size="sm" onClick={toggleCart} className="text-white hover:text-gray-200">
              <X className="w-4 h-4" />
            </Button>
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto p-3">
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="flex items-center space-x-2 p-2 bg-gray-50 rounded animate-pulse">
                    <div className="w-10 h-10 bg-gray-200 rounded"></div>
                    <div className="flex-1 space-y-1">
                      <div className="h-3 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : cartItems.length === 0 ? (
              <div className="text-center py-6">
                <ShoppingCart className="w-10 h-10 text-gray-400 mx-auto mb-3" />
                <p className="text-sm text-gray-500">Your cart is empty</p>
                <p className="text-xs text-gray-400 mt-1">Add some items to start shopping!</p>
                <Button 
                  onClick={toggleCart}
                  variant="outline"
                  size="sm"
                  className="mt-3"
                >
                  Continue Shopping
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {cartItems.map((item) => (
                  <div key={item.id} className="flex items-center space-x-2 p-2 bg-gray-50 rounded border">
                    <img
                      src={`/i/p/${item.product?.id}?w=256&fmt=webp&q=75`}
                      alt={item.product?.title}
                      className="w-10 h-10 object-cover rounded"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-xs text-amazon-dark truncate leading-tight">
                        {item.product?.title}
                      </h4>
                      <div className="flex items-center space-x-1">
                        <p className="text-xs font-semibold text-amazon-orange">
                          ${item.customPrice ? parseFloat(item.customPrice).toFixed(2) : item.product?.price}
                        </p>
                        {item.customPrice && (
                          <span className="text-xs text-gray-500 line-through">
                            ${item.product?.price}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                        disabled={updateQuantityMutation.isPending}
                        className="w-6 h-6 p-0"
                      >
                        <Minus className="w-3 h-3" />
                      </Button>
                      <span className="w-6 text-center text-xs">{item.quantity}</span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                        disabled={updateQuantityMutation.isPending}
                        className="w-6 h-6 p-0"
                      >
                        <Plus className="w-3 h-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeItemMutation.mutate(item.id)}
                        disabled={removeItemMutation.isPending}
                        className="w-6 h-6 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 ml-1"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-gray-200 p-3 bg-gray-50">
            {/* Balance Display - only for authenticated users */}
            {!isGuest && (
              <div className="flex justify-between items-center mb-2 text-xs">
                <span className="text-blue-600">NoBucks Balance:</span>
                <span className="font-medium text-blue-600">${userBalance.toFixed(2)}</span>
              </div>
            )}
            
            <div className="flex justify-between items-center mb-3">
              <span className="text-sm font-semibold">Cart Total:</span>
              <span className="text-sm font-bold text-amazon-orange">${total.toFixed(2)}</span>
            </div>

            {/* Insufficient balance warning - only for authenticated users */}
            {!isGuest && !canAffordCart && cartItems.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded p-2 mb-3">
                <p className="text-xs text-red-600 text-center">
                  Need ${(total - userBalance).toFixed(2)} more NoBucks
                </p>
                <p className="text-xs text-red-500 text-center mt-1">
                  Complete anti-consumption tasks to earn more
                </p>
              </div>
            )}

            {/* Guest welcome message */}
            {isGuest && cartItems.length > 0 && (
              <div className="bg-green-50 border border-green-200 rounded p-2 mb-3">
                <p className="text-xs text-green-600 text-center">
                  Try our practice checkout - no payment required!
                </p>
                <p className="text-xs text-green-500 text-center mt-1">
                  Sign up to unlock NoBucks rewards and track savings
                </p>
              </div>
            )}
            
            <Button
              onClick={handleCheckout}
              disabled={cartItems.length === 0 || (!isGuest && !canAffordCart)}
              className={`w-full py-2 text-sm font-semibold ${
                (isGuest || canAffordCart) 
                  ? 'bg-amazon-orange hover:bg-amazon-orange/90 text-white' 
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              {isGuest 
                ? 'Checkout' 
                : (canAffordCart ? 'Proceed to Checkout' : 'Insufficient NoBucks')
              }
            </Button>
            <p className="text-xs text-gray-500 mt-2 text-center flex items-center justify-center">
              <Info className="w-3 h-3 mr-1" />
              {isGuest 
                ? 'Free practice checkout - no payment required!' 
                : 'Uses NoBucks, no real money charged'
              }
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
