import { rotateCoreSet } from "../rotation/rotate-core-set";
import { CORE_SET_SIZE } from "../rotation/config";

(async () => {
  console.log(`Rebalancing core set to exactly ${CORE_SET_SIZE} active products...`);
  
  try {
    const result = await rotateCoreSet();
    
    console.log('\n=== Rebalance Complete ===');
    console.log(`Activated: ${result.activated}`);
    console.log(`Deactivated: ${result.deactivated}`);
    console.log(`Total Active: ${result.totalActive}`);
    console.log(`Total Products: ${result.totalProducts}`);
    console.log(`Always Active: ${result.alwaysActiveCount}`);
    console.log(`Coverage: ${((result.totalActive / result.totalProducts) * 100).toFixed(1)}%`);
    
    if (result.totalActive !== CORE_SET_SIZE) {
      console.warn(`⚠️  Expected ${CORE_SET_SIZE} active products, got ${result.totalActive}`);
    } else {
      console.log('✅ Core set size is exactly as configured');
    }
    
  } catch (error) {
    console.error('❌ Rebalance failed:', error);
    process.exit(1);
  }
})();