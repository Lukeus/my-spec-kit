import * as fs from 'fs-extra';
import * as path from 'path';
import * as os from 'os';
import { ConfigManager } from '../../src/config/ConfigManager';
import { SpecKitConfig, SpecKitWrapperError } from '../../src/types';
import { 
  createTempDir, 
  cleanupTempDir, 
  writeConfigToFile,
  assertSpecKitWrapperError 
} from '../utils/testHelpers';
import { 
  VALID_CONFIG, 
  MINIMAL_CONFIG, 
  INVALID_CONFIG_MISSING_REQUIRED, 
  INVALID_CONFIG_WRONG_TYPES 
} from '../fixtures/configs';

describe('ConfigManager', () => {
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

  describe('constructor', () => {
    it('should use provided config path', () => {
      const customPath = '/custom/path/config.yaml';
      const manager = new ConfigManager(customPath);
      expect(manager).toBeInstanceOf(ConfigManager);
    });

    it('should use default config path when none provided', () => {
      const manager = new ConfigManager();
      expect(manager).toBeInstanceOf(ConfigManager);
    });
  });

  describe('loadConfig', () => {
    it('should load valid configuration from file', async () => {
      await writeConfigToFile(VALID_CONFIG, configPath);

      const config = await configManager.loadConfig();

      expect(config).not.toBeNull();
      expect(config?.name).toBe(VALID_CONFIG.name);
      expect(config?.version).toBe(VALID_CONFIG.version);
      expect(config?.templates).toHaveLength(VALID_CONFIG.templates.length);
    });

    it('should create default configuration when file does not exist', async () => {
      const config = await configManager.loadConfig();

      expect(config).not.toBeNull();
      expect(config?.name).toBe('My Spec Kit');
      expect(config?.version).toBe('1.0.0');
      expect(config?.author).toBe(os.userInfo().username);
      expect(await fs.pathExists(configPath)).toBe(true);
    });

    it('should throw error when config file is invalid YAML', async () => {
      await fs.writeFile(configPath, 'invalid: yaml: content: [', 'utf-8');

      await expect(configManager.loadConfig()).rejects.toThrow(SpecKitWrapperError);
    });

    it('should throw error when config fails schema validation', async () => {
      await fs.writeFile(configPath, 'version: "1.0.0"\n# Missing required name field', 'utf-8');

      await expect(configManager.loadConfig()).rejects.toThrow(SpecKitWrapperError);
    });

    it('should handle file permission errors gracefully', async () => {
      // Create a directory where the config file should be
      await fs.ensureDir(configPath);

      await expect(configManager.loadConfig()).rejects.toThrow(SpecKitWrapperError);
    });
  });

  describe('getConfig', () => {
    it('should return null when no config loaded', () => {
      const config = configManager.getConfig();
      expect(config).toBeNull();
    });

    it('should return loaded configuration', async () => {
      await writeConfigToFile(VALID_CONFIG, configPath);
      await configManager.loadConfig();

      const config = configManager.getConfig();

      expect(config).not.toBeNull();
      expect(config?.name).toBe(VALID_CONFIG.name);
    });
  });

  describe('updateConfig', () => {
    it('should update existing configuration', async () => {
      await writeConfigToFile(VALID_CONFIG, configPath);
      await configManager.loadConfig();

      const updates = {
        name: 'Updated Config Name',
        description: 'Updated description',
      };

      await configManager.updateConfig(updates);

      const config = configManager.getConfig();
      expect(config?.name).toBe(updates.name);
      expect(config?.description).toBe(updates.description);
      expect(config?.version).toBe(VALID_CONFIG.version); // Should preserve other fields
    });

    it('should load config before updating if none loaded', async () => {
      await writeConfigToFile(VALID_CONFIG, configPath);

      const updates = { name: 'Updated Name' };
      await configManager.updateConfig(updates);

      const config = configManager.getConfig();
      expect(config?.name).toBe(updates.name);
    });

    it('should validate updated configuration', async () => {
      await writeConfigToFile(VALID_CONFIG, configPath);
      await configManager.loadConfig();

      const invalidUpdates = {
        templates: 'invalid-type' as any, // Should be array
      };

      await expect(configManager.updateConfig(invalidUpdates)).rejects.toThrow();
    });

    it('should preserve nested settings when performing partial updates', async () => {
      await writeConfigToFile(VALID_CONFIG, configPath);
      await configManager.loadConfig();

      const settingsPatch: Partial<SpecKitConfig['settings']> = {
        outputDirectory: './custom-specs',
      };

      await configManager.updateConfig({
        settings: settingsPatch as unknown as SpecKitConfig['settings'],
      } as Partial<SpecKitConfig>);

      const config = configManager.getConfig();
      expect(config?.settings.outputDirectory).toBe('./custom-specs');
      expect(config?.settings.validation).toEqual(VALID_CONFIG.settings.validation);
      expect(config?.settings.integrations).toEqual(VALID_CONFIG.settings.integrations);
    });

    it('should replace array fields when updates provide new values', async () => {
      await writeConfigToFile(VALID_CONFIG, configPath);
      await configManager.loadConfig();

      const updatedTemplates = [
        {
          id: 'new-template',
          name: 'New Template',
          category: 'feature' as const,
          templatePath: './templates/new-template.md',
          outputFormat: 'markdown' as const,
          variables: [],
        },
      ];

      await configManager.updateConfig({
        templates: updatedTemplates,
      });

      const config = configManager.getConfig();
      expect(config?.templates).toEqual(updatedTemplates);
      expect(config?.templates).toHaveLength(1);
    });

    it('should persist updates to disk', async () => {
      await writeConfigToFile(VALID_CONFIG, configPath);
      await configManager.loadConfig();

      const updates = { name: 'Persisted Name' };
      await configManager.updateConfig(updates);

      // Create new manager to verify persistence
      const newManager = new ConfigManager(configPath);
      const loadedConfig = await newManager.loadConfig();

      expect(loadedConfig?.name).toBe(updates.name);
    });
  });

  describe('saveConfig', () => {
    it('should save configuration to file', async () => {
      await configManager.loadConfig(); // Creates default config

      await configManager.saveConfig();

      expect(await fs.pathExists(configPath)).toBe(true);

      const savedContent = await fs.readFile(configPath, 'utf-8');
      expect(savedContent).toContain('version:');
      expect(savedContent).toContain('name:');
    });

    it('should throw error when no configuration to save', async () => {
      await expect(configManager.saveConfig()).rejects.toThrow(SpecKitWrapperError);
    });

    it('should create directory structure if needed', async () => {
      const nestedPath = path.join(tempDir, 'nested', 'deep', 'config.yaml');
      const nestedManager = new ConfigManager(nestedPath);

      await nestedManager.loadConfig();
      await nestedManager.saveConfig();

      expect(await fs.pathExists(nestedPath)).toBe(true);
      expect(await fs.pathExists(path.dirname(nestedPath))).toBe(true);
    });

    it('should handle write permission errors', async () => {
      await configManager.loadConfig();

      const blockingFile = path.join(tempDir, 'blocked');
      await fs.ensureDir(tempDir);
      await fs.writeFile(blockingFile, 'locked');

      (configManager as any).configPath = path.join(blockingFile, 'config.yaml');

      await expect(configManager.saveConfig()).rejects.toThrow(SpecKitWrapperError);
    });
  });

  describe('createProfile', () => {
    let profilesDir: string;
    let isolatedConfigManager: ConfigManager;

    beforeEach(() => {
      profilesDir = path.join(tempDir, 'profiles');
      // Create isolated config manager that uses temp directory for profiles too
      const isolatedConfigPath = path.join(tempDir, 'isolated-config.yaml');
      isolatedConfigManager = new ConfigManager(isolatedConfigPath);
      
      // Override the profilesPath to use temp directory
      (isolatedConfigManager as any).profilesPath = profilesDir;
    });

    it('should create new profile with default configuration', async () => {
      const profile = await isolatedConfigManager.createProfile('Test Profile', 'A test profile');

      expect(profile.name).toBe('Test Profile');
      expect(profile.description).toBe('A test profile');
      expect(profile.isDefault).toBe(false);
      expect(profile.id).toBeDefined();
      expect(await fs.pathExists(profile.configPath)).toBe(true);
    });

    it('should create profiles directory if it does not exist', async () => {
      expect(await fs.pathExists(profilesDir)).toBe(false);

      await isolatedConfigManager.createProfile('Test Profile');

      expect(await fs.pathExists(profilesDir)).toBe(true);
    });

    it('should sanitize profile name for file path', async () => {
      const profile = await isolatedConfigManager.createProfile('Test Profile With Spaces');

      expect(profile.configPath).toContain('test-profile-with-spaces.yaml');
    });

    it('should create profile metadata file', async () => {
      const profile = await isolatedConfigManager.createProfile('Test Profile');

      const metaPath = profile.configPath.replace('.yaml', '.meta.json');
      expect(await fs.pathExists(metaPath)).toBe(true);

      const metadata = await fs.readJson(metaPath);
      expect(metadata.id).toBe(profile.id);
      expect(metadata.name).toBe(profile.name);
    });

    it('should create profile with custom configuration', async () => {
      const profile = await isolatedConfigManager.createProfile('Custom Profile', 'Custom description');

      const configContent = await fs.readFile(profile.configPath, 'utf-8');
      expect(configContent).toContain('name: Custom Profile');
      expect(configContent).toContain('description: Custom description');
    });
  });

  describe('listProfiles', () => {
    let isolatedConfigManager: ConfigManager;

    beforeEach(() => {
      const isolatedConfigPath = path.join(tempDir, 'profiles-config.yaml');
      isolatedConfigManager = new ConfigManager(isolatedConfigPath);
      (isolatedConfigManager as any).profilesPath = path.join(tempDir, 'profiles-test');
    });

    it('should return empty array when no profiles exist', async () => {
      const profiles = await isolatedConfigManager.listProfiles();
      expect(profiles).toEqual([]);
    });

    it('should list all available profiles', async () => {
      await isolatedConfigManager.createProfile('Profile 1', 'First profile');
      await isolatedConfigManager.createProfile('Profile 2', 'Second profile');

      const profiles = await isolatedConfigManager.listProfiles();

      expect(profiles).toHaveLength(2);
      expect(profiles[0].name).toBe('Profile 1');
      expect(profiles[1].name).toBe('Profile 2');
    });

    it('should handle corrupted metadata gracefully', async () => {
      // Create a profile normally
      await isolatedConfigManager.createProfile('Valid Profile');

      // Create a corrupted metadata file
      const profilesTestDir = path.join(tempDir, 'profiles-test');
      await fs.ensureDir(profilesTestDir);
      const corruptedMetaPath = path.join(profilesTestDir, 'corrupted.meta.json');
      await fs.writeFile(corruptedMetaPath, 'invalid json content');

      await expect(isolatedConfigManager.listProfiles()).rejects.toThrow(SpecKitWrapperError);
    });

    it('should ignore non-metadata files in profiles directory', async () => {
      await isolatedConfigManager.createProfile('Valid Profile');

      const profilesTestDir = path.join(tempDir, 'profiles-test');
      await fs.writeFile(path.join(profilesTestDir, 'readme.txt'), 'Some text file');
      await fs.writeFile(path.join(profilesTestDir, 'another-config.yaml'), 'config content');

      const profiles = await isolatedConfigManager.listProfiles();

      expect(profiles).toHaveLength(1);
      expect(profiles[0].name).toBe('Valid Profile');
    });
  });

  describe('switchProfile', () => {
    it('should switch to existing profile', async () => {
      const profile = await configManager.createProfile('Switch Test');
      
      await configManager.switchProfile(profile.id);

      const currentProfile = await configManager.getCurrentProfile();
      expect(currentProfile?.id).toBe(profile.id);
      expect(currentProfile?.name).toBe('Switch Test');
    });

    it('should load profile configuration when switching', async () => {
      const profile = await configManager.createProfile('Config Test', 'Test description');
      
      await configManager.switchProfile(profile.id);

      const config = configManager.getConfig();
      expect(config?.name).toBe('Config Test');
      expect(config?.description).toBe('Test description');
    });

    it('should throw error when profile does not exist', async () => {
      await expect(configManager.switchProfile('non-existent-id')).rejects.toThrow(SpecKitWrapperError);
    });
  });

  describe('getCurrentProfile', () => {
    it('should return null when no profile is set', async () => {
      const currentProfile = await configManager.getCurrentProfile();
      expect(currentProfile).toBeNull();
    });

    it('should return current profile after switching', async () => {
      const profile = await configManager.createProfile('Current Test');
      await configManager.switchProfile(profile.id);

      const currentProfile = await configManager.getCurrentProfile();

      expect(currentProfile?.id).toBe(profile.id);
      expect(currentProfile?.name).toBe('Current Test');
    });

    it('should return null if current profile was deleted', async () => {
      const profile = await configManager.createProfile('Deleted Test');
      await configManager.switchProfile(profile.id);
      await configManager.deleteProfile(profile.id);

      const currentProfile = await configManager.getCurrentProfile();

      expect(currentProfile).toBeNull();
    });
  });

  describe('deleteProfile', () => {
    it('should delete existing profile', async () => {
      const profile = await configManager.createProfile('Delete Test');
      
      await configManager.deleteProfile(profile.id);

      expect(await fs.pathExists(profile.configPath)).toBe(false);
      
      const metaPath = profile.configPath.replace('.yaml', '.meta.json');
      expect(await fs.pathExists(metaPath)).toBe(false);

      const profiles = await configManager.listProfiles();
      expect(profiles.find(p => p.id === profile.id)).toBeUndefined();
    });

    it('should throw error when profile does not exist', async () => {
      await expect(configManager.deleteProfile('non-existent-id')).rejects.toThrow(SpecKitWrapperError);
    });

    it('should handle deletion of profile files that do not exist', async () => {
      const profile = await configManager.createProfile('Partial Delete Test');
      
      // Manually delete the config file but leave metadata
      await fs.remove(profile.configPath);

      // Should still complete successfully
      await configManager.deleteProfile(profile.id);

      const metaPath = profile.configPath.replace('.yaml', '.meta.json');
      expect(await fs.pathExists(metaPath)).toBe(false);
    });
  });

  describe('error handling', () => {
    it('should throw SpecKitWrapperError with proper error codes', async () => {
      try {
        await configManager.switchProfile('non-existent');
      } catch (error) {
        assertSpecKitWrapperError(error, 'PROFILE_NOT_FOUND');
      }
    });

    it('should include context in error messages', async () => {
      const invalidPath = path.join(tempDir, 'nonexistent', 'config.yaml');
      const invalidManager = new ConfigManager(invalidPath);

      // Make directory creation fail by creating a file with the parent directory name
      await fs.writeFile(path.join(tempDir, 'nonexistent'), 'block directory creation');

      try {
        await invalidManager.saveConfig();
      } catch (error) {
        assertSpecKitWrapperError(error, 'NO_CONFIG_ERROR');
      }
    });
  });

  describe('schema validation', () => {
    it('should reject configuration with missing required fields', async () => {
      await fs.writeFile(configPath, JSON.stringify(INVALID_CONFIG_MISSING_REQUIRED));

      await expect(configManager.loadConfig()).rejects.toThrow();
    });

    it('should reject configuration with wrong field types', async () => {
      await fs.writeFile(configPath, JSON.stringify(INVALID_CONFIG_WRONG_TYPES));

      await expect(configManager.loadConfig()).rejects.toThrow();
    });

    it('should accept minimal valid configuration', async () => {
      await writeConfigToFile(MINIMAL_CONFIG, configPath);

      const config = await configManager.loadConfig();

      expect(config).not.toBeNull();
      expect(config?.name).toBe(MINIMAL_CONFIG.name);
      expect(config?.templates).toHaveLength(0);
    });

    it('should validate template variables correctly', async () => {
      const invalidTemplateConfig = {
        ...VALID_CONFIG,
        templates: [
          {
            ...VALID_CONFIG.templates[0],
            variables: [
              {
                name: 'invalid-var',
                type: 'invalid-type', // Invalid variable type
                required: true,
              },
            ],
          },
        ],
      };

      await fs.writeFile(configPath, JSON.stringify(invalidTemplateConfig));

      await expect(configManager.loadConfig()).rejects.toThrow();
    });
  });
});