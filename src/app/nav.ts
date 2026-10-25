import {
  LayoutDashboard,
  Newspaper,
  Settings2,
  UserRound,
  UsersRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  to: string;
  /** The one name for this destination: sidebar, topbar, and page title all use it. */
  label: string;
  /** Bottom nav only, for a label that cannot fit six tabs at 390px. Never a different word. */
  shortLabel: string;
  icon: LucideIcon;
  description: string;
  adminOnly?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  {
    to: "/",
    label: "Beranda",
    shortLabel: "Beranda",
    icon: LayoutDashboard,
    description: "Ringkasan rumah, iuran, limbah, dan kabar warga",
  },
  {
    to: "/kabar",
    label: "Kabar",
    shortLabel: "Kabar",
    icon: Newspaper,
    description: "Informasi, agenda, galeri, dan poling warga",
  },
  {
    to: "/kas-limbah",
    label: "Kas & Limbah",
    // "Kas & Limbah" needs 76px; a bottom tab is 63px at 390px with six items.
    shortLabel: "Kas",
    icon: Wallet,
    description: "Kas warga, iuran, dan tabungan minyak & botol",
  },
  {
    to: "/warga",
    label: "Warga",
    shortLabel: "Warga",
    icon: UsersRound,
    description: "Direktori rumah, penghuni, dan pengajuan rumah",
  },
  {
    to: "/profil",
    label: "Profil",
    shortLabel: "Profil",
    icon: UserRound,
    description: "Data pribadi, keluarga, dan keamanan akun",
  },
  {
    to: "/setelan",
    label: "Setelan",
    shortLabel: "Setelan",
    icon: Settings2,
    description: "Iuran, harga limbah, dan ikon aplikasi",
    adminOnly: true,
  },
];

const LEGACY: Record<string, string> = {
  "/tabungan": "/kas-limbah",
  "/pengaturan": "/setelan",
  "/kas": "/kas-limbah",
  "/limbah": "/kas-limbah",
  "/informasi": "/kabar",
  "/agenda": "/kabar",
  "/galeri": "/kabar",
  "/poling": "/kabar",
};

export function navForRole(isAdmin: boolean): NavItem[] {
  return NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);
}

export function activeNav(pathname: string): NavItem {
  const path = LEGACY[pathname] ?? pathname;
  const match = [...NAV_ITEMS]
    .sort((a, b) => b.to.length - a.to.length)
    .find((item) => (item.to === "/" ? path === "/" : path.startsWith(item.to)));
  return match ?? NAV_ITEMS[0];
}
