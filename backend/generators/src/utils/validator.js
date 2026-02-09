/**
 * Documentation Validation Utilities
 * 
 * Provides utilities for checking documentation completeness and consistency.
 */

/**
 * Validates that a document contains required sections
 * @param {string} markdown - The markdown content
 * @param {Array<string>} requiredSections - Array of required section headings
 * @returns {{valid: boolean, missing: Array<string>}} - Validation result
 */
export function validateRequiredSections(markdown, requiredSections) {
  const missing = [];
  
  for (const section of requiredSections) {
    // Check for heading at any level
    const regex = new RegExp(`^#{1,6}\\s+${escapeRegex(section)}\\s*$`, 'm');
    if (!regex.test(markdown)) {
      missing.push(section);
    }
  }
  
  return {
    valid: missing.length === 0,
    missing,
  };
}

/**
 * Validates that event documentation contains required fields
 * @param {Object} event - Event object to validate
 * @returns {{valid: boolean, errors: Array<string>}} - Validation result
 */
export function validateEventDocumentation(event) {
  const errors = [];
  const requiredFields = ['name', 'description', 'schema', 'triggers', 'consumers'];
  
  for (const field of requiredFields) {
    if (!event[field]) {
      errors.push(`Missing required field: ${field}`);
    }
  }
  
  // Validate schema structure
  if (event.schema) {
    if (typeof event.schema !== 'object') {
      errors.push('Schema must be an object');
    } else {
      const requiredSchemaFields = ['eventId', 'eventType', 'timestamp', 'actor', 'payload'];
      for (const field of requiredSchemaFields) {
        if (!event.schema[field]) {
          errors.push(`Schema missing required field: ${field}`);
        }
      }
    }
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validates that role documentation contains required permissions
 * @param {Object} role - Role object to validate
 * @returns {{valid: boolean, errors: Array<string>}} - Validation result
 */
export function validateRoleDocumentation(role) {
  const errors = [];
  const requiredFields = ['name', 'permissions'];
  
  for (const field of requiredFields) {
    if (!role[field]) {
      errors.push(`Missing required field: ${field}`);
    }
  }
  
  if (role.permissions && !Array.isArray(role.permissions)) {
    errors.push('Permissions must be an array');
  }
  
  if (role.permissions && role.permissions.length === 0) {
    errors.push('Role must have at least one permission');
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validates that API endpoint documentation contains required fields
 * @param {Object} endpoint - Endpoint object to validate
 * @returns {{valid: boolean, errors: Array<string>}} - Validation result
 */
export function validateApiEndpointDocumentation(endpoint) {
  const errors = [];
  const requiredFields = [
    'path',
    'method',
    'allowedRoles',
    'requestSchema',
    'responseSchema',
    'eventsEmitted',
    'errorScenarios',
  ];
  
  for (const field of requiredFields) {
    if (!endpoint[field]) {
      errors.push(`Missing required field: ${field}`);
    }
  }
  
  // Validate method
  const validMethods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
  if (endpoint.method && !validMethods.includes(endpoint.method)) {
    errors.push(`Invalid HTTP method: ${endpoint.method}`);
  }
  
  // Validate allowedRoles is an array
  if (endpoint.allowedRoles && !Array.isArray(endpoint.allowedRoles)) {
    errors.push('allowedRoles must be an array');
  }
  
  // Validate eventsEmitted is an array
  if (endpoint.eventsEmitted && !Array.isArray(endpoint.eventsEmitted)) {
    errors.push('eventsEmitted must be an array');
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validates that agent specification contains required sections
 * @param {Object} agent - Agent object to validate
 * @returns {{valid: boolean, errors: Array<string>}} - Validation result
 */
export function validateAgentSpecification(agent) {
  const errors = [];
  const requiredFields = [
    'name',
    'purpose',
    'triggerEvents',
    'processingRules',
    'outputEvents',
    'errorHandling',
  ];
  
  for (const field of requiredFields) {
    if (!agent[field]) {
      errors.push(`Missing required field: ${field}`);
    }
  }
  
  // Validate triggerEvents is an array
  if (agent.triggerEvents && !Array.isArray(agent.triggerEvents)) {
    errors.push('triggerEvents must be an array');
  }
  
  // Validate outputEvents is an array
  if (agent.outputEvents && !Array.isArray(agent.outputEvents)) {
    errors.push('outputEvents must be an array');
  }
  
  // Validate statelessness constraint
  if (agent.stateless !== true) {
    errors.push('Agent must be explicitly marked as stateless');
  }
  
  // Validate no direct DB access
  if (agent.directDbAccess === true) {
    errors.push('Agent must not have direct database access');
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validates cross-references between documents
 * @param {Object} docs - Object containing all documentation
 * @returns {{valid: boolean, errors: Array<string>}} - Validation result
 */
export function validateCrossReferences(docs) {
  const errors = [];
  
  // Extract all event names from event catalog
  const eventNames = new Set();
  if (docs.events) {
    for (const event of docs.events) {
      if (event.name) {
        eventNames.add(event.name);
      }
    }
  }
  
  // Extract all role names from security doc
  const roleNames = new Set();
  if (docs.roles) {
    for (const role of docs.roles) {
      if (role.name) {
        roleNames.add(role.name);
      }
    }
  }
  
  // Validate API endpoints reference valid events
  if (docs.apiEndpoints) {
    for (const endpoint of docs.apiEndpoints) {
      if (endpoint.eventsEmitted) {
        for (const eventName of endpoint.eventsEmitted) {
          if (!eventNames.has(eventName)) {
            errors.push(
              `Inconsistent reference in API ${endpoint.path}: ` +
              `Event ${eventName} not found in event catalog`
            );
          }
        }
      }
      
      // Validate roles
      if (endpoint.allowedRoles) {
        for (const roleName of endpoint.allowedRoles) {
          if (!roleNames.has(roleName)) {
            errors.push(
              `Invalid role in API ${endpoint.path}: ` +
              `Role ${roleName} not defined`
            );
          }
        }
      }
    }
  }
  
  // Validate agents reference valid events
  if (docs.agents) {
    for (const agent of docs.agents) {
      if (agent.triggerEvents) {
        for (const eventName of agent.triggerEvents) {
          if (!eventNames.has(eventName)) {
            errors.push(
              `Inconsistent reference in agent ${agent.name}: ` +
              `Event ${eventName} not found in event catalog`
            );
          }
        }
      }
      
      if (agent.outputEvents) {
        for (const eventName of agent.outputEvents) {
          if (!eventNames.has(eventName)) {
            errors.push(
              `Inconsistent reference in agent ${agent.name}: ` +
              `Event ${eventName} not found in event catalog`
            );
          }
        }
      }
    }
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validates that documentation follows Phase-1 scope constraints
 * @param {string} markdown - The markdown content
 * @returns {{valid: boolean, violations: Array<string>}} - Validation result
 */
export function validatePhase1Scope(markdown) {
  const violations = [];
  const forbiddenTerms = [
    'machine learning',
    'ML model',
    'AI model',
    'neural network',
    'deep learning',
    'predictive analytics',
    'automated route optimization',
    'route optimization algorithm',
  ];
  
  const lowerContent = markdown.toLowerCase();
  
  for (const term of forbiddenTerms) {
    if (lowerContent.includes(term.toLowerCase())) {
      // Check if it's marked as post-Phase-1
      const termIndex = lowerContent.indexOf(term.toLowerCase());
      const contextStart = Math.max(0, termIndex - 100);
      const contextEnd = Math.min(lowerContent.length, termIndex + 100);
      const context = lowerContent.substring(contextStart, contextEnd);
      
      if (!context.includes('post-phase-1') && !context.includes('future enhancement')) {
        violations.push(
          `Found forbidden Phase-1 term: "${term}". ` +
          `Advanced features must be marked as post-Phase-1.`
        );
      }
    }
  }
  
  return {
    valid: violations.length === 0,
    violations,
  };
}

/**
 * Validates that documentation includes concrete examples
 * @param {string} markdown - The markdown content
 * @returns {{valid: boolean, warnings: Array<string>}} - Validation result
 */
export function validateExamplesPresence(markdown) {
  const warnings = [];
  
  // Check for code blocks (examples)
  const codeBlockCount = (markdown.match(/```/g) || []).length / 2;
  
  if (codeBlockCount === 0) {
    warnings.push('No code examples found. Documentation should include concrete examples.');
  }
  
  // Check for "Example" headings
  const exampleHeadings = markdown.match(/^#{1,6}\s+.*Example.*$/gim) || [];
  
  if (exampleHeadings.length === 0) {
    warnings.push('No example sections found. Consider adding example sections.');
  }
  
  return {
    valid: warnings.length === 0,
    warnings,
  };
}

/**
 * Helper function to escape regex special characters
 * @param {string} str - String to escape
 * @returns {string} - Escaped string
 */
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Validates complete documentation set
 * @param {Object} docs - Complete documentation object
 * @returns {{valid: boolean, errors: Array<string>, warnings: Array<string>}} - Validation result
 */
export function validateCompleteDocumentation(docs) {
  const errors = [];
  const warnings = [];
  
  // Validate events
  if (docs.events) {
    for (const event of docs.events) {
      const result = validateEventDocumentation(event);
      if (!result.valid) {
        errors.push(...result.errors.map(e => `Event ${event.name}: ${e}`));
      }
    }
  }
  
  // Validate roles
  if (docs.roles) {
    for (const role of docs.roles) {
      const result = validateRoleDocumentation(role);
      if (!result.valid) {
        errors.push(...result.errors.map(e => `Role ${role.name}: ${e}`));
      }
    }
  }
  
  // Validate API endpoints
  if (docs.apiEndpoints) {
    for (const endpoint of docs.apiEndpoints) {
      const result = validateApiEndpointDocumentation(endpoint);
      if (!result.valid) {
        errors.push(...result.errors.map(e => `API ${endpoint.path}: ${e}`));
      }
    }
  }
  
  // Validate agents
  if (docs.agents) {
    for (const agent of docs.agents) {
      const result = validateAgentSpecification(agent);
      if (!result.valid) {
        errors.push(...result.errors.map(e => `Agent ${agent.name}: ${e}`));
      }
    }
  }
  
  // Validate cross-references
  const crossRefResult = validateCrossReferences(docs);
  if (!crossRefResult.valid) {
    errors.push(...crossRefResult.errors);
  }
  
  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
