import logoImage from '@assets/Buy_Nothing_Logo_1753407693559.png';

interface BuyNothingHeroLogoProps {
  className?: string;
}

export default function BuyNothingHeroLogo({ className = "" }: BuyNothingHeroLogoProps) {
  return (
    <img 
      src={logoImage}
      alt="Just Buy Nothing Logo"
      className={className}
    />
  );
}