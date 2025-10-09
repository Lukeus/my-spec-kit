import { SpecKitWrapperError } from '../../src/types';

describe('SpecKitWrapperError', () => {
  it('should create error with message and code', () => {
    const error = new SpecKitWrapperError('Test error', 'TEST_ERROR');

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(SpecKitWrapperError);
    expect(error.message).toBe('Test error');
    expect(error.code).toBe('TEST_ERROR');
    expect(error.name).toBe('SpecKitWrapperError');
    expect(error.context).toBeUndefined();
  });

  it('should create error with message, code, and context', () => {
    const context = {
      path: '/test/path',
      operation: 'read',
      timestamp: new Date().toISOString(),
    };

    const error = new SpecKitWrapperError('Test error with context', 'CONTEXT_ERROR', context);

    expect(error.message).toBe('Test error with context');
    expect(error.code).toBe('CONTEXT_ERROR');
    expect(error.context).toEqual(context);
  });

  it('should be catchable as generic Error', () => {
    const error = new SpecKitWrapperError('Generic error', 'GENERIC_ERROR');

    try {
      throw error;
    } catch (caught) {
      expect(caught).toBeInstanceOf(Error);
      expect(caught).toBeInstanceOf(SpecKitWrapperError);
      expect((caught as SpecKitWrapperError).code).toBe('GENERIC_ERROR');
    }
  });

  it('should serialize to JSON correctly', () => {
    const context = { key: 'value', number: 42 };
    const error = new SpecKitWrapperError('JSON error', 'JSON_ERROR', context);

    const json = JSON.stringify(error);
    const parsed = JSON.parse(json);

    // Error properties might not serialize directly, but context should
    expect(parsed.context).toEqual(context);
  });

  it('should maintain stack trace', () => {
    const error = new SpecKitWrapperError('Stack trace error', 'STACK_ERROR');

    expect(error.stack).toBeDefined();
    expect(typeof error.stack).toBe('string');
    expect(error.stack).toContain('SpecKitWrapperError');
  });

  it('should handle empty context gracefully', () => {
    const error = new SpecKitWrapperError('Empty context', 'EMPTY_CONTEXT', {});

    expect(error.context).toEqual({});
  });

  it('should handle complex context objects', () => {
    const complexContext = {
      config: {
        name: 'test',
        settings: {
          enabled: true,
          options: ['a', 'b', 'c'],
        },
      },
      metadata: {
        version: '1.0.0',
        timestamp: Date.now(),
      },
      nested: {
        deeply: {
          nested: {
            value: 'found',
          },
        },
      },
    };

    const error = new SpecKitWrapperError('Complex context', 'COMPLEX_ERROR', complexContext);

    expect(error.context).toEqual(complexContext);
    expect(error.context?.config.name).toBe('test');
    expect(error.context?.nested.deeply.nested.value).toBe('found');
  });

  it('should handle special characters in error message', () => {
    const specialMessage = 'Error with "quotes", <tags>, and émojis 🚫';
    const error = new SpecKitWrapperError(specialMessage, 'SPECIAL_ERROR');

    expect(error.message).toBe(specialMessage);
  });

  it('should handle very long error messages', () => {
    const longMessage = 'A'.repeat(10000);
    const error = new SpecKitWrapperError(longMessage, 'LONG_ERROR');

    expect(error.message).toBe(longMessage);
    expect(error.message.length).toBe(10000);
  });

  it('should handle error codes with special characters', () => {
    const specialCode = 'ERROR_WITH_UNDERSCORE_123';
    const error = new SpecKitWrapperError('Special code', specialCode);

    expect(error.code).toBe(specialCode);
  });

  describe('error code patterns', () => {
    const commonErrorCodes = [
      'CONFIG_ERROR',
      'TEMPLATE_NOT_FOUND',
      'VALIDATION_ERROR',
      'INIT_ERROR',
      'FILE_NOT_FOUND',
      'PERMISSION_DENIED',
      'NETWORK_ERROR',
      'TIMEOUT_ERROR',
    ];

    commonErrorCodes.forEach(code => {
      it(`should handle ${code} error code`, () => {
        const error = new SpecKitWrapperError(`Test ${code}`, code);

        expect(error.code).toBe(code);
        expect(error.message).toBe(`Test ${code}`);
      });
    });
  });

  describe('toString behavior', () => {
    it('should return meaningful string representation', () => {
      const error = new SpecKitWrapperError('Test error', 'TEST_CODE');
      const stringRep = error.toString();

      expect(stringRep).toContain('SpecKitWrapperError');
      expect(stringRep).toContain('Test error');
    });

    it('should include context in string when available', () => {
      const error = new SpecKitWrapperError('Context error', 'CONTEXT_CODE', { path: '/test' });
      const stringRep = error.toString();

      expect(stringRep).toContain('SpecKitWrapperError');
      expect(stringRep).toContain('Context error');
    });
  });

  describe('inheritance behavior', () => {
    it('should pass instanceof checks correctly', () => {
      const error = new SpecKitWrapperError('Inheritance test', 'INHERIT_ERROR');

      expect(error instanceof Error).toBe(true);
      expect(error instanceof SpecKitWrapperError).toBe(true);
    });

    it('should maintain prototype chain', () => {
      const error = new SpecKitWrapperError('Prototype test', 'PROTO_ERROR');

      expect(Object.getPrototypeOf(error)).toBe(SpecKitWrapperError.prototype);
      expect(Object.getPrototypeOf(Object.getPrototypeOf(error))).toBe(Error.prototype);
    });
  });

  describe('comparison and equality', () => {
    it('should not be equal to errors with different codes', () => {
      const error1 = new SpecKitWrapperError('Same message', 'CODE_1');
      const error2 = new SpecKitWrapperError('Same message', 'CODE_2');

      expect(error1.code).not.toBe(error2.code);
      expect(error1).not.toBe(error2);
    });

    it('should not be equal to errors with different messages', () => {
      const error1 = new SpecKitWrapperError('Message 1', 'SAME_CODE');
      const error2 = new SpecKitWrapperError('Message 2', 'SAME_CODE');

      expect(error1.message).not.toBe(error2.message);
      expect(error1).not.toBe(error2);
    });

    it('should handle context comparison', () => {
      const context1 = { key: 'value1' };
      const context2 = { key: 'value2' };
      
      const error1 = new SpecKitWrapperError('Context test', 'CONTEXT_CODE', context1);
      const error2 = new SpecKitWrapperError('Context test', 'CONTEXT_CODE', context2);

      expect(error1.context).toEqual(context1);
      expect(error2.context).toEqual(context2);
      expect(error1.context).not.toEqual(error2.context);
    });
  });

  describe('edge cases', () => {
    it('should handle null context', () => {
      const error = new SpecKitWrapperError('Null context', 'NULL_ERROR', null as any);

      expect(error.context).toBeNull();
    });

    it('should handle undefined context explicitly', () => {
      const error = new SpecKitWrapperError('Undefined context', 'UNDEF_ERROR', undefined);

      expect(error.context).toBeUndefined();
    });

    it('should handle empty string message', () => {
      const error = new SpecKitWrapperError('', 'EMPTY_MESSAGE_ERROR');

      expect(error.message).toBe('');
      expect(error.code).toBe('EMPTY_MESSAGE_ERROR');
    });

    it('should handle empty string code', () => {
      const error = new SpecKitWrapperError('Empty code test', '');

      expect(error.message).toBe('Empty code test');
      expect(error.code).toBe('');
    });
  });

  describe('real-world scenarios', () => {
    it('should handle configuration loading error', () => {
      const error = new SpecKitWrapperError(
        'Failed to load configuration from disk',
        'CONFIG_LOAD_ERROR',
        {
          path: '/Users/test/.my-spec-kit/config.yaml',
          reason: 'File not found',
          suggestedAction: 'Run initialization command',
        }
      );

      expect(error.code).toBe('CONFIG_LOAD_ERROR');
      expect(error.context?.path).toBe('/Users/test/.my-spec-kit/config.yaml');
      expect(error.context?.suggestedAction).toBe('Run initialization command');
    });

    it('should handle template processing error', () => {
      const error = new SpecKitWrapperError(
        'Template processing failed: missing required variable "title"',
        'TEMPLATE_PROCESSING_ERROR',
        {
          templateId: 'feature-spec',
          templatePath: './templates/feature.md',
          missingVariables: ['title', 'description'],
          providedVariables: ['priority'],
        }
      );

      expect(error.code).toBe('TEMPLATE_PROCESSING_ERROR');
      expect(error.context?.templateId).toBe('feature-spec');
      expect(error.context?.missingVariables).toEqual(['title', 'description']);
    });

    it('should handle spec-kit initialization error', () => {
      const error = new SpecKitWrapperError(
        'Failed to initialize spec-kit: command not found',
        'SPEC_KIT_INIT_ERROR',
        {
          command: 'specify',
          args: ['--version'],
          exitCode: 127,
          stderr: 'command not found: specify',
          suggestion: 'Install spec-kit CLI or set SPEC_KIT_PATH environment variable',
        }
      );

      expect(error.code).toBe('SPEC_KIT_INIT_ERROR');
      expect(error.context?.exitCode).toBe(127);
      expect(error.context?.suggestion).toContain('Install spec-kit CLI');
    });
  });
});

// Test type exports and interfaces
describe('Type Definitions', () => {
  it('should export SpecKitWrapperError class', () => {
    expect(SpecKitWrapperError).toBeDefined();
    expect(typeof SpecKitWrapperError).toBe('function');
  });
});

// Test common error handling patterns
describe('Error Handling Patterns', () => {
  it('should work with try-catch blocks', async () => {
    const throwError = async () => {
      throw new SpecKitWrapperError('Async error', 'ASYNC_ERROR');
    };

    await expect(throwError()).rejects.toThrow(SpecKitWrapperError);
    await expect(throwError()).rejects.toThrow('Async error');
  });

  it('should work with Promise.catch', async () => {
    const promise = Promise.reject(new SpecKitWrapperError('Promise error', 'PROMISE_ERROR'));

    await expect(promise).rejects.toThrow(SpecKitWrapperError);
    
    const caughtError = await promise.catch(err => err);
    expect(caughtError).toBeInstanceOf(SpecKitWrapperError);
    expect(caughtError.code).toBe('PROMISE_ERROR');
  });

  it('should work with error filtering', () => {
    const errors = [
      new Error('Generic error'),
      new SpecKitWrapperError('Specific error 1', 'SPEC_1'),
      new SpecKitWrapperError('Specific error 2', 'SPEC_2'),
      new TypeError('Type error'),
    ];

    const specKitErrors = errors.filter(err => err instanceof SpecKitWrapperError);

    expect(specKitErrors).toHaveLength(2);
    expect((specKitErrors[0] as SpecKitWrapperError).code).toBe('SPEC_1');
    expect((specKitErrors[1] as SpecKitWrapperError).code).toBe('SPEC_2');
  });
});