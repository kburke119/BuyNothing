import Header from '@/components/header';
import Footer from '@/components/footer';

export default function Terms() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">Terms of Use</h1>
          
          <div className="prose prose-gray max-w-none">
            <p className="text-lg text-gray-600 mb-8">
              By using JustBuyNothing, you acknowledge and agree to the following terms:
            </p>

            <div className="space-y-6">
              <section>
                <h2 className="text-xl font-semibold text-gray-900 mb-3">1. No Real Transactions</h2>
                <p className="text-gray-700">
                  No real transactions occur on this site. All purchases, payments, and orders are simulated for entertainment 
                  and therapeutic purposes only. No money is exchanged, no products are shipped, and no actual commerce takes place.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-gray-900 mb-3">2. Fictional Content</h2>
                <p className="text-gray-700">
                  All content is fictional, AI-generated, or parody. Product names, brands, descriptions, and images are created 
                  for simulation purposes and do not represent real products or companies. Any resemblance to actual products 
                  or brands is purely coincidental.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-gray-900 mb-3">3. Entertainment and Support</h2>
                <p className="text-gray-700">
                  JustBuyNothing is designed for entertainment and self-control support only. It is intended to help users 
                  practice impulse control and experience the satisfaction of shopping without financial consequences.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-gray-900 mb-3">4. Privacy and Data</h2>
                <p className="text-gray-700">
                  The site does not collect personal data or track users for advertising purposes. Any account information 
                  is used solely for the simulation experience and is not shared with third parties.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-gray-900 mb-3">5. Limitation of Liability</h2>
                <p className="text-gray-700">
                  This project and its creators are not liable for any financial decisions made outside this site. 
                  JustBuyNothing is not responsible for any real shopping behavior or financial consequences that may 
                  occur as a result of using this simulation.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-gray-900 mb-3">6. No Endorsements</h2>
                <p className="text-gray-700">
                  JustBuyNothing is not affiliated with, endorsed by, or connected to any real retailers, brands, or 
                  e-commerce platforms. All similarities are for parody and simulation purposes only.
                </p>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-gray-900 mb-3">7. Changes to Terms</h2>
                <p className="text-gray-700">
                  These terms may be updated from time to time. Continued use of the site constitutes acceptance of 
                  any changes to these terms.
                </p>
              </section>
            </div>

            <div className="mt-8 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-800">
                <strong>Remember:</strong> JustBuyNothing is a tool to help you practice mindful spending habits. 
                Enjoy the shopping experience without the financial impact!
              </p>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}