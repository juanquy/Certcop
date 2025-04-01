// Simple script to test if the pricing page loads correctly
const http = require('http');

http.get('http://localhost:3000/pricing', (res) => {
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log('Response status code:', res.statusCode);
    
    if (res.statusCode === 200) {
      console.log('Page loaded successfully');
      
      // Check if there's an error message about undefined properties
      if (data.includes('Cannot read properties of undefined')) {
        console.log('ERROR: Still seeing "Cannot read properties of undefined" error');
      } else {
        console.log('SUCCESS: No error about undefined properties found');
      }
    } else {
      console.log('Failed to load page');
    }
  });
}).on('error', (err) => {
  console.log('Error: ', err.message);
});