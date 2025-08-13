const { neon } = require('@neondatabase/serverless');

const sql = neon(process.env.DATABASE_URL);

// Enhanced anti-consumption reward tasks with higher values to encourage mindful consumption
const rewards = [
  {
    task: "Wait 24 hours before buying something",
    reward: 2500, // $25.00 in cents
    description: "Take a full day to think about whether you really need this item",
    category: "impulse_control"
  },
  {
    task: "Use something you already own instead of buying new",
    reward: 3000, // $30.00
    description: "Find a creative alternative using items you already have",
    category: "resourcefulness" 
  },
  {
    task: "Repair an item instead of replacing it",
    reward: 5000, // $50.00
    description: "Fix something broken rather than buying a replacement",
    category: "sustainability"
  },
  {
    task: "Borrow or ask a friend instead of purchasing",
    reward: 2000, // $20.00
    description: "Ask to borrow what you need from friends or neighbors",
    category: "community"
  },
  {
    task: "Research and compare prices before buying",
    reward: 1500, // $15.00
    description: "Compare at least 3 different sources before making any purchase",
    category: "research"
  },
  {
    task: "Declutter: donate or sell 5 items you don't use",
    reward: 4000, // $40.00
    description: "Remove items from your home to create space and help others",
    category: "minimalism"
  },
  {
    task: "Make a shopping list and stick to it completely",
    reward: 1000, // $10.00
    description: "Only buy exactly what's on your pre-written list",
    category: "planning"
  },
  {
    task: "Try a DIY solution instead of buying",
    reward: 3500, // $35.00
    description: "Create or make something yourself rather than purchasing it",
    category: "creativity"
  },
  {
    task: "Wait a full week before buying something over $50",
    reward: 7500, // $75.00
    description: "Take time to ensure larger purchases are truly necessary",
    category: "major_purchases"
  },
  {
    task: "Find a free alternative (library, community center, etc.)",
    reward: 2500, // $25.00
    description: "Use free community resources instead of purchasing",
    category: "community"
  },
  {
    task: "Complete a 'no-spend' day",
    reward: 2000, // $20.00
    description: "Go an entire day without making any non-essential purchases",
    category: "challenge"
  },
  {
    task: "Calculate cost per use before buying",
    reward: 1500, // $15.00
    description: "Estimate how often you'll use the item and calculate value",
    category: "analysis"
  },
  {
    task: "Buy secondhand/used instead of new",
    reward: 3000, // $30.00
    description: "Choose a pre-owned option to reduce environmental impact",
    category: "sustainability"
  },
  {
    task: "Leave items in your cart overnight before deciding",
    reward: 1500, // $15.00
    description: "Sleep on online purchases to avoid impulse buying",
    category: "impulse_control"
  },
  {
    task: "Ask yourself 'Do I need this or just want it?'",
    reward: 1000, // $10.00
    description: "Practice distinguishing between needs and wants",
    category: "mindfulness"
  },
  {
    task: "Complete a 30-day wish list challenge",
    reward: 10000, // $100.00
    description: "Wait 30 days before buying anything on your wish list",
    category: "challenge"
  },
  {
    task: "Share or trade with a neighbor",
    reward: 2000, // $20.00
    description: "Exchange items or services with people in your community",
    category: "community"
  },
  {
    task: "Learn a new skill instead of buying convenience",
    reward: 4000, // $40.00
    description: "Develop abilities that reduce your need to purchase services",
    category: "self_improvement"
  },
  {
    task: "Organize and inventory what you already own",
    reward: 2000, // $20.00
    description: "Take stock of your possessions to avoid duplicate purchases",
    category: "organization"
  },
  {
    task: "Practice gratitude for what you already have",
    reward: 1500, // $15.00
    description: "Spend time appreciating your current possessions",
    category: "mindfulness"
  },
  // Additional high-value rewards
  {
    task: "Complete a week-long spending freeze",
    reward: 5000, // $50.00
    description: "Avoid all non-essential purchases for an entire week",
    category: "challenge"
  },
  {
    task: "Start a community swap/trade group",
    reward: 7500, // $75.00
    description: "Organize neighbors to share and trade items instead of buying new",
    category: "community"
  },
  {
    task: "Upcycle old items into something useful",
    reward: 4500, // $45.00
    description: "Transform discarded items into functional or decorative pieces",
    category: "creativity"
  },
  {
    task: "Complete a zero-waste challenge for a month",
    reward: 12500, // $125.00
    description: "Minimize consumption and waste for 30 days",
    category: "sustainability"
  },
  {
    task: "Teach someone else to repair instead of replace",
    reward: 6000, // $60.00
    description: "Share repair skills with others to multiply the impact",
    category: "community"
  },
  // Additional 25 anti-consumption activities
  {
    task: "Read product reviews and identify buyer's remorse patterns",
    reward: 2000, // $20.00
    description: "Study negative reviews to understand common purchase regrets",
    category: "research"
  },
  {
    task: "Calculate your monthly spending on non-essentials",
    reward: 2500, // $25.00
    description: "Track and analyze your discretionary spending patterns",
    category: "analysis"
  },
  {
    task: "Create a 'wish list' and review it monthly",
    reward: 1500, // $15.00
    description: "Maintain a list of wants and regularly reassess their importance",
    category: "planning"
  },
  {
    task: "Unsubscribe from promotional emails",
    reward: 3000, // $30.00
    description: "Remove tempting marketing messages from your inbox",
    category: "impulse_control"
  },
  {
    task: "Shop your closet: create 5 new outfits from existing clothes",
    reward: 2500, // $25.00
    description: "Rediscover combinations from your current wardrobe",
    category: "creativity"
  },
  {
    task: "Host a clothing swap with friends",
    reward: 3500, // $35.00
    description: "Exchange items with friends to refresh your wardrobe sustainably",
    category: "community"
  },
  {
    task: "Research the true environmental cost of a product",
    reward: 2000, // $20.00
    description: "Learn about manufacturing, shipping, and disposal impacts",
    category: "sustainability"
  },
  {
    task: "Practice the 10-10-10 rule before buying",
    reward: 1500, // $15.00
    description: "Consider: Will I use this in 10 minutes, months, and years?",
    category: "mindfulness"
  },
  {
    task: "Commit to using what you have before buying more",
    reward: 2000, // $20.00
    description: "Finish current supplies before purchasing replacements",
    category: "resourcefulness"
  },
  {
    task: "Track your emotional state when shopping",
    reward: 2500, // $25.00
    description: "Notice patterns between feelings and spending urges",
    category: "mindfulness"
  },
  {
    task: "Find 3 ways to entertain yourself without spending money",
    reward: 2000, // $20.00
    description: "Discover free activities that bring you joy",
    category: "creativity"
  },
  {
    task: "Delete shopping apps from your phone",
    reward: 4000, // $40.00
    description: "Remove convenient access to impulse purchase platforms",
    category: "impulse_control"
  },
  {
    task: "Practice mindful eating: appreciate what's already in your kitchen",
    reward: 1500, // $15.00
    description: "Use up ingredients before shopping for more food",
    category: "mindfulness"
  },
  {
    task: "Learn to mend or alter clothing instead of replacing",
    reward: 3500, // $35.00
    description: "Develop basic tailoring skills to extend garment life",
    category: "sustainability"
  },
  {
    task: "Set a monthly spending limit and stick to it",
    reward: 4000, // $40.00
    description: "Create and maintain a budget for discretionary purchases",
    category: "planning"
  },
  {
    task: "Practice saying 'I already have enough' daily",
    reward: 1000, // $10.00
    description: "Reinforce contentment with daily affirmations",
    category: "mindfulness"
  },
  {
    task: "Repurpose containers and packaging as storage",
    reward: 1500, // $15.00
    description: "Find creative uses for items before throwing them away",
    category: "creativity"
  },
  {
    task: "Start a 'buy nothing' social media group in your community",
    reward: 5000, // $50.00
    description: "Create a platform for neighbors to share and request items",
    category: "community"
  },
  {
    task: "Complete a digital detox to avoid online shopping temptations",
    reward: 4500, // $45.00
    description: "Spend 48 hours offline to break shopping impulses",
    category: "challenge"
  },
  {
    task: "Calculate the hours you'd need to work to afford a purchase",
    reward: 2000, // $20.00
    description: "Convert prices to work hours to understand true cost",
    category: "analysis"
  },
  {
    task: "Practice gratitude by writing thank-you notes for gifts received",
    reward: 1500, // $15.00
    description: "Appreciate generosity you've already experienced",
    category: "mindfulness"
  },
  {
    task: "Learn to preserve/extend the life of perishables",
    reward: 2500, // $25.00
    description: "Reduce food waste through proper storage and preservation",
    category: "sustainability"
  },
  {
    task: "Challenge yourself to go a week using only what's in your pantry",
    reward: 3000, // $30.00
    description: "Create meals from existing ingredients without shopping",
    category: "challenge"
  },
  {
    task: "Organize a tool-sharing network with neighbors",
    reward: 4000, // $40.00
    description: "Create community access to tools and equipment",
    category: "community"
  },
  {
    task: "Research and practice minimalist living principles",
    reward: 3500, // $35.00
    description: "Learn about living intentionally with fewer possessions",
    category: "minimalism"
  },
  {
    task: "Create a vision board of experiences vs. material items",
    reward: 2500, // $25.00
    description: "Focus your desires on memories rather than things",
    category: "self_improvement"
  }
];

async function seedRewards() {
  console.log('🌱 Seeding anti-consumption rewards...');
  
  try {
    // Clear existing rewards
    await sql`DELETE FROM rewards`;
    console.log('🗑️ Cleared existing rewards');
    
    // Insert new rewards
    for (const reward of rewards) {
      await sql`
        INSERT INTO rewards (task, reward, description, category)
        VALUES (${reward.task}, ${reward.reward}, ${reward.description}, ${reward.category})
      `;
    }
    
    console.log(`✅ Successfully seeded ${rewards.length} anti-consumption rewards`);
    
    // Display summary by category
    const categorySummary = await sql`
      SELECT 
        category,
        COUNT(*) as task_count,
        AVG(reward) as avg_reward,
        SUM(reward) as total_reward
      FROM rewards 
      GROUP BY category
      ORDER BY total_reward DESC
    `;
    
    console.log('\n📊 Rewards by category:');
    categorySummary.forEach(cat => {
      console.log(`${cat.category}: ${cat.task_count} tasks, avg $${(cat.avg_reward/100).toFixed(2)}, total $${(cat.total_reward/100).toFixed(2)}`);
    });
    
    const totalValue = await sql`SELECT SUM(reward) as total FROM rewards`;
    console.log(`\n💰 Total potential rewards: $${(totalValue[0].total/100).toFixed(2)}`);
    
  } catch (error) {
    console.error('❌ Error seeding rewards:', error);
  }
}

if (require.main === module) {
  seedRewards().catch(console.error);
}

module.exports = seedRewards;