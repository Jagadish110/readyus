import { ModeTabs } from '@/components/mode-tabs';
import { color } from '@/lib/theme';

export default function CustomerLayout() {
  return (
    <ModeTabs
      tint={color.leaf}
      tabs={[
        // No Search tab: search is its own page (app/search.tsx), opened from the search box on Home.
        { name: 'index', title: 'Home', icon: 'home-outline', iconOn: 'home' },
        { name: 'cart', title: 'Cart', icon: 'bag-outline', iconOn: 'bag' },
        { name: 'orders', title: 'Orders', icon: 'receipt-outline', iconOn: 'receipt' },
        { name: 'account', title: 'Profile', icon: 'person-outline', iconOn: 'person' },
      ]}
    />
  );
}
