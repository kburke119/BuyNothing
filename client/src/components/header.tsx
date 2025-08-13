import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useCartStore } from '@/lib/cart-store';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { ShoppingBag, User, ShoppingCart, Package, ChevronDown, LogOut, TrendingUp, Settings, Menu, X } from 'lucide-react';
import BuyNothingLogo from './buy-nothing-logo';
import { sortCategoriesByOrder, getCategoryDisplayName } from '@/lib/categories';
import MobileNavSheet from './MobileNavSheet';

interface HeaderProps {}

export default function Header({}: HeaderProps) {
  const [location] = useLocation();
  const { toggleCart, getTotalItems, isAnimating } = useCartStore();
  const { user, logout, isAuthenticated } = useAuth();
  
  const { data: cartItems = [] } = useQuery({
    queryKey: ['/api/cart'],
    queryFn: () => api.cart.getItems(user?.id?.toString()),
  });

  const { data: products = [] } = useQuery({
    queryKey: ['/api/products'],
    queryFn: () => api.products.getAll(),
  });

  const categories = Array.from(new Set(products.map(p => p.category)));
  // Filter out Hot Deals from header dropdown
  const filteredCategories = categories.filter(category => category !== 'hot deals');
  const sortedCategories = sortCategoriesByOrder(filteredCategories);
  const cartItemCount = cartItems.reduce((total, item) => total + item.quantity, 0);

  const formatCurrency = (amount: string | number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(typeof amount === 'string' ? parseFloat(amount) : amount);
  };

  return (
    <header className="bg-amazon-navy sticky top-0 z-50 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/">
            <div className="flex items-center cursor-pointer">
              <BuyNothingLogo className="w-8 h-8 mr-2" />
              <span className="text-white text-lg sm:text-xl font-bold hidden sm:block">Just Buy Nothing</span>
              <span className="text-white text-sm sm:text-xl font-bold block sm:hidden">BuyNothing</span>
              <span className="text-ghost-teal text-xs ml-1 sm:ml-2 bg-ghost-teal/20 px-1 sm:px-2 py-1 rounded">
                BETA
              </span>
            </div>
          </Link>

          {/* Right side actions */}
          <div className="flex items-center gap-2">
            {/* Desktop nav */}
            <nav className="hidden md:flex items-center gap-4">
              {/* Resources */}
              <Link href="/resources">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-white hover:text-ghost-teal hover:bg-white/10 px-3 py-2"
                >
                  Resources
                </Button>
              </Link>

              {/* Add Ons */}
              <Link href="/add-ons">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-white hover:text-ghost-teal hover:bg-white/10 px-3 py-2"
                >
                  Add Ons
                </Button>
              </Link>

              {/* Rewards - always visible to encourage sign-ups */}
              <Link href="/rewards">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-white hover:text-ghost-teal hover:bg-white/10 px-3 py-2"
                >
                  🎁 Rewards
                </Button>
              </Link>

              {/* Support */}
              <Link href="/support">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-white hover:text-ghost-teal hover:bg-white/10 px-3 py-2"
                >
                  💝 Support Us
                </Button>
              </Link>



              {/* Categories Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-white hover:text-ghost-teal hover:bg-white/10 px-3 py-2"
                  >
                    Categories
                    <ChevronDown className="ml-1 h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56">
                  <DropdownMenuItem asChild>
                    <Link href="/" className="w-full">
                      All Products
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/clearance" className="w-full">
                      🔥 CLEARANCE SALE 🔥
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {sortedCategories.map(category => (
                    <DropdownMenuItem key={category} asChild>
                      <Link href={`/category/${category}`} className="w-full">
                        {getCategoryDisplayName(category)}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </nav>

            {/* Mobile hamburger (Sheet) */}
            <MobileNavSheet className="md:hidden" />

            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="text-white hover:text-ghost-teal px-2 py-1">
                    <div className="flex flex-col items-center">
                      <User className="w-5 h-5" />
                      <div className="text-xs hidden sm:block">
                        <div className="text-gray-300 font-bold">
                          {user?.firstName || user?.username || 'Account'}
                        </div>
                      </div>
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-3 py-2 border-b">
                    <p className="font-medium">{user?.firstName || user?.username}</p>
                    <p className="text-sm text-gray-500">{user?.email}</p>
                    <div className="flex items-center space-x-2 mt-1">
                      <TrendingUp className="w-3 h-3 text-green-600" />
                      <span className="text-xs text-green-600">
                        {formatCurrency(user?.totalMoneySaved || 0)} saved
                      </span>
                      <span className="text-xs text-orange-600">
                        {user?.currentStreak || 0} day streak
                      </span>
                      <span className="text-xs text-blue-600">
                        ${parseFloat(user?.creditBalance || '1000').toFixed(2)} NoBucks
                      </span>
                    </div>
                  </div>
                  <DropdownMenuItem asChild>
                    <Link href="/account" className="w-full">
                      <User className="w-4 h-4 mr-2" />
                      Your Account
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/orders" className="w-full">
                      <Package className="w-4 h-4 mr-2" />
                      Your Orders
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/rewards" className="w-full">
                      <TrendingUp className="w-4 h-4 mr-2" />
                      NoBucks Rewards
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout}>
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link href="/auth">
                <Button variant="ghost" className="text-white hover:text-ghost-teal px-3 py-2">
                  <div className="flex items-center space-x-2">
                    <User className="w-5 h-5" />
                    <span className="text-sm">Sign In</span>
                  </div>
                </Button>
              </Link>
            )}
            
            <Button
              variant="ghost"
              className="text-white hover:text-ghost-teal relative px-2 py-1"
              onClick={toggleCart}
            >
              <div className={`flex items-center transition-all duration-200 ease-out ${isAnimating ? 'animate-pulse scale-110' : 'scale-100'}`}>
                <ShoppingCart className={`w-5 h-5 transition-all duration-200 ease-out ${isAnimating ? 'text-amazon-orange' : ''}`} />
                {cartItemCount > 0 && (
                  <span className={`absolute -top-1 -right-1 bg-amazon-orange text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold transition-all duration-200 ease-out transform ${isAnimating ? 'scale-125 bg-green-500' : 'scale-100'}`}>
                    {cartItemCount}
                  </span>
                )}
              </div>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
