/**
 * Micro Template Engine for k6 Bundle
 *
 * Replaces Handlebars with a lightweight, browser-compatible implementation
 * Supports: variables, conditionals, loops, helpers
 * No dependencies - Pure JavaScript
 */

export class MicroTemplateEngine {
  constructor() {
    this.helpers = {};
    this.registerDefaultHelpers();
  }

  /**
   * Register a helper function
   */
  registerHelper(name, fn) {
    this.helpers[name] = fn;
  }

  /**
   * Main rendering function - processes template with data
   * Uses multi-pass approach for clean separation of concerns
   */
  render(template, data) {
    const context = { ...data, helpers: this.helpers };

    let result = template;

    // Process in order: loops → conditionals → helpers → raw variables → variables
    result = this.processEach(result, context);
    result = this.processIf(result, context);
    result = this.processHelpers(result, context);
    result = this.processRawVariables(result, context);
    result = this.processVariables(result, context);

    return result;
  }

  /**
   * Process {{#each collection}}...{{/each}} loops
   * Handles nested loops by matching balanced blocks
   */
  processEach(template, context) {
    let result = template;
    let hasMatch = true;

    // Keep processing until no more {{#each}} blocks found
    // This handles nested loops correctly
    while (hasMatch) {
      hasMatch = false;
      const startRegex = /\{\{#each\s+([^\}]+)\}\}/;
      const match = result.match(startRegex);

      if (match) {
        const startPos = match.index;
        const path = match[1].trim();
        const startTag = match[0];

        // Find matching {{/each}} by counting nesting level
        let depth = 1;
        let pos = startPos + startTag.length;
        let endPos = -1;

        while (pos < result.length && depth > 0) {
          const remaining = result.slice(pos);
          const nextStart = remaining.match(/\{\{#each\s+/);
          const nextEnd = remaining.match(/\{\{\/each\}\}/);

          const nextStartPos = nextStart ? pos + nextStart.index : Infinity;
          const nextEndPos = nextEnd ? pos + nextEnd.index : Infinity;

          if (nextEndPos < nextStartPos) {
            // Found closing tag first
            depth--;
            if (depth === 0) {
              endPos = nextEndPos;
              break;
            }
            pos = nextEndPos + 9; // Length of {{/each}}
          } else if (nextStartPos < Infinity) {
            // Found opening tag first
            depth++;
            pos = nextStartPos + 7; // Length of {{#each
          } else {
            // No more tags found
            break;
          }
        }

        if (endPos !== -1) {
          // Extract body between start and end tags
          const bodyStart = startPos + startTag.length;
          const body = result.slice(bodyStart, endPos);
          const fullMatch = result.slice(startPos, endPos + 9); // Include {{/each}}

          // Process collection
          const collection = this.resolvePath(path, context);

          let replacement = '';
          if (collection && Array.isArray(collection)) {
            replacement = collection.map((item, index) => {
              // Create context for each iteration
              const itemContext = {
                ...context,
                ...(typeof item === 'object' && item !== null ? item : {}),
                this: item,
                '@index': index,
                '@first': index === 0,
                '@last': index === collection.length - 1
              };

              // Recursively render body for this item
              return this.render(body, itemContext);
            }).join('');
          }

          result = result.slice(0, startPos) + replacement + result.slice(endPos + 9);
          hasMatch = true;
        }
      }
    }

    return result;
  }

  /**
   * Process {{#if condition}}...{{else}}...{{/if}} conditionals
   */
  processIf(template, context) {
    const ifRegex = /\{\{#if\s+([^\}]+)\}\}([\s\S]*?)(?:\{\{else\}\}([\s\S]*?))?\{\{\/if\}\}/g;

    return template.replace(ifRegex, (match, condition, trueBranch, falseBranch = '') => {
      try {
        const result = this.evaluateCondition(condition.trim(), context);
        return result ? trueBranch : falseBranch;
      } catch (e) {
        console.warn('Conditional evaluation error:', condition, e);
        return '';
      }
    });
  }

  /**
   * Process helper functions
   * Supports: {{helperName arg1 arg2}} and {{(helperName arg1 arg2)}}
   * Now with proper nested parenthesis handling
   */
  processHelpers(template, context) {
    // Match helper functions - capture everything up to }} as arguments
    const helperRegex = /\{\{(\w+)\s+(.+?)\}\}/gs;
    let lastIndex = 0;
    let output = '';

    let match;
    while ((match = helperRegex.exec(template)) !== null) {
      const helperName = match[1];
      let argsString = match[2];

      // Add unmatched text before this match
      output += template.slice(lastIndex, match.index);
      lastIndex = helperRegex.lastIndex;

      if (!this.helpers[helperName]) {
        // Not a helper, will be processed as variable
        output += match[0];
        continue;
      }

      try {
        // Parse arguments
        const args = this.parseArguments(argsString.trim(), context);

        // Execute helper
        const helperResult = this.helpers[helperName](...args);

        // Add result to output
        output += helperResult !== undefined && helperResult !== null ? String(helperResult) : '';
      } catch (e) {
        console.warn('Helper execution error:', helperName, e);
        output += '';
      }
    }

    // Add remaining template after last match
    output += template.slice(lastIndex);

    return output;
  }

  /**
   * Process raw/unescaped variables: {{{variableName}}}
   * Triple braces are used for raw output (no escaping) - similar to Handlebars
   */
  processRawVariables(template, context) {
    const rawVarRegex = /\{\{\{([^\{\}#\/\(]+?)\}\}\}/g;

    return template.replace(rawVarRegex, (match, path) => {
      try {
        const value = this.resolvePath(path.trim(), context);
        return value !== undefined && value !== null ? String(value) : '';
      } catch (e) {
        console.warn('Raw variable resolution error:', path, e);
        return '';
      }
    });
  }

  /**
   * Process simple variables: {{variableName}} or {{object.property}}
   */
  processVariables(template, context) {
    const varRegex = /\{\{([^\{\}#\/\(]+?)\}\}/g;

    return template.replace(varRegex, (match, path) => {
      try {
        const value = this.resolvePath(path.trim(), context);
        return value !== undefined && value !== null ? String(value) : '';
      } catch (e) {
        console.warn('Variable resolution error:', path, e);
        return '';
      }
    });
  }

  /**
   * Resolve dot-notation paths: "keyMetrics.avgResponseTime"
   */
  resolvePath(path, context) {
    const parts = path.split('.');
    let current = context;

    for (const part of parts) {
      if (current === undefined || current === null) {
        return undefined;
      }
      current = current[part];
    }

    return current;
  }

  /**
   * Evaluate conditions for {{#if}}
   * Supports: simple paths and helper expressions
   */
  evaluateCondition(condition, context) {
    // Handle subexpression: (eq status 'PASSED')
    if (condition.startsWith('(') && condition.endsWith(')')) {
      const inner = condition.slice(1, -1);
      const parts = this.parseArguments(inner, context);

      if (parts.length > 0 && this.helpers[parts[0]]) {
        const helperName = parts[0];
        const args = parts.slice(1);
        return this.helpers[helperName](...args);
      }
    }

    // Simple path lookup
    const value = this.resolvePath(condition, context);
    return !!value; // Truthy check
  }

  /**
   * Parse function arguments from string
   * Handles: space-separated values, quoted strings, numbers, paths, subexpressions
   */
  parseArguments(argsString, context) {
    const args = [];
    let i = 0;

    while (i < argsString.length) {
      // Skip whitespace
      while (i < argsString.length && /\s/.test(argsString[i])) {
        i++;
      }

      if (i >= argsString.length) break;

      // Check for subexpression (helper call wrapped in parens)
      if (argsString[i] === '(') {
        // Find matching closing paren
        let depth = 1;
        let start = i + 1;
        i++;

        while (i < argsString.length && depth > 0) {
          if (argsString[i] === '(') depth++;
          else if (argsString[i] === ')') depth--;
          if (depth > 0) i++;
        }

        if (depth === 0) {
          // Extract subexpression content
          const subexpr = argsString.slice(start, i);
          i++; // Move past closing paren

          // Parse and evaluate subexpression
          const parts = subexpr.trim().split(/\s+/);
          if (parts.length > 0 && this.helpers[parts[0]]) {
            const helperName = parts[0];
            const helperArgs = this.parseArguments(parts.slice(1).join(' '), context);
            const result = this.helpers[helperName](...helperArgs);
            args.push(result);
          } else {
            args.push(undefined);
          }
        }
        continue;
      }

      // Check for quoted string
      if (argsString[i] === "'" || argsString[i] === '"') {
        const quote = argsString[i];
        const start = i + 1;
        i++;

        // Find closing quote
        while (i < argsString.length && argsString[i] !== quote) {
          i++;
        }

        const str = argsString.slice(start, i);
        args.push(str);
        i++; // Move past closing quote
        continue;
      }

      // Regular token (path, number, or literal)
      const start = i;
      while (i < argsString.length && !/[\s()'"]/.test(argsString[i])) {
        i++;
      }

      const token = argsString.slice(start, i);

      // Try to resolve as path first
      const resolved = this.resolvePath(token, context);
      if (resolved !== undefined) {
        args.push(resolved);
      } else if (!isNaN(token) && token !== '') {
        // Parse as number
        args.push(Number(token));
      } else {
        // Keep as literal string
        args.push(token);
      }
    }

    return args;
  }

  /**
   * Register default helpers (from template-renderer.js)
   */
  registerDefaultHelpers() {
    // Comparison helpers
    this.registerHelper('eq', (a, b) => a === b);
    this.registerHelper('gt', (a, b) => a > b);
    this.registerHelper('lt', (a, b) => a < b);
    this.registerHelper('gte', (a, b) => a >= b);
    this.registerHelper('lte', (a, b) => a <= b);

    // Format duration (milliseconds)
    this.registerHelper('formatDuration', (ms) => {
      if (ms === undefined || ms === null) return 'N/A';
      if (ms < 1) return `${(ms * 1000).toFixed(2)}µs`;
      if (ms < 1000) return `${ms.toFixed(2)}ms`;
      if (ms < 60000) return `${(ms / 1000).toFixed(2)}s`;
      if (ms < 3600000) return `${(ms / 60000).toFixed(2)}min`;
      return `${(ms / 3600000).toFixed(2)}h`;
    });

    // Format percentage
    this.registerHelper('formatPercentage', (value) => {
      if (value === undefined || value === null) return 'N/A';
      return `${value.toFixed(1)}%`;
    });

    // Format rate (per second)
    this.registerHelper('formatRate', (rate) => {
      if (rate === undefined || rate === null) return 'N/A';
      if (rate < 1) return `${rate.toFixed(4)}/s`;
      if (rate < 1000) return `${rate.toFixed(2)}/s`;
      return `${(rate / 1000).toFixed(2)}k/s`;
    });

    // Format bytes
    this.registerHelper('formatBytes', (bytes) => {
      if (bytes === undefined || bytes === null) return 'N/A';
      if (bytes === 0) return '0 B';
      const k = 1024;
      const sizes = ['B', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    });

    // Format generic value
    this.registerHelper('formatValue', (value) => {
      if (value === undefined || value === null) return 'N/A';
      if (typeof value === 'number') {
        return value.toFixed(2);
      }
      return value;
    });

    // Lookup helper for dynamic property access
    this.registerHelper('lookup', (obj, field) => {
      if (!obj || field === undefined) return undefined;
      return obj[field];
    });

    // JSON stringify helper
    this.registerHelper('json', (context) => {
      return JSON.stringify(context);
    });
  }
}

export default MicroTemplateEngine;
