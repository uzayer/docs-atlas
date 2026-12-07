/**
 * Where Atlas is downloaded from: the GitHub releases of tryatlas/atlas.
 *
 * The single source of truth for every install link on the site. The landing
 * page (atlas repo, landing/index.html) and the credits site hard-code the
 * same release, so when a release ships, bump the tag and file names here in
 * the same breath as those two.
 *
 * Asset names are not stable across releases (they carry the version), so
 * there is no `releases/latest/download/<name>` shortcut. Every platform's
 * files hang off the one release tag. Copy each name from the release page,
 * never from a pattern: the architecture is spelled differently per format
 * (amd64 and arm64 in a .deb, x86_64 and aarch64 in an .rpm), and the Arch
 * package is x86-64 only.
 */

export const RELEASES_URL = 'https://github.com/tryatlas/atlas/releases';

const TAG = 'alpha-0.5.3';
const asset = (name: string) => `${RELEASES_URL}/download/${TAG}/${name}`;

export const LATEST_RELEASE = {
  tag: TAG,
  version: '0.5.3',
  url: `${RELEASES_URL}/tag/${TAG}`,
} as const;

export type Platform = 'macos' | 'windows' | 'linux';

export type Download = {
  /** What the button says. */
  label: string;
  /** A short qualifier under or beside the label. */
  detail?: string;
  href: string;
};

export type PlatformDownloads = {
  name: string;
  requirement: string;
  /** The first entry is the primary button; the rest are secondary. */
  downloads: Download[];
};

export const DOWNLOADS: Record<Platform, PlatformDownloads> = {
  macos: {
    name: 'macOS',
    requirement: 'macOS 11 or later',
    downloads: [
      { label: 'Apple silicon', detail: '.dmg', href: asset('Atlas_0.5.3_aarch64.dmg') },
      { label: 'Intel', detail: '.dmg', href: asset('Atlas_0.5.3_x86_64.dmg') },
    ],
  },
  windows: {
    name: 'Windows',
    requirement: 'Windows 10 or later, x64',
    downloads: [{ label: 'Windows', detail: '.msi', href: asset('Atlas_0.5.3_x64_en-US.msi') }],
  },
  linux: {
    name: 'Linux',
    requirement: 'x86-64 or arm64 with WebKitGTK 4.1',
    // Grouped by format, x86-64 first, so the primary button stays the x86-64 .deb.
    downloads: [
      { label: 'Debian, Ubuntu', detail: 'x86-64 .deb', href: asset('tryatlas_0.5.3_amd64.deb') },
      { label: 'Debian, Ubuntu', detail: 'arm64 .deb', href: asset('tryatlas_0.5.3_arm64.deb') },
      { label: 'Fedora, openSUSE', detail: 'x86-64 .rpm', href: asset('tryatlas-0.5.3-1.x86_64.rpm') },
      { label: 'Fedora, openSUSE', detail: 'arm64 .rpm', href: asset('tryatlas-0.5.3-1.aarch64.rpm') },
      { label: 'Arch', detail: 'x86-64 .pkg.tar.zst', href: asset('tryatlas-bin-0.5.3-1-x86_64.pkg.tar.zst') },
      { label: 'AppImage', detail: 'x86-64', href: asset('tryatlas_0.5.3_amd64.AppImage') },
      { label: 'AppImage', detail: 'arm64', href: asset('tryatlas_0.5.3_aarch64.AppImage') },
      { label: 'Tarball', detail: 'x86-64 .tar.gz', href: asset('atlas-0.5.3-linux-x86_64.tar.gz') },
      { label: 'Tarball', detail: 'arm64 .tar.gz', href: asset('atlas-0.5.3-linux-aarch64.tar.gz') },
    ],
  },
};
