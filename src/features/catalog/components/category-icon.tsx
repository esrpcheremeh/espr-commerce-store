import { createElement } from "react";
import { Baby, BatteryCharging, BookOpen, Cable, Car, Dumbbell, GlassWater, Headphones, LayoutGrid, type LucideIcon, Shirt, ShoppingBasket, Smartphone, Sofa, Sparkles, Tv } from "lucide-react";

/** Line icon for a category, matched on its slug. Unknown categories get a neutral grid icon. */
const RULES: [RegExp, LucideIcon][] = [
  [/tv-accessor|cable|mount/, Cable],
  [/(^|-)tvs?($|-)|television/, Tv],
  [/charg|power-bank|battery/, BatteryCharging],
  [/auto|car-|vehicle/, Car],
  [/active|gym|sport|fitness/, Dumbbell],
  [/bottle|drink|hydration/, GlassWater],
  [/kid|baby|child|toddler/, Baby],
  [/phone|mobile|accessor/, Smartphone],
  [/electron|audio|computer|tech/, Headphones],
  [/home|living|kitchen|furniture/, Sofa],
  [/fashion|apparel|cloth|wear/, Shirt],
  [/beauty|care|health|cosmetic/, Sparkles],
  [/grocer|food|pantry/, ShoppingBasket],
  [/office|school|station|book/, BookOpen],
];

export function categoryIcon(slug: string): LucideIcon {
  return RULES.find(([re]) => re.test(slug))?.[1] ?? LayoutGrid;
}

export function CategoryIcon({ slug, className }: { slug: string; className?: string }) {
  // Call the icon as a function element factory: icons are static module-level components.
  return createElement(categoryIcon(slug), { "aria-hidden": true, className, strokeWidth: 1.6 });
}
