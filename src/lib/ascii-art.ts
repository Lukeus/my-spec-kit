import chalk from 'chalk';

/**
 * ASCII Art utility for CLI branding and visual enhancement
 */
export class ASCIIArt {
  /**
   * Main logo for My Spec Kit
   */
  static getLogo(): string {
    return chalk.cyan(`
██████╗ ███████╗██████╗ ███████╗ ██████╗    ██╗  ██╗██╗████████╗
██╔══██╗██╔════╝██╔══██╗██╔════╝██╔════╝    ██║ ██╔╝██║╚══██╔══╝
██████╔╝█████╗  ██████╔╝█████╗  ██║         █████╔╝ ██║   ██║   
██╔══██╗██╔══╝  ██╔═══╝ ██╔══╝  ██║         ██╔═██╗ ██║   ██║   
██████╔╝██╗     ██║     ███████╗╚██████╗    ██║  ██╗██║   ██║   
╚═════╝ ╚═╝     ╚═╝     ╚══════╝ ╚═════╝    ╚═╝  ╚═╝╚═╝   ╚═╝   
                                                                 
    ${chalk.blue('My Spec Kit')} ${chalk.gray('- AI-Powered Specification Generator')}
`);
  }

  /**
   * Compact logo for smaller displays
   */
  static getCompactLogo(): string {
    return chalk.cyan(`
╔════╗╔═══╗╔════╗╔═══╗    ╔══╗ ╔══╗╔════╗
║ ╔══╝║ ╔═╝║ ╔══╝║ ╔═╝    ║╔═╝ ╚╗╔╝╚═╗╔═╝
║ ╚══╗║ ╚═╗║ ╚══╗║ ╚═╗    ║ ╔╗  ║║   ║║  
║ ╔══╝║ ╔═╝║ ╔══╝║ ╔═╝    ║ ║╚╗ ║║   ║║  
║ ║   ║ ╚═╗║ ╚══╗║ ╚═╗    ║ ╚═╝ ║║   ║║  
╚═╝   ╚═══╝╚════╝╚═══╝    ╚═══╝ ╚╝   ╚╝  
    ${chalk.blue('My Spec Kit')}
`);
  }

  /**
   * AI-specific logo for AI commands
   */
  static getAILogo(): string {
    return chalk.magenta(`
     █████╗ ██╗    ██████╗  ██████╗ ██╗    ██╗███████╗██████╗ 
    ██╔══██╗██║    ██╔══██╗██╔═══██╗██║    ██║██╔════╝██╔══██╗
    ███████║██║    ██████╔╝██║   ██║██║ █╗ ██║█████╗  ██████╔╝
    ██╔══██║██║    ██╔═══╝ ██║   ██║██║███╗██║██╔══╝  ██╔══██╗
    ██║  ██║██║    ██║     ╚██████╔╝╚███╔███╔╝███████╗██║  ██║
    ╚═╝  ╚═╝╚═╝    ╚═╝      ╚═════╝  ╚══╝╚══╝ ╚══════╝╚═╝  ╚═╝
    
           ${chalk.blue('🤖 AI-Powered Specification Generation')}
`);
  }

  /**
   * Success banner
   */
  static getSuccessBanner(): string {
    return chalk.green(`
    ╔═══════════════════════════════════════╗
    ║              ✨ SUCCESS! ✨            ║
    ╚═══════════════════════════════════════╝
`);
  }

  /**
   * Error banner
   */
  static getErrorBanner(): string {
    return chalk.red(`
    ╔═══════════════════════════════════════╗
    ║               ❌ ERROR ❌              ║
    ╚═══════════════════════════════════════╝
`);
  }

  /**
   * Warning banner
   */
  static getWarningBanner(): string {
    return chalk.yellow(`
    ╔═══════════════════════════════════════╗
    ║             ⚠️  WARNING ⚠️            ║
    ╚═══════════════════════════════════════╝
`);
  }

  /**
   * Loading animation frames
   */
  static getLoadingFrames(): string[] {
    return [
      chalk.cyan('⠋'),
      chalk.cyan('⠙'),
      chalk.cyan('⠹'),
      chalk.cyan('⠸'),
      chalk.cyan('⠼'),
      chalk.cyan('⠴'),
      chalk.cyan('⠦'),
      chalk.cyan('⠧'),
      chalk.cyan('⠇'),
      chalk.cyan('⠏'),
    ];
  }

  /**
   * Progress bar generator
   */
  static getProgressBar(percentage: number, width = 40): string {
    const filled = Math.round((percentage / 100) * width);
    const empty = width - filled;

    const bar = '█'.repeat(filled) + '░'.repeat(empty);
    const percent = Math.round(percentage);

    return `${chalk.cyan('[')}${chalk.green(bar)}${chalk.cyan(']')} ${chalk.yellow(`${percent}%`)}`;
  }

  /**
   * Divider line
   */
  static getDivider(length = 60): string {
    const safeLength = Math.max(0, length);
    return chalk.gray('─'.repeat(safeLength));
  }

  /**
   * Box drawing utility
   */
  static getBox(content: string, title?: string): string {
    const lines = content.split('\n');
    const maxLength = Math.max(...lines.map((line) => line.length), title?.length || 0);
    const width = Math.max(maxLength + 4, 20);

    let result = '';

    // Top border
    result += chalk.cyan('╔') + chalk.cyan('═'.repeat(width - 2)) + chalk.cyan('╗') + '\n';

    // Title if provided
    if (title) {
      const padding = Math.max(0, width - 4 - title.length);
      const leftPad = Math.floor(padding / 2);
      const rightPad = padding - leftPad;
      result +=
        chalk.cyan('║') +
        ' '.repeat(leftPad) +
        chalk.bold(title) +
        ' '.repeat(rightPad) +
        chalk.cyan('║') +
        '\n';
      result += chalk.cyan('╠') + chalk.cyan('═'.repeat(width - 2)) + chalk.cyan('╣') + '\n';
    }

    // Content lines
    for (const line of lines) {
      const padding = width - 4 - line.length;
      result += chalk.cyan('║') + ' ' + line + ' '.repeat(padding + 1) + chalk.cyan('║') + '\n';
    }

    // Bottom border
    result += chalk.cyan('╚') + chalk.cyan('═'.repeat(width - 2)) + chalk.cyan('╝');

    return result;
  }

  /**
   * Welcome message with logo
   */
  static getWelcome(): string {
    return (
      this.getLogo() +
      '\n' +
      chalk.gray('    Streamline your specification workflow with AI assistance\n') +
      this.getDivider() +
      '\n'
    );
  }

  /**
   * AI welcome message
   */
  static getAIWelcome(): string {
    return (
      this.getAILogo() +
      '\n' +
      chalk.gray('    Transform your ideas into comprehensive specifications\n') +
      this.getDivider() +
      '\n'
    );
  }

  /**
   * Celebration animation
   */
  static getCelebration(): string {
    const symbols = ['🎉', '✨', '🎊', '🌟', '💫'];
    const line1 = symbols.map(() => symbols[Math.floor(Math.random() * symbols.length)]).join(' ');
    const line2 = symbols.map(() => symbols[Math.floor(Math.random() * symbols.length)]).join(' ');

    return chalk.yellow(`
    ${line1}
    ${chalk.green('    🎯 Specification Generated Successfully! 🎯')}
    ${line2}
`);
  }

  /**
   * Tech stack display
   */
  static getTechStack(): string {
    return chalk.gray(`
    ⚡ Powered by:
    • TypeScript & Node.js
    • Azure OpenAI GPT-4
    • Commander.js CLI Framework
    • Advanced Prompt Engineering
`);
  }
}
