/**
 * Component exports
 */
export { Navigation, type NavigationProps, type NavLink } from './Navigation';
export {
  renderHTML,
  type ComponentFactory,
  SELF_CLOSING_COMPONENT_REGEX,
  PAIRED_COMPONENT_REGEX,
  ATTRIBUTE_REGEX,
  BOOLEAN_ATTRIBUTE_REGEX,
} from './component-renderer';
export { createElement, appendChildren, type ComponentProps } from './utils';
