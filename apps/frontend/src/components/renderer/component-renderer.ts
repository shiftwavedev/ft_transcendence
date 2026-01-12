import type { ComponentProps } from '../utils';

export type ComponentFactory = (props: ComponentProps & Record<string, unknown>) => HTMLElement;
type ComponentRegistry = Record<string, ComponentFactory>;

/**
 * Parse HTML attribute string to props object
 * @param attrString->HTML attribute string (ex: 'href="/about" class="btn" disabled')
 * @returns Object with parsed attributes (handles quoted, unquoted, boolean, and JSON values)
 * @example
 * parseAttributes('href="/about" class="btn" disabled')
 * // Returns: { href: '/about', class: 'btn', disabled: true }
 */
export function parseAttributes(attrString: string): ComponentProps & Record<string, unknown> {
  const props: ComponentProps & Record<string, unknown> = {};
  if (!attrString.trim()) return props;

  const valueAttrRegex = /(\w+(?:-\w+)*)\s*=\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|(\S+))/g;
  const processedKeys = new Set<string>();
  let match;
  while ((match = valueAttrRegex.exec(attrString)) !== null) {
    const key = match[1];
    if (!key) continue;

    processedKeys.add(key);

    let value = match[2] || match[3] || match[4];
    if (value !== undefined) {
      value = value.replace(/\\(.)/g, '$1'); // Unescape quotes
    }

    if (value === undefined || value === '') {
      props[key] = '';
    } else {
      const trimmedValue = value.trim();
      if (
        (trimmedValue.startsWith('{') && trimmedValue.endsWith('}')) ||
        (trimmedValue.startsWith('[') && trimmedValue.endsWith(']'))
      ) {
        try {
          props[key] = JSON.parse(trimmedValue);
        } catch {
          props[key] = value;
        }
      } else if (trimmedValue === 'true') {
        props[key] = true;
      } else if (trimmedValue === 'false') {
        props[key] = false;
      } else {
        props[key] = value;
      }
    }
  }

  const booleanRegex = BOOLEAN_ATTRIBUTE_REGEX;
  const unquotedValueRegex = /=\s*(\S+)/g;
  const unquotedValues = new Set<string>();
  let unquotedMatch;
  unquotedValueRegex.lastIndex = 0;
  while ((unquotedMatch = unquotedValueRegex.exec(attrString)) !== null) {
    if (unquotedMatch[1]) {
      const value = unquotedMatch[1];
      unquotedValues.add(value);
      if (value.startsWith('/')) {
        value
          .split('/')
          .filter(Boolean)
          .forEach((part) => unquotedValues.add(part));
      }
      value.split(/\s+/).forEach((part) => unquotedValues.add(part));
    }
  }

  while ((match = booleanRegex.exec(attrString)) !== null) {
    const key = match[1];
    if (!key || processedKeys.has(key) || unquotedValues.has(key)) continue;

    const matchIndex = match.index || 0;
    const beforeMatch = attrString.slice(0, matchIndex);
    const afterMatch = attrString.slice(matchIndex + key.length);

    if ((beforeMatch.match(/['"]/g) || []).length % 2 !== 0) continue; // Inside quotes
    if (beforeMatch.trim().endsWith('=') || afterMatch.trim().startsWith('=')) continue;

    props[key] = true;
  }

  return props;
}

interface ComponentMatch {
  fullMatch: string;
  componentName: string;
  attributes: string;
  index: number;
}

interface PairedComponentMatch extends ComponentMatch {
  content: string;
}

interface ComponentInstance {
  placeholder: string;
  element: HTMLElement;
}

/**
 * Create component instance with error handling
 * @param factory->Component factory function
 * @param props->Parsed component props
 * @param componentName->Name of the component (for error messages)
 * @returns HTMLElement instance or null if creation fails
 */
function createComponentInstance(
  factory: ComponentFactory,
  props: ComponentProps & Record<string, unknown>,
  componentName: string
): HTMLElement | null {
  try {
    return factory(props);
  } catch (error) {
    console.error(`Error creating component ${componentName}:`, error, props);
    return null;
  }
}

/**
 * Replace component tag with placeholder marker in HTML string
 * @param html->HTML string containing the component tag
 * @param fullMatch->Full matched component tag string
 * @param placeholder->Unique placeholder ID (ex: '__COMP_0__')
 * @returns Modified HTML string with placeholder instead of component tag
 */
function replaceComponentInHtml(html: string, fullMatch: string, placeholder: string): string {
  const matchIndex = html.lastIndexOf(fullMatch);
  if (matchIndex === -1) return html;

  return (
    html.slice(0, matchIndex) +
    `<span data-comp="${placeholder}"></span>` +
    html.slice(matchIndex + fullMatch.length)
  );
}

// Export regex patterns for testing
export const SELF_CLOSING_COMPONENT_REGEX = /<(\w+)([^>]*)\s*\/\s*>/g;
export const PAIRED_COMPONENT_REGEX = /<(\w+)([^>]*?)>([\s\S]*?)<\/\1\s*>/g;
export const ATTRIBUTE_REGEX =
  /(\w+(?:-\w+)*)\s*=\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|(\S+))/g;
export const BOOLEAN_ATTRIBUTE_REGEX = /\b(\w+(?:-\w+)*)\b(?=\s|$)/g;

/**
 * Find all self-closing component tags in template
 * @param template->HTML template string
 * @param components->Registry of available component factories
 * @returns Array of matched self-closing component tags
 */
function collectSelfClosingComponents(
  template: string,
  components: ComponentRegistry
): ComponentMatch[] {
  const selfClosingRegex = SELF_CLOSING_COMPONENT_REGEX;
  const matches: ComponentMatch[] = [];

  selfClosingRegex.lastIndex = 0;
  let match;

  while ((match = selfClosingRegex.exec(template)) !== null) {
    const [fullMatch, componentName, attributes] = match;
    if (!componentName) continue;

    const factory = components[componentName];
    if (!factory) continue;

    matches.push({
      fullMatch,
      componentName,
      attributes: attributes || '',
      index: match.index || 0,
    });
  }

  return matches;
}

/**
 * Process self-closing tags (<Component />) and replace with placeholders
 * @param matches->Array of matched self-closing component tags
 * @param components->Registry of component factories
 * @param processedHtml->Current HTML string being processed
 * @param componentInstances->Array to store created component instances
 * @param startIndex->Starting index for placeholder generation
 * @returns Object with updated HTML and next available index
 */
function processSelfClosingComponents(
  matches: ComponentMatch[],
  components: ComponentRegistry,
  processedHtml: string,
  componentInstances: ComponentInstance[],
  startIndex: number
): { processedHtml: string; nextIndex: number } {
  matches.sort((a, b) => b.index - a.index); // Reverse order to preserve indices

  let index = startIndex;

  for (const matchData of matches) {
    const { fullMatch, componentName, attributes } = matchData;

    const factory = components[componentName];
    if (!factory) continue;

    const placeholder = `__COMP_${index}__`;
    index++;

    const props = parseAttributes(attributes.trim());
    const component = createComponentInstance(factory, props, componentName);

    if (component) {
      componentInstances.push({ placeholder, element: component });
      processedHtml = replaceComponentInHtml(processedHtml, fullMatch, placeholder);
    }
  }

  return { processedHtml, nextIndex: index };
}

/**
 * Find all paired component tags (<Component>content</Component>)
 * @param processedHtml->HTML string (may already contain placeholders from pass 1)
 * @param components->Registry of available component factories
 * @returns Array of matched paired component tags with their content
 */
function collectPairedComponents(
  processedHtml: string,
  components: ComponentRegistry
): PairedComponentMatch[] {
  const pairedRegex = PAIRED_COMPONENT_REGEX;
  const matches: PairedComponentMatch[] = [];

  pairedRegex.lastIndex = 0;
  let match;

  while ((match = pairedRegex.exec(processedHtml)) !== null) {
    const [fullMatch, componentName, attributes, content] = match;
    if (!componentName) continue;

    if (fullMatch.includes('data-comp')) continue; // Skip already processed

    const factory = components[componentName];
    if (!factory) continue;

    matches.push({
      fullMatch,
      componentName,
      attributes: attributes || '',
      content: content || '',
      index: match.index || 0,
    });
  }

  return matches;
}

/**
 * Process paired tags and replace with placeholders
 * @param matches->Array of matched paired component tags
 * @param components->Registry of component factories
 * @param processedHtml->Current HTML string being processed
 * @param componentInstances->Array to store created component instances
 * @param startIndex->Starting index for placeholder generation
 * @returns Object with updated HTML and next available index
 */
function processPairedComponents(
  matches: PairedComponentMatch[],
  components: ComponentRegistry,
  processedHtml: string,
  componentInstances: ComponentInstance[],
  startIndex: number
): { processedHtml: string; nextIndex: number } {
  matches.sort((a, b) => b.index - a.index);

  let index = startIndex;

  for (const matchData of matches) {
    const { fullMatch, componentName, attributes, content } = matchData;

    const factory = components[componentName];
    if (!factory) continue;

    const placeholder = `__COMP_${index}__`;
    index++;

    const props = parseAttributes(attributes.trim());
    if (content) {
      props.children = content.trim();
    }

    const component = createComponentInstance(factory, props, componentName);

    if (component) {
      componentInstances.push({ placeholder, element: component });
      processedHtml = replaceComponentInHtml(processedHtml, fullMatch, placeholder);
    }
  }

  return { processedHtml, nextIndex: index };
}

/**
 * Replace placeholder markers with actual DOM elements
 * @param container->DOM container containing placeholder markers
 * @param componentInstances->Array of component instances with their placeholders
 */
function replacePlaceholdersWithComponents(
  container: HTMLElement,
  componentInstances: ComponentInstance[]
): void {
  componentInstances.forEach(({ placeholder, element }) => {
    const marker = container.querySelector(`[data-comp="${placeholder}"]`);
    if (marker && marker.parentElement) {
      marker.replaceWith(element);
    }
  });
}

/**
 * Render HTML template with component support (JSX-like)
 * @param template->HTML string containing component tags (ex: '<Navigation />')
 * @param components->Registry mapping component names to factory functions
 * @returns Root HTMLElement (single child if only one, otherwise wrapper div)
 * @example
 * ```typescript
 * const html = '<Navigation links=\'[{"href":"/","text":"Home"}]\' />';
 * const element = renderHTML(html, { Navigation });
 * ```
 */
export function renderHTML(template: string, components: ComponentRegistry): HTMLElement {
  const temp = document.createElement('div');
  const componentInstances: ComponentInstance[] = [];
  let processedHtml = template;
  let index = 0;

  const BLOCKED_TAGS = new Set(['SCRIPT', 'IFRAME', 'OBJECT', 'EMBED', 'BASE', 'LINK', 'META']);
  const URL_ATTRS = new Set(['href', 'src', 'xlink:href', 'formaction']);

  const isSafeUrl = (raw: string): boolean => {
    const v = raw.trim().toLowerCase();
    if (
      v === '' ||
      v.startsWith('#') ||
      v.startsWith('/') ||
      v.startsWith('./') ||
      v.startsWith('../')
    )
      return true;
    if (v.startsWith('http://') || v.startsWith('https://')) return true;
    if (v.startsWith('mailto:') || v.startsWith('tel:')) return true;
    return false;
  };

  const sanitizeFragment = (root: ParentNode): void => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
    const toRemove: Element[] = [];

    while (walker.nextNode()) {
      const el = walker.currentNode as Element;

      if (BLOCKED_TAGS.has(el.tagName)) {
        toRemove.push(el);
        continue;
      }

      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        const value = attr.value;

        if (name.startsWith('on') || name === 'srcdoc') {
          el.removeAttribute(attr.name);
          continue;
        }

        if (URL_ATTRS.has(name) && !isSafeUrl(value)) {
          el.removeAttribute(attr.name);
          continue;
        }
      }
    }

    for (const el of toRemove) el.remove();
  };

  // Two passes: self-closing tags first, then paired tags

  const selfClosingMatches = collectSelfClosingComponents(template, components);
  const selfClosingResult = processSelfClosingComponents(
    selfClosingMatches,
    components,
    processedHtml,
    componentInstances,
    index
  );
  processedHtml = selfClosingResult.processedHtml;
  index = selfClosingResult.nextIndex;

  const pairedMatches = collectPairedComponents(processedHtml, components);
  const pairedResult = processPairedComponents(
    pairedMatches,
    components,
    processedHtml,
    componentInstances,
    index
  );
  processedHtml = pairedResult.processedHtml;

  const tpl = document.createElement('template');
  tpl.innerHTML = processedHtml;
  sanitizeFragment(tpl.content);
  temp.replaceChildren(tpl.content);

  replacePlaceholdersWithComponents(temp, componentInstances);

  if (temp.children.length === 1) {
    return temp.children[0] as HTMLElement;
  }

  return temp;
}
