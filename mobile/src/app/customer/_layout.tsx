import { ModeTabs } from '@/components/mode-tabs';
import { color } from '@/lib/theme';

export default function CustomerLayout() {
  return (
    <ModeTabs
      tint={color.leaf}
      tabs={[
        { name: 'index', title: 'Home', icon: 'home-outline', iconOn: 'home' },
        { name: 'search', title: 'Search', icon: 'search-outline', iconOn: 'search' },
        { name: 'cart', title: 'Cart', icon: 'bag-outline', iconOn: 'bag' },
        { name: 'orders', title: 'Orders', icon: 'receipt-outline', iconOn: 'receipt' },
        { name: 'account', title: 'Account', icon: 'person-circle-outline', iconOn: 'person-circle' },
      ]}
    />
  );
}
