/**
 * Plan Type Verification Script
 * 
 * Run this in the browser console on the /subscriptions page to verify
 * that the plan type is being fetched and displayed correctly.
 * 
 * Usage:
 * 1. Navigate to /subscriptions page
 * 2. Open browser console (F12)
 * 3. Copy and paste this entire script
 * 4. Press Enter
 */

(async function verifyPlanType() {
  console.log('🔍 Starting Plan Type Verification...\n');
  
  // Check if we're on the right page
  if (!window.location.pathname.includes('subscription')) {
    console.warn('⚠️ Warning: Not on subscriptions page. Navigate to /subscriptions first.');
  }
  
  // 1. Check sessionStorage cache
  console.log('📦 Step 1: Checking sessionStorage cache...');
  const cachedPlanType = sessionStorage.getItem('auth_plan_type_cache');
  const cachedProfile = sessionStorage.getItem('auth_profile_cache');
  
  if (cachedPlanType) {
    const planType = JSON.parse(cachedPlanType);
    console.log('✅ Cached plan type:', planType);
  } else {
    console.log('⚠️ No cached plan type found');
  }
  
  if (cachedProfile) {
    const profile = JSON.parse(cachedProfile);
    console.log('✅ Cached profile brand_id:', profile.brand_id);
  } else {
    console.log('⚠️ No cached profile found');
  }
  
  // 2. Check what's displayed on page
  console.log('\n📱 Step 2: Checking displayed plan name...');
  const planNameElement = document.querySelector('h1');
  if (planNameElement) {
    const displayedPlan = planNameElement.textContent;
    console.log('✅ Displayed plan name:', displayedPlan);
    
    if (displayedPlan === 'Professional') {
      console.log('✅ ✅ ✅ CORRECT: Showing Professional plan');
    } else if (displayedPlan === 'Starter') {
      console.log('❌ ❌ ❌ INCORRECT: Showing Starter plan (should be Professional?)');
    }
  } else {
    console.log('⚠️ Could not find plan name element');
  }
  
  // 3. Query database directly
  console.log('\n🗄️ Step 3: Querying database directly...');
  
  // Get brand_id from cached profile
  let brandId = null;
  if (cachedProfile) {
    brandId = JSON.parse(cachedProfile).brand_id;
  }
  
  if (!brandId) {
    console.log('⚠️ Cannot query database: No brand_id found');
    console.log('💡 Try logging out and back in, then run this script again');
  } else {
    console.log('🔍 Querying newplanstatus for brand_id:', brandId);
    
    // Note: This requires supabase client to be available
    if (typeof supabase === 'undefined') {
      console.log('⚠️ Supabase client not available in console');
      console.log('💡 Check the database manually with this query:');
      console.log(`
SELECT plan_type, active, updated_at, brand_id
FROM newplanstatus
WHERE brand_id = '${brandId}'
ORDER BY updated_at DESC;
      `);
    } else {
      try {
        const { data, error } = await supabase
          .from('newplanstatus')
          .select('plan_type, active, updated_at, brand_id')
          .eq('brand_id', brandId)
          .eq('active', true)
          .order('updated_at', { ascending: false })
          .limit(1);
        
        if (error) {
          console.error('❌ Database query error:', error);
        } else if (!data || data.length === 0) {
          console.log('⚠️ No active plan found in database for brand_id:', brandId);
        } else {
          console.log('✅ Database plan_type:', data[0].plan_type);
          console.log('✅ Database record:', data[0]);
          
          // Compare with displayed
          if (planNameElement) {
            const displayedPlan = planNameElement.textContent;
            if (displayedPlan === data[0].plan_type) {
              console.log('✅ ✅ ✅ MATCH: Display matches database!');
            } else {
              console.log('❌ ❌ ❌ MISMATCH:');
              console.log('  - Database:', data[0].plan_type);
              console.log('  - Display:', displayedPlan);
              console.log('💡 Try clearing cache and refreshing:');
              console.log('   sessionStorage.clear(); window.location.reload();');
            }
          }
        }
      } catch (err) {
        console.error('❌ Error querying database:', err);
      }
    }
  }
  
  // 4. Summary
  console.log('\n📊 Verification Summary:');
  console.log('─────────────────────────────────────');
  console.log('1. Check console logs above for any ❌ marks');
  console.log('2. If display doesn\'t match database:');
  console.log('   - Clear cache: sessionStorage.clear()');
  console.log('   - Refresh page: window.location.reload()');
  console.log('3. If still incorrect, check PLAN_TYPE_DEBUGGING_GUIDE.md');
  console.log('─────────────────────────────────────\n');
  
})();
