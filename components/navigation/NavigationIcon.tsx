import {
  BellIcon,
  ChevronDownIcon,
  GlobeIcon,
  HelpCircleIcon,
  LayoutDashboardIcon,
  MenuIcon,
  PackageIcon,
  SearchIcon,
  SettingsIcon,
  ShieldIcon,
  StoreIcon,
  TruckIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react";

import type { NavigationIconName } from "@/lib/navigation/types";

const icons: Record<NavigationIconName, LucideIcon> = {
  layout: LayoutDashboardIcon,
  store: StoreIcon,
  package: PackageIcon,
  truck: TruckIcon,
  shield: ShieldIcon,
  settings: SettingsIcon,
  search: SearchIcon,
  menu: MenuIcon,
  globe: GlobeIcon,
  bell: BellIcon,
  help: HelpCircleIcon,
  close: XIcon,
  chevronDown: ChevronDownIcon,
};

export function NavigationIcon({
  name,
  className,
}: {
  name: NavigationIconName;
  className?: string;
}) {
  const Icon = icons[name] ?? StoreIcon;
  return <Icon aria-hidden="true" className={className ?? "size-4"} />;
}
