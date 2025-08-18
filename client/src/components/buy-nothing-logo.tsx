import logoImage from '@assets/JBN_1755475975255.png';

interface BuyNothingLogoProps {
  className?: string;
}

export default function BuyNothingLogo({ className = "" }: BuyNothingLogoProps) {
  return (
    <img 
      src={logoImage}
      alt="Just Buy Nothing Logo"
      className={className}
    />
  );
}