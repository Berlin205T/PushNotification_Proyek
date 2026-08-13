import { app } from "firebase-admin";
import { DecodedIdToken } from "firebase-admin/lib/auth/token-verifier";
import { Database } from "firebase-admin/lib/database/database";
import { OAuth2Client } from "google-auth-library";
import { androidpublisher_v3 } from "googleapis";
import MemCache from "../utils/memCache";
import { GamingHubService } from "./mparcade";
import { YoutubeService } from "./mpvision";

export type ServiceAccountKey = {
  type: string,
  project_id: string,
  private_key_id: string,
  private_key: string,
  client_email: string,
  client_id: string,
  auth_uri: string,
  token_uri: string,
  auth_provider_x509_cert_url: string,
  client_x509_cert_url: string,
  universe_domain: string,
}

export type GoogleOAuth2ClientSecrets = {
    web: {
        client_id: string,
        project_id: string,
        auth_uri: string,
        token_uri: string,
        auth_provider_x509_cert_url: string,
        client_secret: string,
        redirect_uris: string[]
    }
}

export type FirebaseUserPayload = DecodedIdToken

declare global {
    namespace Express {
        export interface Request {
            user?: FirebaseUserPayload;
            androidPublisher?: androidpublisher_v3.Androidpublisher;
            firebaseAdmin?: app.App;
            firebaseRealtimeDb?: Database;
            oauth2Client?: OAuth2Client;
            globalOAuth2State?: {state: string};
            memCache?: MemCache<string>;
            gamingHubService?: GamingHubService;
            youtubeService?: YoutubeService;
        }
    }
}