/**
 * Unit tests for markdown-template utility
 */

import { describe, test, expect } from '@jest/globals';
import {
  heading,
  paragraph,
  codeBlock,
  unorderedList,
  orderedList,
  table,
  link,
  bold,
  italic,
  blockquote,
  horizontalRule,
  tableOfContents,
  countLines,
  shouldHaveToc,
} from './markdown-template.js';

describe('Markdown Template Utility', () => {
  describe('heading', () => {
    test('should generate level 1 heading', () => {
      expect(heading('Title', 1)).toBe('# Title\n\n');
    });

    test('should generate level 2 heading', () => {
      expect(heading('Subtitle', 2)).toBe('## Subtitle\n\n');
    });

    test('should generate level 6 heading', () => {
      expect(heading('Small', 6)).toBe('###### Small\n\n');
    });

    test('should throw error for invalid level', () => {
      expect(() => heading('Test', 0)).toThrow();
      expect(() => heading('Test', 7)).toThrow();
    });
  });

  describe('paragraph', () => {
    test('should generate paragraph', () => {
      expect(paragraph('This is a paragraph.')).toBe('This is a paragraph.\n\n');
    });
  });

  describe('codeBlock', () => {
    test('should generate code block without language', () => {
      expect(codeBlock('const x = 1;')).toBe('```\nconst x = 1;\n```\n\n');
    });

    test('should generate code block with language', () => {
      expect(codeBlock('const x = 1;', 'javascript')).toBe(
        '```javascript\nconst x = 1;\n```\n\n'
      );
    });
  });

  describe('unorderedList', () => {
    test('should generate unordered list', () => {
      const items = ['Item 1', 'Item 2', 'Item 3'];
      expect(unorderedList(items)).toBe('- Item 1\n- Item 2\n- Item 3\n\n');
    });

    test('should generate indented unordered list', () => {
      const items = ['Item 1', 'Item 2'];
      expect(unorderedList(items, 1)).toBe('  - Item 1\n  - Item 2\n\n');
    });
  });

  describe('orderedList', () => {
    test('should generate ordered list', () => {
      const items = ['First', 'Second', 'Third'];
      expect(orderedList(items)).toBe('1. First\n2. Second\n3. Third\n\n');
    });

    test('should generate indented ordered list', () => {
      const items = ['First', 'Second'];
      expect(orderedList(items, 1)).toBe('  1. First\n  2. Second\n\n');
    });
  });

  describe('table', () => {
    test('should generate markdown table', () => {
      const headers = ['Name', 'Age'];
      const rows = [['Alice', '30'], ['Bob', '25']];
      const expected = '| Name | Age |\n| --- | --- |\n| Alice | 30 |\n| Bob | 25 |\n\n';
      expect(table(headers, rows)).toBe(expected);
    });
  });

  describe('link', () => {
    test('should generate markdown link', () => {
      expect(link('Google', 'https://google.com')).toBe('[Google](https://google.com)');
    });
  });

  describe('bold', () => {
    test('should generate bold text', () => {
      expect(bold('Important')).toBe('**Important**');
    });
  });

  describe('italic', () => {
    test('should generate italic text', () => {
      expect(italic('Emphasis')).toBe('*Emphasis*');
    });
  });

  describe('blockquote', () => {
    test('should generate blockquote', () => {
      expect(blockquote('This is a quote')).toBe('> This is a quote\n\n');
    });

    test('should handle multi-line blockquote', () => {
      expect(blockquote('Line 1\nLine 2')).toBe('> Line 1\n> Line 2\n\n');
    });
  });

  describe('horizontalRule', () => {
    test('should generate horizontal rule', () => {
      expect(horizontalRule()).toBe('---\n\n');
    });
  });

  describe('tableOfContents', () => {
    test('should generate table of contents', () => {
      const headings = [
        { text: 'Introduction', level: 2 },
        { text: 'Getting Started', level: 2 },
        { text: 'Installation', level: 3 },
      ];
      const result = tableOfContents(headings);
      expect(result).toContain('## Table of Contents');
      expect(result).toContain('[Introduction](#introduction)');
      expect(result).toContain('[Getting Started](#getting-started)');
      expect(result).toContain('  - [Installation](#installation)');
    });
  });

  describe('countLines', () => {
    test('should count lines in markdown', () => {
      const markdown = 'Line 1\nLine 2\nLine 3';
      expect(countLines(markdown)).toBe(3);
    });

    test('should count single line', () => {
      expect(countLines('Single line')).toBe(1);
    });
  });

  describe('shouldHaveToc', () => {
    test('should return false for short documents', () => {
      const shortDoc = 'Line\n'.repeat(50);
      expect(shouldHaveToc(shortDoc)).toBe(false);
    });

    test('should return true for long documents', () => {
      const longDoc = 'Line\n'.repeat(101);
      expect(shouldHaveToc(longDoc)).toBe(true);
    });
  });
});
