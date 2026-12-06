export function editionNumber(channel: 'S' | 'G', entitlementId: string) {
  return `CF-${channel}-${entitlementId.replaceAll('-', '').toUpperCase()}`;
}

export function editionFilename(filename: string, edition?: string | null) {
  if (!edition) return filename;
  const extension = filename.lastIndexOf('.');
  return extension < 0 ? `${filename}-${edition}`
    : `${filename.slice(0, extension)}-${edition}${filename.slice(extension)}`;
}
