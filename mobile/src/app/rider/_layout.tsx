import { ModeTabs } from '@/components/mode-tabs';
import { RoleGate } from '@/components/role-gate';
import { color } from '@/lib/theme';

export default function RiderLayout() {
  return (
    <RoleGate mode="rider">
      <ModeTabs
        tint={color.saffron}
        tabs={[
          { name: 'index', title: 'Home', icon: 'bicycle-outline', iconOn: 'bicycle' },
          { name: 'history', title: 'History', icon: 'time-outline', iconOn: 'time' },
          { name: 'account', title: 'Account', icon: 'person-circle-outline', iconOn: 'person-circle' },
        ]}
      />
    </RoleGate>
  );
}
