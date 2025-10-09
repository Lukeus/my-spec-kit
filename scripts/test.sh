#!/bin/bash

# Enhanced test script for my-spec-kit with proper cleanup and reporting

set -e

echo "🧪 Running My Spec Kit Test Suite"
echo "=================================="

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
YELLOW='\033[0;33m'
NC='\033[0m' # No Color

# Check if required dependencies are installed
echo -e "${BLUE}📋 Checking dependencies...${NC}"

if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed${NC}"
    exit 1
fi

if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ npm is not installed${NC}"
    exit 1
fi

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}⚠️  node_modules not found, installing dependencies...${NC}"
    npm install
fi

# Clean up any previous test artifacts
echo -e "${BLUE}🧹 Cleaning up previous test artifacts...${NC}"
rm -rf coverage
rm -rf .jest-cache
rm -rf /tmp/my-spec-kit-test-*

# Lint the code first
echo -e "${BLUE}🔍 Running linter...${NC}"
if npm run lint; then
    echo -e "${GREEN}✅ Linting passed${NC}"
else
    echo -e "${RED}❌ Linting failed${NC}"
    exit 1
fi

# Format check
echo -e "${BLUE}💅 Checking code formatting...${NC}"
if npm run format:check; then
    echo -e "${GREEN}✅ Code formatting is correct${NC}"
else
    echo -e "${YELLOW}⚠️  Code formatting issues detected${NC}"
    echo -e "${BLUE}🔧 Auto-formatting code...${NC}"
    npm run format
fi

# Build the project
echo -e "${BLUE}🔨 Building project...${NC}"
if npm run build; then
    echo -e "${GREEN}✅ Build successful${NC}"
else
    echo -e "${RED}❌ Build failed${NC}"
    exit 1
fi

# Run tests with coverage
echo -e "${BLUE}🧪 Running tests...${NC}"
echo ""

# Set Jest options for better output
export NODE_OPTIONS="--max-old-space-size=4096"

# Run the test suite
if npm run test -- --coverage --verbose --detectOpenHandles --forceExit; then
    echo ""
    echo -e "${GREEN}✅ All tests passed!${NC}"
    
    # Display coverage summary
    if [ -f "coverage/lcov-report/index.html" ]; then
        echo -e "${BLUE}📊 Coverage report generated: coverage/lcov-report/index.html${NC}"
    fi
    
    # Check coverage thresholds
    echo -e "${BLUE}📈 Coverage Summary:${NC}"
    if command -v grep &> /dev/null && [ -f "coverage/lcov.info" ]; then
        # Extract coverage percentages (this is a simple approach)
        lines_covered=$(grep -o 'LF:[0-9]*' coverage/lcov.info | cut -d: -f2 | awk '{sum += $1} END {print sum}')
        lines_hit=$(grep -o 'LH:[0-9]*' coverage/lcov.info | cut -d: -f2 | awk '{sum += $1} END {print sum}')
        
        if [ "$lines_covered" -gt 0 ]; then
            coverage_pct=$(echo "scale=2; $lines_hit * 100 / $lines_covered" | bc -l 2>/dev/null || echo "N/A")
            echo -e "  Lines: ${coverage_pct}%"
        fi
    fi
    
    echo ""
    echo -e "${GREEN}🎉 Test suite completed successfully!${NC}"
    exit 0
else
    echo ""
    echo -e "${RED}❌ Tests failed${NC}"
    echo -e "${YELLOW}💡 Tips for debugging:${NC}"
    echo -e "  - Check the test output above for specific failures"
    echo -e "  - Run individual test files: npm test -- tests/unit/ConfigManager.test.ts"
    echo -e "  - Run tests in watch mode: npm run test:watch"
    echo -e "  - Check test setup and mocks in tests/setup.ts"
    exit 1
fi