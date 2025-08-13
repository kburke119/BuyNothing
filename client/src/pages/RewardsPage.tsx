import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Header from '@/components/header';
import Footer from '@/components/footer';
import { useToast } from '@/hooks/use-toast';
import { CheckCircle, Gift, Coins, TrendingUp, Heart, Recycle, Users, Timer, Star, Lightbulb, Lock } from 'lucide-react';

interface Reward {
  id: number;
  task: string;
  reward: number;
  description: string;
  category: string;
  completed: boolean;
  completedAt?: string;
}

const categoryIcons: { [key: string]: any } = {
  'impulse_control': Timer,
  'resourcefulness': Lightbulb,
  'sustainability': Recycle,
  'community': Users,
  'research': TrendingUp,
  'minimalism': Heart,
  'planning': Star,
  'creativity': Gift,
  'major_purchases': Coins,
  'challenge': CheckCircle,
  'analysis': TrendingUp,
  'self_improvement': Star,
  'organization': Star,
  'mindfulness': Heart,
  'general': Gift
};

const categoryColors: { [key: string]: string } = {
  'impulse_control': 'bg-blue-100 text-blue-800',
  'resourcefulness': 'bg-green-100 text-green-800',
  'sustainability': 'bg-emerald-100 text-emerald-800',
  'community': 'bg-purple-100 text-purple-800',
  'research': 'bg-orange-100 text-orange-800',
  'minimalism': 'bg-pink-100 text-pink-800',
  'planning': 'bg-indigo-100 text-indigo-800',
  'creativity': 'bg-yellow-100 text-yellow-800',
  'major_purchases': 'bg-red-100 text-red-800',
  'challenge': 'bg-teal-100 text-teal-800',
  'analysis': 'bg-cyan-100 text-cyan-800',
  'self_improvement': 'bg-violet-100 text-violet-800',
  'organization': 'bg-slate-100 text-slate-800',
  'mindfulness': 'bg-rose-100 text-rose-800',
  'general': 'bg-gray-100 text-gray-800'
};

export default function RewardsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  // Don't auto-redirect - let users see the page and choose to sign in
  // useEffect(() => {
  //   if (!authLoading && !isAuthenticated) {
  //     setLocation('/auth');
  //   }
  // }, [isAuthenticated, authLoading, setLocation]);

  const { data: rewards = [], isLoading } = useQuery({
    queryKey: ['/api/rewards'],
    queryFn: () => api.rewards.getAll(),
    enabled: isAuthenticated // Only fetch when authenticated
  });

  const completeRewardMutation = useMutation({
    mutationFn: (rewardId: number) => api.rewards.complete(rewardId),
    onSuccess: (data, rewardId) => {
      queryClient.invalidateQueries({ queryKey: ['/api/rewards'] });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
      // Find the completed reward to show the correct amount
      const completedReward = rewards.find((r: Reward) => r.id === rewardId);
      const rewardAmount = completedReward?.reward || 0;
      toast({
        title: "Reward Completed!",
        description: `You earned $${(rewardAmount / 100).toFixed(2)} in NoBucks for practicing mindful consumption!`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to complete reward",
        variant: "destructive"
      });
    }
  });

  const rewardArray = Array.isArray(rewards) ? rewards : [];
  const categories: string[] = ['all', ...Array.from(new Set(rewardArray.map((r: Reward) => r.category)))];
  
  const filteredRewards = selectedCategory === 'all' 
    ? rewards 
    : rewards.filter((r: Reward) => r.category === selectedCategory);

  const completedRewards = rewards.filter((r: Reward) => r.completed);
  const totalEarned = completedRewards.reduce((sum: number, r: Reward) => sum + r.reward, 0);

  // Show loading state
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="flex justify-center items-center h-64">
            <div className="text-lg">Checking authentication...</div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  // Show sign-in prompt for non-authenticated users
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto text-center">
            <div className="mb-8">
              <Lock className="w-16 h-16 mx-auto mb-4 text-blue-600" />
              <h1 className="text-4xl font-bold mb-4">NoBucks Rewards</h1>
              <p className="text-xl text-muted-foreground mb-6">
                Earn rewards by practicing mindful consumption and resisting shopping urges
              </p>
            </div>

            {/* Preview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <Card className="opacity-75">
                <CardContent className="p-6 text-center">
                  <Timer className="w-8 h-8 mx-auto mb-2 text-blue-600" />
                  <div className="text-lg font-bold text-green-600">$25.00</div>
                  <div className="text-sm text-muted-foreground mb-2">NoBucks</div>
                  <div className="text-sm font-medium">Wait 24 hours before buying</div>
                </CardContent>
              </Card>
              
              <Card className="opacity-75">
                <CardContent className="p-6 text-center">
                  <Recycle className="w-8 h-8 mx-auto mb-2 text-green-600" />
                  <div className="text-lg font-bold text-green-600">$50.00</div>
                  <div className="text-sm text-muted-foreground mb-2">NoBucks</div>
                  <div className="text-sm font-medium">Repair instead of replace</div>
                </CardContent>
              </Card>
              
              <Card className="opacity-75">
                <CardContent className="p-6 text-center">
                  <CheckCircle className="w-8 h-8 mx-auto mb-2 text-purple-600" />
                  <div className="text-lg font-bold text-green-600">$100.00</div>
                  <div className="text-sm text-muted-foreground mb-2">NoBucks</div>
                  <div className="text-sm font-medium">30-day wish list challenge</div>
                </CardContent>
              </Card>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
              <h3 className="text-xl font-semibold mb-3">Sign in to unlock 25 reward tasks worth up to $965!</h3>
              <p className="text-muted-foreground mb-4">
                Join the mindful consumption movement and earn NoBucks for making thoughtful purchasing decisions.
              </p>
              <div className="flex gap-4 justify-center">
                <Button onClick={() => setLocation('/auth')} size="lg">
                  Sign In
                </Button>
                <Button onClick={() => setLocation('/auth')} variant="outline" size="lg">
                  Create Account
                </Button>
              </div>
            </div>

            <div className="text-center text-sm text-muted-foreground">
              <p>Already have an account? The rewards link in your account menu will take you directly here.</p>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  // Show loading for authenticated users
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="flex justify-center items-center h-64">
            <div className="text-lg">Loading anti-consumption rewards...</div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-4">NoBucks Rewards</h1>
          <p className="text-xl text-muted-foreground mb-6">
            Earn rewards by practicing mindful consumption and resisting shopping urges
          </p>
          
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <Card>
              <CardContent className="p-6 text-center">
                <Coins className="w-8 h-8 mx-auto mb-2 text-green-600" />
                <div className="text-2xl font-bold text-green-600">
                  ${(totalEarned / 100).toFixed(2)}
                </div>
                <div className="text-sm text-muted-foreground">Total Earned</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6 text-center">
                <CheckCircle className="w-8 h-8 mx-auto mb-2 text-blue-600" />
                <div className="text-2xl font-bold text-blue-600">
                  {completedRewards.length}
                </div>
                <div className="text-sm text-muted-foreground">Tasks Completed</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6 text-center">
                <Gift className="w-8 h-8 mx-auto mb-2 text-purple-600" />
                <div className="text-2xl font-bold text-purple-600">
                  {rewards.length - completedRewards.length}
                </div>
                <div className="text-sm text-muted-foreground">Available Tasks</div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Category Filter */}
        <div className="mb-6">
          <div className="flex flex-wrap gap-2 justify-center">
            {categories.map((category: string) => (
              <Button
                key={category}
                variant={selectedCategory === category ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(category)}
                className="capitalize"
              >
                {category.replace('_', ' ')}
              </Button>
            ))}
          </div>
        </div>

        {/* Rewards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRewards.map((reward: Reward) => {
            const IconComponent = categoryIcons[reward.category] || Gift;
            const categoryColor = categoryColors[reward.category] || categoryColors.general;
            
            return (
              <Card key={reward.id} className={`h-full transition-all duration-200 hover:shadow-lg ${reward.completed ? 'opacity-75' : ''}`}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <IconComponent className="w-5 h-5" />
                      <Badge className={`text-xs ${categoryColor}`}>
                        {reward.category.replace('_', ' ')}
                      </Badge>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-green-600">
                        ${(reward.reward / 100).toFixed(2)}
                      </div>
                      <div className="text-xs text-muted-foreground">NoBucks</div>
                    </div>
                  </div>
                  <CardTitle className="text-lg leading-tight">
                    {reward.task}
                  </CardTitle>
                </CardHeader>
                
                <CardContent>
                  <CardDescription className="mb-4 text-sm">
                    {reward.description}
                  </CardDescription>
                  
                  {reward.completed ? (
                    <div className="flex items-center gap-2 text-green-600">
                      <CheckCircle className="w-4 h-4" />
                      <span className="text-sm font-medium">Completed!</span>
                      {reward.completedAt && (
                        <span className="text-xs text-muted-foreground">
                          {new Date(reward.completedAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  ) : (
                    <Button 
                      onClick={() => completeRewardMutation.mutate(reward.id)}
                      disabled={completeRewardMutation.isPending}
                      className="w-full"
                    >
                      {completeRewardMutation.isPending ? 'Completing...' : 'Mark Complete'}
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {filteredRewards.length === 0 && (
          <div className="text-center py-12">
            <Gift className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-xl font-semibold mb-2">No rewards in this category</h3>
            <p className="text-muted-foreground">Try selecting a different category to see available tasks.</p>
          </div>
        )}
      </div>
      </div>
      <Footer />
    </div>
  );
}