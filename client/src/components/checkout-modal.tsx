import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { CreditCard, ArrowLeft, ArrowRight } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { CartItem } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: (orderId: number) => void;
}

export default function CheckoutModal({ isOpen, onClose, onComplete }: CheckoutModalProps) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    fullName: '',
    address: '',
    city: '',
    zipCode: '',
    email: '',
    displayName: '',
  });
  const [usePlastiCard, setUsePlastiCard] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const isGuest = !user;

  const createOrderMutation = useMutation({
    mutationFn: () => isGuest 
      ? api.orders.createGuestWithEmail({
          email: "guest@practice.com", // Auto-generated for practice orders
          displayName: null
        })
      : api.orders.create(),
    onSuccess: (order: any) => {
      queryClient.invalidateQueries({ queryKey: ['/api/cart'] });
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
      if (!isGuest) {
        queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
      }
      onComplete(order.id);
      setStep(1);
      setFormData({
        fullName: '',
        address: '',
        city: '',
        zipCode: '',
        email: '',
        displayName: '',
      });
      setUsePlastiCard(false);
      toast({
        title: "Order Placed!",
        description: order.message || "Your order has been confirmed.",
      });
    },
    onError: (error: any) => {
      console.error('Order creation error:', error);
      toast({
        title: "Checkout Failed",
        description: error.message || "There was an issue processing your order. Please try again.",
        variant: "destructive",
      });
    },
  });

  const { data: cartItems = [] } = useQuery<CartItem[]>({
    queryKey: ['/api/cart'],
    enabled: isOpen,
  });

  const cartTotal = cartItems.reduce((total, item: any) => {
    const price = parseFloat(item.customPrice || item.product?.salePrice || item.product?.price || '0');
    return total + (price * item.quantity);
  }, 0);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleNext = () => {
    if (step < 3) setStep(step + 1);
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleSubmit = () => {
    createOrderMutation.mutate();
  };

  const handleClose = () => {
    setStep(1);
    setFormData({
      fullName: '',
      address: '',
      city: '',
      zipCode: '',
      email: '',
      displayName: '',
    });
    setUsePlastiCard(false);
    onClose();
  };

  const isStepValid = () => {
    switch (step) {
      case 1:
        if (isGuest) {
          // For guests: require only shipping info
          return formData.fullName && formData.address && formData.city && formData.zipCode;
        }
        return formData.fullName && formData.address && formData.city && formData.zipCode;
      case 2:
        if (isGuest) {
          return true; // Review step for guests
        }
        return usePlastiCard; // Authenticated users must check NoBucks balance
      case 3:
        return true; // Review step for authenticated users
      default:
        return false;
    }
  };

  const hasInsufficientBalance = !isGuest && user && parseFloat(user.creditBalance) < cartTotal;

  useEffect(() => {
    if (!isOpen) {
      setStep(1);
      setUsePlastiCard(false);
    }
  }, [isOpen]);

  const maxSteps = isGuest ? 2 : 3;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            {isGuest ? 'Guest Checkout' : 'Secure Checkout'}
          </DialogTitle>
        </DialogHeader>

        {/* Steps */}
        <div className="flex justify-between items-center mb-6">
          {(isGuest ? [1, 2] : [1, 2, 3]).map((stepNumber) => (
            <div key={stepNumber} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                step === stepNumber 
                  ? 'bg-blue-600 text-white' 
                  : step > stepNumber 
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-200 text-gray-600'
              }`}>
                {step > stepNumber ? '✓' : stepNumber}
              </div>
              <div className="ml-2">
                <div className="text-xs font-medium text-gray-700">
                  {isGuest 
                    ? (stepNumber === 1 ? 'Details' : 'Review')
                    : (stepNumber === 1 ? 'Shipping' : stepNumber === 2 ? 'Payment' : 'Review')
                  }
                </div>
              </div>
              {stepNumber < (isGuest ? 2 : 3) && (
                <div className={`w-12 h-1 mx-4 ${
                  step > stepNumber ? 'bg-green-600' : 'bg-gray-200'
                }`}></div>
              )}
            </div>
          ))}
        </div>

        {/* Step Content */}
        {step === 1 && (
          <div className="space-y-4">
            {isGuest ? (
              // Guest Step 1: Shipping Information Only
              <>
                <div>
                  <Label htmlFor="fullName">Full Name</Label>
                  <Input
                    id="fullName"
                    value={formData.fullName}
                    onChange={(e) => handleInputChange('fullName', e.target.value)}
                    placeholder="John Doe"
                  />
                </div>
                <div>
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    value={formData.address}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                    placeholder="123 Main St"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="city">City</Label>
                    <Input
                      id="city"
                      value={formData.city}
                      onChange={(e) => handleInputChange('city', e.target.value)}
                      placeholder="New York"
                    />
                  </div>
                  <div>
                    <Label htmlFor="zipCode">ZIP Code</Label>
                    <Input
                      id="zipCode"
                      value={formData.zipCode}
                      onChange={(e) => handleInputChange('zipCode', e.target.value)}
                      placeholder="10001"
                    />
                  </div>
                </div>
                {/* Free Practice Checkout Notice */}
                <div className="bg-gradient-to-r from-green-50 to-blue-50 p-4 rounded-lg border border-green-200 mt-4">
                  <div className="flex items-center justify-center mb-2">
                    <CreditCard className="w-6 h-6 text-green-600 mr-2" />
                    <h3 className="font-bold text-lg text-green-800">Free Practice Checkout</h3>
                  </div>
                  <div className="text-center space-y-2">
                    <p className="text-green-700 font-medium">No payment required!</p>
                    <p className="text-sm text-green-600">This is a practice checkout to experience our shopping flow</p>
                    <div className="bg-white p-3 rounded border mt-4">
                      <p className="text-xs text-gray-600">Want to unlock NoBucks rewards and track your savings?</p>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="mt-2 text-blue-600 border-blue-200 hover:bg-blue-50"
                        onClick={() => window.location.href = '/account'}
                      >
                        Sign Up for Free
                      </Button>
                    </div>
                  </div>
                </div>
                {/* Honeypot field */}
                <input type="text" name="website" style={{ display: 'none' }} tabIndex={-1} autoComplete="off" />
              </>
            ) : (
              // Authenticated Step 1: Shipping Info
              <>
                <div>
                  <Label htmlFor="fullName">Full Name</Label>
                  <Input
                    id="fullName"
                    value={formData.fullName}
                    onChange={(e) => handleInputChange('fullName', e.target.value)}
                    placeholder="John Doe"
                  />
                </div>
                <div>
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    value={formData.address}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                    placeholder="123 Main St"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="city">City</Label>
                    <Input
                      id="city"
                      value={formData.city}
                      onChange={(e) => handleInputChange('city', e.target.value)}
                      placeholder="New York"
                    />
                  </div>
                  <div>
                    <Label htmlFor="zipCode">ZIP Code</Label>
                    <Input
                      id="zipCode"
                      value={formData.zipCode}
                      onChange={(e) => handleInputChange('zipCode', e.target.value)}
                      placeholder="10001"
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            {isGuest ? (
              // Guest Step 2: Order Review (moved from step 3)
              <div>
                <h3 className="text-lg font-semibold mb-4">Order Summary</h3>
                <div className="space-y-3">
                  {cartItems?.map((item: any) => (
                    <div key={item.id} className="flex justify-between items-center py-2 border-b">
                      <div className="flex items-center space-x-3">
                        <img 
                          src={`/i/p/${item.product?.id}?w=96&fmt=webp&q=72`}
                          alt={item.product?.title || 'Product'}
                          className="w-12 h-12 object-cover rounded"
                        />
                        <div>
                          <p className="font-medium text-sm">{item.product?.title}</p>
                          <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                        </div>
                      </div>
                      <p className="font-semibold">${parseFloat(item.product?.price || "0").toFixed(2)}</p>
                    </div>
                  ))}
                </div>
                
                <Separator className="my-4" />
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Subtotal:</span>
                    <span>${cartTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Shipping:</span>
                    <span className="text-green-600">FREE</span>
                  </div>
                  <div className="flex justify-between font-bold">
                    <span>Total:</span>
                    <span>${cartTotal.toFixed(2)}</span>
                  </div>
                </div>

                <div className="mt-6 space-y-4">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <h4 className="font-semibold mb-2">Order Details</h4>
                    <div className="text-sm space-y-1">
                      <p><strong>Shipping:</strong></p>
                      <p className="ml-4">{formData.fullName}</p>
                      <p className="ml-4">{formData.address}</p>
                      <p className="ml-4">{formData.city}, {formData.zipCode}</p>
                    </div>
                  </div>
                  
                  <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                    <div className="flex items-center justify-center mb-2">
                      <CreditCard className="w-5 h-5 text-green-600 mr-2" />
                      <h4 className="font-semibold text-green-800">Practice Order - No Payment Required</h4>
                    </div>
                    <p className="text-sm text-green-700 text-center">
                      This is a practice checkout experience. No real money will be charged.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              // Authenticated User Payment Step
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-6 rounded-lg border border-blue-200">
                <div className="flex items-center justify-center mb-4">
                  <CreditCard className="w-8 h-8 text-blue-600 mr-3" />
                  <h3 className="font-bold text-xl text-blue-800">NoBucks Balance</h3>
                </div>
              
              <div className="text-center mb-4">
                <div className="text-2xl font-bold text-blue-700">
                  ${parseFloat(user?.creditBalance || "0").toFixed(2)}
                </div>
                <p className="text-sm text-blue-600 font-medium">
                  Available NoBucks
                </p>
              </div>

              <div className="flex items-center space-x-3 p-4 bg-white rounded-lg border-2 border-blue-200">
                <Checkbox
                  id="jbncredits"
                  checked={usePlastiCard}
                  onCheckedChange={(checked) => setUsePlastiCard(checked as boolean)}
                />
                <label htmlFor="jbncredits" className="flex-1 text-sm">
                  <span className="font-semibold text-gray-800">Use NoBucks Balance</span>
                  <div className="text-gray-600">
                    Pay with your earned NoBucks credits
                  </div>
                </label>
              </div>
              
              {hasInsufficientBalance && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-700">
                    <strong>Insufficient balance!</strong> You need ${cartTotal.toFixed(2)} but only have ${parseFloat(user?.creditBalance || "0").toFixed(2)} NoBucks.
                  </p>
                  <p className="text-xs text-red-600 mt-1">
                    Complete more rewards to earn NoBucks or try our clearance section for better deals!
                  </p>
                </div>
              )}
            </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Order Summary</h3>
            <div className="space-y-2">
              {cartItems.map((item: any) => (
                <div key={item.id} className="flex justify-between items-center py-2 border-b">
                  <div>
                    <div className="font-medium">{item.product?.title}</div>
                    <div className="text-sm text-gray-600">Qty: {item.quantity}</div>
                  </div>
                  <div className="font-semibold">
                    ${((parseFloat(item.customPrice || item.product?.salePrice || item.product?.price || '0')) * item.quantity).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
            <Separator />
            <div className="flex justify-between items-center text-lg font-bold">
              <span>Total</span>
              <span>${cartTotal.toFixed(2)}</span>
            </div>
            
            {isGuest && (
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="text-sm text-blue-800 font-medium mb-2">Guest Checkout Summary</div>
                <div className="text-xs text-blue-600 space-y-1">
                  <div>Shipping: {formData.fullName}, {formData.address}, {formData.city} {formData.zipCode}</div>
                </div>
                <div className="mt-2 text-xs text-blue-500">
                  This is a practice order - no real payment will be processed.
                </div>
              </div>
            )}
          </div>
        )}

        {/* Navigation */}
        <div className="flex justify-between items-center pt-4">
          <Button 
            variant="outline" 
            onClick={handleBack} 
            disabled={step === 1}
            className="flex items-center space-x-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </Button>

          <div className="text-sm text-gray-500">
            Step {step} of {maxSteps}
          </div>

          {step < maxSteps ? (
            <Button 
              onClick={handleNext}
              disabled={!isStepValid()}
              className="flex items-center space-x-2"
            >
              <span>Next</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          ) : (
            <Button 
              onClick={handleSubmit}
              disabled={!isStepValid() || createOrderMutation.isPending || (hasInsufficientBalance && !isGuest)}
              className="bg-green-600 hover:bg-green-700"
            >
              {createOrderMutation.isPending ? "Processing..." : "Complete Order"}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}