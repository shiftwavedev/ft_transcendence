import {
  parseAttributes,
  SELF_CLOSING_COMPONENT_REGEX,
  PAIRED_COMPONENT_REGEX,
  ATTRIBUTE_REGEX,
  BOOLEAN_ATTRIBUTE_REGEX,
} from '../src/components/renderer/component-renderer.js';

/////////////////////////////////////
///     PARSE ATTRIBUTES          ///
///     Basic String Attributes   ///
/////////////////////////////////////

describe('parseAttributes', () => {
  describe('Basic string attributes', () => {
    it('should parse simple double-quoted attributes', () => {
      const result = parseAttributes('href="/about"');
      expect(result).toEqual({ href: '/about' });
    });

    it('should parse simple single-quoted attributes', () => {
      const result = parseAttributes("href='/about'");
      expect(result).toEqual({ href: '/about' });
    });

    it('should parse unquoted attributes', () => {
      const result = parseAttributes('href=/about');
      expect(result).toEqual({ href: '/about' });
    });

    it('should parse multiple attributes', () => {
      const result = parseAttributes('href="/about" class="btn" id="my-button"');
      expect(result).toEqual({
        href: '/about',
        class: 'btn',
        id: 'my-button',
      });
    });

    it('should parse attributes with spaces', () => {
      const result = parseAttributes('href = "/about" class = "btn"');
      expect(result).toEqual({
        href: '/about',
        class: 'btn',
      });
    });

    it('should parse attributes with special characters in values', () => {
      const result = parseAttributes('href="/user/123?tab=profile" class="btn-primary"');
      expect(result).toEqual({
        href: '/user/123?tab=profile',
        class: 'btn-primary',
      });
    });
  });

  /////////////////////////////////////
  ///     PARSE ATTRIBUTES          ///
  ///     Boolean Attributes        ///
  /////////////////////////////////////

  describe('Boolean attributes', () => {
    it('should parse boolean attribute without value', () => {
      const result = parseAttributes('data-link');
      expect(result).toEqual({ 'data-link': true });
    });

    it('should parse multiple boolean attributes', () => {
      const result = parseAttributes('disabled readonly required');
      expect(result).toEqual({
        disabled: true,
        readonly: true,
        required: true,
      });
    });

    it('should parse boolean attributes mixed with regular attributes', () => {
      const result = parseAttributes('href="/about" data-link disabled');
      expect(result).toEqual({
        href: '/about',
        'data-link': true,
        disabled: true,
      });
    });

    it('should parse explicit boolean true', () => {
      const result = parseAttributes('disabled="true"');
      expect(result).toEqual({ disabled: true });
    });

    it('should parse explicit boolean false', () => {
      const result = parseAttributes('disabled="false"');
      expect(result).toEqual({ disabled: false });
    });
  });

  /////////////////////////////////////
  ///     PARSE ATTRIBUTES          ///
  ///     JSON Attributes           ///
  /////////////////////////////////////

  describe('JSON attributes (arrays and objects)', () => {
    it('should parse array in double quotes', () => {
      const result = parseAttributes('links="[{\\"href\\":\\"/\\",\\"text\\":\\"Home\\"}]"');
      expect(result).toEqual({
        links: [{ href: '/', text: 'Home' }],
      });
    });

    it('should parse array in single quotes', () => {
      const result = parseAttributes('links=\'[{"href":"/","text":"Home"}]\'');
      expect(result).toEqual({
        links: [{ href: '/', text: 'Home' }],
      });
    });

    it('should parse complex array with multiple items', () => {
      const result = parseAttributes(
        'links=\'[{"href":"/","text":"Home"},{"href":"/about","text":"About"}]\''
      );
      expect(result).toEqual({
        links: [
          { href: '/', text: 'Home' },
          { href: '/about', text: 'About' },
        ],
      });
    });

    it('should parse object in double quotes', () => {
      const result = parseAttributes('config="{\\"key\\":\\"value\\"}"');
      expect(result).toEqual({
        config: { key: 'value' },
      });
    });

    it('should parse object in single quotes', () => {
      const result = parseAttributes('config=\'{"key":"value"}\'');
      expect(result).toEqual({
        config: { key: 'value' },
      });
    });

    it('should parse nested objects', () => {
      const result = parseAttributes('data=\'{"user":{"id":123,"name":"John"}}\'');
      expect(result).toEqual({
        data: { user: { id: 123, name: 'John' } },
      });
    });

    it('should handle invalid JSON gracefully', () => {
      const result = parseAttributes("links='[invalid json{'");
      expect(result).toEqual({
        links: '[invalid json{',
      });
    });
  });

  /////////////////////////////////////
  ///     PARSE ATTRIBUTES          ///
  ///     Edge Cases                ///
  /////////////////////////////////////

  describe('Edge cases', () => {
    it('should handle empty string', () => {
      const result = parseAttributes('');
      expect(result).toEqual({});
    });

    it('should handle whitespace only', () => {
      const result = parseAttributes('   ');
      expect(result).toEqual({});
    });

    it('should handle attributes with empty values', () => {
      const result = parseAttributes('href="" class="btn"');
      expect(result).toEqual({
        href: '',
        class: 'btn',
      });
    });

    it('should handle attributes with only spaces', () => {
      const result = parseAttributes('href="   " class="btn"');
      expect(result).toEqual({
        href: '   ',
        class: 'btn',
      });
    });

    it('should handle kebab-case attributes', () => {
      const result = parseAttributes('data-test-id="123" aria-label="test"');
      expect(result).toEqual({
        'data-test-id': '123',
        'aria-label': 'test',
      });
    });

    it('should handle camelCase attributes', () => {
      const result = parseAttributes('dataTestId="123"');
      expect(result).toEqual({
        dataTestId: '123',
      });
    });

    it('should handle attributes with underscores', () => {
      const result = parseAttributes('data_test_id="123"');
      expect(result).toEqual({
        data_test_id: '123',
      });
    });
  });

  /////////////////////////////////////
  ///     PARSE ATTRIBUTES          ///
  ///     Real-world Examples       ///
  /////////////////////////////////////

  describe('Real-world examples', () => {
    it('should parse Navigation component attributes', () => {
      const result = parseAttributes(
        'links=\'[{"href":"/","text":"Home"},{"href":"/about","text":"About"}]\''
      );
      expect(result).toEqual({
        links: [
          { href: '/', text: 'Home' },
          { href: '/about', text: 'About' },
        ],
      });
    });

    it('should parse Button component attributes', () => {
      const result = parseAttributes('text="Click me" href="/about" variant="secondary"');
      expect(result).toEqual({
        text: 'Click me',
        href: '/about',
        variant: 'secondary',
      });
    });

    it('should parse Card component attributes', () => {
      const result = parseAttributes('title="My Card" class="mb-4"');
      expect(result).toEqual({
        title: 'My Card',
        class: 'mb-4',
      });
    });

    it('should parse complex component with all attribute types', () => {
      const result = parseAttributes(
        'text="Submit" href="/submit" variant="primary" data-link disabled class="btn-lg"'
      );
      expect(result).toEqual({
        text: 'Submit',
        href: '/submit',
        variant: 'primary',
        'data-link': true,
        disabled: true,
        class: 'btn-lg',
      });
    });
  });
});

/////////////////////////////////////
///     COMPONENT REGEX           ///
///     Self-closing Tags         ///
/////////////////////////////////////

describe('Component Regex Patterns', () => {
  describe('Self-closing component regex', () => {
    const selfClosingRegex = SELF_CLOSING_COMPONENT_REGEX;

    it('should match simple self-closing tag', () => {
      const html = '<Navigation />';
      selfClosingRegex.lastIndex = 0;
      const match = selfClosingRegex.exec(html);
      expect(match).not.toBeNull();
      expect(match?.[1]).toBe('Navigation');
      expect(match?.[2]?.trim()).toBe('');
    });

    it('should match self-closing tag with attributes', () => {
      const html = '<Button text="Click" href="/about" />';
      selfClosingRegex.lastIndex = 0;
      const match = selfClosingRegex.exec(html);
      expect(match).not.toBeNull();
      expect(match?.[1]).toBe('Button');
      if (match?.[2]) {
        expect(match[2]).toContain('text="Click"');
        expect(match[2]).toContain('href="/about"');
      }
    });

    it('should match self-closing tag with spaces around slash', () => {
      const html = '<Navigation  /  >';
      selfClosingRegex.lastIndex = 0;
      const match = selfClosingRegex.exec(html);
      expect(match).not.toBeNull();
      expect(match?.[1]).toBe('Navigation');
    });

    it('should match multiple self-closing tags', () => {
      const html = '<Navigation /> <Button text="Click" />';
      const matches: string[] = [];
      let match;
      selfClosingRegex.lastIndex = 0;
      while ((match = selfClosingRegex.exec(html)) !== null) {
        if (match[1]) {
          matches.push(match[1]);
        }
      }
      expect(matches).toEqual(['Navigation', 'Button']);
    });

    it('should match self-closing tag with JSON attributes', () => {
      const html = '<Navigation links=\'[{"href":"/","text":"Home"}]\' />';
      const match = selfClosingRegex.exec(html);
      expect(match).not.toBeNull();
      expect(match?.[1]).toBe('Navigation');
      if (match?.[2]) {
        expect(match[2]).toContain('links=\'[{"href":"/","text":"Home"}]\'');
      }
    });

    it('should not match regular HTML tags', () => {
      const html = '<div class="test"></div>';
      const match = selfClosingRegex.exec(html);
      expect(match).toBeNull();
    });

    it('should not match paired component tags', () => {
      const html = '<Card>Content</Card>';
      const match = selfClosingRegex.exec(html);
      expect(match).toBeNull();
    });

    it('should match component with kebab-case name', () => {
      const html = '<MyComponent />';
      const match = selfClosingRegex.exec(html);
      expect(match).not.toBeNull();
      expect(match?.[1]).toBe('MyComponent');
    });
  });

  /////////////////////////////////////
  ///     COMPONENT REGEX           ///
  ///     Paired Tags               ///
  /////////////////////////////////////

  describe('Paired component regex', () => {
    const pairedRegex = PAIRED_COMPONENT_REGEX;

    it('should match simple paired tag', () => {
      const html = '<Card>Content</Card>';
      const match = pairedRegex.exec(html);
      expect(match).not.toBeNull();
      expect(match?.[1]).toBe('Card');
      expect(match?.[3]).toBe('Content');
    });

    it('should match paired tag with attributes', () => {
      const html = '<Card title="My Card">Content here</Card>';
      pairedRegex.lastIndex = 0;
      const match = pairedRegex.exec(html);
      expect(match).not.toBeNull();
      expect(match?.[1]).toBe('Card');
      if (match?.[2]) {
        expect(match[2]).toContain('title="My Card"');
      }
      expect(match?.[3]).toBe('Content here');
    });

    it('should match paired tag with multiline content', () => {
      const html = `<Card>
        <p>Paragraph 1</p>
        <p>Paragraph 2</p>
      </Card>`;
      pairedRegex.lastIndex = 0;
      const match = pairedRegex.exec(html);
      expect(match).not.toBeNull();
      expect(match?.[1]).toBe('Card');
      if (match?.[3]) {
        expect(match[3]).toContain('<p>Paragraph 1</p>');
        expect(match[3]).toContain('<p>Paragraph 2</p>');
      }
    });

    it('should match nested component tags', () => {
      const html = '<Card><Button text="Click" /></Card>';
      pairedRegex.lastIndex = 0;
      const match = pairedRegex.exec(html);
      expect(match).not.toBeNull();
      expect(match?.[1]).toBe('Card');
      if (match?.[3]) {
        expect(match[3]).toContain('<Button text="Click" />');
      }
    });

    it('should match multiple paired tags', () => {
      const html = '<Card>Content 1</Card><Card>Content 2</Card>';
      const matches: Array<{ name: string; content: string }> = [];
      let match;
      pairedRegex.lastIndex = 0;
      while ((match = pairedRegex.exec(html)) !== null) {
        if (match[1] && match[3] !== undefined) {
          matches.push({ name: match[1], content: match[3] });
        }
      }
      expect(matches).toHaveLength(2);
      expect(matches[0]?.name).toBe('Card');
      expect(matches[0]?.content).toBe('Content 1');
      expect(matches[1]?.name).toBe('Card');
      expect(matches[1]?.content).toBe('Content 2');
    });

    it('should not match self-closing tags', () => {
      const html = '<Button text="Click" />';
      const match = pairedRegex.exec(html);
      expect(match).toBeNull();
    });

    it('should not match mismatched tags', () => {
      const html = '<Card>Content</Button>';
      const match = pairedRegex.exec(html);
      expect(match).toBeNull();
    });

    it('should match tag with whitespace in closing tag', () => {
      const html = '<Card>Content</Card  >';
      const match = pairedRegex.exec(html);
      expect(match).not.toBeNull();
      expect(match?.[1]).toBe('Card');
    });

    it('should match tag with empty content', () => {
      const html = '<Card></Card>';
      pairedRegex.lastIndex = 0;
      const match = pairedRegex.exec(html);
      expect(match).not.toBeNull();
      expect(match?.[1]).toBe('Card');
      expect(match?.[3]).toBe('');
    });

    it('should handle complex nested structure', () => {
      const html = `
        <Card title="Test">
          <Header level="1">Title</Header>
          <Button text="Click" />
        </Card>
      `;
      pairedRegex.lastIndex = 0;
      let match;
      let cardMatch = null;
      while ((match = pairedRegex.exec(html)) !== null) {
        if (match[1] === 'Card') {
          cardMatch = match;
          break;
        }
      }
      expect(cardMatch).not.toBeNull();
      expect(cardMatch?.[1]).toBe('Card');
      if (cardMatch?.[3]) {
        expect(cardMatch[3]).toContain('<Header level="1">Title</Header>');
        expect(cardMatch[3]).toContain('<Button text="Click" />');
      }
    });
  });

  /////////////////////////////////////
  ///     COMPONENT REGEX           ///
  ///     Attribute Patterns        ///
  /////////////////////////////////////

  describe('Attribute regex', () => {
    // Use the same regex as in parseAttributes function
    const attrRegex = ATTRIBUTE_REGEX;
    const booleanRegex = BOOLEAN_ATTRIBUTE_REGEX;

    it('should match double-quoted attribute', () => {
      const attrString = 'href="/about"';
      const match = attrRegex.exec(attrString);
      expect(match).not.toBeNull();
      expect(match?.[1]).toBe('href');
      expect(match?.[2]).toBe('/about');
    });

    it('should match single-quoted attribute', () => {
      const attrString = "href='/about'";
      attrRegex.lastIndex = 0;
      const match = attrRegex.exec(attrString);
      expect(match).not.toBeNull();
      expect(match?.[1]).toBe('href');
      expect(match?.[3]).toBe('/about');
    });

    it('should match unquoted attribute', () => {
      const attrString = 'href=/about';
      attrRegex.lastIndex = 0;
      const match = attrRegex.exec(attrString);
      expect(match).not.toBeNull();
      expect(match?.[1]).toBe('href');
      expect(match?.[4]).toBe('/about');
    });

    it('should match boolean attribute', () => {
      const attrString = 'data-link';
      const match = booleanRegex.exec(attrString);
      expect(match).not.toBeNull();
      expect(match?.[1]).toBe('data-link');
    });

    it('should match multiple attributes', () => {
      const attrString = 'href="/about" class="btn" data-link';
      const matches: Array<{ key: string; value?: string }> = [];
      let match;
      attrRegex.lastIndex = 0;
      while ((match = attrRegex.exec(attrString)) !== null) {
        const key = match[1];
        if (key) {
          const value = match[2] || match[3] || match[4];
          matches.push({ key, value });
        }
      }
      booleanRegex.lastIndex = 0;
      while ((match = booleanRegex.exec(attrString)) !== null) {
        const key = match[1];
        if (key && !matches.some((m) => m.key === key)) {
          matches.push({ key });
        }
      }
      expect(matches).toHaveLength(3);
      expect(matches[0]).toEqual({ key: 'href', value: '/about' });
      expect(matches[1]).toEqual({ key: 'class', value: 'btn' });
      expect(matches[2]).toEqual({ key: 'data-link', value: undefined });
    });

    it('should match kebab-case attributes', () => {
      const attrString = 'data-test-id="123" aria-label="test"';
      const matches: string[] = [];
      let match;
      attrRegex.lastIndex = 0;
      while ((match = attrRegex.exec(attrString)) !== null) {
        const key = match[1] || match[5];
        if (key) {
          matches.push(key);
        }
      }
      expect(matches).toContain('data-test-id');
      expect(matches).toContain('aria-label');
    });

    it('should match attributes with special characters in values', () => {
      const attrString = 'href="/user/123?tab=profile"';
      const match = attrRegex.exec(attrString);
      expect(match).not.toBeNull();
      if (match?.[2]) {
        expect(match[2]).toBe('/user/123?tab=profile');
      }
    });
  });
});
