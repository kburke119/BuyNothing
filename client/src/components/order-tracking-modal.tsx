import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, Package, Truck, Home, X } from 'lucide-react';

interface OrderTrackingModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: number | null;
}

export default function OrderTrackingModal({ isOpen, onClose, orderId }: OrderTrackingModalProps) {
  const { data: order } = useQuery({
    queryKey: ['/api/orders', orderId],
    queryFn: () => api.orders.getById(orderId!),
    enabled: !!orderId,
  });

  const trackingSteps = [
    {
      id: 'confirmed',
      title: 'Order Confirmed',
      description: 'Your practice order has been received',
      icon: CheckCircle,
      completed: true,
    },
    {
      id: 'processing',
      title: 'Processing',
      description: 'Preparing your simulated items',
      icon: Package,
      completed: true,
    },
    {
      id: 'shipped',
      title: 'Shipped',
      description: 'Simulated shipping in progress',
      icon: Truck,
      completed: false,
    },
    {
      id: 'delivered',
      title: 'Delivered',
      description: 'Practice delivery complete',
      icon: Home,
      completed: false,
    },
  ];

  if (!order) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-sm max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            Order Tracking
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </DialogTitle>
          <DialogDescription>
            Track your simulated order progress
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {/* Order Info */}
          <div className="bg-gray-50 p-3 rounded">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium">Order #{order.orderNumber}</span>
              <Badge className="bg-green-100 text-green-800 text-xs">
                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
              </Badge>
            </div>
            <div className="text-xs text-gray-600 space-y-1">
              <p>Placed: {new Date(order.createdAt).toLocaleDateString()}</p>
              <p>Total: <span className="font-semibold text-amazon-orange">${parseFloat(order.total).toFixed(2)}</span></p>
            </div>
          </div>

          {/* Tracking Steps */}
          <div className="space-y-2">
            {trackingSteps.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.id} className="flex items-center space-x-2">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                    step.completed ? 'bg-green-500 text-white' : 'bg-gray-300 text-gray-600'
                  }`}>
                    <Icon className="w-3 h-3" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${step.completed ? 'text-gray-900' : 'text-gray-500'}`}>
                      {step.title}
                    </p>
                    <p className={`text-xs ${step.completed ? 'text-gray-600' : 'text-gray-400'}`}>
                      {step.description}
                    </p>
                  </div>
                  {step.completed && (
                    <CheckCircle className="w-4 h-4 text-green-500" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Fun Message */}
          <div className="bg-teal-50 p-2 rounded border border-teal-200">
            <p className="text-xs text-teal-700 font-medium text-center">
              🎉 Congratulations! You've successfully avoided spending real money!
            </p>
          </div>

          {/* Order Items */}
          {order.items && order.items.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold mb-2">Items in this order:</h4>
              <div className="space-y-1">
                {order.items.map((item) => (
                  <div key={item.id} className="flex items-center space-x-2 p-1.5 bg-gray-50 rounded">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-8 h-8 object-cover rounded"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate">{item.title}</p>
                      <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                    </div>
                    <span className="text-xs font-semibold text-amazon-orange">
                      ${parseFloat(item.price).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="pt-2">
          <Button onClick={onClose} className="w-full bg-amazon-orange hover:bg-amazon-orange/90 text-white py-2 text-sm">
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
