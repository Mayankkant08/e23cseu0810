/**
 * test-logger.js
 * Verify the logging middleware calls the evaluation API correctly.
 * Run: node test-logger.js
 */

require('dotenv').config();
const { Log, info, warn, error } = require('./logger');

async function runTests() {
  console.log('Testing logging middleware — API calls to evaluation server...\n');

  // Test 1: info log from handler
  let result = await Log('backend', 'info', 'handler', 'Logging middleware test started');
  console.log('Test 1 result:', result);

  // Test 2: warn from middleware
  result = await warn('middleware', 'Cache miss — falling back to database query');
  console.log('Test 2 result:', result);

  // Test 3: error from db
  result = await error('db', 'Database connection timeout after 5000ms');
  console.log('Test 3 result:', result);

  // Test 4: info from route
  result = await info('handler', 'GET /notifications called for student e23cseu0810');
  console.log('Test 4 result:', result);

  console.log('\nAll tests complete. Check logIDs above to confirm API receipt.');
}

runTests().catch(console.error);
