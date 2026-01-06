/**
 * Email Templates Module
 *
 * Exports template registry, layout components, and renderer.
 */

// Template registry
export { templates, getTemplate, renderEmailTemplate } from './template-registry'

// Layout components
export {
  wrapInLayout,
  heading,
  paragraph,
  button,
  buttonSecondary,
  infoBox,
  warningBox,
  successBox,
  divider,
  keyValue,
} from './base-layout'
