import * as path from 'path';
import { EnvironmentValidator } from '../../src/lib/EnvironmentValidator';
import { ConfigManager } from '../../src/config/ConfigManager';
import { createTempDir, cleanupTempDir } from '../utils/testHelpers';

describe('EnvironmentValidator', () => {
  let tempDir: string;
  let configPath: string;
  let configManager: ConfigManager;

  beforeEach(async () => {
    tempDir = await createTempDir();
    configPath = path.join(tempDir, 'config.yaml');
    configManager = new ConfigManager(configPath);
  });

  afterEach(async () => {
    await cleanupTempDir(tempDir);
  });

  it('should pass validation when all checks succeed', async () => {
    const runCommand = jest.fn().mockResolvedValue(undefined);
    const ensureWritable = jest.fn().mockResolvedValue(undefined);

    const validator = new EnvironmentValidator(configManager, {
      runCommand,
      ensureWritable,
    });
    validator.registerDefaultChecks();

    const result = await validator.validate();

    expect(result.success).toBe(true);
    expect(runCommand).toHaveBeenNthCalledWith(1, 'specify', ['--version']);
    expect(runCommand).toHaveBeenNthCalledWith(2, 'git', ['rev-parse', '--is-inside-work-tree']);
    expect(ensureWritable).toHaveBeenCalledWith(path.dirname(configPath));
  });

  it('should surface descriptive error when Spec Kit CLI is missing', async () => {
    const runCommand = jest.fn().mockImplementation((command: string) => {
      if (command === 'specify') {
        return Promise.reject(new Error('spawn ENOENT'));
      }
      return Promise.resolve();
    });

    const validator = new EnvironmentValidator(configManager, {
      runCommand,
      ensureWritable: jest.fn().mockResolvedValue(undefined),
    });
    validator.registerDefaultChecks();

    await expect(validator.validateOrThrow()).rejects.toEqual(
      expect.objectContaining({ code: 'ENV_SPECIFY_MISSING' })
    );
  });

  it('should surface descriptive error when git repository is absent', async () => {
    const runCommand = jest.fn().mockImplementation((command: string) => {
      if (command === 'git') {
        return Promise.reject(new Error('fatal: not a git repository'));
      }
      return Promise.resolve();
    });

    const validator = new EnvironmentValidator(configManager, {
      runCommand,
      ensureWritable: jest.fn().mockResolvedValue(undefined),
    });
    validator.registerDefaultChecks();

    await expect(validator.validateOrThrow()).rejects.toEqual(
      expect.objectContaining({ code: 'ENV_GIT_MISSING' })
    );
  });

  it('should surface descriptive error when config directory is not writable', async () => {
    const ensureWritable = jest
      .fn()
      .mockRejectedValue(new Error('permission denied'));

    const validator = new EnvironmentValidator(configManager, {
      runCommand: jest.fn().mockResolvedValue(undefined),
      ensureWritable,
    });
    validator.registerDefaultChecks();

    await expect(validator.validateOrThrow()).rejects.toEqual(
      expect.objectContaining({ code: 'ENV_CONFIG_UNWRITABLE' })
    );
  });

  it('should expose default check descriptors with remediation guidance', async () => {
    const runCommand = jest.fn().mockResolvedValue(undefined);
    const ensureWritable = jest.fn().mockResolvedValue(undefined);

    const validator = new EnvironmentValidator(configManager, {
      runCommand,
      ensureWritable,
    });

    const descriptors = validator.getDefaultCheckDescriptors();

    expect(descriptors).toHaveLength(3);
    const ids = descriptors.map((d) => d.id);
    expect(ids).toEqual(expect.arrayContaining(['specify-cli', 'git-repository', 'config-writable']));
    descriptors.forEach((descriptor) => {
      expect(typeof descriptor.name).toBe('string');
      expect(typeof descriptor.description).toBe('string');
      expect(typeof descriptor.remediation).toBe('string');
    });

    for (const descriptor of descriptors) {
      await descriptor.run();
    }

    expect(runCommand).toHaveBeenCalledWith('specify', ['--version']);
    expect(runCommand).toHaveBeenCalledWith('git', ['rev-parse', '--is-inside-work-tree']);
    expect(ensureWritable).toHaveBeenCalledWith(path.dirname(configPath));
  });
});
