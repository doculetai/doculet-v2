
import React, { lazy, Suspense } from 'react';

interface IconProps extends React.SVGProps<SVGSVGElement> {
  name: string;
}

const Icon: React.FC<IconProps> = ({ name, ...props }) => {
  const SvgIcon = lazy(() => import(`../icons/${name}.svg`));

  return (
    <Suspense fallback={<svg width="24" height="24" {...props} />}>
      <SvgIcon {...props} />
    </Suspense>
  );
};

export default Icon;
