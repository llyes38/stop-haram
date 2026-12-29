"use client";

import {
  Barbell, Bell, BellSlash, BookOpenText, Books, Brain, CheckCircle, CloudRain, Compass, Confetti, Crown, DeviceMobile, Drop, EnvelopeSimple, Fire,
  FirstAid, Flag, FlagCheckered, ForkKnife, GearSix, Gift, HandHeart, Handshake, HandsPraying, HandWaving, Heart, HeartBreak, Hourglass,
  Leaf, Lighthouse, Lightbulb, ListChecks, Lock, MapPin, Medal, MoonStars, Mosque, Mountains, Person, Plant, PottedPlant, Scales, ShareNetwork, ShieldCheck,
  Smiley, SmileyNervous, SmileyAngry, SmileySad, Sparkle, Star, Stethoscope, Sun, SunHorizon, Target, Tree, TrendDown, Trophy, UserCircle, Warning, Baby, Diamond,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";

/** Un seul dessin par idée, partout dans l'app. Les données gardent leur emoji, on l'affiche ici en icône. */
const ICONS: Record<string, PhosphorIcon> = {
  "🌱": Leaf, "🌿": Plant, "🪴": PottedPlant, "⛳": Flag, "💪": Barbell, "🛡️": ShieldCheck, "🌟": Star, "🏔️": Mountains, "🎯": Target, "🌳": Tree,
  "🪨": Diamond, "🔱": Lighthouse, "⭐": Star, "🔥": Fire, "👑": Crown, "🔒": Lock, "✅": CheckCircle, "🌅": SunHorizon, "🌙": MoonStars, "📖": BookOpenText,
  "🕌": Mosque, "🕋": Mosque, "🤲": HandsPraying, "🏆": Trophy, "🤝": Handshake, "🎁": Gift, "🏅": Medal, "👤": UserCircle, "⏳": Hourglass, "🏁": FlagCheckered,
  "📚": Books, "🩺": Stethoscope, "🥗": ForkKnife, "💡": Lightbulb, "📲": DeviceMobile, "⚙️": GearSix, "📍": MapPin, "🔔": Bell, "🔕": BellSlash, "⏰": Bell,
  "💧": Drop, "🧒": Baby, "🫒": ForkKnife, "🏥": FirstAid, "🆘": Warning, "⚠️": Warning, "💚": Heart, "😊": Smiley, "😤": SmileyAngry, "😰": SmileyNervous, "😢": SmileySad,
  "😴": MoonStars, "👋": HandWaving, "🧠": Brain, "🧭": Compass, "☀️": Sun, "📋": ListChecks, "✨": Sparkle, "💔": HeartBreak, "⚖️": Scales, "📉": TrendDown, "💭": CloudRain,
  "✉️": EnvelopeSimple, "🔗": ShareNetwork, "📿": BookOpenText, "🧘": Person, "💝": HandHeart, "🎉": Confetti,
};

export default function Icon({ e, className = "h-6 w-6", weight = "duotone" }: { e: string; className?: string; weight?: "duotone" | "fill" | "bold" | "regular" }) {
  const C = ICONS[e];
  return C ? <C className={`inline-block shrink-0 ${className}`} weight={weight} aria-hidden /> : <span aria-hidden>{e}</span>;
}
