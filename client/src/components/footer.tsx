import { Link } from 'wouter';

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-white py-8 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main Footer Content */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          {/* About Section */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Just Buy Nothing</h3>
            <p className="text-gray-300 text-sm">
              The dopamine-free shopping experience. Practice shopping without the commitment.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/" className="text-gray-300 hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/account" className="text-gray-300 hover:text-white transition-colors">
                  Account
                </Link>
              </li>
              <li>
                <Link href="/orders" className="text-gray-300 hover:text-white transition-colors">
                  Orders
                </Link>
              </li>
              <li>
                <Link href="/add-ons" className="text-gray-300 hover:text-white transition-colors">
                  Add Ons
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Legal</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/terms" className="text-gray-300 hover:text-white transition-colors">
                  Terms of Use
                </Link>
              </li>
              <li>
                <Link href="/disclaimer" className="text-gray-300 hover:text-white transition-colors">
                  Disclaimer
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="border-t border-gray-700 pt-6 mb-6">
          <div className="bg-gray-800 rounded-lg p-4">
            <p className="text-xs text-gray-400 leading-relaxed">
              <strong>Disclaimer:</strong> JustBuyNothing is a parody and therapeutic tool designed to simulate online shopping without actual purchases. 
              No real products are sold, shipped, or monetized. This site is not affiliated with or endorsed by any brands or retailers. 
              All images and product names are fictional or AI-generated.
            </p>
          </div>
        </div>

        {/* Copyright */}
        <div className="border-t border-gray-700 pt-6 text-center">
          <p className="text-sm text-gray-400">
            © {new Date().getFullYear()} Just Buy Nothing. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}