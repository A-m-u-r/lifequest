import {
  ArrowLeft,
  Bell,
  Bird,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  Cat,
  ChartColumnIncreasing,
  Crown,
  Check,
  ChevronDown,
  ChevronLeft,
  CircleCheck,
  CloudOff,
  Coins,
  Coffee,
  Copy,
  Eye,
  EyeOff,
  Ellipsis,
  Flame,
  Gift,
  GraduationCap,
  Heart,
  HeartPulse,
  Inbox,
  ListChecks,
  LogOut,
  Moon,
  PartyPopper,
  Pencil,
  Play,
  Plus,
  Rabbit,
  RefreshCw,
  Repeat,
  Settings,
  Snowflake,
  Sparkles,
  Sprout,
  Target,
  Timer,
  Trash,
  Trophy,
  UserRound,
  UsersRound,
  Wallet,
  Wind,
  X,
} from "lucide-react";
import type { LucideProps } from "lucide-react";
import { customIcons } from "./custom";

/**
 * Именованный реестр иконок. Namespace-импорт `icons` из lucide-react
 * тянет в бандл весь каталог (~1500 иконок); здесь — только используемые.
 * Добавление новой иконки: импорт + запись в реестр ниже.
 */
const icons = {
  ArrowLeft,
  Bell,
  Bird,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  Cat,
  ChartColumnIncreasing,
  Crown,
  Check,
  ChevronDown,
  ChevronLeft,
  CircleCheck,
  CloudOff,
  Coffee,
  Coins,
  Copy,
  Eye,
  EyeOff,
  Ellipsis,
  Flame,
  Gift,
  GraduationCap,
  Heart,
  HeartPulse,
  Inbox,
  ListChecks,
  LogOut,
  Moon,
  PartyPopper,
  Pencil,
  Play,
  Plus,
  Rabbit,
  RefreshCw,
  Repeat,
  Settings,
  Snowflake,
  Sparkles,
  Sprout,
  Target,
  Timer,
  Trash,
  Trophy,
  UserRound,
  UsersRound,
  Wallet,
  Wind,
  X,
} as const;

export type IconName = keyof typeof icons;

const toPascalCase = (name: string): string =>
  name.replace(/(^\w|-\w)/g, (match) => match.replace("-", "").toUpperCase());

export interface IconProps extends Omit<LucideProps, "ref"> {
  name: string;
  size?: number;
}

export function Icon({ name, size = 18, ...rest }: IconProps) {
  if (name.startsWith("lq-")) {
    if (!Object.hasOwn(customIcons, name)) return null;
    const CustomIcon = customIcons[name as keyof typeof customIcons];
    return <CustomIcon size={size} aria-hidden="true" {...rest} />;
  }

  const iconName = toPascalCase(name);
  if (!Object.hasOwn(icons, iconName)) return null;

  const LucideIcon = icons[iconName as IconName];
  return <LucideIcon size={size} aria-hidden="true" {...rest} />;
}
