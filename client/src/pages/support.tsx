import { useEffect } from "react";
import { trackEvent } from "@/lib/analytics";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Heart, Target, Users, Lightbulb } from "lucide-react";

export default function Support() {
  useEffect(() => {
    trackEvent('page_view', 'support', 'support_mission_page');
  }, []);

  const handleDonateClick = () => {
    trackEvent('donation_click', 'engagement', 'paypal_donate_button');
    // PayPal will handle the actual donation flow
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Hero Section */}
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4 text-gray-900 dark:text-white">
          Support Our Mission
        </h1>
        <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
          A safe, fun shopping experience for those living with shopping addiction, ADHD, dementia, or anyone aiming to cut back on spending.
        </p>
      </div>

      {/* Mission Cards */}
      <div className="grid md:grid-cols-2 gap-6 mb-12">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Target className="h-8 w-8 text-blue-600" />
              <CardTitle>Our Purpose</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-base">
              Just Buy Nothing provides the thrill and satisfaction of online shopping through realistic simulation and gamification, all without spending money.
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Users className="h-8 w-8 text-green-600" />
              <CardTitle>Community Impact</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-base">
              We provide a satisfying shopping experience where you can browse, add to cart, and checkout while earning virtual rewards - all without spending real money.
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Lightbulb className="h-8 w-8 text-yellow-600" />
              <CardTitle>Innovation</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-base">
              Our AI-powered product catalog and rotating inventory system create an authentic shopping experience without real purchases.
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Heart className="h-8 w-8 text-red-600" />
              <CardTitle>Sustainability</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-base">
              By promoting conscious consumption habits, we contribute to a more sustainable future for everyone.
            </CardDescription>
          </CardContent>
        </Card>
      </div>

      {/* Donation Section */}
      <Card className="donation-callout bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 border-blue-200 dark:border-blue-800">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl mb-4">Support Our Mission</CardTitle>
          <CardDescription className="text-lg">
            Just Buy Nothing is a free shopping simulator that provides the satisfaction of online shopping without financial cost.
            If you've enjoyed our experience and want to help us maintain and expand it,
            you can make a voluntary contribution below. Thank you!
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center">
          <div className="mb-4">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
              Choose your contribution amount:
            </p>
            <div className="flex gap-2 justify-center mb-4">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => {
                  trackEvent('donation_amount_selected', 'engagement', '5_dollars');
                  window.open('https://www.paypal.com/donate/?hosted_button_id=BC8P92F23TM3Y&amount=5', '_blank');
                }}
              >
                $5
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => {
                  trackEvent('donation_amount_selected', 'engagement', '10_dollars');
                  window.open('https://www.paypal.com/donate/?hosted_button_id=BC8P92F23TM3Y&amount=10', '_blank');
                }}
              >
                $10
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => {
                  trackEvent('donation_amount_selected', 'engagement', '25_dollars');
                  window.open('https://www.paypal.com/donate/?hosted_button_id=BC8P92F23TM3Y&amount=25', '_blank');
                }}
              >
                $25
              </Button>
            </div>
          </div>
          
          <Button 
            asChild
            size="lg"
            className="donate-button bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 text-lg"
          >
            <a 
              href="https://www.paypal.com/donate/?hosted_button_id=BC8P92F23TM3Y"
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleDonateClick}
            >
              <Heart className="mr-2 h-5 w-5" />
              Donate via PayPal
            </a>
          </Button>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-4">
            All donations help us keep this project free and accessible to everyone
          </p>
        </CardContent>
      </Card>

      {/* Additional Info */}
      <div className="mt-12 text-center">
        <h3 className="text-xl font-semibold mb-4">Why Support Us?</h3>
        <div className="grid md:grid-cols-3 gap-6 text-sm text-gray-600 dark:text-gray-400">
          <div>
            <strong>Server Costs</strong>
            <p>Hosting and database infrastructure to keep the site running smoothly</p>
          </div>
          <div>
            <strong>AI Services</strong>
            <p>Product generation and catalog management using advanced AI models</p>
          </div>
          <div>
            <strong>Development</strong>
            <p>Ongoing improvements, new features, and educational content</p>
          </div>
        </div>
      </div>
    </div>
  );
}