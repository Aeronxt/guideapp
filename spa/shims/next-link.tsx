import React from 'react';
import { Link as RouterLink, LinkProps as RouterLinkProps } from 'react-router-dom';

export interface NextLinkProps extends Omit<RouterLinkProps, 'to'> {
  href: RouterLinkProps['to'];
  prefetch?: boolean;
}

const Link: React.FC<NextLinkProps> = ({ href, prefetch, ...rest }) => {
  return <RouterLink to={href} {...rest} />;
};

export { Link };
export default Link;
