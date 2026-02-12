import * as Icons from '@ant-design/icons';
import React from 'react';

export type IconName = keyof typeof Icons;

interface DynamicIconProps {
  icon: string;
  className?: string;
  style?: React.CSSProperties;
}

const DynamicIcon: React.FC<DynamicIconProps> = ({ icon, className, style }) => {
  if (!icon) return null;

  const AntIcon = (Icons as unknown as Record<string, React.ComponentType<{ className?: string, style?: React.CSSProperties }>>)[icon];

  if (!AntIcon) {
    return null;
  }

  return <AntIcon className={className} style={style} />;
};

export default DynamicIcon;
