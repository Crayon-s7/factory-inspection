"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Microscope, Settings2 } from "lucide-react";

const items = [
  { href: "/", label: "质检工作台", icon: Microscope },
  { href: "/rules", label: "规则管理", icon: Settings2 },
];

export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav className="flex flex-wrap gap-3">
      {items.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          className="nav-chip group"
          href={href}
          data-active={pathname === href ? "true" : undefined}
        >
          <Icon className="h-4 w-4 transition-transform duration-300 group-hover:scale-110" />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
