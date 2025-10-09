#!/usr/bin/env node

/**
 * Basic Usage Example - My Spec Kit Programmatic API
 * 
 * This example demonstrates how to use My Spec Kit programmatically
 * in a Node.js application.
 */

const { MySpecKit } = require('../../dist/index');
const path = require('path');

async function basicUsageExample() {
  console.log('🚀 My Spec Kit - Basic Usage Example\n');

  try {
    // 1. Initialize My Spec Kit instance
    console.log('1. Initializing My Spec Kit...');
    const specKit = new MySpecKit();
    
    // 2. Initialize with configuration
    await specKit.initialize({
      name: 'Programmatic Example Kit',
      description: 'Example configuration created programmatically'
    });
    console.log('✅ Initialization complete\n');

    // 3. Get current configuration
    console.log('2. Getting current configuration...');
    const config = specKit.getConfig();
    console.log('Configuration details:');
    console.log(`- Name: ${config.name}`);
    console.log(`- Templates: ${config.templates.length}`);
    console.log(`- Agents: ${config.agents.length}`);
    console.log(`- Output Directory: ${config.settings.outputDirectory}\n`);

    // 4. List available templates
    console.log('3. Listing available templates...');
    const templates = await specKit.listTemplates();
    console.log('Available templates:');
    templates.forEach(template => {
      console.log(`- ${template.id}: ${template.name} (${template.category})`);
    });
    console.log('');

    // 5. Generate a specification
    console.log('4. Generating a specification...');
    const variables = {
      featureName: 'User Dashboard',
      description: 'A comprehensive user dashboard for managing account settings',
      priority: 'high',
      estimatedEffort: '2 weeks'
    };

    const result = await specKit.generateSpec('basic-feature', variables, './output/dashboard-spec.md');
    
    if (result.success) {
      console.log('✅ Specification generated successfully!');
      console.log(`- Output path: ${result.outputPath}`);
      console.log(`- Content length: ${result.content?.length || 0} characters\n`);
    } else {
      console.log('❌ Generation failed:');
      result.errors?.forEach(error => console.log(`  - ${error}`));
    }

    // 6. Add a custom template (example)
    console.log('5. Adding a custom template...');
    const customTemplate = {
      id: 'meeting-notes',
      name: 'Meeting Notes Template',
      description: 'Template for recording meeting notes and action items',
      category: 'custom',
      templatePath: './templates/meeting-notes.md',
      outputFormat: 'markdown',
      variables: [
        {
          name: 'meetingTitle',
          type: 'string',
          description: 'Title of the meeting',
          required: true
        },
        {
          name: 'date',
          type: 'string',
          description: 'Meeting date',
          required: true
        },
        {
          name: 'attendees',
          type: 'array',
          description: 'List of meeting attendees',
          required: true
        }
      ]
    };

    // Note: This would normally add the template to the configuration
    // For this example, we'll just show the template structure
    console.log('Custom template structure:');
    console.log(JSON.stringify(customTemplate, null, 2));
    console.log('');

  } catch (error) {
    console.error('❌ Error in basic usage example:', error);
    process.exit(1);
  }
}

async function errorHandlingExample() {
  console.log('🔧 Error Handling Example\n');

  try {
    const specKit = new MySpecKit();
    
    // This should fail - template doesn't exist
    console.log('Testing error handling with non-existent template...');
    const result = await specKit.generateSpec('non-existent-template', {});
    
    console.log('Result:', result);
    
  } catch (error) {
    console.log('✅ Error caught successfully:');
    console.log(`- Error type: ${error.constructor.name}`);
    console.log(`- Error message: ${error.message}`);
    if (error.code) {
      console.log(`- Error code: ${error.code}`);
    }
    console.log('');
  }
}

async function batchProcessingExample() {
  console.log('📦 Batch Processing Example\n');

  try {
    const specKit = new MySpecKit();
    await specKit.initialize();

    // Define multiple specifications to generate
    const specifications = [
      {
        templateId: 'basic-feature',
        variables: {
          featureName: 'User Authentication',
          description: 'OAuth2-based authentication system',
          priority: 'critical',
          estimatedEffort: '3 weeks'
        },
        outputPath: './output/auth-feature.md'
      },
      {
        templateId: 'basic-feature',
        variables: {
          featureName: 'Payment Processing',
          description: 'Secure payment gateway integration',
          priority: 'high',
          estimatedEffort: '4 weeks'
        },
        outputPath: './output/payment-feature.md'
      },
      {
        templateId: 'basic-feature',
        variables: {
          featureName: 'User Profile',
          description: 'User profile management and customization',
          priority: 'medium',
          estimatedEffort: '1 week'
        },
        outputPath: './output/profile-feature.md'
      }
    ];

    console.log(`Generating ${specifications.length} specifications...`);
    const results = [];

    // Process each specification
    for (let i = 0; i < specifications.length; i++) {
      const spec = specifications[i];
      console.log(`\n${i + 1}. Generating: ${spec.variables.featureName}`);
      
      try {
        const result = await specKit.generateSpec(
          spec.templateId,
          spec.variables,
          spec.outputPath
        );
        
        if (result.success) {
          console.log(`   ✅ Success: ${result.outputPath}`);
          results.push({ ...spec, success: true, path: result.outputPath });
        } else {
          console.log(`   ❌ Failed: ${result.errors?.join(', ')}`);
          results.push({ ...spec, success: false, errors: result.errors });
        }
      } catch (error) {
        console.log(`   ❌ Error: ${error.message}`);
        results.push({ ...spec, success: false, error: error.message });
      }
    }

    // Summary
    console.log('\n📊 Batch Processing Summary:');
    const successful = results.filter(r => r.success).length;
    const failed = results.length - successful;
    console.log(`- Successful: ${successful}/${results.length}`);
    console.log(`- Failed: ${failed}/${results.length}`);

  } catch (error) {
    console.error('❌ Error in batch processing example:', error);
  }
}

// Main execution
async function main() {
  console.log('='.repeat(50));
  console.log('My Spec Kit - Programmatic API Examples');
  console.log('='.repeat(50));
  console.log('');

  // Run all examples
  await basicUsageExample();
  await errorHandlingExample();
  await batchProcessingExample();

  console.log('✨ All examples completed!\n');
}

// Run the examples if this file is executed directly
if (require.main === module) {
  main().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

module.exports = {
  basicUsageExample,
  errorHandlingExample,
  batchProcessingExample
};