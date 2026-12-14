import app from './server.js'

async function runHealthCheckTest() {
  console.log('Testing Health Check Endpoint: GET /api/health ...')
  
  // Use a dedicated port to avoid collisions if port 5000 is occupied
  const testPort = 5099
  const testServer = app.listen(testPort, async () => {
    try {
      const response = await fetch(`http://127.0.0.1:${testPort}/api/health`)
      const data = await response.json()
      const homeResponse = await fetch(`http://127.0.0.1:${testPort}/`)
      const homeHtml = await homeResponse.text()
      const clientRouteResponse = await fetch(`http://127.0.0.1:${testPort}/patient/dashboard`)
      const clientRouteHtml = await clientRouteResponse.text()
      const unknownApiResponse = await fetch(`http://127.0.0.1:${testPort}/api/not-a-route`)
      const unknownApiData = await unknownApiResponse.json()
      
      console.log('\n--- Health Check Response ---')
      console.log('Status Code:', response.status)
      console.log('Response Body:', JSON.stringify(data, null, 2))
      
      if (response.status === 200 && data.success === true && data.status === 'ok') {
        console.log('\n[PASS] Health check endpoint responded successfully with 200 OK and expected JSON schema!')
      } else {
        console.error('\n[FAIL] Health check endpoint returned unexpected response!')
        process.exitCode = 1
      }

      if (homeResponse.status === 200 && homeHtml.includes('<div id="root">')) {
        console.log('[PASS] Root URL serves the frontend.')
      } else {
        console.error('[FAIL] Root URL did not serve the frontend.')
        process.exitCode = 1
      }

      if (clientRouteResponse.status === 200 && clientRouteHtml.includes('<div id="root">')) {
        console.log('[PASS] Client-side routes serve the frontend.')
      } else {
        console.error('[FAIL] Client-side route did not serve the frontend.')
        process.exitCode = 1
      }

      if (unknownApiResponse.status === 404 && unknownApiData.success === false) {
        console.log('[PASS] Unknown API routes retain the JSON 404 response.')
      } else {
        console.error('[FAIL] Unknown API route returned an unexpected response.')
        process.exitCode = 1
      }
    } catch (err) {
      console.error('\n[FAIL] Error during health check request:', err)
      process.exitCode = 1
    } finally {
      testServer.close(() => {
        console.log('Test server closed cleanly.')
      })
    }
  })
}

// Small delay to allow any initial bootstrap to settle
setTimeout(runHealthCheckTest, 1000)
