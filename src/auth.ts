import { google, Auth } from 'googleapis';
import * as fs from 'fs/promises';
import * as path from 'path';

const SCOPES = [
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/gmail.compose',
];

const TOKEN_PATH = path.join(process.cwd(), 'token.json');
const CREDENTIALS_PATH = path.join(process.cwd(), 'credentials.json');

/**
 * Loads saved credentials if they exist.
 */
async function loadSavedCredentialsIfExist(): Promise<Auth.OAuth2Client | null> {
  try {
    const content = await fs.readFile(TOKEN_PATH, 'utf-8');
    const credentials = JSON.parse(content);
    const client = google.auth.fromJSON(credentials);
    if (client && 'credentials' in client) {
      return client as Auth.OAuth2Client;
    }
    return null;
  } catch (err) {
    return null;
  }
}

/**
 * Saves credentials to token.json file.
 */
async function saveCredentials(client: Auth.OAuth2Client): Promise<void> {
  const content = await fs.readFile(CREDENTIALS_PATH, 'utf-8');
  const keys = JSON.parse(content);
  const key = keys.installed || keys.web;
  const payload = JSON.stringify({
    type: 'authorized_user',
    client_id: key.client_id,
    client_secret: key.client_secret,
    refresh_token: client.credentials.refresh_token,
  });
  await fs.writeFile(TOKEN_PATH, payload);
}

/**
 * Authenticates with Google OAuth2 and returns the client.
 */
export async function authorize(): Promise<Auth.OAuth2Client> {
  let client = await loadSavedCredentialsIfExist();
  if (client) {
    return client;
  }

  // If no saved credentials, create a new OAuth2 client and authenticate
  const credentialsContent = await fs.readFile(CREDENTIALS_PATH, 'utf-8');
  const keys = JSON.parse(credentialsContent);
  const key = keys.installed || keys.web;

  const oauth2Client = new google.auth.OAuth2(
    key.client_id,
    key.client_secret,
    key.redirect_uris[0]
  );

  // Generate auth URL
  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
  });

  console.log('Autorizza questa app visitando questo URL:', authUrl);
  console.log('\nDopo aver autorizzato, copia il codice dalla URL di redirect.');
  console.log('Incolla il codice qui:');

  // Read code from stdin
  const code = await new Promise<string>((resolve) => {
    process.stdin.once('data', (data) => {
      resolve(data.toString().trim());
    });
  });

  const { tokens } = await oauth2Client.getToken(code);
  oauth2Client.setCredentials(tokens);

  await saveCredentials(oauth2Client);

  return oauth2Client;
}
