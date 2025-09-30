// const axios = require('axios');
// const cds = require("@sap/cds");
// const config = require('../../default-env.json');
// const { tokenUrl, clientId, clientSecret } = config.oauth;

// async function getOAuthToken() {
  
//   try {
//     const response = await axios.post(tokenUrl, null, {
//       params: {
//         grant_type: 'client_credentials'
//       },
//       auth: {
//         username: clientId, 
//         password: clientSecret
//       },
//       headers: {
//         'Content-Type': 'application/x-www-form-urlencoded'
//       }
//     });
 
//     return response.data.access_token;
//   } catch (error) {
//     console.error('Error fetching OAuth token:', error.response ? error.response.data : error.message);
//     throw new Error('Failed to obtain OAuth token');
//   }
// }
 
// module.exports = getOAuthToken;




const axios = require('axios');
const cds = require("@sap/cds");


// Hardcoded credentials for simplicity (use only in development)
const tokenUrl = 'https://f9d2b44dtrial.authentication.us10.hana.ondemand.com/oauth/token';
const clientId = 'sb-ad6381b8-9149-43bd-9e3e-1d39c3cfdcaf!b327236|dox-xsuaa-std-trial!b10844';
const clientSecret = '624bcb5c-e57f-4bb5-9bb0-d6f635dc639b$j0qUiCbEgKIyF4jhrd8TI9L_e2glyR5g2T8byrChxRU=';

async function getOAuthToken() {
  
  try {
    const response = await axios.post(tokenUrl, null, {
      params: {
        grant_type: 'client_credentials'
      },
      auth: {
        username: clientId, 
        password: clientSecret
      },
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });
 
    return response.data.access_token;
  } catch (error) {
    console.error('Error fetching OAuth token:', error.response ? error.response.data : error.message);
    throw new Error('Failed to obtain OAuth token');
  }
}
 
module.exports = getOAuthToken;
