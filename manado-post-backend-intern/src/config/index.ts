import dotenv from 'dotenv'
import path from 'path'

dotenv.config({ quiet: true })

const requiredEnv = (key: string): string => {
    const val = process.env[key]

    if (val === undefined)
        throw new Error(`Missing required env: ${key}`)

    return val
}

const parseCorsList = (corsString: string): string[] | string =>
    corsString.includes(',') ? corsString.split(',').map(cors => cors.trim()) : corsString

const projectRoot = process.cwd()

export const config = {
    nodeEnv: requiredEnv('NODE_ENV'),
    port: parseInt(requiredEnv('PORT'), 10),
    corsOrigin: parseCorsList(requiredEnv('CORS_ORIGIN')),
    apple: {
        sharedSecret: requiredEnv('APPLE_SHARED_SECRET'),
        bundleId: requiredEnv('APPLE_BUNDLE_ID'),
    },
    jwt: {
        secret: requiredEnv('JWT_SECRET'),
        secondsExpiresIn: parseInt(requiredEnv('JWT_SECS_EXPIRES_IN'), 10),
    },
    bcrypt: {
        saltRounds: parseInt(requiredEnv('BCRYPT_SALT_ROUNDS'), 10),
    },
    // DISABLED FOR MAGANG gapis: {
    // DISABLED FOR MAGANG     serviceAccKeyFilePath: path.join(projectRoot, requiredEnv('GAPI_SERVACC_KEYFILEPATH')),
    // DISABLED FOR MAGANG     oauth2SecretsFilePath: path.join(projectRoot, requiredEnv('GAPI_OAUTH2_SECRETSFILEPATH')),
    // DISABLED FOR MAGANG },
    tabakar: {
        keyFilePath: path.join(projectRoot, requiredEnv('TABAKAR_KEYFILEPATH')),
        databaseUrl: requiredEnv('TABAKAR_DATABASEURL')
    },
    menaraBabel: {
        config: {
            symmetricAlgorithm: 'aes-256-gcm' as const,
            ivLength: 12, //recommended for GCM,
            authTagLength: 16, //max length for GCM
            asymmetric: {
                algorithm: 'rsa' as const,
                modulusLength: 4096,
                publicKeyEncoding: {
                    type: 'spki' as const,
                    format: 'pem' as const,
                },
                privateKeyEncoding: {
                    type: 'pkcs8' as const,
                    format: 'pem' as const,
                    cipher: 'aes-256-cbc' as const,
                }
            },
            passphraseMinLength: 12
        },
        privateKeyPassphrase: requiredEnv('MENABEL_PRIVKEYPASSPHRASE'),
        keyPairFilePath: path.join(projectRoot, requiredEnv('MENABEL_KEYPAIRFILEPATH')),
    },
    https: {
        privkeyFilePath: requiredEnv('HTTPS_PRIV_KEYFILEPATH'),
        fullchainCertificateFilePath: requiredEnv('HTTPS_CERT_KEYFILEPATH')
    },
    simsalabim: {
        secretWord: requiredEnv('SIMSALABIM_SECRETWORD')
    },
    gemink: {
        realtimeDatabaseRootPath: requiredEnv('GEMINK_RTDB_ROOTPATH'),
        leaderboardsBackupsFilePath: path.join(projectRoot, requiredEnv('GEMINK_LEADERBOARDS_BACKUPSPATH')),
        secretWord: requiredEnv('GEMINK_SECRETWORD')
    }
}