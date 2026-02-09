/**
 * Markdown Template System
 * 
 * Provides utilities for generating markdown documentation with consistent formatting.
 */

/**
 * Generates a markdown heading
 * @param {string} text - The heading text
 * @param {number} level - The heading level (1-6)
 * @returns {string} - Formatted markdown heading
 */
export function heading(text, level = 1) {
  if (level < 1 || level > 6) {
    throw new Error('Heading level must be between 1 and 6');
  }
  return '#'.repeat(level) + ' ' + text + '\n\n';
}

/**
 * Generates a markdown paragraph
 * @param {string} text - The paragraph text
 * @returns {string} - Formatted markdown paragraph
 */
export function paragraph(text) {
  return text + '\n\n';
}

/**
 * Generates a markdown code block
 * @param {string} code - The code content
 * @param {string} language - The language for syntax highlighting
 * @returns {string} - Formatted markdown code block
 */
export function codeBlock(code, language = '') {
  return '```' + language + '\n' + code + '\n```\n\n';
}

/**
 * Generates a markdown unordered list
 * @param {Array<string>} items - The list items
 * @param {number} indent - The indentation level (0 = no indent)
 * @returns {string} - Formatted markdown list
 */
export function unorderedList(items, indent = 0) {
  const prefix = '  '.repeat(indent) + '- ';
  return items.map(item => prefix + item).join('\n') + '\n\n';
}

/**
 * Generates a markdown ordered list
 * @param {Array<string>} items - The list items
 * @param {number} indent - The indentation level (0 = no indent)
 * @returns {string} - Formatted markdown list
 */
export function orderedList(items, indent = 0) {
  const prefix = '  '.repeat(indent);
  return items.map((item, index) => prefix + (index + 1) + '. ' + item).join('\n') + '\n\n';
}

/**
 * Generates a markdown table
 * @param {Array<string>} headers - The table headers
 * @param {Array<Array<string>>} rows - The table rows
 * @returns {string} - Formatted markdown table
 */
export function table(headers, rows) {
  const headerRow = '| ' + headers.join(' | ') + ' |';
  const separator = '| ' + headers.map(() => '---').join(' | ') + ' |';
  const dataRows = rows.map(row => '| ' + row.join(' | ') + ' |').join('\n');
  
  return headerRow + '\n' + separator + '\n' + dataRows + '\n\n';
}

/**
 * Generates a markdown link
 * @param {string} text - The link text
 * @param {string} url - The link URL
 * @returns {string} - Formatted markdown link
 */
export function link(text, url) {
  return `[${text}](${url})`;
}

/**
 * Generates a markdown bold text
 * @param {string} text - The text to make bold
 * @returns {string} - Formatted markdown bold text
 */
export function bold(text) {
  return `**${text}**`;
}

/**
 * Generates a markdown italic text
 * @param {string} text - The text to make italic
 * @returns {string} - Formatted markdown italic text
 */
export function italic(text) {
  return `*${text}*`;
}

/**
 * Generates a markdown blockquote
 * @param {string} text - The quote text
 * @returns {string} - Formatted markdown blockquote
 */
export function blockquote(text) {
  return '> ' + text.split('\n').join('\n> ') + '\n\n';
}

/**
 * Generates a markdown horizontal rule
 * @returns {string} - Formatted markdown horizontal rule
 */
export function horizontalRule() {
  return '---\n\n';
}

/**
 * Generates a table of contents from headings
 * @param {Array<{text: string, level: number}>} headings - Array of heading objects
 * @returns {string} - Formatted markdown table of contents
 */
export function tableOfContents(headings) {
  let toc = heading('Table of Contents', 2);
  
  for (const h of headings) {
    const indent = h.level - 1;
    const anchor = h.text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
    toc += '  '.repeat(indent) + '- ' + link(h.text, '#' + anchor) + '\n';
  }
  
  return toc + '\n';
}

/**
 * Generates a complete markdown document with optional table of contents
 * @param {string} title - The document title
 * @param {Array<{type: string, content: any}>} sections - Array of section objects
 * @param {boolean} includeToc - Whether to include a table of contents
 * @returns {string} - Complete markdown document
 */
export function document(title, sections, includeToc = false) {
  let doc = heading(title, 1);
  
  // Extract headings for TOC if needed
  if (includeToc) {
    const headings = sections
      .filter(s => s.type === 'heading')
      .map(s => ({ text: s.content.text, level: s.content.level }));
    
    if (headings.length > 0) {
      doc += tableOfContents(headings);
    }
  }
  
  // Generate sections
  for (const section of sections) {
    switch (section.type) {
      case 'heading':
        doc += heading(section.content.text, section.content.level);
        break;
      case 'paragraph':
        doc += paragraph(section.content);
        break;
      case 'code':
        doc += codeBlock(section.content.code, section.content.language);
        break;
      case 'list':
        if (section.content.ordered) {
          doc += orderedList(section.content.items, section.content.indent || 0);
        } else {
          doc += unorderedList(section.content.items, section.content.indent || 0);
        }
        break;
      case 'table':
        doc += table(section.content.headers, section.content.rows);
        break;
      case 'blockquote':
        doc += blockquote(section.content);
        break;
      case 'hr':
        doc += horizontalRule();
        break;
      default:
        // Raw content
        doc += section.content + '\n\n';
    }
  }
  
  return doc;
}

/**
 * Counts the number of lines in a markdown document
 * @param {string} markdown - The markdown content
 * @returns {number} - Number of lines
 */
export function countLines(markdown) {
  return markdown.split('\n').length;
}

/**
 * Checks if a document should have a table of contents (>100 lines)
 * @param {string} markdown - The markdown content
 * @returns {boolean} - True if TOC is recommended
 */
export function shouldHaveToc(markdown) {
  return countLines(markdown) > 100;
}
