import { View } from 'react-native';
import { ModeTabs } from '@/components/mode-tabs';
import { OrderAlarm } from '@/components/order-alarm';
import { RoleGate } from '@/components/role-gate';
import { color } from '@/lib/theme';

export default function SellerLayout() {
  return (
    <RoleGate mode="seller">
      <View style={{ flex: 1 }}>
        <ModeTabs
          tint={color.brand}
          tabs={[
            { name: 'index', title: 'Dashboard', icon: 'grid-outline', iconOn: 'grid' },
            { name: 'orders', title: 'Orders', icon: 'receipt-outline', iconOn: 'receipt' },
            { name: 'products', title: 'Products', icon: 'fast-food-outline', iconOn: 'fast-food' },
            { name: 'account', title: 'Account', icon: 'person-circle-outline', iconOn: 'person-circle' },
          ]}
        />
        <OrderAlarm />
      </View>
    </RoleGate>
  );
}
