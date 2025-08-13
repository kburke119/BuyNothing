import logoImage from '@assets/Buy_Nothing_Logo_1753235108982.png';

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