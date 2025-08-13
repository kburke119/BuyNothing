import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";
import { Link } from "wouter";

export default function MobileNavSheet({ className = "" }: { className?: string }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="icon" className={`h-11 w-11 ${className}`} aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[88%] sm:w-[360px]">
        <SheetHeader>
          <SheetTitle>Menu</SheetTitle>
        </SheetHeader>
        <nav className="mt-4 flex flex-col gap-4">
          <Link href="/" className="hover:text-teal-600 text-base py-2 min-h-[44px] flex items-center">Home</Link>
          <Link href="/rewards" className="hover:text-teal-600 text-base py-2 min-h-[44px] flex items-center">Rewards</Link>
          <Link href="/add-ons" className="hover:text-teal-600 text-base py-2 min-h-[44px] flex items-center">Add Ons</Link>
          <Link href="/support" className="hover:text-teal-600 text-base py-2 min-h-[44px] flex items-center">Support Us</Link>
          <Link href="/account" className="hover:text-teal-600 text-base py-2 min-h-[44px] flex items-center">Account</Link>
          <Link href="/orders" className="hover:text-teal-600 text-base py-2 min-h-[44px] flex items-center">Orders</Link>
        </nav>
      </SheetContent>
    </Sheet>
  );
}