import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Copy, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface PayPalConfigProps {
  onButtonIdChange?: (buttonId: string) => void;
}

export default function PayPalConfig({ onButtonIdChange }: PayPalConfigProps) {
  const [buttonId, setButtonId] = useState("YOUR_BUTTON_ID");
  const { toast } = useToast();

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied to clipboard",
      description: "The PayPal URL has been copied to your clipboard.",
    });
  };

  const handleSave = () => {
    if (onButtonIdChange) {
      onButtonIdChange(buttonId);
    }
    toast({
      title: "Button ID Updated",
      description: "PayPal donation button has been configured.",
    });
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>PayPal Donation Setup</CardTitle>
        <CardDescription>
          Configure your PayPal donation button for the Support page
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="buttonId">PayPal Hosted Button ID</Label>
          <div className="flex gap-2">
            <Input
              id="buttonId"
              value={buttonId}
              onChange={(e) => setButtonId(e.target.value)}
              placeholder="Enter your PayPal hosted_button_id"
            />
            <Button onClick={handleSave} size="sm">
              Save
            </Button>
          </div>
          <p className="text-sm text-gray-600">
            Get this from your PayPal Button creation page
          </p>
        </div>

        <div className="space-y-2">
          <Label>Generated Donation URLs</Label>
          <div className="space-y-2">
            {[
              { amount: "Custom", url: `https://www.paypal.com/donate/?hosted_button_id=${buttonId}` },
              { amount: "$5", url: `https://www.paypal.com/donate/?hosted_button_id=${buttonId}&amount=5` },
              { amount: "$10", url: `https://www.paypal.com/donate/?hosted_button_id=${buttonId}&amount=10` },
              { amount: "$25", url: `https://www.paypal.com/donate/?hosted_button_id=${buttonId}&amount=25` }
            ].map((item, index) => (
              <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-800 rounded">
                <span className="text-sm font-medium w-16">{item.amount}:</span>
                <code className="flex-1 text-sm bg-white dark:bg-gray-900 p-1 rounded text-xs overflow-hidden">
                  {item.url}
                </code>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleCopy(item.url)}
                >
                  <Copy className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => window.open(item.url, '_blank')}
                >
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t">
          <h4 className="font-medium mb-2">Quick Setup Instructions:</h4>
          <ol className="list-decimal list-inside space-y-1 text-sm text-gray-600">
            <li>Log into your PayPal account</li>
            <li>Go to Tools → PayPal Buttons or visit paypal.com/buttons</li>
            <li>Create a new "Donations" button</li>
            <li>Copy the hosted_button_id from the generated code</li>
            <li>Paste it in the field above and click Save</li>
          </ol>
          <Button 
            variant="outline" 
            className="mt-2"
            onClick={() => window.open('https://www.paypal.com/buttons/', '_blank')}
          >
            <ExternalLink className="mr-2 h-4 w-4" />
            Open PayPal Button Creator
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}