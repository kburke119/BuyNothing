# PayPal Donation Button Setup Guide

## Steps to Create Your PayPal Donation Button

### 1. Log into PayPal
- Go to [PayPal.com](https://www.paypal.com)
- Sign in to your PayPal account

### 2. Create Donation Button
- Navigate to **Tools** → **PayPal Buttons**
- Or go directly to: https://www.paypal.com/buttons/
- Click **Create New Button**

### 3. Configure Button Settings
- **Button Type**: Select "Donations"
- **Organization Name**: Enter "Just Buy Nothing" or your preferred organization name
- **Donation ID**: Leave blank or add custom identifier
- **Currency**: Select your preferred currency (USD recommended)
- **Amount**: Leave blank to allow custom amounts, or set suggested amounts

### 4. Customize Appearance (Optional)
- Choose button style and size
- Add custom text if desired
- Preview the button appearance

### 5. Get Button Code
- Click **Create Button**
- Copy the **hosted_button_id** from the generated code
- It will look like: `hosted_button_id=XXXXXXXXXX`

### 6. Update Your Site
Replace `YOUR_BUTTON_ID` in the support page with your actual button ID:

```typescript
// In client/src/pages/support.tsx, change this line:
href="https://www.paypal.com/donate/?hosted_button_id=YOUR_BUTTON_ID"

// To this (with your actual ID):
href="https://www.paypal.com/donate/?hosted_button_id=XXXXXXXXXX"
```

### 7. Test the Integration
- Visit your support page at `/support`
- Click the donation button
- Verify it redirects to PayPal with correct organization name
- Test with a small amount to ensure everything works

## Security Notes
- Never share your PayPal login credentials
- The hosted_button_id is safe to include in public code
- PayPal handles all payment processing securely
- You'll receive email notifications for donations

## Tracking
The button includes Google Analytics tracking for:
- Donation button clicks
- Page views on support page
- User engagement metrics

You can monitor donation engagement in your Google Analytics dashboard under Events.