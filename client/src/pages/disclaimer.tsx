import Header from '@/components/header';
import Footer from '@/components/footer';

export default function Disclaimer() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">Disclaimer</h1>
          
          <div className="prose prose-gray max-w-none">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-8">
              <div className="flex items-start space-x-3">
                <div className="text-yellow-600 text-2xl">⚠️</div>
                <div>
                  <h2 className="text-lg font-semibold text-yellow-900 mb-2">Important Notice</h2>
                  <p className="text-yellow-800">
                    JustBuyNothing is a parody and therapeutic tool designed to simulate online shopping without actual purchases.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <section>
                <h2 className="text-xl font-semibold text-gray-900 mb-3">What This Site Is</h2>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>A shopping simulation for entertainment and self-control practice</li>
                  <li>A therapeutic tool to help with impulse shopping habits</li>
                  <li>A parody of e-commerce websites</li>
                  <li>A way to experience shopping satisfaction without financial commitment</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-gray-900 mb-3">What This Site Is NOT</h2>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>A real e-commerce store</li>
                  <li>Affiliated with any actual retailers or brands</li>
                  <li>Selling real products or services</li>
                  <li>Processing real payments or transactions</li>
                  <li>Shipping physical products</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-gray-900 mb-3">Content Disclaimer</h2>
                <p className="text-gray-700 mb-4">
                  All content on this website is fictional or AI-generated:
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li><strong>Product Images:</strong> AI-generated or stock photos used for simulation</li>
                  <li><strong>Brand Names:</strong> Fictional brands created for parody purposes</li>
                  <li><strong>Product Descriptions:</strong> AI-generated content not representing real products</li>
                  <li><strong>Prices:</strong> Fictional pricing for simulation experience</li>
                  <li><strong>Reviews:</strong> Simulated reviews not from real customers</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-gray-900 mb-3">No Real Financial Activity</h2>
                <p className="text-gray-700">
                  This website does not:
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-2 mt-2">
                  <li>Process real credit card information</li>
                  <li>Charge actual money</li>
                  <li>Create real financial obligations</li>
                  <li>Generate actual receipts or invoices</li>
                  <li>Require real payment methods</li>
                </ul>
              </section>

              <section>
                <h2 className="text-xl font-semibold text-gray-900 mb-3">Use at Your Own Discretion</h2>
                <p className="text-gray-700">
                  While JustBuyNothing is designed to help with impulse control, we are not responsible for:
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-2 mt-2">
                  <li>Any real shopping decisions you make outside this site</li>
                  <li>Financial choices influenced by using this simulation</li>
                  <li>The effectiveness of this tool for your specific situation</li>
                </ul>
              </section>
            </div>

            <div className="mt-8 p-6 bg-green-50 rounded-lg border border-green-200">
              <h3 className="text-lg font-semibold text-green-900 mb-2">Our Mission</h3>
              <p className="text-green-800">
                JustBuyNothing exists to provide a safe, fun way to experience shopping without financial consequences. 
                We hope this tool helps you develop mindful spending habits and enjoy the satisfaction of "buying" 
                without the buyer's remorse!
              </p>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}