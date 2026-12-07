export function editionNumber(channel: 'S' | 'G', entitlementId: string) {
  return `CF-${channel}-${entitlementId.replaceAll('-', '').toUpperCase()}`;
}

export function editionFilename(filename: string, edition?: string | null) {
  if (!edition) return filename;
  const extension = filename.lastIndexOf('.');
  return extension < 0 ? `${filename}-${edition}`
    : `${filename.slice(0, extension)}-${edition}${filename.slice(extension)}`;
}

export function parseEditionNumber(value: string) {
  const match=/^CF-([SG])-([A-F0-9]{32})$/.exec(value.trim().toUpperCase());
  if(!match) return null;
  const raw=match[2].toLowerCase();
  return {channel:match[1] as 'S'|'G',id:[raw.slice(0,8),raw.slice(8,12),raw.slice(12,16),raw.slice(16,20),raw.slice(20)].join('-')};
}
