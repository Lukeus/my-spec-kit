import { ASCIIArt } from '../../src/lib/ascii-art';
import chalk from 'chalk';

// Mock chalk to return predictable output
jest.mock('chalk', () => ({
  cyan: jest.fn((str: string) => `[CYAN]${str}[/CYAN]`),
  blue: jest.fn((str: string) => `[BLUE]${str}[/BLUE]`),
  gray: jest.fn((str: string) => `[GRAY]${str}[/GRAY]`),
  grey: jest.fn((str: string) => `[GRAY]${str}[/GRAY]`),
  magenta: jest.fn((str: string) => `[MAGENTA]${str}[/MAGENTA]`),
  green: jest.fn((str: string) => `[GREEN]${str}[/GREEN]`),
  red: jest.fn((str: string) => `[RED]${str}[/RED]`),
  yellow: jest.fn((str: string) => `[YELLOW]${str}[/YELLOW]`),
  bold: jest.fn((str: string) => `[BOLD]${str}[/BOLD]`),
}));

describe('ASCIIArt', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getLogo', () => {
    it('should return main logo with cyan coloring', () => {
      const logo = ASCIIArt.getLogo();

      expect(logo).toBeDefined();
      expect(logo).toContain('[CYAN]');
      expect(logo).toContain('My Spec Kit');
      expect(logo).toContain('AI-Powered Specification Generator');
      expect(chalk.cyan).toHaveBeenCalled();
      expect(chalk.blue).toHaveBeenCalled();
      expect(chalk.gray).toHaveBeenCalled();
    });

    it('should contain ASCII art characters', () => {
      const logo = ASCIIArt.getLogo();

      expect(logo).toContain('██');
      expect(logo).toContain('╗');
      expect(logo).toContain('║');
    });
  });

  describe('getCompactLogo', () => {
    it('should return compact logo with cyan coloring', () => {
      const logo = ASCIIArt.getCompactLogo();

      expect(logo).toBeDefined();
      expect(logo).toContain('[CYAN]');
      expect(logo).toContain('My Spec Kit');
      expect(chalk.cyan).toHaveBeenCalled();
      expect(chalk.blue).toHaveBeenCalled();
    });

    it('should be smaller than main logo', () => {
      const mainLogo = ASCIIArt.getLogo();
      const compactLogo = ASCIIArt.getCompactLogo();

      expect(compactLogo.length).toBeLessThan(mainLogo.length);
    });

    it('should contain box drawing characters', () => {
      const logo = ASCIIArt.getCompactLogo();

      expect(logo).toContain('╔');
      expect(logo).toContain('╗');
      expect(logo).toContain('║');
    });
  });

  describe('getAILogo', () => {
    it('should return AI-specific logo with magenta coloring', () => {
      const logo = ASCIIArt.getAILogo();

      expect(logo).toBeDefined();
      expect(logo).toContain('[MAGENTA]');
      expect(logo).toContain('AI-Powered Specification Generation');
      expect(chalk.magenta).toHaveBeenCalled();
      expect(chalk.blue).toHaveBeenCalled();
    });

    it('should contain AI-themed ASCII art', () => {
      const logo = ASCIIArt.getAILogo();

      expect(logo).toContain('█');
      expect(logo).toContain('╗');
      expect(logo).toContain('🤖');
    });
  });

  describe('banners', () => {
    it('should return success banner with green coloring', () => {
      const banner = ASCIIArt.getSuccessBanner();

      expect(banner).toBeDefined();
      expect(banner).toContain('[GREEN]');
      expect(banner).toContain('SUCCESS');
      expect(banner).toContain('✨');
      expect(chalk.green).toHaveBeenCalled();
    });

    it('should return error banner with red coloring', () => {
      const banner = ASCIIArt.getErrorBanner();

      expect(banner).toBeDefined();
      expect(banner).toContain('[RED]');
      expect(banner).toContain('ERROR');
      expect(banner).toContain('❌');
      expect(chalk.red).toHaveBeenCalled();
    });

    it('should return warning banner with yellow coloring', () => {
      const banner = ASCIIArt.getWarningBanner();

      expect(banner).toBeDefined();
      expect(banner).toContain('[YELLOW]');
      expect(banner).toContain('WARNING');
      expect(banner).toContain('⚠️');
      expect(chalk.yellow).toHaveBeenCalled();
    });

    it('should have consistent banner formatting', () => {
      const success = ASCIIArt.getSuccessBanner();
      const error = ASCIIArt.getErrorBanner();
      const warning = ASCIIArt.getWarningBanner();

      // All should contain border characters
      expect(success).toContain('╔');
      expect(error).toContain('╔');
      expect(warning).toContain('╔');

      expect(success).toContain('║');
      expect(error).toContain('║');
      expect(warning).toContain('║');
    });
  });

  describe('getLoadingFrames', () => {
    it('should return array of loading animation frames', () => {
      const frames = ASCIIArt.getLoadingFrames();

      expect(frames).toBeInstanceOf(Array);
      expect(frames.length).toBeGreaterThan(0);
      expect(frames.every(frame => typeof frame === 'string')).toBe(true);
    });

    it('should have cyan-colored frames', () => {
      const frames = ASCIIArt.getLoadingFrames();

      frames.forEach(frame => {
        expect(frame).toContain('[CYAN]');
      });
      
      expect(chalk.cyan).toHaveBeenCalledTimes(frames.length);
    });

    it('should contain spinner characters', () => {
      const frames = ASCIIArt.getLoadingFrames();

      // Check that frames contain spinner characters
      const hasSpinnerChars = frames.some(frame => 
        frame.includes('⠋') || frame.includes('⠙') || frame.includes('⠹')
      );
      expect(hasSpinnerChars).toBe(true);
    });
  });

  describe('getProgressBar', () => {
    it('should generate progress bar for 0%', () => {
      const progressBar = ASCIIArt.getProgressBar(0);

      expect(progressBar).toContain('[CYAN][');
      expect(progressBar).toContain('░');
      expect(progressBar).toContain('0%');
    });

    it('should generate progress bar for 50%', () => {
      const progressBar = ASCIIArt.getProgressBar(50);

      expect(progressBar).toContain('[CYAN][');
      expect(progressBar).toContain('[GREEN]');
      expect(progressBar).toContain('█');
      expect(progressBar).toContain('░');
      expect(progressBar).toContain('50%');
    });

    it('should generate progress bar for 100%', () => {
      const progressBar = ASCIIArt.getProgressBar(100);

      expect(progressBar).toContain('[CYAN][');
      expect(progressBar).toContain('[GREEN]');
      expect(progressBar).toContain('█');
      expect(progressBar).toContain('100%');
    });

    it('should handle custom width', () => {
      const narrowBar = ASCIIArt.getProgressBar(50, 10);
      const wideBar = ASCIIArt.getProgressBar(50, 60);

      // Both should contain the percentage
      expect(narrowBar).toContain('50%');
      expect(wideBar).toContain('50%');

      // The wide bar should be longer than the narrow bar
      expect(wideBar.length).toBeGreaterThan(narrowBar.length);
    });

    it('should round percentages correctly', () => {
      const bar1 = ASCIIArt.getProgressBar(33.7);
      const bar2 = ASCIIArt.getProgressBar(66.2);

      expect(bar1).toContain('34%');
      expect(bar2).toContain('66%');
    });
  });

  describe('getDivider', () => {
    it('should return divider with default length', () => {
      const divider = ASCIIArt.getDivider();

      expect(divider).toBeDefined();
      expect(divider).toContain('[GRAY]');
      expect(divider).toContain('─');
      expect(chalk.gray).toHaveBeenCalled();
    });

    it('should return divider with custom length', () => {
      const shortDivider = ASCIIArt.getDivider(20);
      const longDivider = ASCIIArt.getDivider(100);

      expect(shortDivider.length).toBeLessThan(longDivider.length);
      expect(shortDivider).toContain('─');
      expect(longDivider).toContain('─');
    });

    it('should handle zero and negative lengths', () => {
      const zeroDivider = ASCIIArt.getDivider(0);
      const negativeDivider = ASCIIArt.getDivider(-5);

      expect(zeroDivider).toContain('[GRAY]');
      expect(negativeDivider).toContain('[GRAY]');
    });
  });

  describe('getBox', () => {
    it('should create box around content', () => {
      const content = 'Test content\nSecond line';
      const box = ASCIIArt.getBox(content);

      expect(box).toContain('╔');
      expect(box).toContain('╗');
      expect(box).toContain('╚');
      expect(box).toContain('╝');
      expect(box).toContain('║');
      expect(box).toContain('Test content');
      expect(box).toContain('Second line');
    });

    it('should create box with title', () => {
      const content = 'Test content';
      const title = 'Test Title';
      const box = ASCIIArt.getBox(content, title);

      expect(box).toContain(title);
      expect(box).toContain('╠');
      expect(box).toContain('╣');
      expect(box).toContain('[BOLD]');
    });

    it('should handle empty content', () => {
      const box = ASCIIArt.getBox('');

      expect(box).toContain('╔');
      expect(box).toContain('╚');
    });

    it('should handle long content lines', () => {
      const longContent = 'This is a very long line of content that should be properly boxed';
      const box = ASCIIArt.getBox(longContent);

      expect(box).toContain(longContent);
      expect(box).toContain('╔');
      expect(box).toContain('╚');
    });

    it('should handle minimum width', () => {
      const shortContent = 'Hi';
      const box = ASCIIArt.getBox(shortContent);

      // Should still create a reasonable-sized box
      expect(box).toContain('╔');
      expect(box).toContain('Hi');
    });
  });

  describe('welcome messages', () => {
    it('should return welcome message with logo', () => {
      const welcome = ASCIIArt.getWelcome();

      expect(welcome).toContain('[CYAN]');
      expect(welcome).toContain('My Spec Kit');
      expect(welcome).toContain('Streamline your specification workflow');
      expect(welcome).toContain('[GRAY]─');
    });

    it('should return AI welcome message', () => {
      const welcome = ASCIIArt.getAIWelcome();

      expect(welcome).toContain('[MAGENTA]');
      expect(welcome).toContain('AI-Powered Specification Generation');
      expect(welcome).toContain('Transform your ideas');
      expect(welcome).toContain('[GRAY]─');
    });
  });

  describe('getCelebration', () => {
    it('should return celebration with random symbols', () => {
      const celebration1 = ASCIIArt.getCelebration();

      expect(celebration1).toContain('[YELLOW]');
      expect(celebration1).toContain('Specification Generated Successfully');
      expect(celebration1).toContain('🎯');

      // Should contain emoji symbols
      const hasEmoji = ['🎉', '✨', '🎊', '🌟', '💫'].some(emoji =>
        celebration1.includes(emoji)
      );
      expect(hasEmoji).toBe(true);
    });

    it('should generate different celebrations (randomness)', () => {
      const celebrations = Array.from({ length: 10 }, () => ASCIIArt.getCelebration());
      
      // Not all celebrations should be identical (due to randomness)
      const allSame = celebrations.every(cel => cel === celebrations[0]);
      expect(allSame).toBe(false);
    });
  });

  describe('getTechStack', () => {
    it('should return tech stack information', () => {
      const techStack = ASCIIArt.getTechStack();

      expect(techStack).toContain('[GRAY]');
      expect(techStack).toContain('Powered by');
      expect(techStack).toContain('TypeScript');
      expect(techStack).toContain('Azure OpenAI');
      expect(techStack).toContain('Commander.js');
      expect(techStack).toContain('Prompt Engineering');
      expect(techStack).toContain('⚡');
      expect(techStack).toContain('•');
    });
  });

  describe('static method accessibility', () => {
    it('should have all methods as static', () => {
      expect(typeof ASCIIArt.getLogo).toBe('function');
      expect(typeof ASCIIArt.getCompactLogo).toBe('function');
      expect(typeof ASCIIArt.getAILogo).toBe('function');
      expect(typeof ASCIIArt.getSuccessBanner).toBe('function');
      expect(typeof ASCIIArt.getErrorBanner).toBe('function');
      expect(typeof ASCIIArt.getWarningBanner).toBe('function');
      expect(typeof ASCIIArt.getLoadingFrames).toBe('function');
      expect(typeof ASCIIArt.getProgressBar).toBe('function');
      expect(typeof ASCIIArt.getDivider).toBe('function');
      expect(typeof ASCIIArt.getBox).toBe('function');
      expect(typeof ASCIIArt.getWelcome).toBe('function');
      expect(typeof ASCIIArt.getAIWelcome).toBe('function');
      expect(typeof ASCIIArt.getCelebration).toBe('function');
      expect(typeof ASCIIArt.getTechStack).toBe('function');
    });

    it('should not require instantiation', () => {
      // All methods should work without creating an instance
      expect(() => ASCIIArt.getLogo()).not.toThrow();
      expect(() => ASCIIArt.getDivider()).not.toThrow();
      expect(() => ASCIIArt.getProgressBar(50)).not.toThrow();
    });
  });

  describe('color consistency', () => {
    it('should use consistent colors across related methods', () => {
      // Reset mock call counts
      jest.clearAllMocks();

      ASCIIArt.getLogo();
      ASCIIArt.getCompactLogo();

      // Both should use cyan
      expect(chalk.cyan).toHaveBeenCalled();
    });

    it('should use appropriate colors for different types of messages', () => {
      jest.clearAllMocks();

      ASCIIArt.getSuccessBanner();
      expect(chalk.green).toHaveBeenCalled();

      ASCIIArt.getErrorBanner();
      expect(chalk.red).toHaveBeenCalled();

      ASCIIArt.getWarningBanner();
      expect(chalk.yellow).toHaveBeenCalled();
    });
  });
});