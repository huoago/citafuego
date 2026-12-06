import Link from 'next/link';
import type { ReactNode } from 'react';
import { InterfaceIcon, type InterfaceIconName } from './icon';

export function InterfaceTile({ href, name, icon, description, detail }: {
  href: string; name: ReactNode; icon: InterfaceIconName; description?: ReactNode; detail?: ReactNode;
}) {
  return <Link className="interfaceTile" href={href}>
    <InterfaceIcon name={icon} />
    <strong>{name}</strong>
    {description && <small>{description}</small>}
    {detail && <b>{detail}</b>}
  </Link>;
}
