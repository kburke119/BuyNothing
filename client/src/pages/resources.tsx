import Header from '@/components/header';
import Footer from '@/components/footer';
import { Button } from '@/components/ui/button';
import { ArrowLeft, BookOpen, Video, FileText, ExternalLink } from 'lucide-react';
import { Link } from 'wouter';

export default function Resources() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <Link href="/">
            <Button variant="outline" className="mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </Link>
          
          <h1 className="text-3xl font-bold text-amazon-dark mb-2">Resources</h1>
          <p className="text-gray-600">
            Helpful resources and tools for mindful shopping and financial wellness.
          </p>
        </div>

        {/* Coming Soon Section */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-ghost-teal/10 mb-4">
              <BookOpen className="h-6 w-6 text-ghost-teal" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Resources Coming Soon
            </h2>
            <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
              We're working on bringing you valuable resources including shopping guides, 
              financial wellness tips, and mindful spending tools. Check back soon for updates!
            </p>
            
            {/* Preview of planned resources */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8 max-w-4xl mx-auto">
              <div className="p-6 border border-gray-200 rounded-lg bg-gray-50">
                <Video className="h-8 w-8 text-gray-400 mx-auto mb-3" />
                <h3 className="font-semibold text-gray-700 mb-2">Video Guides</h3>
                <p className="text-sm text-gray-500">Educational content on mindful shopping</p>
              </div>
              
              <div className="p-6 border border-gray-200 rounded-lg bg-gray-50">
                <FileText className="h-8 w-8 text-gray-400 mx-auto mb-3" />
                <h3 className="font-semibold text-gray-700 mb-2">Articles & Tips</h3>
                <p className="text-sm text-gray-500">Expert advice on financial wellness</p>
              </div>
              
              <div className="p-6 border border-gray-200 rounded-lg bg-gray-50">
                <ExternalLink className="h-8 w-8 text-gray-400 mx-auto mb-3" />
                <h3 className="font-semibold text-gray-700 mb-2">Tools & Links</h3>
                <p className="text-sm text-gray-500">Helpful external resources and tools</p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}