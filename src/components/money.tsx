"use client";
import { flag } from "@/lib/links";
import { money } from "@/lib/money";
import { useToday } from "./board";
/** Shows an amount, unless amounts are hidden everywhere. */
export function useMoney() { const { profile } = useToday(), hidden = flag(profile, "hideMoney"); return { hidden, show: (p: number) => (hidden ? "Hidden" : money(p, profile.currency, profile.locale)) }; }
