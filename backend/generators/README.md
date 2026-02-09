# MSME Phase-1 Documentation Generators

Automated documentation generation system for the MSME Smart Logistics platform.

## Overview

This system generates implementation-ready documentation from a single source of truth (system definition). It ensures consistency, completeness, and adherence to Phase-1 scope constraints.

## Architecture

```
generators/
├── src/
│   ├── index.js                    # Main entry point
│   ├── data/
│   │   └── system-definition.js    # Single source of truth
│   ├── generators/
│   │   └── agents-readme-generator.js  # Example generator
│   └── utils/
│       ├── file-writer.js          # Safe file writing with isolation
│       ├── markdown-template.js    # Markdown formatting utilities
│       └── validator.js            # Documentation validation
├── package.json
└── README.md
```

## Installation

```bash
cd msme-smart-logistics/backend/generators
npm install
```

## Usage

### Generate All Documentation

```bash
npm run generate
```

This will:
1. Load the system definition
2. Run all generators
3. Write documentation files to appropriate directories
4. Validate generated content

### Run Tests

```bash
npm test
```

### Run Tests in Watch Mode

```bash
npm test:watch
```

## System Definition

The system definition (`src/data/system-definition.js`) is the single source of truth containing:

- **Database Tables**: Fixed schema (msmes, warehouses, vehicles, drivers, shipments)
- **Events**: Complete event vocabulary with categories and consumers
- **Roles**: RBAC model with permissions
- **Agents**: Agent specifications with events and actions

## Generators

### Implemented

- ✅ **agents-readme-generator.js**: Generates `/backend/agents/README.md`

### To Be Implemented

- ⏳ **events-generator.js**: Generate `/docs/events.md`
- ⏳ **security-generator.js**: Generate `/docs/security.md`
- ⏳ **workflow-generator.js**: Generate `/docs/workflow.md`
- ⏳ **monitoring-agent-generator.js**: Generate `/backend/agents/monitoring-agent.md`
- ⏳ **exception-agent-generator.js**: Generate `/backend/agents/exception-resolution-agent.md`
- ⏳ **audit-agent-generator.js**: Generate `/backend/agents/audit-agent.md`
- ⏳ **api-generators**: Generate API contract documentation

## Utilities

### file-writer.js

Safe file writing with directory isolation:

```javascript
import { writeFile, isPathAllowed } from './utils/file-writer.js';

// Only allows writing to /docs/, /backend/agents/, /backend/api/
writeFile('msme-smart-logistics/docs/events.md', content);

// Rejects writes to /backend/schema/ and /frontend/
writeFile('msme-smart-logistics/backend/schema/schema.md', content); // Throws error
```

### markdown-template.js

Markdown formatting utilities:

```javascript
import { heading, paragraph, codeBlock, table } from './utils/markdown-template.js';

let doc = '';
doc += heading('Title', 1);
doc += paragraph('This is a paragraph.');
doc += codeBlock('const x = 1;', 'javascript');
doc += table(['Name', 'Age'], [['Alice', '30'], ['Bob', '25']]);
```

### validator.js

Documentation validation:

```javascript
import { validateEventDocumentation, validatePhase1Scope } from './utils/validator.js';

const result = validateEventDocumentation(event);
if (!result.valid) {
  console.error('Validation errors:', result.errors);
}
```

## Adding a New Generator

1. Create generator file in `src/generators/`:

```javascript
// src/generators/my-generator.js
export function generateMyDoc(systemDef) {
  let content = '';
  // Use markdown-template utilities to build content
  content += heading('My Document', 1);
  content += paragraph('Generated content...');
  return content;
}
```

2. Add tests:

```javascript
// src/generators/my-generator.test.js
import { generateMyDoc } from './my-generator.js';

test('should generate valid markdown', () => {
  const result = generateMyDoc(mockSystemDef);
  expect(result).toContain('# My Document');
});
```

3. Register in `src/index.js`:

```javascript
import { generateMyDoc } from './generators/my-generator.js';

generateDocument(
  generateMyDoc,
  'msme-smart-logistics/docs/my-doc.md',
  'My Document'
);
```

## Design Principles

### 1. Single Source of Truth

All documentation is generated from `system-definition.js`. Changes to the system are made there, then documentation is regenerated.

### 2. Directory Isolation

Generators can only write to allowed directories:
- ✅ `/docs/`
- ✅ `/backend/agents/`
- ✅ `/backend/api/`
- ❌ `/backend/schema/` (forbidden)
- ❌ `/frontend/` (forbidden)

### 3. Phase-1 Scope Enforcement

Validators check that generated documentation:
- Contains no AI/ML or optimization features
- Marks future enhancements as post-Phase-1
- Uses only deterministic, rule-based logic

### 4. Consistency

All generators use the same markdown utilities, ensuring consistent formatting across all documents.

### 5. Testability

Every generator has unit tests verifying:
- Valid markdown generation
- Required sections present
- Correct data from system definition
- Proper formatting

## Validation

Generated documentation is automatically validated for:

- **Completeness**: All required sections present
- **Consistency**: Cross-references valid (events, roles, APIs)
- **Phase-1 Scope**: No forbidden advanced features
- **Formatting**: Consistent markdown structure
- **Examples**: Concrete examples provided

## Current Status

### ✅ Complete

- Utility modules (file-writer, markdown-template, validator)
- System definition structure
- Main orchestrator
- Example generator (agents-readme)
- Test infrastructure

### 🚧 In Progress

- Additional generators for all documentation types
- Comprehensive validation rules
- Integration tests

### 📋 Planned

- Property-based tests for generators
- Documentation diff tool
- Incremental regeneration
- Template customization

## Contributing

When adding new generators:

1. Follow the existing generator pattern
2. Use markdown-template utilities for consistency
3. Add comprehensive unit tests
4. Update system definition if needed
5. Register generator in main index.js
6. Update this README

## License

Internal use only - MSME Smart Logistics Platform
